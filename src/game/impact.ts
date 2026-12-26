import type { Contact } from './contact.ts'
import { clamp } from './math.ts'

// Damped body motion from a single velocity change. Evaluate by
// elapsed time so suspension travel is independent of render rate.
export const suspension=(t:number)=>t<1?1.54*Math.exp(-8.4*t)*Math.sin(24*t):0

// Each unit of normal impulse separates the chassis by one unit, plus
// the contribution from rotation and the other vehicle's lane motion.
// Each of those two can saturate independently. Taking the largest of
// the four solutions keeps the contact separating even at either limit.
function normalImpulse(target:number,arm:number,inertia:number,spinRoom:number,along:number,ratio:number,speedRoom:number){
  const turn=arm*arm/inertia,lane=ratio*along*along
  const yawLimit=Math.abs(arm)*spinRoom,speedLimit=Math.abs(along)*speedRoom
  return Math.max(target/(1+turn+lane),(target-yawLimit)/(1+lane),
    (target-speedLimit)/(1+turn),target-yawLimit-speedLimit,0)
}

// Velocities are in the vehicle frame, +X to the driver's left and +Z
// forward. Only an impact breaks tyre grip. Normal steering still follows
// the wheel geometry and never costs longitudinal speed.
export class RoadMotion{
  velocity=0
  lateral=0
  yawRate=0
  impact=0
  scrape=0
  dip=0
  sway=0
  // A negative velocity from a frontal impact is not reverse gear.
  protected recoiling=false
  private elapsed=1
  private kickX=0
  private kickZ=0
  get speed(){return this.lateral?Math.hypot(this.velocity,this.lateral):Math.abs(this.velocity)}
  resetMotion(){
    this.velocity=this.lateral=this.yawRate=this.impact=this.scrape=0
    this.dip=this.sway=this.kickX=this.kickZ=0
    this.elapsed=1
    this.recoiling=false
  }
  beginFrame(){this.impact=0}
  settle(dt:number,grip:number){
    // Sliding tyres recover at a bounded lateral acceleration. Wet
    // pavement lengthens both the skid and the recovery from yaw.
    this.lateral-=clamp(this.lateral,-7.6*grip*dt,7.6*grip*dt)
    this.yawRate=Math.abs(this.yawRate)<.002?0:this.yawRate*Math.exp(-4.5*grip*dt)
    this.scrape=Math.max(0,this.scrape-dt*3.6)
    if(this.elapsed<1){
      this.elapsed+=dt
      const spring=suspension(this.elapsed)
      this.dip=this.kickZ*spring
      this.sway=this.kickX*spring
    }
  }
  // Yaw from an impulse rotates the chassis under its momentum.
  rotateFrame(angle:number){
    if(!angle)return
    const s=Math.sin(angle),c=Math.cos(angle),v=this.velocity
    this.velocity=v*c+this.lateral*s
    this.lateral=this.lateral*c-v*s
  }
  collide(hit:Contact,heading:number,turnRate:number,axle:number,mass:number,inertia:number,grip:number){
    const s=Math.sin(heading),c=Math.cos(heading)
    const nx=hit.nx*c-hit.nz*s,nz=hit.nx*s+hit.nz*c
    const {other,arm}=hit,traffic=other?.motion
    const angle=other?other.heading-heading:0
    const along=traffic?nx*Math.sin(angle)+nz*Math.cos(angle):0
    const across=traffic?nx*Math.cos(angle)-nz*Math.sin(angle):0
    const ratio=traffic?mass/traffic.mass:0
    const normal=this.lateral*nx+this.velocity*nz+this.yawRate*arm+turnRate*(arm-axle*nx)
    const closing=along*(traffic?.speed??0)-normal
    if(closing<=0)return false

    // Solve the normal impulse at the bumper, including the moment of
    // inertia per kg. Resting contacts do not bounce. Bound rebound and
    // spin so a high-speed impact cannot turn into a pinball collision.
    const separation=closing+clamp((closing-1.8)*.078,0,1.17)
    const limit=Math.min(1.75,this.speed*.19)
    const spinRoom=Math.max(0,limit-Math.sign(arm)*this.yawRate)
    const speed=traffic?.speed??0,room=Math.min(10,Math.max(0,21-speed))
    let impulse=normalImpulse(separation,arm,inertia,spinRoom,along,ratio,along>0?speed:room)
    const tangential=this.velocity*nx-this.lateral*nz-speed*across
    const friction=impulse*.21*grip
    let drag=clamp(tangential/(1+ratio*across*across),-friction,friction)
    if(traffic){
      // Friction acts on both bodies. Its projection along the other
      // lane changes the closing speed before the normal impulse.
      const exchange=drag*across*ratio
      const change=clamp(exchange,-speed,room)
      if(change!==exchange&&Math.abs(across)>1e-8)drag=change/(ratio*across)
      if(change)impulse=normalImpulse(separation+change*along,arm,inertia,spinRoom,
        along,ratio,along>0?speed+change:room-change)
      traffic.speed=speed+clamp(change-impulse*ratio*along,-speed,room)
      if(impulse>.6){
        traffic.stopLight=.56
        const tilt=Math.min(.027,impulse*ratio*.003)
        traffic.bump={age:0,pitch:along*tilt,roll:-across*tilt}
      }
    }
    const yaw=clamp(impulse*arm/inertia,-spinRoom,spinRoom)
    const x=nx*impulse+nz*drag,z=nz*impulse-nx*drag
    this.lateral+=x
    if(this.velocity>=0&&this.velocity+z<0)this.recoiling=true
    this.velocity+=z
    this.yawRate+=yaw
    if(!traffic?.speed&&this.speed<.055&&Math.abs(this.yawRate)<.025)this.velocity=this.lateral=this.yawRate=0

    // Latch the strongest impact through the render frame. A held pedal
    // against a kerb must not trigger a new shake or sound every substep.
    const strength=clamp((impulse-.65)/12)
    if(strength>this.impact&&(this.elapsed>.18||this.impact>0)){
      this.impact=strength
      this.elapsed=0
      this.kickX=clamp(x*.007,-.079,.079)
      this.kickZ=clamp(-z*.005,-.052,.052)
    }
    if(impulse>.012)this.scrape=Math.max(this.scrape,clamp((Math.abs(tangential)-1.5)/12)*clamp(impulse/.68))
    return true
  }
}
