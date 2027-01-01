import { inside, rectangle } from '../geo/city.ts'
import { clamp, distance, type Point } from './math.ts'
import { inMaohe, mhBanks, mhDoor, mhGlass, mhGlassDoor, mhLift, mhPoint, mhPosition } from './maohe.ts'
import { inMhGarage, mhGrade, mhRamp, onMhRamp } from './mhGarage.ts'
import { aisle, atria, galleryEscalators, galleryLevel, garageLevel, garage, mallPoint, plazaLine, plazaPoint, wanda } from './wanda.ts'

// Floor zero is the pedestrian street. Local coordinates are shared by the
// structure, circulation, parking lines, interaction targets and colliders.
export const layers=[-2,-1,0,1,2,3]
export const deck=garageLevel
export const heightOf=(floor:number)=>floor*(floor<0?deck:galleryLevel)
export const floorName=(floor:number)=>floor<0?'B'+(-floor):(floor+1)+'F'
export const departments=['地下停车场','超市 · 充电车位','时装 · 珠宝美妆','鞋服 · 海底捞','亲子 · 游乐','餐饮 · 影城']
export const mallPosition=(x:number,z:number,floor=0):Point=>({...plazaPoint(x,z),y:heightOf(floor)})
export const mallYaw=(heading:number)=>Math.PI-wanda.a-heading
export const nearMall=(p:Point)=>Math.abs(p.x-wanda.x)<182&&Math.abs(p.z-wanda.z)<149
export const inBasement=(p:Point)=>(p.y??0)<-.005&&(nearMall(p)||inMaohe(p))
export const floorIndex=(p:Point)=>nearMall(p)?clamp(Math.round((p.y??0)/((p.y??0)<0?deck:galleryLevel)),-2,3):
  inMaohe(p)?(p.y??0)<-.005?-1:clamp(Math.round((p.y??0)/galleryLevel),0,2):0
const publicSpace=plazaLine(aisle)
export const inGallery=(p:Point)=>nearMall(p)&&inside(p.x,p.z,publicSpace)
export const liftBanks=[-49,64]
export const liftDoor=(x:number,floor:number)=>mallPosition(x,6.03,floor)

export function rect(x:number,z:number,w:number,d:number){
  return [{x:x-w/2,z:z-d/2},{x:x+w/2,z:z-d/2},{x:x+w/2,z:z+d/2},{x:x-w/2,z:z+d/2}]
}
// Two flat balconies on each side of the openings support the comb plates.
// Keep the unbroken part of the balustrade and the stairwell separate.
export const balconyRadius=3.62
export const balconies=atria.map(({x,rx,rz})=>{
  const half=9.2,arc=Math.PI-Math.asin(half/rx)
  const ring=Array.from({length:41},(_,i)=>{
    const a=arc*(i/20-1)
    return {x:x+rx*Math.sin(a),z:rz*Math.cos(a)}
  })
  if(x){
    // The round overlooks project into the two end courts. Sample the
    // scallop in the actual hole so a visitor can stand over its light ring.
    const k=ring.findIndex(p=>p.z>0&&p.x>x-balconyRadius)
    const stop=ring.findIndex(p=>p.z>0&&p.x>x+balconyRadius)
    ring.splice(k,stop-k,...Array.from({length:17},(_,j)=>{
      const a=(j/16-.5)*Math.PI
      return {x:x+balconyRadius*Math.sin(a),z:rz-balconyRadius*Math.cos(a)}
    }))
  }
  ring.push({x:x+half,z:-3.32},{x:x-half,z:-3.32})
  return ring
})
export const flightRun=10.88,laneOffset=.79,wellWidth=3.36
export const basementBank={x:47,z:-3.81}
export const banks=[
  ...galleryEscalators.map(p=>({...p,from:0,to:3})),
  {...basementBank,from:-2,to:0},
]
export const stairHole=({x,z}:Point)=>rect(x,z,flightRun,wellWidth)
type Bank=Point & {maohe?:boolean}
export const flightYaw=(bank:Bank,heading:number)=>bank.maohe?Math.PI-heading:mallYaw(heading)
export const flightPosition=(bank:Bank,x:number,z:number,floor=0)=>
  bank.maohe?mhPosition(x,z,floor):mallPosition(x,z,floor)
export const landing=(p:Bank,dir:number,floor:number)=>flightPosition(p,p.x-7.18*dir,p.z-laneOffset*dir,floor)
export const rideTime=5.6
export type Flight={bank:Bank,from:number,dir:number}
export function availableFlight(p:Point):Flight|undefined{
  const group=nearMall(p)?banks:inMaohe(p)?mhBanks:undefined
  if(!group)return
  const from=floorIndex(p)
  if(Math.abs(heightOf(from)-(p.y??0))>.06)return
  for(const bank of group){
    if(from<bank.from||from>bank.to)continue
    for(const dir of [1,-1]){
      if(from+dir<bank.from||from+dir>bank.to)continue
      if(distance(p,landing(bank,dir,from))<2.13)return {bank,from,dir}
    }
  }
}
export function availableLift(p:Point){
  if(inMaohe(p)){
    const f=floorIndex(p)
    if(distance(p,mhDoor(f))<2.55)return mhLift
    if(f>=0&&distance(p,mhGlassDoor(f))<2.34)return mhGlass.x
  }
  if(!nearMall(p))return
  return liftBanks.find(x=>distance(p,liftDoor(x,floorIndex(p)))<2.58&&mallPoint(p).z<8.32)
}

// A continuous, two-way ramp from the northwest entrance to B1, a flat
// section for parking, then a second slope down to B2. The second ramp
// occupies the same footprint on both decks, not the space on 1F.
export const ramps=[{x:132,floor:0},{x:48,floor:-1}]
export const rampLength=36,rampWidth=12,entryLane=garage.z-2.81,exitLane=garage.z+2.81
export const carEntrance=mallPosition(147,entryLane)
export const entryCut=rectangle(plazaPoint(120,garage.z),24.06,rampWidth,wanda.a)
export const wellCut=plazaLine(stairHole(basementBank))
export function rampAt(p:Point){
  if(inMaohe(p)&&onMhRamp(p))return mhRamp
  if(!nearMall(p))return
  const {x,z}=mallPoint(p),y=p.y??0
  if(Math.abs(z-garage.z)>rampWidth/2+.01)return
  return ramps.find(r=>x<=r.x+.01&&x>=r.x-rampLength-.01&&
    (r.floor===0?(y<0||x>=115)&&y<=0&&y>=-deck-.1:y< -deck+.1))
}
export function mallSurface(p:Point){
  const y=p.y??0
  if(inMaohe(p)){
    if(y>0)return y
    if(onMhRamp(p))return mhGrade(mhPoint(p).x)
    return y< -deck/2?-deck:0
  }
  if(!nearMall(p))return 0
  if(y>0)return y
  const {x,z}=mallPoint(p)
  if(y<0&&Math.abs(x-basementBank.x)<flightRun/2+.03&&Math.abs(z-basementBank.z)<wellWidth/2)return y
  if(Math.abs(z-garage.z)<=rampWidth/2+.01){
    for(const r of ramps)if(x<=r.x&&x>=r.x-rampLength&&
      (r.floor===0?y>=-deck-.1:y< -deck+.1)){
      // Do not pull the ground-floor shops above the tunnel onto its road.
      if(!r.floor&&x<115&&!y)break
      return heightOf(r.floor)-deck*(r.x-x)/rampLength
    }
  }
  return y< -deck*1.5?-2*deck:y< -deck/2?-deck:0
}
export function restoreMallPosition(p:Point){
  if(!p.y)return
  const mh=inMaohe(p)
  if(!mh&&!nearMall(p))return
  const {x,z}=mh?mhPoint(p):mallPoint(p),floor=floorIndex(p)
  // Saving mid-ride must never put a returning player in the open well.
  for(const b of mh?mhBanks:banks)if(floor>=b.from&&floor<=b.to&&Math.abs(z-b.z)<wellWidth/2+.35&&Math.abs(x-b.x)<flightRun/2+.38){
    Object.assign(p,landing(b,x<b.x?1:-1,floor))
    return
  }
  if(mh)p.y=onMhRamp(p)?mallSurface(p):heightOf(floor)
  else if(p.y>0)p.y=inGallery(p)?heightOf(floor):0
  else if(Math.abs(x)>126||z< -40||z>38)p.y=rampAt(p)?mallSurface(p):0
}

// The chase boom can be several metres back from an axle on the slope.
// Sample its own station, not the car's, to stay below the overhead boards.
export function garageCameraLimit(camera:Point,actor:Point){
  if(inMhGarage(actor)||inMaohe(actor)&&onMhRamp(actor)){
    const {x,z}=mhPoint(camera)
    const road=Math.abs(z-mhRamp.z)<mhRamp.w/2+.45
    const station=road?mhGrade(x):-deck
    return Math.abs(station-(actor.y??0))>2.4?(actor.y??0)+3.22:station+(road?2.55:2.98)
  }
  // The car can already be on the street while the chase camera is
  // still under the sloping ceiling. Ease it up once it clears the sign.
  if(!actor.y){
    const car=mhPoint(actor)
    if(car.x> -16&&car.x<=mhRamp.x&&Math.abs(car.z-mhRamp.z)<mhRamp.w/2+2){
      const eye=mhPoint(camera)
      if(eye.x> -5&&eye.x<mhRamp.roof&&Math.abs(eye.z-mhRamp.z)<mhRamp.w/2+.45)
        return mhGrade(eye.x)+2.55+.78*Math.max(0,-.9-eye.x)
    }
  }
  if(!nearMall(actor))return Infinity
  const {x,z}=mallPoint(camera)
  const y=actor.y??0
  if(y>0||(!y&&(x<114||x>134||Math.abs(z-garage.z)>6.4)))return Infinity
  const station=mallSurface({x:camera.x,z:camera.z,y})
  if(Math.abs(station-y)>2.32)return y+3.35
  return station+(x>105&&Math.abs(z-garage.z)<6.37?2.57:2.956)
}

// The shopper pool follows these gallery loops, staying on the promenade
// side of each storefront and never crossing an escalator or traffic lane.
export const shopperRoutes=[-1,1].map(s=>plazaLine([
  {x:-109.43,z:0},{x:-108.7,z:s*7.2},{x:-103.6,z:s*11.5},{x:-97,z:s*13.4},{x:-85,z:s*13.4},
  {x:-76,z:s*6.7},{x:-70,z:s*1.9},{x:-28,z:s*1.9},{x:-21,z:s*6},
  {x:-14,z:s*12.8},{x:-9,z:s*14.35},{x:9,z:s*14.35},{x:14,z:s*12.8},
  {x:21,z:s*6},{x:27,z:s*1.91},{x:31,z:s-1.26},{x:56,z:s-1.26},
  {x:70,z:s*1.9},{x:76,z:s*6.7},{x:85,z:s*13.4},{x:97,z:s*13.4},
  {x:103.6,z:s*11.5},{x:108.7,z:s*7.2},{x:109.43,z:0},
]))
export const groceryRoute=plazaLine([{x:-93,z:13},{x:-25,z:13},{x:-25,z:31},{x:-93,z:31}])
