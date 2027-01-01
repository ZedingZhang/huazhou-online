import type { Progress } from './progress.ts'
import { rectangle } from '../geo/city.ts'
import { clamp, type Point } from './math.ts'
import { inMaohe, mhLift, mhPoint, mhPosition } from './maohe.ts'
import { garageLevel } from './wanda.ts'

// The cinema lists customer parking on B1. The access road, bay numbers
// and lift lobby below are a playable reconstruction, in podium coordinates.
export const mhRamp={x:3,z:-38.5,w:10.4,length:36,roof:24,floor:0}
export const mhToe=mhRamp.x+mhRamp.length
export const mhEntryLane=mhRamp.z+2.5,mhExitLane=mhRamp.z-2.5
export const mhEntrance=mhPosition(-2.1,mhEntryLane)
export const mhCut=rectangle(mhPosition((mhRamp.x+mhRamp.roof)/2,mhRamp.z),mhRamp.roof-mhRamp.x+.04,mhRamp.w,0)
export const inMhGarage=(p:Point)=>(p.y??0)<-.005&&inMaohe(p)
export const atMhGate=(x:number,z:number)=>x>=0&&x<mhRamp.roof&&Math.abs(z-mhRamp.z)<=mhRamp.w/2+.01
export function onMhRamp(p:Point){
  const {x,z}=mhPoint(p),y=p.y??0
  return y<=0&&(y<0||x<mhRamp.roof)&&x>=mhRamp.x-.01&&x<=mhToe+.01&&Math.abs(z-mhRamp.z)<=mhRamp.w/2+.01
}
export const mhGrade=(x:number)=>-garageLevel*clamp((x-mhRamp.x)/mhRamp.length)
export const mhShaft={x:mhLift,z:-29.37,w:6,d:4.74}
export const mhWalkway=36
export const mhBollards=[
  ...[39.5,41.16,42.84,44.5].map(x=>({x,z:-22.1})),
  ...[38.82,45.18].flatMap(x=>[-23.55,-25.21,-26.82].map(z=>({x,z}))),
]
export const mhPillars=[10.5,22.5,31.5,46.5,58.5,70.5,82.5,97.5,109.5,121.5].flatMap(x=>
  [-27.3,-8.45].map(z=>({x,z})))
export const mhZone=(x:number)=>x<47?'A':x<90?'B':'C'
const bayCount={A:0,B:0,C:0}
export const mhSpaces=[-30,-24.6,-11.48].flatMap((z,row)=>{
  const spaces=[]
  // Keep cross aisles in front of the lobby, at the ramp landing, at
  // the B/C boundary and at both ends. No stalls face the ramp wall.
  for(let x=12;x<=120;x+=3){
    if((!row&&x<60)||x>30&&x<60||x>81&&x<99)continue
    const zone=mhZone(x),id=++bayCount[zone],access=z===-11.48&&x===30
    spaces.push({x,z,zone,code:zone+String(id).padStart(2,'0'),dir:row===1?1:-1,
      parked:!access&&(id*7+row*3+x)%13<5,access} as const)
  }
  return spaces
})
export function mhBayAt(p:Point){
  if(!inMhGarage(p)||onMhRamp(p))return
  const {x,z}=mhPoint(p)
  return mhSpaces.find(q=>Math.abs(q.x-x)<1.5&&Math.abs(q.z-z)<2.7)
}

// The 3F cinema advertises four hours on B1. Validate once on admission
// so refunding an unused ticket, or resuming a film, cannot renew a pass.
export const mhParked=(s:Progress)=>s.parked?.kind==='car'&&inMhGarage(s.parked.center)?s.parked:undefined
const garageTime=(s:Progress)=>s.day*1440+s.minutes
export const parkingMinutes=240
export function validateCinemaParking(s:Progress){
  const ticket=s.outing.ticket
  if(ticket?.venue!=='zhongyu'||ticket.started||!mhParked(s))return false
  s.outing.parkingUntil=garageTime(s)+parkingMinutes
  return true
}
export function passLeft(s:Progress,until=s.outing.parkingUntil){
  if(!until||!Number.isFinite(until))return 0
  const value=until-garageTime(s)
  return value>0&&value<=parkingMinutes?Math.ceil(value):0
}
// Only a westbound departure through the barrier consumes a pass. The
// car may back out, so use its signed speed as well as its heading.
export function redeemCinemaParking(s:Progress,velocity:number){
  if(!s.outing.parkingUntil||s.transport!=='car'||Math.sin(s.heading)*velocity>=-.001)return false
  const {x,z}=mhPoint(s.position)
  if(x< -2||x>1.66||Math.abs(z-mhRamp.z)>mhRamp.w/2)return false
  const valid=passLeft(s)>0
  delete s.outing.parkingUntil
  return valid
}
