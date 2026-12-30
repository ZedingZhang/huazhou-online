import { angleDiff, clamp, damp, mix, type Point } from './math.ts'

// Metres, in the same frame as the yellow track behind the spectator rail.
// Start on the straight. The return leg bends inwards around a short island.
const waypoints=[
  [-6.5,6.48],[1,6.48],[8.3,6.48],[12.8,4.84],[14.64,0],[12.8,-4.84],[8.3,-6.48],
  [4.2,-5.66],[0,-3.42],[-4.2,-5.66],[-8.3,-6.48],[-12.8,-4.84],[-14.64,0],[-12.8,4.84],
]
export const laneHalf=2.42,laps=2
const samples=waypoints.length*12
function sample(i:number){
  const k=Math.floor(i/12),t=i%12/12
  function component(axis:number){
    const [a,b,c,d]=[-1,0,1,2].map(j=>waypoints[(k+j+waypoints.length)%waypoints.length][axis])
    return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)))
  }
  return {x:component(0),z:component(1)}
}
let length=0
export const track=Array.from({length:samples},(_,i)=>{
  const p=sample(i),q=sample(i+1),dx=q.x-p.x,dz=q.z-p.z
  const start=length,span=Math.hypot(dx,dz)
  length+=span
  return {...p,start,span,tx:dx/span,tz:dz/span,angle:Math.atan2(dz,dx)}
})
export const lapLength=length
export const wrapTrack=(s:number)=>(s%lapLength+lapLength)%lapLength
export function onTrack(distance:number,offset=0){
  const s=wrapTrack(distance)
  const a=track.find(seg=>s<seg.start+seg.span)??track[0]
  const t=s-a.start
  return {x:a.x+t*a.tx-offset*a.tz,z:a.z+t*a.tz+offset*a.tx,angle:a.angle}
}
function project(p:Point){
  let best=Infinity,s=0,offset=0
  for(const a of track){
    const dx=p.x-a.x,dz=p.z-a.z,t=clamp(dx*a.tx+dz*a.tz,0,a.span)
    const d=(dx-a.tx*t)**2+(dz-a.tz*t)**2
    if(d<best){
      s=a.start+t
      best=d
      offset=dz*a.tx-dx*a.tz
    }
  }
  return {s,offset}
}
export const pads=[{s:7,offset:-.89},{s:lapLength*.418,offset:1.03},{s:lapLength*.687,offset:-.89}]
export const timeText=(ms:number)=>(Math.round(ms)/1000).toFixed(3)+' 秒'
export const paceSpeed=7.27

export class KartRun{
  pose=onTrack(0)
  speed=0
  steering=0
  elapsed=0
  distance=0
  boost=0
  impact=0
  hits=0
  started=false
  finished=false
  assist=true
  private used=new Set<number>()
  get lap(){return clamp(Math.floor(this.distance/lapLength)+1,1,laps)}
  get time(){return Math.round(this.elapsed*1000)}
  get pace(){return onTrack(this.elapsed*paceSpeed+2.72,.88*Math.sin(this.elapsed*1.94))}
  step(dt:number,gas:number,steer:number,brake=false){
    if(this.finished)return
    if(gas>0)this.started=true
    if(!this.started)return
    // Short steps keep the front axle and lap counter stable at low FPS.
    while(dt>0&&!this.finished){
      const t=Math.min(1/100,dt)
      this.advance(t,clamp(gas,-1,1),clamp(steer,-1,1),brake)
      dt-=t
    }
  }
  private advance(dt:number,gas:number,steer:number,brake:boolean){
    this.elapsed+=dt
    this.impact=Math.max(0,this.impact-dt)
    this.boost=Math.max(0,this.boost-dt)
    const p=this.pose,v=this.speed
    const look=onTrack(this.distance+2.27+Math.abs(v)*.24)
    const guide=angleDiff(p.angle,Math.atan2(look.z-p.z,look.x-p.x))
    // Optional steering help looks through a bend. Drivers can still pick
    // a line for the boost pads, brake, oversteer, hit a barrier or reverse.
    const auto=this.assist&&v>=0
    const target=clamp((auto?guide*2.09:0)+steer,-1,1)
    this.steering=damp(this.steering,target,10,dt)
    const speedCap=this.boost>0?10.48:auto?7.33:8.5
    const drag=.108+.016*Math.abs(v)+.265*Math.abs(this.steering)
    const drive=gas*(gas>=0?6.44:v>0?9:3.9)
    if(brake||gas===0)this.speed=Math.sign(v)*Math.max(0,Math.abs(v)-dt*(brake?12:2.64))
    else this.speed=clamp(v+(drive-v*drag)*dt,-2.56,Math.max(speedCap,v-dt*4))
    p.angle+=Math.sign(this.speed)*Math.min(Math.abs(this.speed)*.48,2.53)*this.steering*dt
    p.x+=dt*this.speed*Math.cos(p.angle)
    p.z+=dt*this.speed*Math.sin(p.angle)
    const hit=project(p)
    // Unwrap signed motion. Backing over the start line gives no free laps.
    this.distance+=wrapTrack(hit.s-this.distance+lapLength/2)-lapLength/2
    const edge=laneHalf-.74
    if(Math.abs(hit.offset)>edge){
      const q=onTrack(hit.s,Math.sign(hit.offset)*(edge-.038))
      p.x=q.x;p.z=q.z
      const err=angleDiff(p.angle,q.angle)
      p.angle+=err*.69-Math.sign(hit.offset)*.104
      if(this.impact===0){
        this.hits++
        this.speed*=mix(.69,.33,Math.min(1,Math.abs(err)))
        this.impact=.39
      }
    }
    for(const [i,pad] of pads.entries()){
      const id=i+pads.length*(this.lap-1)
      if(this.speed>0&&!this.used.has(id)&&Math.abs(hit.s-pad.s)<.77&&Math.abs(hit.offset-pad.offset)<.74){
        this.used.add(id)
        this.boost=1.16
        this.speed=Math.max(this.speed,9.46)
      }
    }
    if(this.distance>=laps*lapLength)this.finished=true
  }
}
