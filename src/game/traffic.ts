import { AreaIndex, local, segments, streets } from '../geo/city.ts'
import { jinshaStop } from './jinsha.ts'
import { crossingOn, signalPhase, waitingBox } from './jucheng.ts'
import { angleDiff, clamp, distance, type Point } from './math.ts'
import type { Footprint } from './contact.ts'
import { laneLayout } from './lanes.ts'
import { throughTunnel, tunnelFloor } from './underpass.ts'

type Junction=Point&{out:Lane[],incoming:Lane[],signal?:number}
type Lane={start:Junction,end:Junction,id:number,a:number,r:number,rank:number,len:number,one:boolean,centres:number[],signalAt?:number,signalPhase?:number,waitingBox?:boolean}
type Entry=Point&{lane:Lane,at:number}
type Merge=Point&{yaw:number,metres:number,length:number}
export type Drive={prev?:Lane,lane:Lane,next?:Lane,at:number,bike:boolean,slot:number,merge?:Merge}
export type RoadPose=Point&{a:number}
const points=new AreaIndex<Junction>(8)
const entries=new AreaIndex<Entry>(42)
const nodes:Junction[]=[]
const ring=1396734522
function node(x:number,z:number){
  // Source lines at the east arm of the Gulou roundabout miss the ring by
  // just under one metre. Snapping here leaves all map geometry untouched.
  let p=points.within(x,z,1.13).find(n=>Math.hypot(n.x-x,n.z-z)<1.13)
  if(!p){
    p={x,z,out:[],incoming:[]}
    nodes.push(p)
    points.add(p,x,z)
  }
  return p
}
for(const road of streets){
  const [id,,rank,,one,,line]=road
  if(rank!==2&&rank!==3)continue
  const {radius:r,centres}=laneLayout(road)
  function connect(start:Junction,end:Junction){
    if(start===end)return
    const len=distance(start,end)
    const a=Math.atan2(end.x-start.x,end.z-start.z)
    const lane:Lane={start,end,id,a,r,one:!!one,rank,len,centres}
    const crossing=one&&crossingOn(id,start,(end.x-start.x)/len,(end.z-start.z)/len,len)
    if(crossing){
      lane.signalAt=crossing.from
      lane.waitingBox=crossing.arm.bikeBox
    }else if(!one&&rank===3){
      const stop=jinshaStop(id,start,a,len)
      if(stop){lane.signalAt=stop.at;lane.signalPhase=stop.phase}
    }
    start.out.push(lane);end.incoming.push(lane)
    const n=Math.max(1,Math.floor(len/10.6))
    for(let i=0;i<n;i++){
      const at=len*(i+.5)/n,p=local(start,a,0,at)
      entries.add({...p,lane,at},p.x,p.z)
    }
  }
  segments(line,(x,z,u,v)=>{
    const s=node(x,z),e=node(u,v)
    connect(s,e)
    if(!one)connect(e,s)
  })
}
export const crossroads=nodes.filter(n=>{
  if(n.out.length<3||n.incoming.length<3||!n.incoming.some(s=>s.rank===3))return false
  if(n.incoming.some(l=>l.len<15||l.id===ring||l.one))return false
  n.signal=(13.2+Math.abs(n.x*.132+n.z*.063))%30
  return true
})
export function signalColor(t:number,phase:number,a:number){
  const time=(t+phase+(Math.abs(Math.sin(a))>.707?15:0))%30
  return time>14.24?'red':time>11.76?'amber':'green'
}
// A driver keeps to one side of the road. The slot is a fraction from the
// innermost lane to the kerb, so it carries over as the lane count changes.
const laneIndex=(l:Lane,slot:number)=>Math.min(l.centres.length-1,Math.floor(slot*l.centres.length))
function turn(lane:Lane,rnd:()=>number,{bike,slot}:Pick<Drive,'bike'|'slot'>){
  const out=lane.end.out
  if(!out.length)return
  if(out.length===1)return out[0]
  let choices=out.filter(next=>next.end!==lane.start)
  if(!choices.length)return out[0]
  const last=lane.centres.length-1
  if(!bike&&last>0&&lane.id!==ring){
    // Turn left only from the inner lane and right only from the kerb lane.
    // A road that offers nothing else still has to be followed.
    const index=laneIndex(lane,slot)
    const allowed=choices.filter(next=>{
      const angle=angleDiff(lane.a,next.a)
      return !(angle>.64&&index>0||angle<-.64&&index<last)
    })
    if(allowed.length)choices=allowed
  }
  if(lane.id===ring&&rnd()<.64)return choices.find(n=>n.id!==ring)??choices[0]
  let best=choices[0],score=-Infinity
  for(const next of choices){
    const angle=Math.abs(angleDiff(lane.a,next.a))
    const k=rnd()*1.78+(next.id===lane.id?.32:0)-angle*.591
    if(k>score){score=k;best=next}
  }
  return best
}
export function startsAround(p:Point,initial:boolean){
  const entriesNear=entries.within(p.x,p.z,132)
  return entriesNear.filter(e=>{
    const d=distance(e,p)
    if(d>129||d<(initial?13.5:69))return false
    if(!initial&&(p.x-e.x)*Math.sin(e.lane.a)+(p.z-e.z)*Math.cos(e.lane.a)<d*.32)return false
    return true
  }).sort((a,b)=>distance(a,p)-distance(b,p))
}
export function startDrive(entry:Entry,bike:boolean,rnd:()=>number):Drive{
  const {lane,at}=entry
  const prev=lane.start.incoming.find(e=>e.id===lane.id&&e.start!==lane.end)
  const slot=bike?.99:rnd()
  return {lane,prev,at,bike,slot,next:turn(lane,rnd,{bike,slot})}
}
function straight(l:Lane,d:number,{bike,slot}:Drive){
  // Positive local X points to the driver's left in this south-positive grid.
  return local(l.start,l.a,bike?1.1-l.r:-l.centres[laneIndex(l,slot)],d)
}
function ramp(l:Lane){return Math.min(l.len*.45,l.rank===3?9.55:6.32,l.r*1.34)}
function corner(a:Lane,b:Lane,d:number,drive:Drive):RoadPose{
  const span=ramp(a)+ramp(b),t=clamp((d+ramp(a))/span),s=1-t
  const p=straight(a,a.len-ramp(a),drive),q=straight(b,ramp(b),drive)
  const radius=a.start===b.end?Math.max(2.36,a.r*.686):distance(p,q)*.384
  const x1=p.x+Math.sin(a.a)*radius,z1=p.z+Math.cos(a.a)*radius
  const x2=q.x-Math.sin(b.a)*radius,z2=q.z-Math.cos(b.a)*radius
  const x=s*s*s*p.x+3*s*s*t*x1+3*s*t*t*x2+t*t*t*q.x
  const z=s*s*s*p.z+3*s*s*t*z1+3*s*t*t*z2+t*t*t*q.z
  const dx=s*s*(x1-p.x)+2*s*t*(x2-x1)+t*t*(q.x-x2)
  const dz=s*s*(z1-p.z)+2*s*t*(z2-z1)+t*t*(q.z-z2)
  return {x,z,a:Math.atan2(dx,dz)}
}
function lanePose(d:Drive):RoadPose{
  const {lane,prev,next,at}=d
  if(prev&&at<ramp(lane))return corner(prev,lane,at,d)
  if(next&&at>lane.len-ramp(lane))return corner(lane,next,at-lane.len,d)
  return {...straight(lane,at,d),a:lane.a}
}

// Reacquire the lane near the end of a minor skid. Preserve position and
// yaw exactly on handoff. Fade the offset with distance driven, not time,
// so waiting at a light cannot pull a stationary car sideways.
export function rejoin(d:Drive,car:Footprint){
  const next={...d,merge:undefined}
  for(let i=0;i<3;i++){
    const p=lanePose(next)
    const shift=(car.center.x-p.x)*Math.sin(p.a)+(car.center.z-p.z)*Math.cos(p.a)
    next.at=clamp(next.at+shift,0,d.lane.len-.01)
  }
  const p=lanePose(next),yaw=angleDiff(p.a,car.heading)
  const offset=distance(car.center,p)
  if(offset>1.72||Math.abs(yaw)>.6)return false
  d.at=next.at
  d.merge={x:car.center.x-p.x,z:car.center.z-p.z,yaw,metres:0,length:Math.max(5,offset*6,car.long)}
  return true
}
export function pose(d:Drive):RoadPose{
  const p=lanePose(d),m=d.merge
  if(throughTunnel(d.lane.id))p.y=tunnelFloor(p)
  if(!m)return p
  const t=m.metres/m.length,f=1-t*t*(3-2*t)
  const lateral=m.x*Math.cos(p.a)-m.z*Math.sin(p.a)
  p.a+=m.yaw*f-Math.atan(6*t*(1-t)*lateral/m.length)
  p.x+=f*m.x;p.z+=f*m.z
  return p
}
export function advance(d:Drive,meters:number,rnd:()=>number){
  // An outside lane covers more ground on a bend than its center line.
  // Limit the step in arc length on tight turns and short slip roads.
  const {lane,at,next,prev}=d
  if(meters>0&&(next&&at+meters>=lane.len-ramp(lane)||prev&&at<ramp(lane))){
    const from=pose(d)
    const to=at+meters>lane.len&&next
      ?corner(lane,next,at+meters-lane.len,d)
      :pose({...d,at:at+meters})
    const ratio=distance(from,to)/meters
    if(ratio>1.04)meters/=ratio
  }
  d.at+=meters
  if(d.merge){
    const metres=d.merge.metres+meters
    // The traffic solver may roll this step back to yield at a crossing.
    d.merge=metres>=d.merge.length?undefined:{...d.merge,metres}
  }
  while(d.at>=d.lane.len){
    if(!d.next)return false
    d.at-=d.lane.len
    d.prev=d.lane;d.lane=d.next;d.next=turn(d.lane,rnd,d)
  }
  return true
}
export function safeSpeed(d:Drive,t:number,target:number,length:number) {
  const {lane,next}=d,remain=lane.len-d.at
  // One of the embankment approaches starts only 7 m before the line.
  // A long bus must anticipate that signal on the preceding segment.
  const ahead=next?.signalAt!==undefined&&remain<23
  const approach=ahead?next:lane
  const light=approach.signalAt===undefined?lane.end.signal:approach.signalPhase??signalPhase
  if(light!==undefined){
    const line=approach.signalAt??lane.len-9
    const stop=line+(ahead?remain:-d.at)-length*.5-(approach.waitingBox&&!d.bike?waitingBox:0)
    if(stop>-.12&&stop<23&&signalColor(t,light,approach.signalPhase===undefined?approach.a:0)!=='green')return Math.min(target,Math.max(0,stop)*1.47)
  }
  if(lane.id===ring)return Math.min(target,5.32)
  if(next&&remain<13){
    const turn=Math.abs(angleDiff(lane.a,next.a))
    if(turn>.64)return Math.min(target,(turn>2.5?2.65:4.66)+Math.max(0,remain-6)*.73)
  }
  return target
}
