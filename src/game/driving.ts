import { local, nearestRoad, roadSegmentsNear } from '../geo/city.ts'
import { angleDiff, clamp, damp, distance, type Point } from './math.ts'
import { clearance, crowdsLimbs, overlap, type Contact, type Footprint } from './contact.ts'
import { isClear, roomFor } from './physics.ts'
import { RoadMotion } from './impact.ts'
import { Rollover, sedan } from './rollover.ts'
import { addDent, crush, type Dents } from './damage.ts'
import { carEntrance, exitLane, floorIndex, inBasement, mallPosition, rampAt } from './mallLevels.ts'
import { inMhGarage, mhEntrance, mhExitLane, mhToe, onMhRamp } from './mhGarage.ts'
import { mhPoint, mhPosition } from './maohe.ts'
import { bypassZ } from './garage.ts'
import { mallPoint, wanda } from './wanda.ts'
import { groundHeight } from './town.ts'
import { laneLayout } from './lanes.ts'

export type Transport='foot'|'bicycle'|'scooter'|'car'
export type VehicleKind=Exclude<Transport,'foot'>
export type VehicleBody=Footprint&{kind:VehicleKind,fallen?:-1|1}
export const vehicleNames={bicycle:'自行车',scooter:'电动车',car:'轿车'}

// Manual road speeds in km/h. All simulation velocities are in m/s.
export const roadSpeeds={
  scooter:60,
  car:130,
} as const

export function speedRatio(mode:Transport,speed:number){
  const top=mode==='car'||mode==='scooter'?roadSpeeds[mode]/3.6:13.5
  return clamp(speed/top)
}

export { sedan }
const wheelbase=sedan.front-sedan.rear
export type AfterStep=(dt:number,body:Footprint,parked?:Footprint)=>void
export function vehicleBody(kind:VehicleKind,center:Point,heading:number):VehicleBody{
  return {kind,center,heading,width:kind==='car'?sedan.width:kind==='scooter'?.745:.61,
    long:kind==='car'?sedan.long:kind==='scooter'?1.904:1.82}
}
export const tipLimit=(bicycle:boolean)=>bicycle?1.438:1.42
export function bikeProjection(bicycle:boolean,width:number,length:number,angle:number){
  const sin=Math.abs(Math.sin(angle)),cos=Math.cos(angle)
  const scale=length/(bicycle?1.82:1.859)
  return {
    width:Math.max(width,(bicycle?1.14:1.296)*sin*scale+width*cos*.5),
    height:((bicycle?1.15:1.3)*cos+.61*sin)*scale
  }
}
export function carFits(car:Footprint,traffic:readonly Footprint[],gap=0,previous?:Footprint,hit?:Contact){
  if(!roomFor(car,hit))return false
  for(const other of traffic){
    // Fallen bikes can pass below an airborne rider. Their wheels, bars
    // and saddles use the separate 3D contacts during release.
    if(previous&&car.long>2.1&&crowdsLimbs(other,previous,car,hit))return false
    const space=clearance(car,other)
    // Re-entering a populated street can leave a bumper already inside
    // another hull. Always let the driver back out of an existing overlap.
    if(space>=gap)continue
    if(previous){
      const before=clearance(previous,other)
      // The narrow axis stays constant while two parallel vehicles
      // slide apart lengthwise. Accept a tie only when moving apart.
      if(before<gap&&space>=before-1e-7&&(space>before+1e-7||
        distance(car.center,other.center)>distance(previous.center,other.center)))continue
    }
    if(hit)clearance(car,other,hit)
    return false
  }
  return true
}

// A car-sized gap between two rows of stalls is not necessarily a way
// out. Require an approach or an exit on the selected side of the road.
function hasExit(car:VehicleBody){
  for(const sign of [1,-1]){
    for(let d=2;d<=12;d+=2){
      const center=local(car.center,car.heading,0,d*sign)
      if(!roomFor({...car,center}))break
      if(d===12)return true
    }
  }
  return false
}

// Project onto the actual carriageway, favouring a right-hand lane aligned
// with the player. Check several slots to avoid landing inside a passing bus.
export function pickup(p:Point,heading:number,traffic:readonly Footprint[]){
  if(distance(p,carEntrance)<14.5){
    const car=vehicleBody('car',{...carEntrance},wanda.a-Math.PI/2)
    if(carFits(car,traffic,.3))return car
  }
  if(inMhGarage(p)){
    const {x}=mhPoint(p)
    const candidates=onMhRamp(p)?[p]:[Math.max(mhToe+4,x),51,80,111].map(u=>mhPosition(u,mhExitLane,-1))
    for(const center of candidates){
      const car=vehicleBody('car',{...center},-Math.PI/2)
      if(carFits(car,traffic,.22))return car
    }
    return
  }
  if(!floorIndex(p)&&distance(p,mhEntrance)<7.6){
    const car=vehicleBody('car',{...mhEntrance},Math.PI/2)
    if(carFits(car,traffic,.3))return car
  }
  if(inBasement(p)){
    const {x}=mallPoint(p),f=floorIndex(p)
    const candidates=[{...p}]
    if(!rampAt(p)){
      for(const u of [x,...(f===-1?[76,57,-10,-41,-90]:[-10,-38,-87,78,100])]){
        if((f===-1?u>52&&u<93:u<8)&&u> -116)candidates.push(mallPosition(u,exitLane,f))
        candidates.push(mallPosition(u,bypassZ,f))
      }
    }
    for(const center of candidates){
      const q=mallPoint(center)
      const towardExit=q.z< -7 ? q.x<12||f===-1||rampAt(center) : q.x<0||f===-1&&q.x<87
      const car=vehicleBody('car',center,wanda.a+(towardExit?1:-1)*Math.PI/2)
      if(carFits(car,traffic,.22))return car
    }
    return
  }
  if(floorIndex(p)>0)return
  for(const range of [12,48,145]){
    const candidates:{car:VehicleBody,score:number}[]=[]
    for(const l of roadSegmentsNear(p,range)){
      if(l.rank<1||l.rank>3)continue
      const t=clamp(((p.x-l.x)*l.dx+(p.z-l.z)*l.dz)*l.q)
      const line={x:l.x+t*l.dx,z:l.z+t*l.dz}
      if(distance(line,p)>range+l.w)continue
      const bearing=Math.atan2(l.dx,l.dz),one=l.road[4]
      const flip=!one&&Math.cos(bearing-heading)<0
      const a=flip?bearing+Math.PI:bearing
      // Alleys have no painted lanes. Elsewhere, try the kerb lane first.
      const lanes=l.rank===1?[l.w*(one?0:.47)]:laneLayout(l.road).centres
      const offset=lanes[lanes.length-1]
      const sides=lanes.length>1?lanes:offset?[offset,0]:[0]
      const score=Math.abs(angleDiff(heading,a))*1.7+(l.w<2.5?4:0)
      for(const shift of [0,3.45,-3.45,6.9,-6.9,10.35,-10.35]){
        const u=t+shift*Math.sqrt(l.q)*(flip?-1:1)
        if(u<0||u>1)continue
        if(l.w<=2.6&&!roomFor(vehicleBody('car',local(line,a,0,shift),a)))continue
        for(const side of sides){
          const center=local(line,a,-side,shift)
          candidates.push({car:vehicleBody('car',center,a),score:score+distance(center,p)+(side===offset?0:3)})
        }
      }
    }
    candidates.sort((a,b)=>a.score-b.score)
    for(const {car} of candidates)if(carFits(car,traffic,.51)&&hasExit(car))return car
  }
}

// Try the driver's door, then the other side and finally the two ends.
// A player parked flush against a rail must never step over it into water.
export function doorSpace(body:Footprint,traffic:readonly Footprint[]){
  const {center,heading,width,long}=body
  const fits=(x:number,z:number)=>{
    const point=local(center,heading,x,z)
    if(!isClear(point,.385)||traffic.some(v=>overlap(point,.414,v)))return
    const side=local(center,heading,clamp(x,-width/2,width/2),clamp(z,-long/2,long/2))
    if(!isClear(side,.08)||!isClear({x:(side.x+point.x)/2,z:(side.z+point.z)/2,y:center.y},.195))return
    return point
  }
  // A pillar and an angled neighbour can enclose a perfectly clear door.
  // Prefer a side from which the driver can walk past either bumper.
  function wayOut(x:number,z:number){
    for(const dir of [1,-1]){
      let u=z
      while(dir*u<long*.5+.54&&isClear(local(center,heading,x,u),.42))u+=dir*.28
      if(dir*u>=long*.5+.54)return true
    }
    return false
  }
  let fallback:Point|undefined
  for(const z of [.18,-.61,.65])for(const side of [1,-1]){
    const x=side*(width*.5+.61),q=fits(x,z)
    if(!q)continue
    if(!inBasement(center)||wayOut(x,z))return q
    fallback??=q
  }
  for(const side of [-1,1]){
    const q=fits(0,side*(long*.5+.63))
    if(q)return q
  }
  return fallback
}

export function axleGrade(p:Point,angle:number,front:number,rear:number){
  const a=groundHeight(local(p,angle,0,front)),b=groundHeight(local(p,angle,0,rear))
  const slope=clamp((a-b)/(front-rear),-.38,.38)
  return {height:b-rear*slope,slope}
}

// Integrate from the rear axle so the tail follows its own path on a bend.
// The signed speed also drives the gearbox, tyres, lights and camera.
export class Motorist extends RoadMotion{
  private readonly hit:Contact={nx:0,nz:0,arm:0}
  readonly rollover=new Rollover()
  detached=false
  readonly mass:number
  sinceHit=0
  severity=0
  fallAngle=0
  private fallRate=0
  private shove=0
  private slideTurn=0
  private reactionTime=0
  private width=sedan.width
  private length=sedan.long
  constructor(mass=1530){
    super()
    this.mass=mass
  }
  get twoWheels(){return this.mass<300}
  get fallen(){return this.twoWheels&&this.fallAngle!==0}
  dents?:Dents
  steer=0
  spin=0
  roll=0
  pitch=0
  braking=false
  reversing=false
  private delay=0
  private hold=0
  private brakingTime=0
  private freeSpin=0
  stop(){
    this.resetMotion()
    this.steer=this.roll=this.pitch=this.delay=this.hold=this.brakingTime=this.freeSpin=0
    this.braking=this.reversing=false
  }
  brake(){this.hold=.225}
  // The wheels may be moving in a different direction from the rider
  // at release. Gravity takes over once the bike is past balance.
  tip(side:number,rate:number,lean=0){
    if(!this.twoWheels||this.fallen)return
    this.fallAngle=side*Math.max(.008,Math.abs(lean))
    this.fallRate=side*clamp(rate,1.26,5.25)
  }
  get tipping(){return this.fallRate!==0}
  // A lane follower that reaches the player before coming to a stop
  // must finish braking under its own momentum, off the scripted path.
  strike(car:Footprint,hit:Contact,speed:number,turnRate:number,grip:number){
    this.width=car.width;this.length=car.long
    this.velocity=speed
    const inertia=(car.width**2+car.long**2)/12
    if(!this.collide(hit,car.heading,turnRate,0,this.mass,inertia,grip)){
      this.velocity=0
      return false
    }
    const delta=Math.hypot(this.velocity-speed,this.lateral)
    this.detached=true
    this.sinceHit=this.reactionTime=0
    this.severity=Math.max(this.severity,delta)
    if(this.twoWheels&&(delta>3.2||Math.abs(this.lateral)>1.94)){
      this.tip(Math.sign(-this.lateral)||Math.sign(this.yawRate)||1,delta*.46)
    }
    return true
  }
  // The other driver cannot instantly cancel an impulse by following the
  // next route point. Carry the velocity through a short reaction interval.
  dislodge(speed:number,side:number,turn:number,grip:number,delta=Math.abs(side),parked=false,arm=0){
    if(!this.detached||delta>.45){
      this.sinceHit=0
      this.reactionTime=parked||this.detached?0:.27
      this.kick(side,Math.sign(speed-this.velocity)*Math.sqrt(Math.max(0,delta*delta-side*side)))
    }
    this.severity=Math.max(this.severity,delta)
    this.detached=true
    this.velocity=speed
    this.lateral+=side
    this.yawRate+=turn
    if(this.twoWheels)this.shove+=delta
    if(this.twoWheels&&!this.fallen&&(parked?this.shove>.36:this.shove>3.2||Math.abs(side)>1.94)){
      // Ignore round-off at a perfectly square hit, or the same contact
      // could tip left at 60 Hz and right at 144 Hz.
      const sign=Math.abs(side)>.015?Math.sign(-side):Math.abs(turn)>.015?Math.sign(turn):arm>.005?-1:1
      this.tip(sign,delta*.46)
    }else if(this.fallen&&!this.fallRate){
      // A renewed push on a downed frame loads the bar and footrest on
      // the low side. Redirect part of the shove around that ground pivot.
      this.slideTurn+=Math.sign(this.fallAngle)*Math.min(.37,delta*.39/Math.max(1,this.speed))
    }
    if(this.mass===1530&&!this.rollover.tipped){
      // A broadside accelerates the cabin first. The reaction from
      // the far tyres acts against that sideways transfer.
      this.rollover.trip(-side,1.2,grip,6.5)
      this.freeSpin=speed/sedan.radius
    }
  }
  protected onImpact(hit:Contact,nx:number,nz:number,deltaV:number,side:number,grip:number){
    if(this.rollover.tipped||this.twoWheels)return
    const height=hit.height??(hit.other?.motion?1.2:2)
    this.dents=crush(this.dents,this.width,this.length,nx,nz,hit.arm,hit.span??0,deltaV,height,hit.runout)
    if(this.mass===1530&&(hit.height!==undefined||hit.other?.motion))this.rollover.trip(side,height,grip)
    if(this.rollover.active)this.freeSpin=this.velocity/sedan.radius
  }
  private land=(speed:number,x:number,y:number)=>{
    this.impact=Math.max(this.impact,clamp((speed-1)/6))
    if(y<.16)return
    const roof=y>1.2,severity=clamp((speed-1.25)/6)
    this.dents=addDent(this.dents,{x,y,z:roof?-.36:0,span:roof?.46:1.32,
      dx:roof?0:-Math.sign(x)*severity*.22,dy:roof?-severity*.19:0,dz:0})
  }
  // Recheck the projected body as the roof swings past a rail. A wider
  // projection can displace the centre by the added support distance,
  // but cannot teleport the car through another wall or passing vehicle.
  private reproject(car:Footprint,next:Footprint,traffic:readonly Footprint[],
    width=this.rollover.width,height=this.rollover.height){
    const p=car.center
    next.heading=car.heading
    next.width=width
    next.height=height
    next.center.x=p.x;next.center.z=p.z
    if(next.width>car.width||next.height>(car.height??1.55)){
      // At a kerb joint the first outward normal can still touch the
      // adjacent face. Resolve both, limiting the total correction.
      const extra=Math.max(0,next.width-car.width)*.5
      for(let i=0;!carFits(next,traffic,0,car,this.hit);i++){
        if(i===4||!extra){
          next.width=car.width;next.height=car.height
          return false
        }
        const {nx,nz}=this.hit
        next.center.x+=nx*(extra+.0005);next.center.z+=nz*(extra+.0005)
      }
      p.x=next.center.x;p.z=next.center.z
    }
    car.width=next.width;car.height=next.height
    return true
  }
  private slide(car:Footprint,next:Footprint,dt:number,grip:number,traffic:readonly Footprint[]){
    const roll=this.rollover
    // Free wheels coast down once they have lost their rolling contact.
    this.spin+=this.freeSpin*dt
    this.freeSpin=Math.abs(this.freeSpin)<.04?0:this.freeSpin*Math.exp(-1.68*dt)
    this.steer=this.pitch=this.roll=this.dip=this.sway=0
    this.reversing=this.braking=false
    this.delay=this.hold=this.brakingTime=0
    if(roll.active){
      const {angle,y}=roll
      roll.advance(dt,this,grip,this.land)
      if(!this.reproject(car,next,traffic))roll.block(angle,y)
    }else{
      const speed=this.speed,k=speed?Math.max(0,1-5.6*grip*dt/speed):0
      this.velocity*=k;this.lateral*=k
      this.yawRate*=Math.exp(-3.4*grip*dt)
      if(!k||Math.abs(this.yawRate)<.005)this.yawRate=0
    }
    this.scrape=roll.tipped&&roll.grounded&&Math.cos(roll.angle)<.73?clamp(this.speed/13):0
    if(!this.speed&&!this.yawRate)return 0
    return this.move(car,next,dt,this.velocity*dt,0,grip,traffic)
  }
  private move(car:Footprint,next:Footprint,dt:number,ds:number,curve:number,grip:number,traffic:readonly Footprint[]){
    const p=car.center,hit=this.hit
    let travel=0
    // A first impact may send the car along the barrier into a second
    // face. Spend the remaining time on that slide, testing the full hull
    // again. Bound the work at tight corners and never accept an overlap.
    for(let pass=0;pass<3;pass++){
      const a=car.heading,turn=ds*curve,mid=a+turn*.5
      const twist=this.yawRate*dt,side=this.lateral*dt
      const x=Math.sin(mid)*ds+Math.cos(mid)*side-sedan.rear*(Math.sin(a+turn)-Math.sin(a))
      const z=Math.cos(mid)*ds-Math.sin(mid)*side-sedan.rear*(Math.cos(a+turn)-Math.cos(a))
      next.heading=a+turn+twist
      next.center.x=p.x+x;next.center.z=p.z+z
      const free=carFits(next,traffic,0,car,hit)
      let fraction=1
      if(!free){
        // Refine only rejected steps to sub-millimetre precision. This
        // also selects the first face when several obstacles are close.
        let hi=1
        fraction=0
        const span=Math.abs(x)+Math.abs(z)+Math.abs(turn+twist)*car.long*.5
        // Probe just ahead first: sustained contact usually needs
        // only that one test instead of a full search on every tick.
        let t=.00045/span
        while((hi-fraction)*span>.00045){
          next.center.x=p.x+x*t;next.center.z=p.z+z*t
          next.heading=a+(turn+twist)*t
          if(carFits(next,traffic,0,car,hit))fraction=t
          else hi=t
          t=(hi+fraction)*.5
        }
      }
      p.x+=x*fraction;p.z+=z*fraction
      car.heading=a+(turn+twist)*fraction
      this.rotateFrame(twist*fraction)
      travel+=(side?Math.hypot(ds,side):Math.abs(ds))*fraction
      if(!this.rollover.tipped)this.spin+=ds*fraction/sedan.radius
      if(free)break
      const inertia=(this.width**2+this.length**2)/12
      const changed=this.collide(hit,car.heading,this.velocity*curve,sedan.rear,this.mass,inertia,grip)
      if(this.impact||!this.speed)this.brakingTime=.26
      if(!this.speed&&!this.yawRate)break
      dt*=1-fraction
      ds=this.velocity*dt
      if(!changed||pass===2){
        // When both corners run flush, neither can rotate any farther
        // into the rail. Keep the remaining tangential travel if clear.
        const s=Math.sin(car.heading),c=Math.cos(car.heading)
        const parallel=hit.nx*c-hit.nz*s
        const slide=parallel*ds-(hit.nx*s+hit.nz*c)*this.lateral*dt
        if(Math.abs(slide)<1e-7)break
        next.heading=car.heading
        next.center.x=p.x-hit.nz*slide
        next.center.z=p.z+hit.nx*slide
        if(carFits(next,traffic,0,car)){
          p.x=next.center.x;p.z=next.center.z
          travel+=Math.abs(slide)
          if(!this.rollover.tipped)this.spin+=slide*parallel/sedan.radius
        }
        break
      }
    }
    return travel
  }
  private coast(car:Footprint,next:Footprint,dt:number,grip:number,traffic:readonly Footprint[]){
    this.sinceHit+=dt
    if(this.twoWheels)this.shove*=Math.exp(-2*dt)
    if(this.rollover.tipped)return this.slide(car,next,dt,grip,traffic)
    if(this.fallRate){
      const previous=this.fallAngle
      this.fallRate+=Math.sin(this.fallAngle)*15*dt
      this.fallAngle+=this.fallRate*dt
      const bicycle=this.mass<60,limit=tipLimit(bicycle)
      if(Math.abs(this.fallAngle)>=limit){
        this.fallAngle=Math.sign(this.fallAngle)*limit
        if(Math.abs(this.fallRate)>2){
          this.lateral*=.79;this.velocity*=.79
        }
        this.fallRate=Math.abs(this.fallRate)>.8?-this.fallRate*.135:0
      }
      // A fallen two-wheeler occupies the width from tyres to handlebars.
      const projection=bikeProjection(bicycle,this.width,car.long,this.fallAngle)
      if(!this.reproject(car,next,traffic,projection.width,Math.min(car.height??1.55,projection.height))){
        this.fallAngle=previous
        // A frame wedged between two solid faces can settle against a
        // wall. Retry the projection only while it is still sliding.
        this.fallRate=this.speed>.18?Math.sign(previous)*.27:0
      }
    }
    if(!this.speed&&!this.yawRate){this.settle(dt,grip);return 0}
    const old=this.velocity,side=this.lateral
    this.settle(dt,grip,!this.fallen)
    if(this.fallen){
      // A falling fork steers the front wheel towards the low side.
      // Once on the ground, sliding friction acts in both axes together.
      const steer=Math.sign(this.fallAngle)*Math.min(1.12,Math.abs(this.fallRate)*.29)*dt
      this.rotateFrame(this.slideTurn)
      this.slideTurn=0
      this.rotateFrame(steer)
      this.yawRate-=steer*2.4
      const speed=this.speed
      const k=Math.max(0,1-(5.3*grip/Math.max(.01,speed)+.012*speed)*dt)
      this.velocity*=k;this.lateral*=k
    }else{
      // A tyre's longitudinal and lateral forces share one grip budget.
      const brake=this.sinceHit<this.reactionTime?1.5:this.mass>5000?6.8:8.65
      const room=Math.sqrt(Math.max(0,(9.45*grip*dt)**2-(side-this.lateral)**2))
      const force=Math.min(room,brake*grip*dt)
      this.velocity-=clamp(this.velocity,-force,force)
    }
    this.braking=this.sinceHit>=this.reactionTime
    return this.move(car,next,dt,(old+this.velocity)*.5*dt,0,grip,traffic)
  }
  advance(car:Footprint,dt:number,turn:number,input:number,brake:boolean,wet:number,traffic:readonly Footprint[],afterStep?:AfterStep){
    this.beginFrame()
    if(this.rollover.rest&&!this.speed&&!this.yawRate&&!this.freeSpin){
      this.scrape=0
      return 0
    }
    const p=car.center,grade=this.detached?0:axleGrade(p,car.heading,sedan.front,sedan.rear).slope
    const grip=1-.255*clamp(wet)
    const offRoad=!this.detached&&(inBasement(p)||distance(p,carEntrance)<16||nearestRoad(p,false,1,3).distance>1.4)
    if(!this.rollover.tipped&&(!this.fallen||this.length!==car.long)){
      this.width=car.width;this.length=car.long
    }
    const limit=offRoad?5.58:roadSpeeds.car/3.6
    // Keep bumper motion close to 18 cm per collision test at high speeds.
    const n=Math.max(1,Math.ceil(dt*Math.max(this.rollover.active?240:120,this.speed/.18))),step=dt/n
    const next={...car,center:{...p}}
    const lock=clamp(-turn,-1,1),pedal=clamp(input,-1,1)
    let travel=0
    for(let i=0;i<n;i++){
      if(this.detached){
        travel+=this.coast(car,next,step,grip,traffic)
        continue
      }
      if(this.rollover.tipped){
        travel+=this.slide(car,next,step,grip,traffic)
        afterStep?.(step,car)
        continue
      }
      this.settle(step,grip)
      this.hold=Math.max(0,this.hold-step)
      const old=this.velocity,stop=brake||this.hold>0||this.emergency>0
      if(stop||pedal>=-.06)this.delay=0
      else if(old>.02)this.delay=.29
      else this.delay=Math.max(0,this.delay-step)
      this.reversing=!stop&&pedal<-.06&&this.delay===0
      // Steering is limited by lateral grip below. It must never apply
      // the brakes or lower the throttle target on its own.
      const target=stop?0:this.reversing?pedal*4.2:Math.max(0,pedal)*limit
      const brakeOn=stop||old*target<0||this.delay>0
      const coast=Math.abs(target)<Math.abs(old)
      const drag=offRoad?4.5:2.37
      const force=brakeOn?9.28:coast?drag:this.reversing?2.68:5.85/(1+Math.abs(old)*.033)
      const change=Math.max(.42,force*grip-clamp(9.81*grade,-2.4,2.4)*Math.sign(target-old))
      const speed=this.velocity=old+clamp(target-old,-change*step,change*step)
      const maxAngle=Math.min(.657,Math.atan(7.36*grip*wheelbase/(speed*speed+.001)))
      this.steer=clamp(damp(this.steer,lock*maxAngle,lock?6.9:10.8,step),-maxAngle,maxAngle)
      const curvature=Math.tan(this.steer)/wheelbase
      const ds=(old+speed)*.5*step
      if(ds||this.lateral||this.yawRate)travel+=this.move(car,next,step,ds,curvature,grip,traffic)
      const acceleration=clamp((this.velocity-old)/step,-change,change)
      this.brakingTime=Math.max(0,this.brakingTime-step)
      if(this.velocity>=0||this.reversing)this.recoiling=false
      this.braking=brakeOn||this.brakingTime>0||this.recoiling
      this.roll=damp(this.roll,this.velocity**2*curvature*.007,6,step)
      this.pitch=damp(this.pitch,-acceleration*.0039,7.7,step)
      afterStep?.(step,car)
    }
    return travel
  }
}
