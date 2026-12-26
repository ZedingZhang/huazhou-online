import * as T from 'three'
import { TAU } from '../game/math.ts'
import { townLight } from './lighting.ts'
import type { DetailLevel } from './detail.ts'
import { part } from './geometry.ts'
import { texture } from './assets.ts'
import { bodyTriangles, sockets } from './tailor.ts'
import { headCount, headMesh, type HeadMesh } from './headMesh.ts'

const cache=new Map<number,T.BufferGeometry>()
let portraitMaterial:T.MeshStandardMaterial|undefined
let prepared:HeadMesh[]=[]

// Use the time spent fetching and drawing the city to sculpt the eight
// detailed heads. The synchronous path is also used by restricted WebViews.
export function prepareHeads(create:()=>Worker){
  let task:Worker|undefined
  const stop=()=>task?.terminate()
  try{
    task=create()
    task.onmessage=({data}:MessageEvent<HeadMesh[]>)=>{
      prepared=data
      stop()
    }
    task.onerror=task.onmessageerror=stop
  }catch{stop()}
  return stop
}
function sculpt(face:number,far=false){
  const key=face+(far?headCount:0)
  if(cache.has(key))return cache.get(key)!
  const {pos,uv,idx,rgb}=(!far&&prepared[face])||headMesh(face,far)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(pos,3))
  g.setAttribute('uv',new T.BufferAttribute(uv,2))
  g.setAttribute('color',new T.BufferAttribute(rgb,3))
  g.setIndex(new T.BufferAttribute(idx,1));g.computeVertexNormals();g.computeBoundingSphere()
  cache.set(key,g)
  return g
}
const hatMaterial=townLight(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),'actor')
const cropped=new WeakMap<T.BufferGeometry,T.BufferGeometry>()
export function fitHead(body:T.Object3D,id:string,joint:T.Object3D,detail:DetailLevel,face?:number) {
  const data=sockets[id]
  if(!data)return
  const [,base,z,scale,standard]=data
  const style=face??standard
  body.traverse(node=>{
    if(!(node instanceof T.SkinnedMesh))return
    const g=node.geometry as T.BufferGeometry
    if(g.userData.fitted)return
    if(!cropped.has(g)){
      const target=g.clone()
      target.setIndex(bodyTriangles(id,g.getAttribute('position'),g.getIndex()!))
      cropped.set(g,target)
    }
    node.geometry=cropped.get(g)!
  })
  portraitMaterial??=townLight(new T.MeshStandardMaterial({map:texture('faces'),vertexColors:true,roughness:.78}),'actor')
  const head=new T.Mesh(sculpt(style),portraitMaterial)
  detail.add(head,sculpt(style,true))
  head.castShadow=head.receiveShadow=true
  head.position.set(0,(base+(id==='man'?13:id==='chef-woman'?5:15))*.001,z*.001);head.scale.setScalar(scale)
  body.add(head)
  joint.attach(head)
  if(id==='farmer-woman'){
    // The original overalls have a plait draped over the left shoulder.
    // Join it to the hair at the nape instead of leaving a cropped end.
    const braid=part(body,0,0,0,b=>{
      for(let i=0;i<19;i++){
        const f=i/18,x=.064+.057*Math.sin(f*1.78)+.005*(i%2)
        const y=1.454-.148*f+.031*Math.sin(4.4*f)
        const z=-.082+.211*f+.025*Math.sin(3.8*f)
        b.oval(x,y,z,.025,.029,.024,i%2===0?0x3b322c:0x4a3930)
      }
    },hatMaterial)
    body.getObjectByName('Spine02')!.attach(braid)
  }
  if(id==='chef-woman'){
    const collar=part(body,0,1.316,.008,b=>{
      b.loft(0,0,0,[[-.061,.14,.086],[-.034,.098,.081],[.012,.063,.06],[.028,.058,.053],[.025,.022,.029]],0xf5efe6,24)
      b.loft(0,0,0,[[-.009,.088,.075],[.016,.063,.064]],0x902e22,24)
    },hatMaterial)
    body.getObjectByName('Spine02')!.attach(collar)
  }
  if(id==='farmer-woman')part(head,0,.208,-.006,b=>{
    // Woven bamboo field hat with a wrapped rim and concentric bindings.
    b.cyl(0,.01,0,.236,.102,0xb89055,48,.128)
    b.cyl(0,.009,0,.235,.102,0x98713d,48,.124)
    for(let i=0;i<18;i++){
      b.hoop(0,-.041+.00593*i,0,.235-i*.012,.00144,i%3===0?0x83613f:0xd4b37b,0,Math.PI/2)
    }
    b.hoop(0,-.041,0,.236,.0036,0x80603b,0,Math.PI/2)
    for(let i=0;i<26;i++)b.at(0,0,0,i*TAU/26,()=>b.rod([0,.06,.031],[0,-.04,.236],.00144,0xccad70))
  },hatMaterial).rotation.x=-.075
  if(id==='chef-woman')part(head,0,.175,0,b=>{
    b.loft(0,0,0,[[0,.083,.103],[.042,.093,.11],[.083,.078,.095],[.091,.03,.04],[.092,0,0]],0xefebe0,32)
    b.loft(0,0,0,[[0,.085,.105],[.012,.088,.109]],0x832e26,32)
  },hatMaterial)
}
