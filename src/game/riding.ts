import { clamp, damp, type Point } from './math.ts'
import { overlap, type Footprint } from './contact.ts'
import { constrain } from './physics.ts'

// Metres in the local frame of the scooter, measured at the wheel hubs.
export const frontHub=.664,rearHub=-.636,wheelbase=frontHub-rearHub,tyreRadius=.237

export function leanAngle(speed:number,turnRate:number){
  return clamp(-Math.atan(speed*turnRate/9.81),-.44,.44)
}

function approach(value:number,target:number,step:number){
  return value+clamp(target-value,-step,step)
}

export class Rider {
  velocity=0
  steer=0
  lean=0
  braking=false
  spin=0
  wetness=0
  private reverseDelay=0
  private hold=0

  stop(){
    this.velocity=this.steer=this.lean=this.hold=this.reverseDelay=0
    this.braking=false
  }
  brake(){this.hold=.18}
  // Bicycle model. Integrate in short intervals so a low frame rate
  // changes neither the stopping distance nor the radius of a bend.
  drive(dt:number,turn:number,throttle:number,fast:boolean,brake:boolean,grade:number){
    this.hold=Math.max(0,this.hold-dt)
    brake=brake||this.hold>0
    if(throttle>=-.1||brake)this.reverseDelay=0
    else if(this.velocity>.05)this.reverseDelay=.24
    else this.reverseDelay=Math.max(0,this.reverseDelay-dt)
    const backing=throttle<-.1&&this.reverseDelay===0
    const pedal=backing?clamp(throttle,-1,0):clamp(throttle)
    const lock=clamp(-turn,-1,1)
    const straight=fast?13.5:8.65
    const limit=straight-(straight-5.65)*lock*lock
    const target=brake?0:pedal*(backing?2.24:limit)
    const slowing=this.velocity*target<0||Math.abs(target)<Math.abs(this.velocity)-.1
    this.braking=brake||this.reverseDelay>0||slowing&&Math.abs(pedal)>.1
    const accel=this.braking?8.76:slowing||!pedal?4.65:backing?2.25:fast?4.96:3.83
    const grip=1-clamp(this.wetness)*.186
    const uphill=clamp(9.81*grade,-2.4,2.4)*Math.sign(target-this.velocity)
    this.velocity=approach(this.velocity,target,Math.max(.42,accel*grip-uphill)*dt)
    const v=this.velocity
    // Full steering lock at parking speeds. Ease the bars back on faster
    // bends to keep the lateral acceleration within the grip of the tyres.
    const maxAngle=Math.min(.584,Math.atan(7.12*grip*wheelbase/(v*v+.01)))
    this.steer=clamp(damp(this.steer,lock*maxAngle,11.4,dt),-maxAngle,maxAngle)
    const turnRate=v*Math.tan(this.steer)/wheelbase
    this.lean=damp(this.lean,leanAngle(v,turnRate),7.8,dt)
    return turnRate*dt
  }
  follow(speed:number,turnRate:number,dt:number){
    this.braking=this.velocity-speed>dt*4
    this.velocity=speed
    const target=clamp(Math.atan(turnRate*wheelbase/Math.max(1.8,speed)),-.53,.53)
    this.steer=damp(this.steer,target,10,dt)
    this.lean=damp(this.lean,leanAngle(speed,turnRate),7.8,dt)
  }
}

// Three overlapping discs keep both ends out of walls, while the centre
// stays narrow enough for the footpaths that admit a scooter.
const wheel={x:0,z:0}
export function constrainBike(p:Point,heading:number,traffic:readonly Footprint[]){
  const dx=Math.sin(heading),dz=Math.cos(heading)
  for(const car of traffic)overlap(p,.407,car,true)
  constrain(p,.407)
  for(const u of [.571,-.568]){
    wheel.x=p.x+u*dx;wheel.z=p.z+u*dz
    for(const car of traffic)overlap(wheel,.356,car,true)
    constrain(wheel,.356)
    p.x=wheel.x-u*dx;p.z=wheel.z-u*dz
  }
}
