import { extent, inside, local, streets } from '../geo/city.ts'
import { profiles } from './bridges.ts'
import type { Point } from './math.ts'

const bridge=profiles.find(b=>b.name==='化州大桥')!
// East abutment. In the source data both roads have two one-way ways
// and the four crossings fall inside segments, not at shared nodes.
export const bridgeHead={...local(bridge.centre,bridge.angle,0,130.55),a:bridge.angle}
export const signalPhase=7.62
export const arms=[983668224,924359071,236360323,1294945858].map((id,i)=>{
  const eastWest=i%2===0,a=bridgeHead.a+i*Math.PI/2
  const stop=eastWest?14.05:21.21,reach=eastWest?11.37:16.821
  const width=eastWest?15.34:8.381
  const mast=local(bridgeHead,a,-width,reach)
  const heads=eastWest?[-4.4,-8.15,-11.91]:[-2.43,-5.84]
  return {id,a,mast,reach,width,stop,heads,bikeBox:i===0}
})
export type SignalArm=typeof arms[number]

export function crossingOn(id:number,p:Point,dx:number,dz:number,length:number){
  const arm=arms.find(a=>a.id===id)
  if(!arm)return
  const along=(bridgeHead.x-p.x)*dx+(bridgeHead.z-p.z)*dz
  if(along<0||along>length)return
  return {arm,from:along-arm.stop,to:along+arm.stop}
}

// Join just the matching samples before the two ways split at the roundabout.
// Retain both original paths for navigation, lane following and map export.
const east=streets.find(s=>s[0]===1288573770)![6]
const west=streets.find(s=>s[0]===1288573771)![6]
const count=10
export const pairedWay=(id:number,j:number)=>
  id===1288573770&&j<(count-1)*2||id===1288573771&&j>=west.length-count*2
const tip=(side:number)=>{
  const p=local(bridge.centre,bridge.angle,side*7.81,bridge.span*.5)
  return [p.x,p.z]
}
export const centralStrip=[...tip(-1),...east.slice(0,count*2),...west.slice(-count*2),...tip(1)]
export const avenueAxis=Array.from({length:count},(_,i)=>{
  const k=west.length-i*2-2
  return [(east[i*2]+west[k])*.5,(east[i*2+1]+west[k+1])*.5]
}).flat()
const bounds=extent(centralStrip)
export const onAvenue=(p:Point)=>p.x>bounds.x1&&p.x<bounds.x2&&p.z>bounds.z1&&p.z<bounds.z2&&
  inside(p.x,p.z,centralStrip)
