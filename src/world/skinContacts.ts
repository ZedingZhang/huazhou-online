import { BufferGeometry, Mesh, Object3D, SkinnedMesh, Vector3 } from 'three'
import type { FallContacts } from '../game/fallContacts.ts'
import { groundHeight } from '../game/town.ts'

// A shoe heel, fingers or loose clothing can extend beyond the skeleton's
// capsules. Pick support vertices in 26 directions per bone once per
// shared mesh. Only these vertices need skinning on the CPU during a fall.
type Sample={vertex:number,part:number}
const support=new WeakMap<BufferGeometry,Sample[]>()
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
  const {position,skinIndex}=g.attributes
  const bones=mesh instanceof SkinnedMesh?mesh.skeleton.bones:undefined
  const high=new Float32Array((bones?.length??1)*26).fill(-Infinity)
  // The fitted portrait replaces the original head. The old vertices can
  // remain in the packed buffer even though no drawn triangle uses them.
  const used=new Uint8Array(position.count)
  if(g.index)for(let i=0;i<g.index.count;i++)used[g.index.getX(i)]=1
  else used.fill(1)
  const indices=new Int32Array(high.length).fill(-1)
  // The underside of a flexed thigh can press into the nose of the
  // saddle between its two extreme points. Keep an eight-way ring
  // every ten centimetres along the legs in the bind pose.
  const legs=bones?.map(b=>/Leg$/.test(b.name)?new Map<number,number[]>():undefined)
  for(let i=0;i<position.count;i++){
    if(!used[i])continue
    const x=position.getX(i),y=position.getY(i),z=position.getZ(i)
    const bone=bones?skinIndex.getX(i):0,leg=legs?.[bone]
    if(leg){
      const band=Math.floor(y*10)
      let row=leg.get(band)
      if(!row){row=new Array(8).fill(i);leg.set(band,row)}
      let n=0
      for(let u=-1;u<=1;u++)for(let w=-1;w<=1;w++){
        if(!u&&!w)continue
        if(x*u+z*w>position.getX(row[n])*u+position.getZ(row[n])*w)row[n]=i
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
  if(legs)for(const leg of legs)if(leg)for(const row of leg.values())for(const i of row)chosen.add(i)
  for(const vertex of chosen)if(vertex>=0){
    const name=bones?.[skinIndex.getX(vertex)].name??''
    const side=name.startsWith('Left')?1:3
    const part=/Hand|ForeArm/.test(name)?side:/Foot|ToeBase|^LeftLeg|^RightLeg/.test(name)?side+1:
      /UpLeg/.test(name)?side+5:/Arm$/.test(name)?side+4:0
    points.push({vertex,part})
  }
  support.set(g,points)
  return points
}

const p=new Vector3(),delta=new Vector3()
// Torso, hands / boots, elbows / knees. This is a visual contact
// refinement only. Never feed render-frame corrections back into physics.
const offsets=Array.from({length:9},()=>new Vector3())
export function skinContacts(body:Object3D,contacts:FallContacts,rigid=false){
  if(!rigid)contacts.refresh()
  for(const v of offsets)v.set(0,0,0)
  body.updateMatrixWorld(true)
  body.traverseVisible(node=>{
    if(!(node instanceof Mesh))return
    for(const {vertex,part} of samples(node)){
      const out=offsets[rigid?0:part]
      node.getVertexPosition(vertex,p).applyMatrix4(node.matrixWorld).add(out)
      delta.copy(p)
      if(contacts.nearby)contacts.project(p,rigid?.006:.019)
      p.y=Math.max(p.y,groundHeight(p)+(rigid?.006:.014))
      out.add(p.sub(delta))
    }
  })
  for(const v of offsets)v.clampLength(0,.095)
  return offsets
}
