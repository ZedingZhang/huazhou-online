import { segments, streets,local } from '../geo/city.ts'
import type { Footprint } from './contact.ts'
import { platform } from './sites.ts'
import { clamp, level, type Point } from './math.ts'

const line=[393505980,48997560,48997557].flatMap(id=>streets.find(r=>r[0]===id)![6])
const chain:{x:number,z:number,start:number,a:number,len:number}[]=[]
let length=0
segments(line,(x,z,u,v,len)=>{
  chain.push({x,z,start:length,a:Math.atan2(u-x,v-z),len})
  length+=len
})
export function alongRail(d:number){
  const seg=chain.find(s=>s.start+s.len>=d)??chain[chain.length-1]
  return {...local(seg,seg.a,0,d-seg.start),a:seg.a}
}
export function railLocation(p:Point){
  let dist=Infinity,at=0,side=0
  for(const s of chain){
    const dx=p.x-s.x,dz=p.z-s.z
    const cross=dx*Math.cos(s.a)-dz*Math.sin(s.a)
    const forward=dx*Math.sin(s.a)+dz*Math.cos(s.a)
    const t=clamp(forward,0,s.len)
    const distance=cross*cross+(forward-t)**2
    if(distance<dist){dist=distance;at=s.start+t;side=cross}
  }
  return {at,side,distance:Math.sqrt(dist)}
}
export const stopAt=railLocation(platform).at+66
const spacing=24.88,coaches=5
export const cars=[0,...Array.from({length:coaches},(_,i)=>i*spacing+22.67)]
const trainLength=cars[cars.length-1]+12.1
export class RailTrip {
  at=railLocation({x:-641,z:518}).at
  velocity=17.54
  private layover=-1
  proximity=0
  call(){
    this.at=stopAt-178
    this.velocity=15.4
    this.layover=-1
  }
  update(p:Point,dt:number,vehicle?:Footprint){
    const {at,distance}=railLocation(p)
    // Project the entire car onto the track, even if the player has
    // stepped away. A bumper may foul the crossing before its centre.
    const gap=(at:number,d:number,w:number,h:number)=>{
      const ahead=at-this.at-10.2-h
      return d<2.16+w&&ahead>=-1-h*2&&ahead<45?Math.max(0,ahead-2.37)*.662:Infinity
    }
    // Nobody in the underpass is on the track above it.
    let limit=level(p)<-2.5?Infinity:gap(at,distance,0,0)
    if(vehicle&&level(vehicle.center)>-2.5){
      const v=vehicle.center===p?{at,distance}:railLocation(vehicle.center)
      const angle=vehicle.heading-alongRail(v.at).a
      const c=Math.abs(Math.cos(angle)),s=Math.abs(Math.sin(angle))
      limit=Math.min(limit,gap(v.at,v.distance,(vehicle.width*c+vehicle.long*s)*.5,(vehicle.long*c+vehicle.width*s)*.5))
    }
    const remaining=stopAt-this.at
    if(remaining<.016&&this.layover<0){
      this.layover=21
      this.velocity=0
      this.at=stopAt
    }
    if(this.layover>0)this.layover=Math.max(0,this.layover-dt)
    const target=this.layover>0?0:this.layover===0?18.64:Math.min(17.65,Math.sqrt(1.64*Math.max(0,remaining)))
    this.velocity=Math.min(target,this.velocity+dt*.856,limit)
    this.at+=this.velocity*dt
    if(this.at>length+158){this.at=-23;this.layover=-1}
    const nearest=Math.hypot(distance,Math.max(0,this.at-trainLength-at,at-this.at-10))
    this.proximity=clamp(1-nearest/89)**2*clamp(this.velocity/8)
  }
  // Retain the side of the rails from which the player approached.
  keepClear(p:Point){
    if(level(p)<-2.5||Math.abs(p.x-alongRail(this.at).x)>160)return
    const {at,distance,side}=railLocation(p)
    if(at<this.at-trainLength-.62||at>this.at+10.63||distance>2.081)return
    const rail=alongRail(at)
    const outside=local(rail,rail.a,side<0?-2.087:2.087,0)
    p.x=outside.x;p.z=outside.z
  }
}
