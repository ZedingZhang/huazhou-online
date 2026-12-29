import { bridgeInset, decks } from '../geo/city.ts'
import { type Point } from './math.ts'

const amplitudes:Record<string,number>={
  '罗江大桥':3.27,'鉴江大桥':2.815,'北岸大桥':2.98,'民主桥':1.96,
  '北京桥':3.45,'化州大桥':4.09,'下郭大桥':3.06,
}
export const profiles=decks.map(([x,z,u,v,width,name])=>{
  const length=Math.hypot(u-x,v-z)
  const dx=(u-x)/length,dz=(v-z)/length
  const centre={x:(x+u)*.5,z:(z+v)*.5}
  const angle=Math.atan2(dx,dz)
  const span=length-2*bridgeInset(name)
  // Width estimated from the gap between the two mapped one-way roads.
  const median=name==='化州大桥'?3.81:0
  const amplitude=amplitudes[name]??0
  const divisions=2*Math.ceil(span/56)
  const piers=Array.from({length:divisions-1},(_,i)=>span*((i+1)/divisions-.5))
  const height=(d:number)=>Math.abs(d)<span*.5?amplitude*.5*(1+Math.cos(d*2*Math.PI/span)):0
  const left=width>34?12.32:width/2-1.245
  const viewpoint={x:centre.x+dz*left-dx*.405*span,z:centre.z-dx*left-dz*.405*span}
  return {name,angle,centre,dx,dz,length,width,median,span,height,amplitude,viewpoint,piers,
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
