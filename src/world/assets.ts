import * as T from 'three'
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { MeshoptSimplifier } from 'meshoptimizer/simplifier'
import catalog from './catalog.ts'
import { MeshBuffer } from './meshBuffer.ts'
import { loadBatches, detailQueue } from './delivery.ts'
import { atlasBudget } from './textureBudget.ts'
import { restoreStone, trafficModel, unusedPart } from './modelParts.ts'
import { breeze } from './wind.ts'
import { cacheDetail, distantMesh } from './detail.ts'
import { roadFinish } from './reflections.ts'
import { parkedPlates } from './numberPlates.ts'
import { plateRange, reservePlate } from './plateLayout.ts'
import { AreaIndex } from '../geo/city.ts'
import type { Point } from '../game/math.ts'

const maps=new Map<string,T.Texture>()
const rigs=new Map<string,GLTF>()
// Reserve the texture object immediately. Street materials can be built while
// pixels are still on the wire and retain the same reference after decoding.
export function texture(name:string){
  let t=maps.get(name)
  if(!t){
    t=new T.Texture()
    maps.set(name,t)
  }
  return t
}
export const rig=(name:string)=>rigs.get(name)!
const objects=new Map<string,T.Group>()
export const model=(name:string)=>objects.get(name)!.clone()

// The supplied vehicle and street models have many tiny trim meshes. Bake
// transforms and material factors on load so every untextured detail can
// share a single draw call. Reuse the results for all instances in the city.
function bake(gltf:GLTF,name:string){
  const group=new T.Group()
  const traffic=trafficModel(name)
  const vegetation=/tree|shrub/.test(name)
  const chunks=new Map<string,{
    map:T.Texture|null,cut:boolean,paint:boolean,shine:boolean,glass:boolean,axle:number,
    data:MeshBuffer
  }>()
  const vec=new T.Vector3(),normal=new T.Vector3(),mat=new T.Matrix3(),c=new T.Color(),shade=new T.Color()
  gltf.scene.updateMatrixWorld(true)
  gltf.scene.traverse(item=>{
    if(!(item instanceof T.Mesh))return
    const m=item.material as T.MeshStandardMaterial
    if(unusedPart(name,m.name,item.name))return
    // The city's lamp posts are white with a blue foot, not cast-iron black.
    const post=name==='city-street-lamp'&&m.name==='city_street_lamp'
    if(post)m.map=null
    const wheel=traffic&&/^(rim_|tire)/.test(m.name)
    const glass=traffic&&m.name==='glass'
    const axle=wheel?Math.sign(vec.fromBufferAttribute(item.geometry.attributes.position,0).applyMatrix4(item.matrixWorld).z):0
    const shine=wheel||/paint|chrome|rim_|mirror|glass|alloy|lens|lamp|screen|disc|reflect/.test(m.name)
    const paint=/^paint/.test(m.name)
    // Split the steering axle at the centreline. Rear tyres share a spin axis.
    const key=[m.map?.uuid,shine,paint,glass,axle,axle>0?Math.sign(vec.x):0].join('-')
    if(!chunks.has(key))chunks.set(key,{map:m.map,cut:vegetation&&m.alphaTest>0,paint,shine,glass,axle,data:new MeshBuffer(!!m.map)})
    const {data}=chunks.get(key)!
    const geom=item.geometry as T.BufferGeometry
    if(!geom.attributes.normal)geom.computeVertexNormals()
    const {position:p,normal:n,uv,color}=geom.attributes
    const offset=data.count,ind=geom.index
    const copies=post?2:1
    data.reserve(p.count*copies,ind?ind.count:p.count)
    mat.getNormalMatrix(item.matrixWorld)
    if(m.map)m.map.updateMatrix()
    // Material factors are constant across the primitive. Only source
    // vertex colours vary on the foliage and street furniture.
    c.copy(m.color)
    // Colour the sedan with its assigned paint, without multiplying it by
    // the source model's dark blue. Leave the factory bus livery intact.
    if(name==='family-sedan'&&paint){
      // Body panels have the same albedo baked into a WebP, mirrors and
      // handles use a flat material factor. Preserve the baked occlusion.
      if(m.map)c.setRGB(.73/.035,.73/.06,.73/.115)
      else c.setRGB(.73,.73,.73)
    }
    if(m.name==='glass')c.setRGB(.014,.024,.033)
    if(wheel&&m.name==='rim_paint')c.setHex(0x3f4546)
    if(wheel&&m.name==='rim_machined')c.setHex(0x939798)
    if(/lamp_red|lens_red/.test(m.name))c.setHex(0xa6221c)
    if(/lamp_amber/.test(m.name))c.setHex(0xef9826)
    if(name==='traffic-signal-mast'&&m.name.startsWith('lamp_'))c.setHex(0x242929)
    const bark=name==='plane-tree'&&m.name==='plane_bark_lod1'
    if(bark)c.setHex(0xb0b0a9)
    if(/chrome|alloy/.test(m.name))c.multiplyScalar(.75)
    if(vegetation)c.multiplyScalar(m.alphaTest?1.29:.87)
    for(let k=0;k<copies;k++)for(let i=0;i<p.count;i++){
      vec.fromBufferAttribute(p,i).applyMatrix4(item.matrixWorld)
      if(name==='street-recycling-bin'){vec.x-=1.62;vec.z-=.12}
      normal.fromBufferAttribute(n,i).applyNormalMatrix(mat)
      const tint=color&&!bark?shade.setRGB(color.getX(i),color.getY(i),color.getZ(i)).multiply(c):c
      if(post)c.setHex(k?0x2b5a92:0xbfc4c5)
      data.vertex(vec.x,vec.y,vec.z,normal.x,normal.y,normal.z,tint,uv?uv.getX(i):0,uv?uv.getY(i):0)
    }
    const corners=ind?ind.count:p.count,corner=(i:number)=>ind?ind.getX(i):i
    for(let i=0;i<corners;i+=3){
      // Whole faces take one coat, so the two colours meet at a clean ring.
      let foot=post
      if(post)for(let k=0;k<3;k++)foot&&=vec.fromBufferAttribute(p,corner(i+k)).applyMatrix4(item.matrixWorld).y<2.1
      for(let k=0;k<3;k++)data.index(offset+corner(i+k)+(foot?p.count:0))
    }
  })
  for(const chunk of chunks.values()){
    if(!chunk.data.triangles)continue
    const g=chunk.data.finish()
    if(traffic&&chunk.paint)g.setAttribute('wear',new T.Uint8BufferAttribute(new Uint8Array(g.attributes.position.count),1,true))
    g.computeBoundingSphere()
    const options={
      map:chunk.map,vertexColors:true,side:vegetation?T.DoubleSide:T.FrontSide,
      alphaTest:chunk.cut?.38:0,
    }
    const m=chunk.shine?new T.MeshStandardMaterial({...options,metalness:.23,roughness:.315}):
      new T.MeshLambertMaterial(options)
    if(traffic&&(chunk.glass||chunk.paint)&&m instanceof T.MeshStandardMaterial){
      m.roughness=chunk.glass?.103:.225
      roadFinish(m,chunk.glass)
    }
    if(vegetation){
      if(chunk.cut){
        // Darken sheltered leaves and vary the sun-exposed tips. Bake this
        // once so the near mesh and the distant tree atlas stay in sync.
        const {center,radius}=g.boundingSphere!
        const colors=g.attributes.color
        for(let i=0;i<colors.count;i++){
          vec.fromBufferAttribute(g.attributes.position,i).sub(center).multiplyScalar(1/radius)
          const light=T.MathUtils.clamp(.54+.729*vec.lengthSq()+.423*vec.y,.36,1.42)
          const tone=.975+.17*Math.sin(vec.x*12+7*vec.z-vec.y*6.4)
          const k=light*tone
          colors.setXYZ(i,colors.getX(i)*k*(.853+.205*light),
            colors.getY(i)*k,colors.getZ(i)*(.157+.914*k))
        }
      }
      breeze(m,chunk.cut,!chunk.cut&&name==='plane-tree')
    }
    if(m.map)m.map.anisotropy=4
    const object=new T.Mesh(g,m)
    if(!vegetation)distantMesh(g)
    object.name=chunk.axle?'axle':chunk.glass?'glass':chunk.paint?'coating':'parts'
    object.castShadow=object.receiveShadow=true
    group.add(object)
  }
  return group
}

const start=catalog.filter(batch=>!batch.refine)
const details=catalog.filter(batch=>batch.refine)
const previews=new Set(details.flatMap(batch=>batch.files.map(([name])=>name)))
const images=new T.ImageLoader()
function pixels(data:ArrayBuffer,name:string,bitmap:boolean){
  const blob=new Blob([data],{type:'image/webp'})
  if(!bitmap)return async()=>{
    const url=URL.createObjectURL(blob)
    try{return await images.loadAsync(url)}
    finally{URL.revokeObjectURL(url)}
  }
  const model=name.endsWith('-albedo')
  const width=model?(name==='man-albedo'?704:384):name.endsWith('normal')||name==='japanese_camphor_bark'?512:
    ['cuisine','shops','faces','civic','day','sunset','night'].includes(name)?1024:768
  return (compact:boolean)=>createImageBitmap(blob,{
    imageOrientation:model?'none':'flipY',premultiplyAlpha:'none',colorSpaceConversion:'none',
    ...(compact?{resizeWidth:width,resizeQuality:'high' as const}:{}),
  })
}
async function atlas(data:ArrayBuffer,name:string,preview:boolean){
  const t=texture(name)
  const bitmap=typeof createImageBitmap==='function'
  let decode=pixels(data,name,bitmap)
  try{
    t.image=await decode(!preview&&atlasBudget.compact)
    t.flipY=!bitmap
  }catch(error){
    if(!bitmap)throw error
    // Some older implementations cannot decode WebP via createImageBitmap.
    decode=pixels(data,name,false)
    t.image=await decode(false)
    t.flipY=true
  }
  atlasBudget.track(t,preview?undefined:decode)
  return t
}

// Optional packs are independent. Losing one on a slow connection must not
// interrupt an active game or prevent the rest of the city from sharpening.
export const refineTextures=detailQueue(details,async(file,data)=>{
  const name=file.slice(0,file.lastIndexOf('.')),t=maps.get(name)
  if(t)atlasBudget.refine(t,pixels(data,name,!t.flipY&&typeof createImageBitmap==='function'))
},error=>console.warn('高清贴图暂不可用，保留当前贴图',error))

// The web build supplies a pre-fitted body and an index-only distant
// mesh. The local and portable versions still accept the original GLBs.
async function bindModel(asset:GLTF,name:string){
  const {distantIndices:lod,faceNormals}=asset.parser.json.meshes[0]?.extras??{}
  if(faceNormals!==undefined){
    const faces=await asset.parser.getDependency('accessor',faceNormals)
    asset.scene.traverse(node=>{
      if(node instanceof T.Mesh)node.geometry=restoreStone(node.geometry,faces)
    })
    return
  }
  const indices=lod!==undefined?await asset.parser.getDependency('accessor',lod):null
  const key=name+'-albedo'
  const preview=previews.has(key+'.webp')
  if(!indices&&!preview)return
  asset.scene.traverse(node=>{
    if(!(node instanceof T.Mesh))return
    if(indices&&node instanceof T.SkinnedMesh){
      cacheDetail(node.geometry,indices)
      node.geometry.userData.fitted=true
    }
    const t=(node.material as T.MeshStandardMaterial).map
    if(preview&&t&&!maps.has(key)){
      maps.set(key,t)
      atlasBudget.track(t)
    }
  })
}

export async function preload(renderer:T.WebGLRenderer,onProgress:(fraction:number)=>void){
  await MeshoptSimplifier.ready
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const measured=start.every(batch=>batch.files.every(([,size])=>size>0))
  let network=0,decoded=0
  function update(){onProgress(measured ? .81*network+.19*decoded : decoded)}
  await loadBatches(start,async(file,data)=>{
    const name=file.slice(0,file.lastIndexOf('.'))
    if(file.endsWith('.glb')){
      const asset=await loader.parseAsync(data,'')
      await bindModel(asset,name)
      if(asset.animations.some(a=>a.name==='walk'))rigs.set(name,asset)
      else{
        if(name==='motor-scooter'||name==='city-bicycle')rigs.set(name,asset)
        objects.set(name,bake(asset,name))
      }
    }else{
      const t=await atlas(data,name,previews.has(file))
      t.anisotropy=8
      if(!name.endsWith('normal'))t.colorSpace=T.SRGBColorSpace
      if(!['cuisine','shops'].includes(name))t.wrapS=T.RepeatWrapping
      if(!['cuisine','shops','day','sunset','night'].includes(name))t.wrapT=T.RepeatWrapping
      t.needsUpdate=true
      renderer.initTexture(t)
    }
  },(n,total)=>{decoded=n/total;update()},fraction=>{network=fraction;update()})
  for(const o of objects.get('plane-tree')!.children){
    if(o instanceof T.Mesh&&o.material.alphaTest===0)o.material.map=texture('japanese_camphor_bark')
  }
}

const poolSize=20
export type Placement={x:number,z:number,y:number,mat:T.Matrix4,tint:T.Color,radius:number,plate?:number,released?:boolean}
export class Props{
  private world:T.Scene
  private bins=new Map<string,AreaIndex<Placement>>()
  private pool=new Map<string,T.InstancedMesh[]>()
  private plates=new Map<string,ReturnType<typeof parkedPlates>>()
  private lastX=Infinity
  private lastZ=Infinity
  private range=0
  revision=0
  constructor(scene:T.Scene){this.world=scene}
  add(name:string,x:number,z:number,angle=0,s=1,r=60,y=0,tint=0xffffff) {
    if(!this.bins.has(name))this.bins.set(name,new AreaIndex(30))
    const mat=new T.Matrix4().makeRotationY(angle).scale(new T.Vector3(s,s,s)).setPosition(x,y,z)
    const bin=this.bins.get(name)!,motor=name==='motor-scooter'
    const plate=motor||name==='family-sedan'?reservePlate(motor,x,z,bin):undefined
    bin.add({x,z,y,mat,tint:new T.Color(tint),radius:r,plate},x,z)
  }
  placements(name:string){return this.bins.get(name)}
  release(spot:Placement,released:boolean){
    spot.released=released
    this.lastX=Infinity
  }
  active=new Set<Placement>()
  update(p:Point,q:number,high:boolean,plates:T.Material){
    const range=high?0:q===1?24:15
    if(this.range===range&&(p.x-this.lastX)**2+(p.z-this.lastZ)**2<2.56)return
    this.range=range;this.revision++
    this.lastX=p.x;this.lastZ=p.z;this.active.clear()
    for(const [name,bin] of this.bins){
      const near=bin.within(p.x,p.z,150)
      const veg=/tree|shrub/.test(name)
      const d=(a:Placement)=>(p.x-a.x)**2+(p.z-a.z)**2
      const ordered=near.filter(a=>!a.released&&d(a)<(veg?Math.min(range*1.6,a.radius):a.radius*(q===1?1:.77))**2)
        .sort((a,b)=>d(a)-d(b)).slice(0,veg?q===1?10:6:poolSize)
      if(name==='family-sedan'||name==='motor-scooter'){
        const motor=name==='motor-scooter'
        const visible=high?[]:ordered.filter(a=>d(a)<plateRange(motor)**2)
        if(visible.length&&!this.plates.has(name))this.plates.set(name,parkedPlates(this.world,plates,poolSize,motor))
        this.plates.get(name)?.(visible)
      }
      if(veg){
        for(const entry of ordered)this.active.add(entry)
        this.batch(name,ordered,true,false)
      }else{
        const split=ordered.findIndex(a=>d(a)>range*range)
        this.batch(name,split<0?ordered:ordered.slice(0,split),false,false)
        this.batch(name,split<0?[]:ordered.slice(split),false,true)
      }
    }
  }
  private batch(name:string,ordered:Placement[],veg:boolean,far:boolean){
    const key=far?name+'-far':name
    if(!ordered.length&&!this.pool.has(key))return
    if(!this.pool.has(key)){
      const pieces=objects.get(name)!.children.map(obj=>{
        const template=obj as T.Mesh
        const m=new T.InstancedMesh(far?distantMesh(template.geometry):template.geometry,template.material,poolSize)
        m.castShadow=m.receiveShadow=true
        if(veg){
          const mat=template.material as T.MeshLambertMaterial
          m.customDepthMaterial=breeze(new T.MeshDepthMaterial({
            depthPacking:T.RGBADepthPacking,map:mat.map,alphaTest:mat.alphaTest,side:T.DoubleSide,
          }),mat.alphaTest>0)
        }
        m.name=template.name
        m.instanceMatrix.setUsage(T.DynamicDrawUsage)
        this.world.add(m)
        return m
      })
      this.pool.set(key,pieces)
    }
    for(const m of this.pool.get(key)!){
      m.visible=!!ordered.length
      m.count=ordered.length
      if(!m.visible)continue
      for(let i=0;i<m.count;i++){
        m.setMatrixAt(i,ordered[i].mat)
        if(veg||m.name==='coating'||name==='motor-scooter')m.setColorAt(i,ordered[i].tint)
      }
      if(m.instanceColor)m.instanceColor.needsUpdate=true
      m.instanceMatrix.needsUpdate=true
      m.computeBoundingSphere()
    }
  }
}
