import { local } from '../geo/city.ts'
import { overlap, type Footprint, type Pedestrian } from './contact.ts'
import { angleDiff, clamp, distance, type Point } from './math.ts'
import { Ragdoll, riseProgress, type CapturePose } from './ragdoll.ts'
import { constrain, isClear } from './physics.ts'

export const pedestrianMass=72
export function pedestrian(center:Point,heading=0,capture?:CapturePose):Pedestrian{
  return {center,heading,width:.536,long:.536,vx:0,vz:0,capture}
}

// After getting up, wait if a bumper still covers the destination.
// A purely lateral step can reverse on the next frame and play the walk
// cycle forever. Check a stride ahead and require real progress instead.
export function walkBack(w:Pedestrian,to:Point,dt:number,clear:(p:Point,r:number)=>boolean){
  const p=w.center,d=distance(p,to)
  w.vx=w.vz=0
  if(d<.045)return false
  const r=w.width*.5
  if(!dt||d<2.4&&!clear(to,r))return true
  const a=Math.atan2(to.x-p.x,to.z-p.z),step=Math.min(d,1.28*dt)
  const reach=Math.min(d,.46)
  for(const turn of [0,.53,-.53,.85,-.85]){
    const ahead=local(p,a+turn,0,reach)
    if(distance(ahead,to)>d-.35*reach||!clear(ahead,.52))continue
    const next=local(p,a+turn,0,step)
    if(!clear(next,r))continue
    const angle=angleDiff(w.heading,a+turn)
    w.heading+=clamp(angle,-dt*4.2,dt*4.2)
    // Turn towards the free path before transferring weight onto a foot.
    if(Math.abs(angle)>.86)break
    w.vx=(next.x-p.x)/dt;w.vz=(next.z-p.z)/dt
    p.x=next.x;p.z=next.z
    break
  }
  return true
}

// As a scooter tips, separate the rider on the high side if possible.
// In a tight queue wait for room instead of spawning inside another body.
export function riderLanding(bike:Footprint,angle:number,others:readonly Footprint[]){
  const side=Math.sign(angle),edge=Math.max(.76,bike.width*.5+.31),end=bike.long*.5+.36
  for(const [x,z] of [[side*edge,.19],[-side*edge,.19],[side*edge,-.46],[-side*edge,-.46],[0,end],[0,-end]]){
    const p=local(bike.center,bike.heading,x,z)
    if(!isClear(p,.27)||others.some(v=>v!==bike&&overlap(p,.27,v)))continue
    const mid=local(bike.center,bike.heading,x*.5,z*.5)
    if(!isClear(mid,.24)||others.some(v=>v!==bike&&overlap(mid,.22,v)))continue
    return {p,side:Math.sign(x)||side}
  }
}

// While the legs straddle a tipping frame, resolve actual limb contacts
// in 3D and ease the walking footprint out along an unobstructed path.
export function separateFrame(w:Pedestrian,dt:number,frame:Footprint,traffic:readonly Footprint[],hero?:Footprint){
  const p=w.center,r=w.width*.5,hit=w.reaction
  if(!hit?.ejected)return
  if(!overlap(p,r,frame))return
  if(hit.age<.136)return
  const free=(q:Point)=>isClear(q,r)&&(!hero||!overlap(q,r,hero))&&traffic.every(v=>v===frame||!overlap(q,r,v))
  // At speed inertia supplies most of the separation. Only add the
  // full step when the rider is about to come to rest over the frame.
  const step=dt*clamp(16.7-Math.hypot(w.vx,w.vz),.75,4.3)
  const edge={...p}
  overlap(edge,r,frame,true)
  const toward=(q:Point)=>{
    const u=Math.min(1,step/Math.max(.001,distance(p,q)))
    return {x:p.x+(q.x-p.x)*u,z:p.z+(q.z-p.z)*u,y:p.y}
  }
  // Separating along the shortest normal works in the open. If that
  // would push the rider into a bumper or wall, slide along it instead.
  const next=toward(edge)
  if(free(edge)&&free(next)){
    Object.assign(p,next)
    return
  }
  let best:Point|undefined,range=2
  const a=Math.atan2(edge.x-p.x,edge.z-p.z)
  for(let i=0;i<16;i++){
    const angle=a+Math.PI/8*(i%2?-1:1)*Math.ceil(i/2)
    const dx=Math.sin(angle),dz=Math.cos(angle)
    const q={x:p.x+dx*step,z:p.z+dz*step,y:p.y}
    if(!free(q))continue
    for(let d=.082;d<range;d+=.082){
      const v={x:p.x+d*dx,z:p.z+d*dz,y:p.y}
      if(!free(v))break
      if(!overlap(v,r,frame)){best=q;range=d;break}
    }
  }
  if(best)Object.assign(p,best)
}

// A low wheel or footboard can catch a helmet between the frame and the
// ground. Slide the body out along the contact normal before pushing up.
// This moves the navigation anchor too, so there is no snap on recovery.
function clearHelmet(w:Pedestrian,dt:number,others:readonly Footprint[],extra?:Footprint){
  const hit=w.reaction,f=hit?.ragdoll
  if(!hit||!f?.landed||hit.age<.29||f.skull.p.y>f.skull.floor+.22)return
  const p=w.center,r=w.width*.5,{p:head,radius}=f.skull
  const trapped=(v:Footprint)=>v.motion?.motor?.fallen&&overlap(head,radius,v)&&!overlap(p,r,v)
  const frame=extra&&trapped(extra)?extra:others.find(trapped)
  if(!frame)return
  const q={x:head.x,z:head.z,y:p.y}
  overlap(q,radius,frame,true)
  const s=Math.min(1,dt*.62/Math.max(.001,distance(q,head)))
  q.x=p.x+(q.x-head.x)*s;q.z=p.z+(q.z-head.z)*s
  if(isClear(q,r)&&(!extra||!overlap(q,r,extra))&&others.every(v=>v===w||!overlap(q,r,v)))Object.assign(p,q)
}

export type Reaction={
  age:number,strength:number,heading:number,fall:boolean,
  lift:number,vy:number,groundTime:number
  avoidX:number,avoidZ:number
  blocked?:Point
  forward:boolean,side:number,ejected?:boolean,ragdoll?:Ragdoll
}

// The feet first lose their footing, then the shoulders catch up. Leave
// time for the person to stop sliding before they push themselves up.
export function reactionPose(r:Reaction){
  const smooth=(t:number)=>{const a=clamp(t);return a*a*(3-2*a)}
  const start=smooth(r.age/.14),rise=r.fall?smooth(riseProgress(r)):0
  const brace=start*(1-smooth((r.age-.18)/.56))*(.36+.64*r.strength)
  const down=r.fall?smooth(r.age/.43)*(1-rise):0
  return {brace,down,rise,step:Math.sin(Math.PI*clamp(r.age/.57))*brace}
}

// Impulses are in world coordinates. A round shoulder glances off the
// nearer corner instead of sticking to a flat bumper for the whole skid.
// Repeated contact can still push a person, but does not restart a fall
// every physics tick or keep launching them into the air.
export function knock(w:Pedestrian,x:number,z:number,escape:Point){
  const delta=Math.hypot(x,z)
  const old=w.reaction
  if(!delta||delta<.075&&!old)return
  const speed=Math.hypot(w.vx+x,w.vz+z)
  if(delta>.01){
    // A gentle, glancing push lets the shoulder slide off a corner.
    // Don't add another side kick on each hard contact in a pile-up.
    const across=old&&delta<1.7?1.44*delta:old?.fall?0:Math.min(6.2,delta*.46)
    const dx=w.vx+x+escape.x*across
    const dz=w.vz+z+escape.z*across
    const k=Math.min(1,speed/Math.max(.001,Math.hypot(dx,dz)))
    w.vx=dx*k;w.vz=dz*k
  }
  old?.ragdoll?.impulse(x,z)
  if(old&&delta<(old.fall&&riseProgress(old)>0?1.7:Math.max(1.7,old.strength*7.5)))return
  if(old&&old.age<.35&&(old.fall||delta<3.3))return
  const strength=clamp(delta/10,.14,1)
  const fall=delta>=3.3||!!old?.fall
  // A blow from behind sends the person onto their hands. Keep the
  // nearest facing instead of spinning them through half a turn.
  const forward=old?.fall?old.forward:fall&&x*Math.sin(w.heading)+z*Math.cos(w.heading)>0
  const heading=old?.fall?old.heading:forward?Math.atan2(x,z):Math.atan2(-x,-z)
  const side=old?.fall?old.side:Math.sign(escape.x*Math.cos(heading)-escape.z*Math.sin(heading))
  w.reaction={age:old?.fall&&old.age>.42?.43:0,heading,strength,fall,
    avoidX:escape.x,avoidZ:escape.z,
    lift:old?.lift??0,vy:old?.fall?old.vy:fall?clamp((delta-4.6)*.158,0,2.8):0,groundTime:0,
    forward,side,ejected:old?.ejected,ragdoll:old?.ragdoll}
}

export function startFall(w:Pedestrian,others:readonly Footprint[],extra?:Footprint){
  const r=w.reaction
  if(!r?.fall||!w.capture||r.ragdoll)return
  r.ragdoll=new Ragdoll(w.capture(w.center,r.lift),w,r)
  r.ragdoll.fit(w.center,others,extra)
}

// Called on the same short time steps as the striking vehicle. Clip the
// slide against walls, verges, other people and vehicles before committing
// the pose. At a wall only the inward part of the velocity is lost.
export function advancePedestrian(w:Pedestrian,dt:number,wet:number,others:readonly Footprint[],player?:Footprint,frame?:Footprint){
  if(!w.reaction||dt<=0)return
  const steps=Math.max(1,Math.ceil(dt*Math.max(120,Math.hypot(w.vx,w.vz)/.115)-1e-8))
  for(let i=0;i<steps&&w.reaction;i++)slide(w,w.reaction,dt/steps,wet,others,player,frame)
}

// Centre the resting hips in whatever room is available for the shoulders,
// shoes and backpack. Average the corrections from opposite faces so the
// last vehicle in the list cannot push the body against the first one.
function makeRoom(w:Pedestrian,fall:Ragdoll,time:number,dt:number,others:readonly Footprint[],player?:Footprint){
  const p=w.center,q:Point={x:p.x,z:p.z,y:p.y},r=.395
  fall.contacts.clearMirrors(p,q)
  const mirror=q.x!==p.x||q.z!==p.z
  if(!mirror&&(fall.landed?time<=.12||time>=.57:fall.up.y<.64))return
  constrain(q,r)
  let x=q.x-p.x,z=q.z-p.z,count=x||z?1:0
  const add=(v:Footprint)=>{
    q.x=p.x;q.z=p.z
    if(v===w||v===w.separating||!overlap(q,r,v,true))return
    x+=q.x-p.x;z+=q.z-p.z;count++
  }
  if(player)add(player)
  for(const v of others)add(v)
  if(!count)return
  const k=Math.min(1/count,(mirror?.75:.53)*dt/Math.max(.001,Math.hypot(x,z)))
  q.x=p.x+x*k;q.z=p.z+z*k
  if(free(w,q,others,player))Object.assign(p,q)
}
function free(w:Pedestrian,q:Point,others:readonly Footprint[],player?:Footprint){
  const margin=w.width*.5-.0001
  return isClear(q,margin)&&(!player||!overlap(q,margin,player))&&
    !others.some(v=>v!==w&&v!==w.separating&&overlap(q,margin,v))
}

function slide(w:Pedestrian,r:Reaction,dt:number,wet:number,others:readonly Footprint[],player?:Footprint,frame?:Footprint){
  startFall(w,others,frame??player)
  r.age+=dt
  const facing=!r.fall&&r.age>.22?Math.atan2(r.avoidX,r.avoidZ):r.heading
  w.heading+=clamp(angleDiff(w.heading,facing),-8.9*dt,8.9*dt)
  const before=r.lift
  r.vy-=9.81*dt
  r.lift=Math.max(0,r.lift+r.vy*dt)
  const speed=Math.hypot(w.vx,w.vz)
  if(!r.lift){
    r.vy=0
    // A rider can still be tumbling after the horizontal slide has
    // stopped. A wedged body can also come to rest above the pavement.
    if(speed<.9&&(!r.ragdoll||r.groundTime>0||r.ragdoll.settled||r.age>2.35))r.groundTime+=dt
  }
  const friction=(r.fall?5.65:6.9)*(1-.31*wet)
  // The first landing absorbs some forward speed. At high speeds the
  // person tumbles rather than sliding like a rigid puck.
  const drag=r.lift?.36:friction/Math.max(.01,speed)+.067*speed
  const k=Math.max(0,1-drag*dt)*(before&&!r.lift?.64:1)
  w.vx*=k;w.vz*=k
  // At walking speed there is time for an evasive step across the
  // bumper. A fallen person is carried only by the contact forces.
  if(!r.fall&&r.age<.93){
    const side=w.vx*r.avoidX+w.vz*r.avoidZ
    const push=clamp(2.28-side,0,16*dt)
    w.vx+=r.avoidX*push;w.vz+=r.avoidZ*push
  }
  const p=w.center,rad=w.width*.5
  const x=p.x+w.vx*dt,z=p.z+w.vz*dt
  const next:Point={x,z,y:p.y}
  const f=r.ragdoll
  if(f?.contacts.confined&&f.chest.p.y-f.chest.floor>.7&&f.pelvis.p.y-f.pelvis.floor<1.2)
    f.contacts.clearMirrors(next,next,p)
  for(let pass=0;pass<3;pass++){
    constrain(next,rad)
    let blocked=player&&overlap(next,rad,player,true)
    for(const v of others)if(v!==w&&v!==w.separating&&overlap(next,rad,v,true))blocked=true
    if(!blocked)break
  }
  // At a pinch point the last projection can undo the first. Accept a
  // step only if *all* contacts agree, even when two bumpers close in
  // the same tick. Return the blocking normal to the striking vehicle.
  const jam=!free(w,next,others,player)||distance(p,next)>speed*dt+.12
  if(jam){next.x=p.x;next.z=p.z}
  const dx=next.x-x,dz=next.z-z,dd=dx*dx+dz*dz
  const d=Math.sqrt(dd)
  if(d>1e-6){
    const n=r.blocked??={x:0,z:0}
    n.x=dx/d;n.z=dz/d
  }else if(r.blocked){
    const probe={x:p.x-r.blocked.x*.008,z:p.z-r.blocked.z*.008,y:p.y}
    if(speed>.05||free(w,probe,others,player))r.blocked=undefined
  }
  if(jam){
    w.vx=w.vz=0
  }else{
    if(dd>1e-12){
      const into=Math.min(0,(w.vx*dx+w.vz*dz)/dd)
      // The shoulder rebounds slightly on first contact with a hard face.
      // A sliding or trapped person loses the inward velocity without chatter.
      const k=r.ejected&&r.lift&&-into*Math.sqrt(dd)>2.2?1.125:1
      w.vx-=k*dx*into;w.vz-=k*dz*into
    }
    p.x=next.x;p.z=next.z
  }
  if(w.separating){
    separateFrame(w,dt,w.separating,others,player)
    if(!overlap(p,rad,w.separating))w.separating=undefined
  }
  clearHelmet(w,dt,others,frame??player)
  if(f&&r.age>.28&&r.groundTime<.65&&speed<.2&&!r.lift)
    makeRoom(w,f,r.groundTime,dt,others,player)
  f?.advance(w,r,dt,wet,others,frame??player)
  if(r.fall?riseProgress(r)===1:r.age>.79&&speed<.1){
    w.vx=w.vz=0
    w.reaction=undefined
  }
}
