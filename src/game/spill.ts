import { local } from '../geo/city.ts'
import { overlap, type Contact, type Footprint, type Pedestrian } from './contact.ts'
import { bikeProjection, carFits, Motorist, tipLimit, vehicleBody, type VehicleBody } from './driving.ts'
import { clamp, damp, distance, type Point } from './math.ts'
import { riderLanding } from './pedestrian.ts'
import { isClear } from './physics.ts'
import type { Rider, Unseat } from './riding.ts'

// Riding uses three round tyre contacts. As the handlebars go down, use
// the full projected rectangle instead. Clear a corner of the larger hull
// on the near side of a wall before giving it to the rigid-body solver.
function settleFrame(body:VehicleBody,traffic:readonly Footprint[]){
  const hit:Contact={nx:0,nz:0,arm:0}
  const from={...body.center}
  for(let i=0;i<12;i++){
    if(carFits(body,traffic,0,undefined,hit))return true
    body.center.x+=hit.nx*.035
    body.center.z+=hit.nz*.035
  }
  Object.assign(body.center,from)
  return false
}

// Once the shoulder or boot would meet a wall, pivot the falling body
// along it. The hip stays on its physical trajectory, with the same
// angular limit as an open-road fall. Check only while the pose is low.
export function alignFall(w:Pedestrian,dt:number,others:readonly Footprint[],bike?:Footprint){
  const r=w.reaction
  if(!r?.fall||r.age<.095||r.groundTime>.65||Math.floor(r.age*24)===Math.floor((r.age-dt)*24))return
  const free=(p:Point,rad:number)=>isClear(p,rad)&&(!bike||!overlap(p,rad,bike))&&
    others.every(v=>!overlap(p,rad,v))
  const faces=r.forward?1:-1
  // Include the midpoint on each side so a head cannot end up beyond a
  // thin railing with the torso intersecting it.
  const fits=(a:number)=>free(local(w.center,a,0,faces*.364),.286)&&free(local(w.center,a,0,faces*.72),.243)&&
    free(local(w.center,a,0,-faces*.35),.266)&&free(local(w.center,a,0,-faces*.66),.232)
  if(fits(r.heading))return
  const side=Math.sign(w.vx*Math.cos(r.heading)-w.vz*Math.sin(r.heading))*faces||1
  for(let i=1;i<=30;i++){
    const turn=side*i*Math.PI/60
    if(fits(r.heading+turn)){r.heading+=turn;return}
    if(fits(r.heading-turn)){r.heading-=turn;return}
  }
}

export class LooseBike{
  readonly body:VehicleBody
  readonly motor:Motorist
  private saved:VehicleBody
  private clear=true
  private wheelSpeed=0
  spin=0
  crank=0
  steer=0
  get moving(){return this.motor.tipping||this.motor.speed>.04||Math.abs(this.motor.yawRate)>.02}
  constructor(saved:VehicleBody){
    const bicycle=saved.kind==='bicycle',mass=bicycle?18:109
    const motor=this.motor=new Motorist(mass)
    const body=this.body=vehicleBody(saved.kind,saved.center,saved.heading)
    this.saved=saved
    body.motion={mass,motor,speed:0,stopLight:0,parked:true}
    if(saved.fallen){
      motor.detached=true
      this.steer=-saved.fallen*(bicycle?.38:.5)
      motor.fallAngle=saved.fallen*tipLimit(bicycle)
      Object.assign(body,bikeProjection(bicycle,body.width,body.long,motor.fallAngle))
      saved.width=body.width
    }
  }
  release(w:Pedestrian,rider:Rider,hit:Unseat,traffic:readonly Footprint[]){
    const {body,motor}=this
    const {load,side,forward,after,drift,spin}=hit
    const a=body.heading
    const dx=drift-side,dz=after-forward
    const preferred=Math.abs(dx)>.18?Math.sign(-dx):Math.abs(rider.lean)>.05?Math.sign(rider.lean):Math.abs(spin)>.03?Math.sign(spin):1
    const fits=settleFrame(body,traffic)
    const exit=riderLanding(body,preferred,traffic)
    const sign=exit?.side??preferred
    // The hands let go of the bars at the original seat. The rider keeps
    // more of the incoming momentum during a front-wheel stop, and lags
    // behind the accelerating frame in a rear or side impact.
    const front=dz<0
    const share=front?.27:.54
    const throwSide=Math.min(4.9,1.32+.245*load)
    const vx=side+dx*.54+sign*throwSide
    const vz=forward+dz*share
    const energy=Math.max(Math.hypot(side,forward),Math.hypot(drift,after))
    const k=Math.min(1,energy/Math.max(.001,Math.hypot(vx,vz)))
    const v=local({x:0,z:0},a,vx*k,vz*k)
    w.vx=v.x;w.vz=v.z;w.heading=a
    w.reaction={
      age:0,strength:clamp(load/11,.28,1),fall:true,
      heading:a+Math.atan2((front?1:-1)*vx,Math.max(1,Math.abs(vz))),
      avoidX:Math.cos(a)*sign,avoidZ:-Math.sin(a)*sign,
      lift:0,vy:clamp(.71+load*.116,1.14,2.74),groundTime:0,
      ejected:true,forward:front,side:sign
    }
    if(!fits)return false
    this.clear=false
    this.steer=rider.steer
    this.spin=rider.spin;this.crank=rider.crank
    this.wheelSpeed=forward/rider.radius
    motor.tip(sign,load*.44,rider.lean)
    motor.dislodge(after,drift-sign*Math.min(.91,.075*load),spin,1,load,true)
    body.motion!.speed=after
    this.sync()
    return true
  }
  private sync(){
    const {body,motor,saved}=this
    body.motion!.speed=motor.velocity
    saved.heading=body.heading
    saved.width=body.width
    saved.fallen=body.fallen=motor.fallAngle<0?-1:1
  }
  advance(dt:number,wet:number,traffic:readonly Footprint[],w:Pedestrian){
    const {body,motor}=this
    if(this.moving||motor.speed||motor.yawRate){
      // While the rider is still falling, let a widening frame nudge
      // the hips aside. Grounded contacts then act on both bodies.
      const airborne=w.reaction?.ejected&&w.reaction.age<.62
      motor.advance(body,dt,0,0,true,wet,this.clear&&!airborne?[...traffic,w]:traffic)
      this.sync()
    }
    if(!this.clear&&!overlap(w.center,w.width*.5,body))this.clear=true
    const low=Math.abs(motor.fallAngle)>1.1
    this.spin+=this.wheelSpeed*dt
    this.wheelSpeed*=Math.exp(-(low?4.1:1.18)*dt)
    this.steer=damp(this.steer,-Math.sign(motor.fallAngle)*(body.kind==='bicycle'?.38:.5),low?12:5,dt)
  }
  // While airborne the rider may pass over the frame. Once clear, the
  // bars and wheels stay solid for the rest of the slide and recovery.
  get solid(){return this.clear?this.body:undefined}
  separate(w:Pedestrian,dt:number,traffic:readonly Footprint[]){
    const p=w.center,r=w.width*.5,hit=w.reaction
    if(!hit?.ejected)return
    if(!overlap(p,r,this.body)){this.clear=true;return}
    if(hit.age<.2)return
    const free=(q:Point)=>isClear(q,r)&&traffic.every(v=>!overlap(q,r,v))
    // At speed inertia supplies most of the separation. Only add the
    // full step when the rider is about to come to rest over the frame.
    const step=dt*clamp(16.7-Math.hypot(w.vx,w.vz),.75,4.3)
    const edge={...p}
    overlap(edge,r,this.body,true)
    const toward=(q:Point)=>{
      const u=Math.min(1,step/Math.max(.001,distance(p,q)))
      return {x:p.x+(q.x-p.x)*u,z:p.z+(q.z-p.z)*u}
    }
    // Separating along the shortest normal works in the open. If that
    // would push the rider into a bumper or wall, slide along it instead.
    const next=toward(edge)
    if(free(edge)&&free(next)){
      Object.assign(p,next)
      this.clear=!overlap(p,r,this.body)
      return
    }
    let best:Point|undefined,range=2
    const a=Math.atan2(edge.x-p.x,edge.z-p.z)
    for(let i=0;i<16;i++){
      const angle=a+Math.PI/8*(i%2?-1:1)*Math.ceil(i/2)
      const dx=Math.sin(angle),dz=Math.cos(angle)
      const q={x:p.x+dx*step,z:p.z+dz*step}
      if(!free(q))continue
      for(let d=.082;d<range;d+=.082){
        const v={x:p.x+d*dx,z:p.z+d*dz}
        if(!free(v))break
        if(!overlap(v,r,this.body)){best=q;range=d;break}
      }
    }
    if(best){
      Object.assign(p,best)
      this.clear=!overlap(p,r,this.body)
    }
  }
}
