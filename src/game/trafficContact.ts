import { clearance, crossingLimit, crowdsLimbs, isPedestrian, type Contact, type Footprint } from './contact.ts'
import { angleDiff, apart, clamp, distance } from './math.ts'

// A driver can plan to stop for a pedestrian or follow a slower rider.
// A late arrival in the lane cannot remove more speed than the tyres allow.
export function yieldToPlayer(car:Footprint,actor:Footprint,speed:number,dt:number,wet:number,current=car.motion?.speed??speed){
  const decel=7.65-2.08*wet
  let limit=Infinity
  if(apart(car.center,actor.center))return speed
  if(isPedestrian(actor))limit=crossingLimit(car,current,actor,wet)
  else{
    const x=actor.center.x-car.center.x,z=actor.center.z-car.center.z
    const s=Math.sin(car.heading),c=Math.cos(car.heading)
    const along=x*s+z*c,across=x*c-z*s
    const a=actor.heading-car.heading,u=Math.abs(Math.cos(a)),v=Math.abs(Math.sin(a))
    const width=(actor.width*u+actor.long*v+car.width)*.5+.19
    const gap=along-(car.long+actor.long*u+actor.width*v)*.5
    const velocity=actor.motion?.speed??0
    const lead=velocity*Math.cos(a)
    const horizon=clamp(gap/Math.max(2,current-lead),0,1.1)
    const projected=across+velocity*Math.sin(a)*horizon
    if(along>0&&along<26&&(Math.abs(across)<width||Math.abs(projected)<width||across*projected<0)){
      const room=Math.max(0,gap-1.14-.52*wet)
      limit=Math.min(Math.sqrt(2*decel*.8*room+Math.max(0,lead)**2),room*1.25+Math.max(0,lead)*.74)
    }
  }
  return Math.min(speed,Math.max(0,current-decel*dt,limit))
}

// Sweep the turning bumper up to first contact. A corner can cross the
// entire shoulder of a pedestrian in one low-fps frame. Use the contact
// arm and the actual turn rate, including a bus's long overhang.
export function strikePlayer(car:Footprint,candidate:Footprint,actor:Footprint,dt:number,wet:number,previous=car.motion?.speed??0){
  const traffic=car.motion,m=traffic?.motor
  if(!traffic||!m||m.detached||dt<=0)return false
  const start=car.center,end=candidate.center
  const turn=angleDiff(car.heading,candidate.heading)
  const sweep=distance(start,end)+Math.abs(turn)*Math.hypot(car.width,car.long)*.5
  const limbs=car.long>2.1&&isPedestrian(actor)&&actor.reaction?.ragdoll
  if(!sweep||clearance(car,actor)>sweep+(limbs?1.6:0))return false
  const pose={center:{...end},heading:0,width:car.width,long:car.long,height:car.height}
  const at=(u:number,hit?:Contact)=>{
    pose.center.x=start.x+(end.x-start.x)*u
    pose.center.z=start.z+(end.z-start.z)*u
    pose.heading=car.heading+turn*u
    if(limbs&&crowdsLimbs(actor,car,pose,hit))return -Infinity
    return clearance(pose,actor,hit)
  }
  // A hand is much thinner than the walking footprint. Check it along
  // the sweep even if the turning corner clears it again by frame end.
  const count=Math.ceil(sweep/(limbs?.095:.18))
  const tolerance=Math.min(0,at(0))-.000001
  let hi=0
  for(let i=1;i<=count;i++)if(at(i/count)<tolerance){hi=i/count;break}
  if(!hi)return false
  let lo=hi-1/count
  while((hi-lo)*sweep>.0002){
    const u=(hi+lo)*.5
    if(at(u)<tolerance)hi=u
    else lo=u
  }
  const hit:Contact={nx:0,nz:0,arm:0}
  at(hi,hit)
  // Walking into the side of an almost stationary car is not a strike.
  const incoming=-((end.x-start.x)*hit.nx+(end.z-start.z)*hit.nz+turn*hit.arm)/dt
  if(incoming<.27)return false
  at(lo)
  // Braking is integrated with the mean speed over this frame. Recover
  // the velocity at contact from the distance travelled before impact.
  const speed=Math.sqrt(previous**2*(1-lo)+traffic.speed**2*lo)
  // Lane polylines can change tangent in one frame. Keep the swept
  // corner, but bound its momentum by steering lock and lateral grip.
  const grip=1-.255*wet
  const maxRate=Math.min(speed*1.19/car.long,7.2*grip/Math.max(.01,speed))
  if(!m.strike(pose,hit,speed,clamp(turn/dt,-maxRate,maxRate),grip))return false
  start.x=pose.center.x;start.z=pose.center.z
  car.heading=pose.heading
  traffic.speed=m.velocity
  traffic.bump=undefined
  traffic.stopLight=1.35
  traffic.dents=m.dents
  return true
}
