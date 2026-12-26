import * as T from 'three'
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { MeshoptSimplifier } from 'meshoptimizer/simplifier'
import { atlasBudget } from './textureBudget.ts'
import { breeze } from './wind.ts'
import { distantMesh } from './detail.ts'
import { roadFinish } from './reflections.ts'
import { AreaIndex } from '../geo/city.ts'
import type { Point } from '../game/math.ts'

const modelURLs=import.meta.glob<string>('../assets/city/*.glb',{query:'?url',import:'default',eager:true})
const textureURLs=import.meta.glob<string>('../assets/city/*.webp',{query:'?url',import:'default',eager:true})
const maps=new Map<string,T.Texture>()
const rigs=new Map<string,GLTF>()
export const texture=(name:string)=>maps.get(name)!
export const rig=(name:string)=>rigs.get(name)!
const objects=new Map<string,T.Group>()
export const model=(name:string)=>objects.get(name)!.clone()

// The supplied vehicle and street models have many tiny trim meshes. Bake
// transforms and material factors on load so every untextured detail can
// share a single draw call. Reuse the results for all instances in the city.
function bake(gltf:GLTF,name:string){
  const group=new T.Group()
  const traffic=/sedan|van|bus/.test(name)
  const vegetation=/tree|shrub/.test(name)
  const chunks=new Map<string,{
    map:T.Texture|null,cut:boolean,paint:boolean,shine:boolean,glass:boolean,axle:number,
    pos:number[],norm:number[],uv:number[],indices:number[],rgb:number[]
  }>()
  const vec=new T.Vector3(),mat=new T.Matrix3(),c=new T.Color()
  gltf.scene.updateMatrixWorld(true)
  gltf.scene.traverse(item=>{
    if(!(item instanceof T.Mesh))return
    const m=item.material as T.MeshStandardMaterial
    if(traffic&&/leather|belt|interior|seat|pedal|steering|fabric|brake_disc|reflector|caliper/.test(m.name))return
    if(name==='apple-tree'&&m.name==='apple_lod1')return
    const wheel=traffic&&/^(rim_|tire)/.test(m.name)
    const glass=traffic&&m.name==='glass'
    const axle=wheel?Math.sign(vec.fromBufferAttribute(item.geometry.attributes.position,0).applyMatrix4(item.matrixWorld).z):0
    const shine=wheel||/paint|chrome|rim_|mirror|glass|alloy|lens|lamp|screen|disc|reflect/.test(m.name)
    const paint=/^paint/.test(m.name)
    // Split the steering axle at the centreline. Rear tyres share a spin axis.
    const key=[m.map?.uuid,shine,paint,glass,axle,axle>0?Math.sign(vec.x):0].join('-')
    if(!chunks.has(key))chunks.set(key,{map:m.map,cut:vegetation&&m.alphaTest>0,paint,shine,glass,axle,pos:[],norm:[],rgb:[],uv:[],indices:[]})
    const chunk=chunks.get(key)!
    const geom=item.geometry as T.BufferGeometry
    if(!geom.attributes.normal)geom.computeVertexNormals()
    const {position:p,normal:n,uv,color}=geom.attributes
    const offset=chunk.pos.length/3
    mat.getNormalMatrix(item.matrixWorld)
    if(m.map)m.map.updateMatrix()
    for(let i=0;i<p.count;i++){
      vec.fromBufferAttribute(p,i).applyMatrix4(item.matrixWorld)
      if(name==='street-recycling-bin'){vec.x-=1.62;vec.z-=.12}
      chunk.pos.push(vec.x,vec.y,vec.z)
      vec.fromBufferAttribute(n,i).applyNormalMatrix(mat)
      chunk.norm.push(vec.x,vec.y,vec.z)
      c.copy(m.color)
      if(color)c.multiply(new T.Color(color.getX(i),color.getY(i),color.getZ(i)))
      if(m.name==='glass')c.setRGB(.014,.024,.033)
      if(wheel&&m.name==='rim_paint')c.setHex(0x3f4546)
      if(wheel&&m.name==='rim_machined')c.setHex(0x939798)
      if(/lamp_red|lens_red/.test(m.name))c.setHex(0xa6221c)
      if(/lamp_amber/.test(m.name))c.setHex(0xef9826)
      if(name==='traffic-signal-mast'&&m.name.startsWith('lamp_'))c.setHex(0x242929)
      if(name==='plane-tree'&&m.name==='plane_bark_lod1')c.setHex(0xb0b0a9)
      if(/chrome|alloy/.test(m.name))c.multiplyScalar(.75)
      if(vegetation)c.multiplyScalar(m.alphaTest?1.29:.87)
      chunk.rgb.push(c.r,c.g,c.b)
      if(m.map&&uv)chunk.uv.push(uv.getX(i),uv.getY(i))
    }
    const ind=geom.index
    for(let i=0;i<(ind?ind.count:p.count);i++)chunk.indices.push(offset+(ind?ind.getX(i):i))
  })
  for(const chunk of chunks.values()){
    if(!chunk.indices.length)continue
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(chunk.pos,3))
    g.setAttribute('normal',new T.Float32BufferAttribute(chunk.norm,3))
    g.setAttribute('color',new T.Float32BufferAttribute(chunk.rgb,3))
    if(chunk.uv.length)g.setAttribute('uv',new T.Float32BufferAttribute(chunk.uv,2))
    g.setIndex(chunk.indices)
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
    object.name=chunk.axle?'axle':chunk.paint?'coating':'parts'
    object.castShadow=object.receiveShadow=true
    group.add(object)
  }
  return group
}

export async function preload(renderer:T.WebGLRenderer,onProgress:(loaded:number,total:number)=>void){
  await MeshoptSimplifier.ready
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const images=new T.TextureLoader()
  async function atlas(url:string,name:string){
    if(typeof createImageBitmap==='function'){
      try{
        const response=await fetch(url)
        if(!response.ok)throw new Error('HTTP '+response.status)
        const blob=await response.blob()
        // Keep portraits, store displays and the sky a little sharper.
        const width=name.endsWith('normal')||name==='japanese_camphor_bark'?512:
          ['cuisine','shops','faces','civic','day','sunset','night'].includes(name)?1024:768
        const decode=(compact:boolean)=>createImageBitmap(blob,{
          imageOrientation:'flipY',premultiplyAlpha:'none',colorSpaceConversion:'none',
          ...(compact?{resizeWidth:width,resizeQuality:'high' as const}:{}),
        })
        const texture=new T.Texture(await decode(atlasBudget.compact))
        texture.flipY=false
        texture.needsUpdate=true
        atlasBudget.track(texture,decode)
        return texture
      }catch{
        // Image elements also support older WebP implementations without
        // bitmap resizing. Keep the original artwork on those browsers.
      }
    }
    return images.loadAsync(url)
  }
  const total=Object.keys(modelURLs).length+Object.keys(textureURLs).length
  let count=0
  const key=(p:string)=>p.split('/').pop()!.split('.')[0]
  const jobs=[
    ...Object.entries(modelURLs).map(([file,url])=>async()=>{
      const asset=await loader.loadAsync(url),name=key(file)
      if(asset.animations.some(a=>a.name==='walk'))rigs.set(name,asset)
      else{
        if(name==='motor-scooter')rigs.set(name,asset)
        objects.set(name,bake(asset,name))
      }
    }),
    ...Object.entries(textureURLs).map(([file,url])=>async()=>{
      const name=key(file),t=await atlas(url,name)
      t.anisotropy=8
      if(!name.endsWith('normal'))t.colorSpace=T.SRGBColorSpace
      if(!['cuisine','shops'].includes(name))t.wrapS=T.RepeatWrapping
      if(!['cuisine','shops','day','sunset','night'].includes(name))t.wrapT=T.RepeatWrapping
      maps.set(name,t)
      renderer.initTexture(t)
    }),
  ]
  async function worker(){
    while(jobs.length){
      const job=jobs.shift()!
      await job();onProgress(++count,total)
    }
  }
  await Promise.all(Array.from({length:5},worker))
  for(const o of objects.get('plane-tree')!.children){
    if(o instanceof T.Mesh&&o.material.alphaTest===0)o.material.map=texture('japanese_camphor_bark')
  }
}

export type Placement={x:number,z:number,y:number,mat:T.Matrix4,tint:T.Color,radius:number}
export class Props{
  private world:T.Scene
  private bins=new Map<string,AreaIndex<Placement>>()
  private pool=new Map<string,T.InstancedMesh[]>()
  private lastX=Infinity
  private lastZ=Infinity
  private range=0
  revision=0
  constructor(scene:T.Scene){this.world=scene}
  add(name:string,x:number,z:number,angle=0,s=1,r=60,y=0,tint=0xffffff) {
    if(!this.bins.has(name))this.bins.set(name,new AreaIndex(30))
    const mat=new T.Matrix4().makeRotationY(angle).scale(new T.Vector3(s,s,s)).setPosition(x,y,z)
    this.bins.get(name)!.add({x,z,y,mat,tint:new T.Color(tint),radius:r},x,z)
  }
  placements(name:string){return this.bins.get(name)}
  active=new Set<Placement>()
  update(p:Point,q:number,high:boolean){
    const range=high?0:q===1?24:15
    if(this.range===range&&(p.x-this.lastX)**2+(p.z-this.lastZ)**2<2.56)return
    this.range=range;this.revision++
    this.lastX=p.x;this.lastZ=p.z;this.active.clear()
    for(const [name,bin] of this.bins){
      const near=bin.within(p.x,p.z,150)
      const veg=/tree|shrub/.test(name)
      const d=(a:Placement)=>(p.x-a.x)**2+(p.z-a.z)**2
      const ordered=near.filter(a=>d(a)<(veg?Math.min(range*1.6,a.radius):a.radius*(q===1?1:.77))**2)
        .sort((a,b)=>d(a)-d(b)).slice(0,veg?q===1?10:6:20)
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
        const m=new T.InstancedMesh(far?distantMesh(template.geometry):template.geometry,template.material,20)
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
