import { BufferGeometry, Matrix4, Mesh, Object3D, SkinnedMesh, Vector3 } from 'three'
import type { FallContacts } from '../game/fallContacts.ts'
import { groundHeight } from '../game/town.ts'

// A shoe heel, fingers or loose clothing can extend beyond the skeleton's
// capsules. Pick support vertices in 26 directions per bone once per
// shared mesh. Only these vertices need skinning on the CPU during a fall.
type Sample={vertex:number,part:number}
type Support={points:Sample[],used?:Uint8Array}
const support=new WeakMap<BufferGeometry,Support>()
// Keep the first hit off the loading path. Process one shared mesh at a
// time after the city is on screen. Restricted WebViews use lazy sampling.
const pending=new Map<BufferGeometry,Mesh>()
let started=false,scheduled=false
export function registerSkin(body:Object3D){
  if(typeof requestIdleCallback==='undefined')return
  body.traverse(o=>{if(o instanceof Mesh&&!support.has(o.geometry))pending.set(o.geometry,o)})
  if(started)prepareSkinContacts()
}
export function prepareSkinContacts(){
  started=true
  if(scheduled||!pending.size)return
  scheduled=true
  requestIdleCallback(()=>{
    scheduled=false
    const entry=pending.entries().next().value
    if(!entry)return
    // The detail level may have changed since registration. Consume the
    // queued geometry even if the mesh now draws a different index.
    const [geometry,mesh]=entry
    pending.delete(geometry)
    samples(mesh,geometry)
    prepareSkinContacts()
  })
}
function samples(mesh:Mesh,g=mesh.geometry){
  const cached=support.get(g)
  if(cached)return cached
  const {position,skinIndex,skinWeight}=g.attributes
  const bones=mesh instanceof SkinnedMesh?mesh.skeleton.bones:undefined
  const high=new Float32Array((bones?.length??1)*26).fill(-Infinity)
  // The fitted portrait replaces the original head. The old vertices can
  // remain in the packed buffer even though no drawn triangle uses them.
  const used=new Uint8Array(position.count)
  if(g.index)for(let i=0;i<g.index.count;i++)used[g.index.getX(i)]=1
  else used.fill(1)
  const indices=new Int32Array(high.length).fill(-1)
  // A saddle or mirror can press into a thigh or coat between its
  // extreme points. Sample rings along the limbs. A sleeve blended
  // with the torso can stretch away from the rest of the upper arm.
  const rings=bones?.map(b=>/Leg$|Arm$|Shoulder|Spine|Hips/.test(b.name)?new Map<number,number[]>():undefined)
  const arms=bones?.map(b=>/Arm$|Shoulder/.test(b.name))
  const shins=bones?.map(b=>/^(Left|Right)Leg$/.test(b.name))
  for(let i=0;i<position.count;i++){
    if(!used[i])continue
    const x=position.getX(i),y=position.getY(i),z=position.getZ(i)
    const bone=bones?skinIndex.getX(i):0,ring=rings?.[bone]
    if(ring){
      const arm=arms?.[bone]
      // A folded calf can lie almost parallel to the wall. Keep the
      // different knee and ankle weights within each short slice.
      const band=shins?.[bone]?Math.floor(y*40)*8+Math.floor(skinWeight.getX(i)*7):
        Math.floor((arm?x:y)*16)*4+Math.floor(skinWeight.getX(i)*3)
      let row=ring.get(band)
      if(!row){row=new Array(8).fill(i);ring.set(band,row)}
      let n=0
      for(let u=-1;u<=1;u++)for(let w=-1;w<=1;w++){
        if(!u&&!w)continue
        if((arm?y:x)*u+z*w>(arm?position.getY(row[n]):position.getX(row[n]))*u+position.getZ(row[n])*w)row[n]=i
        n++
      }
    }
    let j=bone*26
    for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++)for(let w=-1;w<=1;w++){
      if(!u&&!v&&!w)continue
      const d=x*u+y*v+z*w
      if(d>high[j]){high[j]=d;indices[j]=i}
      j++
    }
  }
  const points:Sample[]=[]
  const chosen=new Set(indices)
  if(rings)for(const ring of rings)if(ring)for(const row of ring.values())for(const i of row)chosen.add(i)
  for(const vertex of chosen)if(vertex>=0){
    const name=bones?.[skinIndex.getX(vertex)].name??''
    const side=name.startsWith('Left')?1:3
    // The top of the thigh and the hem of a jacket share the UpLeg
    // weight. Resolve the hip end with the pelvis. Pushing the knee out
    // of a door here would lever the shoe into the opposite vehicle.
    const y=position.getY(vertex)
    const part=/Hand|ForeArm/.test(name)?side:/Foot|ToeBase/.test(name)?side+1:
      /UpLeg/.test(name)?(y>-.184?0:side+5):/Leg$/.test(name)?(y>-.71?side+5:side+1):
      /Arm$/.test(name)?side+4:0
    points.push({vertex,part})
  }
  const data={points,used:bones?undefined:used}
  support.set(g,data)
  return data
}

const p=new Vector3(),delta=new Vector3(),normal=new Vector3()
// All the samples of a sleeve or trouser leg use the same few bones.
// Compute each bone transform once per pose, keeping full precision
// even far from the world origin. Rebuild after each IK adjustment.
const palette:Matrix4[]=[]
const bind=new Vector3(),weighted=new Vector3(),world=new Matrix4()
function preparePose(mesh:SkinnedMesh){
  const {bones,boneInverses}=mesh.skeleton
  world.multiplyMatrices(mesh.matrixWorld,mesh.bindMatrixInverse)
  for(let i=0;i<bones.length;i++){
    const transform=palette[i]??=new Matrix4()
    transform.multiplyMatrices(bones[i].matrixWorld,boneInverses[i])
  }
}
function skinVertex(mesh:SkinnedMesh,index:number){
  const {position,skinIndex,skinWeight}=mesh.geometry.attributes
  bind.fromBufferAttribute(position,index).applyMatrix4(mesh.bindMatrix)
  p.set(0,0,0)
  for(let i=0;i<4;i++){
    const w=skinWeight.getComponent(index,i)
    if(w)p.addScaledVector(weighted.copy(bind).applyMatrix4(palette[skinIndex.getComponent(index,i)]),w)
  }
  p.applyMatrix4(world)
}

// A kerb can rise between support vertices. Give each low sample a
// small footprint, limiting the extra lift at taller steps and walls.
const probe={x:0,z:0,y:0}
function supportHeight(p:Vector3){
  probe.y=p.y
  const y=groundHeight(p)
  if(p.y>y+.054)return y
  const r=.046
  probe.x=p.x-r;probe.z=p.z
  let top=Math.max(y,groundHeight(probe))
  probe.x=p.x+r
  top=Math.max(top,groundHeight(probe))
  probe.x=p.x;probe.z=p.z-r
  top=Math.max(top,groundHeight(probe))
  probe.z=p.z+r
  return Math.min(y+.036,Math.max(top,groundHeight(probe)))
}

// A rigid portrait can land on a chin or temple between the sampled
// directions. Only near the floor, find the actual lowest drawn vertex
// using the world matrix's height row. No second skinning pass is needed.
function supportHead(mesh:Mesh,used:Uint8Array,out:Vector3){
  const pos=mesh.geometry.attributes.position,m=mesh.matrixWorld.elements
  let y=Infinity,lowest=-1
  for(let i=0;i<used.length;i++)if(used[i]){
    const h=m[1]*pos.getX(i)+m[5]*pos.getY(i)+m[9]*pos.getZ(i)
    if(h<y){y=h;lowest=i}
  }
  if(lowest<0)return
  mesh.getVertexPosition(lowest,p).applyMatrix4(mesh.matrixWorld).add(out)
  out.y+=Math.max(0,supportHeight(p)+.004-p.y)
}

// Torso, hands / boots, elbows / knees. This is a visual contact
// refinement only. Never feed render-frame corrections back into physics.
const offsets=Array.from({length:9},()=>new Vector3())
export function skinContacts(body:Object3D,contacts:FallContacts,rigid=false){
  if(!rigid)contacts.refresh()
  for(const v of offsets)v.set(0,0,0)
  let lo=-Infinity,hi=Infinity
  normal.set(0,0,0)
  body.updateMatrixWorld(true)
  body.traverseVisible(node=>{
    if(!(node instanceof Mesh))return
    const skinned=node instanceof SkinnedMesh&&!node.morphTargetInfluences
    if(skinned)preparePose(node)
    const {points,used}=samples(node)
    let low=false
    for(const {vertex,part} of points){
      const out=offsets[rigid?0:part]
      if(skinned)skinVertex(node,vertex)
      else node.getVertexPosition(vertex,p).applyMatrix4(node.matrixWorld)
      p.add(out)
      delta.copy(p)
      if(contacts.nearby)contacts.project(p,rigid?.016:.019)
      const ground=supportHeight(p)
      if(p.y-ground<.06)low=true
      p.y=Math.max(p.y,ground+(rigid?.01:.014))
      p.sub(delta)
      out.add(p)
      // Two parallel faces may leave less than the requested skin
      // margin. Share that margin instead of favouring the last vertex
      // (often a fingertip on the opposite side from a backpack).
      if(contacts.confined&&out===offsets[0]&&(p.x||p.z)){
        const d=Math.hypot(p.x,p.z)
        if(!normal.lengthSq())normal.set(p.x/d,0,p.z/d)
        const side=p.dot(normal)
        if(side>.98*d)lo=Math.max(lo,out.dot(normal))
        if(side<-.98*d)hi=Math.min(hi,out.dot(normal))
      }
    }
    if(low&&used&&node.parent?.name==='Head')supportHead(node,used,offsets[0])
  })
  if(lo>hi)offsets[0].addScaledVector(normal,(lo+hi)*.5-offsets[0].dot(normal))
  for(const v of offsets)v.clampLength(0,.095)
  return offsets
}
