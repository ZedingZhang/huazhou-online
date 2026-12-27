import { crush } from './damage.ts'
import { isPedestrian, type Contact } from './contact.ts'
import { clamp } from './math.ts'
import { knock, pedestrianMass } from './pedestrian.ts'

// Damped body motion from a single velocity change. Evaluate by
// elapsed time so suspension travel is independent of render rate.
export const suspension=(t:number)=>t<1?1.54*Math.exp(-8.4*t)*Math.sin(24*t):0

// Each impulse changes the separation directly and through two bounded
// terms: chassis yaw plus either lane velocity or the second car's yaw.
// Solve all four combinations of active limits without iteration.
function normalImpulse(target:number,base:number,a:number,maxA:number,b:number,maxB:number){
  return Math.max(target/(base+a+b),(target-maxA)/(base+b),
    (target-maxB)/(base+a),(target-maxA-maxB)/base,0)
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
  protected emergency=0
  private elapsed=1
  private kickX=0
  private kickZ=0
  get speed(){return this.lateral?Math.hypot(this.velocity,this.lateral):Math.abs(this.velocity)}
  resetMotion(){
    this.velocity=this.lateral=this.yawRate=this.impact=this.scrape=0
    this.dip=this.sway=this.kickX=this.kickZ=0
    this.elapsed=1
    this.recoiling=false
    this.emergency=0
  }
  beginFrame(){this.impact=0}
  protected kick(x:number,z:number){
    this.elapsed=0
    this.kickX=clamp(x*.007,-.079,.079)
    this.kickZ=clamp(-z*.005,-.052,.052)
  }
  settle(dt:number,grip:number,tyres=true){
    this.emergency=Math.max(0,this.emergency-dt)
    // Sliding tyres recover at a bounded lateral acceleration. Wet
    // pavement lengthens both the skid and the recovery from yaw.
    if(tyres)this.lateral-=clamp(this.lateral,-7.6*grip*dt,7.6*grip*dt)
    this.yawRate=Math.abs(this.yawRate)<.002?0:this.yawRate*Math.exp(-(tyres?4.5:1.86)*grip*dt)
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
  protected onImpact?(hit:Contact,nx:number,nz:number,deltaV:number,side:number,grip:number):void
  collide(hit:Contact,heading:number,turnRate:number,axle:number,mass:number,inertia:number,grip:number){
    const s=Math.sin(heading),c=Math.cos(heading)
    const nx=hit.nx*c-hit.nz*s,nz=hit.nx*s+hit.nz*c
    const {other,arm}=hit,traffic=other?.motion
    const person=other&&isPedestrian(other)?other:undefined
    const angle=other?other.heading-heading:0
    const along=traffic?nx*Math.sin(angle)+nz*Math.cos(angle):0
    const across=traffic?nx*Math.cos(angle)-nz*Math.sin(angle):0
    const ratio=traffic?mass/traffic.mass:person?mass/pedestrianMass:0
    const normal=this.lateral*nx+this.velocity*nz+this.yawRate*arm+turnRate*(arm-axle*nx)
    const motor=traffic?.motor,rider=traffic?.rider,armB=hit.otherArm??0
    const moving=rider??(motor?.detached?motor:undefined)
    const side=moving?.lateral??0,speed=moving?.velocity??traffic?.speed??0
    const closing=person?person.vx*hit.nx+person.vz*hit.nz-normal:
      along*speed+across*side-armB*(moving?.yawRate??0)-normal
    if(closing<=0)return false

    // Solve the normal impulse at the bumper, including the moment of
    // inertia per kg. Resting contacts do not bounce. Bound rebound and
    // spin so a high-speed impact cannot turn into a pinball collision.
    const separation=closing+clamp((closing-1.8)*.078,0,1.17)
    const limit=Math.min(1.75,this.speed*.19)
    const spinRoom=Math.max(0,limit-Math.sign(arm)*this.yawRate)
    const turn=arm*arm/inertia,yawLimit=Math.abs(arm)*spinRoom
    const lane=ratio*along*along,room=Math.min(10,Math.max(0,21-speed))
    const tangential=this.velocity*nx-this.lateral*nz-speed*across+side*along-
      (person?person.vz*hit.nx-person.vx*hit.nz:0)
    let impulse=normalImpulse(separation,1,turn,yawLimit,lane,Math.abs(along)*(along>0?speed:room))
    const friction=impulse*.21*grip
    let drag=clamp(tangential/(1+ratio*across*across),-friction,friction)
    if(person){
      const fall=person.reaction
      // A second solid face can carry the load through a pinned body.
      // Stop the inward part of the bumper velocity instead of adding
      // another full launch impulse on every solver iteration.
      const wall=fall?.fall&&fall.blocked
      const pinned=wall&&wall.x*hit.nx+wall.z*hit.nz>.7
      // The opposite bumper may have just accelerated the pedestrian
      // towards us. A blocked contact has zero normal speed, even then.
      impulse=pinned?normalImpulse(-normal,1,turn,yawLimit,0,0):
        normalImpulse(closing,1+ratio,turn,yawLimit,0,0)
      const friction=impulse*(person.reaction?.035:.28)
      drag=clamp(tangential/(1+ratio),-friction,friction)
      if(!person.reaction&&closing>.22)this.emergency=clamp(.5+closing*.054,.59,1.51)
      // At the rounded end of a bike the surface tangent may point
      // straight along its path. Escape across the path of travel instead.
      const out=Math.sign(Math.abs(nx)>.08?-nx:Math.abs(arm)>.001?-arm*nz:0)||Math.sign(person.vx*c-person.vz*s)||1
      if(!pinned)knock(person,-ratio*(hit.nx*impulse+hit.nz*drag),-ratio*(hit.nz*impulse-hit.nx*drag),
        {x:c*out,z:-s*out})
    }else if(traffic&&other&&(rider||motor&&(motor.detached||traffic.parked||closing>.32))){
      const inertiaB=rider?.34:(other.width**2+other.long**2)/12
      const spinB=Math.max(0,1.75-Math.sign(armB)*(moving?.yawRate??0))
      impulse=normalImpulse(separation,1+ratio,turn,yawLimit,ratio*armB*armB/inertiaB,Math.abs(armB)*spinB)
      const friction=impulse*(motor?.fallen?.055:.21)*grip
      drag=clamp(tangential/(1+ratio),-friction,friction)
      if((rider||motor?.twoWheels&&!motor.fallen)&&closing>1.2)this.emergency=clamp(.43+closing*.055,.58,1.64)
      const dx=-ratio*(impulse*across+drag*along),dz=ratio*(drag*across-impulse*along)
      const spin=clamp(impulse*ratio*armB/inertiaB,-spinB,spinB)
      if(rider){
        rider.receive(dx,dz,spin)
        traffic.speed=rider.velocity
      }else if(motor){
        if(!motor.detached)motor.velocity=speed
        motor.dislodge(speed+dz,dx,spin,grip,impulse*ratio,traffic.parked,arm)
        traffic.speed=motor.velocity
      }
      traffic.bump=undefined
      traffic.stopLight=1.24
    }else if(traffic){
      // Friction acts on both bodies. Its projection along the other
      // lane changes the closing speed before the normal impulse.
      const exchange=drag*across*ratio
      const change=clamp(exchange,-speed,room)
      if(change!==exchange&&Math.abs(across)>1e-8)drag=change/(ratio*across)
      if(change)impulse=normalImpulse(separation+change*along,1,turn,yawLimit,
        lane,Math.abs(along)*(along>0?speed+change:room-change))
      traffic.speed=speed+clamp(change-impulse*ratio*along,-speed,room)
      if(impulse>.6){
        traffic.stopLight=.56
        const tilt=Math.min(.027,impulse*ratio*.003)
        traffic.bump={age:0,pitch:along*tilt,roll:-across*tilt}
      }
    }
    if(other&&traffic&&traffic.mass>=800&&hit.otherArm!==undefined){
      traffic.dents=crush(traffic.dents,other.width,other.long,-across,-along,hit.otherArm,hit.span??0,impulse*ratio)
      if(motor)motor.dents=traffic.dents
    }
    const yaw=clamp(impulse*arm/inertia,-spinRoom,spinRoom)
    const x=nx*impulse+nz*drag,z=nz*impulse-nx*drag
    this.lateral+=x
    if(this.velocity>=0&&this.velocity+z<0)this.recoiling=true
    this.velocity+=z
    this.yawRate+=yaw
    if(!person&&impulse>1.6)this.onImpact?.(hit,nx,nz,impulse,x,grip)
    if(!traffic?.speed&&this.speed<.055&&Math.abs(this.yawRate)<.025)this.velocity=this.lateral=this.yawRate=0

    // Latch the strongest impact through the render frame. A held pedal
    // against a kerb must not trigger a new shake or sound every substep.
    const strength=person?clamp((closing-.55)/28,0,.38):clamp((impulse-.65)/12)
    if(strength>this.impact&&(this.elapsed>.18||this.impact>0)){
      this.impact=strength
      this.kick(x,z)
    }
    if(!person&&impulse>.012)this.scrape=Math.max(this.scrape,clamp((Math.abs(tangential)-1.5)/12)*clamp(impulse/.68))
    return true
  }
}
