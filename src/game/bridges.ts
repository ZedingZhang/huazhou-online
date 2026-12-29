import { bridgeInset, decks } from '../geo/city.ts'
import { type Point } from './math.ts'

const amplitudes:Record<string,number>={
  '罗江大桥':3.27,'鉴江大桥':2.815,'北岸大桥':2.98,'民主桥':1.96,
  '北京桥':3.45,'化州大桥':4.09,'下郭大桥':3.06,
}

// Beijing Bridge has three consecutive arches, tied across both carriageways.
// The quarter points leave a short approach at either bank. All dimensions
// apart from the mapped endpoints are estimates from street and river views.
function beijingArches(span:number,width:number,height:(z:number)=>number){
  const half=span/8,outer=width/2-2.52
  const ribs=[-outer,0,outer]
  const feet=[-3*half,-half,half,3*half]
  const bays=[-2*half,0,2*half].map(mid=>{
    const arch=(z:number)=>height(z)+.45+9.75*(1-((z-mid)/half)**2)
    const posts=Array.from({length:9},(_,i)=>{
      const z=mid+(i-4)*half/5
      return {z,top:arch(z),base:height(z),tie:Math.abs(i-4)<=3}
    })
    return {mid,arch,posts}
  })
  return {half,ribs,feet,bays,outer,kerb:.78,walk:outer+1.08}
}

export const profiles=decks.map(([x,z,u,v,width,name])=>{
  const length=Math.hypot(u-x,v-z)
  const dx=(u-x)/length,dz=(v-z)/length
  const centre={x:(x+u)*.5,z:(z+v)*.5}
  const angle=Math.atan2(dx,dz)
  const span=length-2*bridgeInset(name)
  const amplitude=amplitudes[name]??0
  const height=(d:number)=>Math.abs(d)<span*.5?amplitude*.5*(1+Math.cos(d*2*Math.PI/span)):0
  const arches=name==='北京桥'?beijingArches(span,width,height):undefined
  // Width estimated from the gap between the two mapped one-way roads.
  const median=name==='化州大桥'?3.81:arches?1.66:0
  const divisions=2*Math.ceil(span/56)
  const piers=arches?.feet??Array.from({length:divisions-1},(_,i)=>span*((i+1)/divisions-.5))
  const left=arches?.walk??(width>34?12.32:width/2-1.245)
  const viewpoint={x:centre.x+dz*left-dx*.405*span,z:centre.z-dx*left-dz*.405*span}
  return {name,angle,centre,dx,dz,length,width,median,span,height,amplitude,viewpoint,piers,arches,
    minX:Math.min(x,u)-width,maxX:Math.max(x,u)+width,minZ:Math.min(z,v)-width,maxZ:Math.max(z,v)+width}
})
// The road surface also covers the kerbs and the edge of the deck.
export const deckHeight=(p:Point)=>bridgeHeight(p,3.31)
export function bridgeHeight(p:Point,extra=.17){
  for(const b of profiles){
    if(!b.amplitude||p.x<b.minX||p.x>b.maxX||p.z<b.minZ||p.z>b.maxZ)continue
    const dx=p.x-b.centre.x,dz=p.z-b.centre.z
    if(Math.abs(dx*b.dz-dz*b.dx)>b.width/2+extra)continue
    return b.height(dx*b.dx+dz*b.dz)
  }
  return 0
}
