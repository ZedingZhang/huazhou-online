import { clamp, damp, type Point } from './math.ts'
import { RoadMotion } from './impact.ts'
import { overlap, type Contact, type Footprint } from './contact.ts'
import { roadSpeeds } from './driving.ts'
import { constrain } from './physics.ts'

// Metres in the local frame of the scooter, measured at the wheel hubs.
export const frontHub=.664,rearHub=-.636,wheelbase=frontHub-rearHub,tyreRadius=.237

// The 26-inch city bike uses the crank and steering pivots in the GLB.
// Offset the frame so its bounding box is centred on the physics body.
export const cycle={scale:.93,offset:-.093,front:.66*.93-.093,rear:-.46*.93-.093,radius:.351*.93}

export function leanAngle(speed:number,turnRate:number){
  return clamp(-Math.atan(speed*turnRate/9.81),-.44,.44)
}

function approach(value:number,target:number,step:number){
  return value+clamp(target-value,-step,step)
}

// Velocities immediately before and after loss of balance in the bike's
// frame. A frontal stop and a rear impact have opposite relative motion.
export type Unseat={
  forward:number,side:number,after:number,drift:number,spin:number,load:number
}

export class Rider extends RoadMotion {
  private readonly hit:Contact={nx:0,nz:0,arm:0}
  steer=0
  lean=0
  braking=false
  spin=0
  crank=0
  bicycle=false
  unseat?:Unseat
  get mass(){return this.bicycle?92:184}
  private balance(forward:number,side:number){
    if(this.unseat)return
    const dx=this.lateral-side,dz=this.velocity-forward
    const load=Math.hypot(dx,dz)
    // A glancing scrape at speed can be ridden out if both tyres can
    // track the rail. Locking the front or knocking a wheel sideways
    // consumes the remaining balance more quickly in a wet, banked turn.
    const brush=Math.abs(forward)>7&&Math.abs(dz)<Math.abs(forward)*.15&&Math.abs(dx)<Math.abs(forward)*.237
    const support=(1-Math.abs(this.lean)*.31)*this.grip
    // A rear impact accelerates the saddle out from under an unbraced
    // rider. Backing into a wall at walking pace still stays rideable.
    const rear=dz>0&&forward>=-.05
    const longitudinal=(this.bicycle?3.54:4.46)*support*(rear?.78:1)
    const sideLimit=(this.bicycle?2.58:3.07)*support*(brush?1.6:1)
    if(Math.hypot(dx/sideLimit,dz/longitudinal)<1)return
    this.unseat={forward,side,after:this.velocity,drift:this.lateral,spin:this.yawRate,load}
  }
  // A passing vehicle can strike the player even with the throttle closed.
  receive(x:number,z:number,turn:number){
    const side=this.lateral,forward=this.velocity
    this.lateral+=x;this.velocity+=z;this.yawRate+=turn
    this.balance(forward,side)
    const load=Math.hypot(x,z)
    if(load>.34){
      this.impact=Math.max(this.impact,clamp((load-.42)/10))
      this.kick(x,z)
      this.emergency=clamp(.15+load*.067,.2,.83)
      this.braking=true
    }
  }
  get radius(){return this.bicycle?cycle.radius:tyreRadius}
  get axle(){return this.bicycle?cycle.front-cycle.rear:wheelbase}
  roll(metres:number,pedalling:boolean){
    this.spin+=metres/this.radius
    if(this.bicycle&&pedalling&&metres>0&&!this.braking)this.crank+=metres/(cycle.radius*2.52)
  }
  wetness=0
  private get grip(){return 1-clamp(this.wetness)*.186}
  private reverseDelay=0
  private hold=0

  stop(){
    this.resetMotion()
    this.unseat=undefined
    this.steer=this.lean=this.hold=this.reverseDelay=0
    this.braking=false
  }
  brake(){this.hold=.18}
  // Bicycle model. Integrate in short intervals so a low frame rate
  // changes neither the stopping distance nor the radius of a bend.
  drive(dt:number,turn:number,throttle:number,brake:boolean,grade:number){
    this.settle(dt,this.grip)
    this.hold=Math.max(0,this.hold-dt)
    brake=brake||this.hold>0||this.emergency>0
    if(throttle>=-.1||brake)this.reverseDelay=0
    else if(this.velocity>.05)this.reverseDelay=.24
    else this.reverseDelay=Math.max(0,this.reverseDelay-dt)
    const backing=throttle<-.1&&this.reverseDelay===0
    const pedal=backing?clamp(throttle,-1,0):clamp(throttle)
    const lock=clamp(-turn,-1,1)
    const cycleLimit=8.32
    const limit=this.bicycle?cycleLimit-(cycleLimit-3.57)*lock*lock:
      roadSpeeds.scooter/3.6
    const target=brake?0:pedal*(backing?(this.bicycle?1.18:2.24):limit)
    const slowing=this.velocity*target<0||Math.abs(target)<Math.abs(this.velocity)-.1
    this.braking=brake||this.reverseDelay>0||this.velocity*target<0||this.bicycle&&slowing&&Math.abs(pedal)>.1
    const accel=this.bicycle?(this.braking?5.93:slowing||!pedal?1.63:backing?1.68:3.21):
      this.braking?8.76:slowing||!pedal?4.65:backing?2.25:4.96
    const grip=this.grip
    const uphill=clamp(9.81*grade,-2.4,2.4)*Math.sign(target-this.velocity)
    this.velocity=approach(this.velocity,target,Math.max(.42,accel*grip-uphill)*dt)
    const v=this.velocity
    if(v>=0||backing)this.recoiling=false
    if(this.recoiling)this.braking=true
    // Full steering lock at parking speeds. Ease the bars back on faster
    // bends to keep the lateral acceleration within the grip of the tyres.
    const maxAngle=Math.min(.584,Math.atan(7.12*grip*this.axle/(v*v+.01)))
    this.steer=clamp(damp(this.steer,lock*maxAngle,11.4,dt),-maxAngle,maxAngle)
    const turnRate=v*Math.tan(this.steer)/this.axle
    this.lean=damp(this.lean,leanAngle(v,turnRate),7.8,dt)
    return turnRate*dt
  }
  move(p:Point,heading:number,delta:number,dt:number,traffic:readonly Footprint[],pedal:boolean){
    if(!this.speed&&!this.yawRate)return 0
    const a=heading+delta*.5,x=p.x,z=p.z,s=Math.sin(a),c=Math.cos(a)
    p.x+=(s*this.velocity+c*this.lateral)*dt
    p.z+=(c*this.velocity-s*this.lateral)*dt
    const twist=this.yawRate*dt
    this.rotateFrame(twist)
    if(constrainBike(p,heading+delta+twist,traffic,this.hit)){
      const forward=this.velocity,side=this.lateral
      this.collide(this.hit,heading+delta+twist,delta/dt,0,this.mass,.34,this.grip)
      this.balance(forward,side)
      if(this.impact||this.recoiling)this.braking=true
    }
    this.roll((p.x-x)*s+(p.z-z)*c,pedal)
    return delta+twist
  }
  follow(speed:number,turnRate:number,dt:number){
    this.settle(dt,this.grip)
    this.braking=this.velocity-speed>dt*4
    this.velocity=speed
    this.lateral=this.yawRate=0
    const target=clamp(Math.atan(turnRate*this.axle/Math.max(1.8,speed)),-.53,.53)
    this.steer=damp(this.steer,target,10,dt)
    this.lean=damp(this.lean,leanAngle(speed,turnRate),7.8,dt)
  }
}

// Three overlapping discs keep both ends out of walls, while the centre
// stays narrow enough for the footpaths that admit a scooter.
const wheel={x:0,z:0}
export function constrainBike(p:Point,heading:number,traffic:readonly Footprint[],hit?:Contact){
  const dx=Math.sin(heading),dz=Math.cos(heading)
  let strongest=0
  // The correction of each disc supplies the surface normal, including
  // rounded wall ends. The front and rear wheels turn in opposite senses.
  for(const u of [0,.571,-.568]){
    const radius=u?.356:.407
    wheel.x=p.x+u*dx;wheel.z=p.z+u*dz
    let other:Footprint|undefined
    for(const car of traffic)if(overlap(wheel,radius,car,true))other=car
    const x=wheel.x,z=wheel.z
    constrain(wheel,radius)
    const rx=wheel.x-u*dx-p.x,rz=wheel.z-u*dz-p.z
    const d2=rx*rx+rz*rz
    if(hit&&d2>strongest&&d2>1e-16){
      strongest=d2
      const depth=Math.sqrt(d2)
      hit.nx=rx/depth;hit.nz=rz/depth
      hit.arm=u*(hit.nx*dz-hit.nz*dx)
      hit.other=wheel.x===x&&wheel.z===z?other:undefined
      hit.height=hit.span=hit.runout=undefined
      hit.otherArm=hit.other?(hit.other.center.z-p.z)*hit.nx-(hit.other.center.x-p.x)*hit.nz-hit.arm:undefined
    }
    p.x+=rx;p.z+=rz
  }
  return strongest>0
}
