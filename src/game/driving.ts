import { local, nearestRoad, roadSegmentsNear } from '../geo/city.ts'
import { angleDiff, clamp, damp, distance, type Point } from './math.ts'
import { clearance, overlap, type Contact, type Footprint } from './contact.ts'
import { isClear, roomFor } from './physics.ts'
import { RoadMotion } from './impact.ts'
import { Rollover, sedan } from './rollover.ts'
import { addDent, crush, type Dents } from './damage.ts'
import { groundHeight } from './town.ts'

export type Transport='foot'|'bicycle'|'scooter'|'car'
export type VehicleKind=Exclude<Transport,'foot'>
export type VehicleBody=Footprint&{kind:VehicleKind}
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
const yawInertia=(sedan.width**2+sedan.long**2)/12
export function vehicleBody(kind:VehicleKind,center:Point,heading:number):VehicleBody{
  return {kind,center,heading,width:kind==='car'?sedan.width:kind==='scooter'?.745:.61,
    long:kind==='car'?sedan.long:kind==='scooter'?1.904:1.82}
}
export function carFits(car:Footprint,traffic:readonly Footprint[],gap=0,previous?:Footprint,hit?:Contact){
  if(!roomFor(car,hit))return false
  for(const other of traffic){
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
      const offset=one?(l.w>5?l.w*.43:0):l.w*(l.rank===3?.39:.47)
      const score=Math.abs(angleDiff(heading,a))*1.7+(l.w<2.5?4:0)
      for(const shift of [0,3.45,-3.45,6.9,-6.9,10.35,-10.35]){
        const u=t+shift*Math.sqrt(l.q)*(flip?-1:1)
        if(u<0||u>1)continue
        if(l.w<=2.6&&!roomFor(vehicleBody('car',local(line,a,0,shift),a)))continue
        for(const side of offset?[offset,0]:[0]){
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
    if(!isClear(side,.08)||!isClear({x:(side.x+point.x)/2,z:(side.z+point.z)/2},.195))return
    return point
  }
  for(const z of [.18,-.61,.65])for(const side of [1,-1]){
    const q=fits(side*(width*.5+.61),z)
    if(q)return q
  }
  for(const side of [-1,1]){
    const q=fits(0,side*(long*.5+.63))
    if(q)return q
  }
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
  // A heavy broadside can dislodge a traffic sedan from its scripted
  // lane. It then uses the same skid, roll and braking model as the player.
  dislodge(speed:number,side:number,turn:number,grip:number){
    this.detached=true
    this.velocity=speed
    this.lateral+=side
    this.yawRate+=turn
    if(!this.rollover.tipped){
      // A broadside accelerates the cabin first. The reaction from
      // the far tyres acts against that sideways transfer.
      this.rollover.trip(-side,1.2,grip,6.5)
      this.freeSpin=speed/sedan.radius
    }
  }
  protected onImpact(hit:Contact,nx:number,nz:number,deltaV:number,side:number,grip:number){
    if(this.rollover.tipped)return
    const height=hit.height??(hit.other?.motion?1.2:2)
    this.dents=crush(this.dents,sedan.width,sedan.long,nx,nz,hit.arm,hit.span??0,deltaV,height,hit.runout)
    if(hit.height!==undefined||hit.other?.motion)this.rollover.trip(side,height,grip)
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
  private reproject(car:Footprint,next:Footprint,traffic:readonly Footprint[]){
    const roll=this.rollover,p=car.center
    next.heading=car.heading
    next.width=roll.width
    next.height=roll.height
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
        const span=Math.abs(x)+Math.abs(z)+Math.abs(turn+twist)*sedan.long*.5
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
      const changed=this.collide(hit,car.heading,this.velocity*curve,sedan.rear,1530,yawInertia,grip)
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
  advance(car:Footprint,dt:number,turn:number,input:number,brake:boolean,wet:number,traffic:readonly Footprint[]){
    this.beginFrame()
    if(this.rollover.rest&&!this.speed&&!this.yawRate&&!this.freeSpin){
      this.scrape=0
      return 0
    }
    const p=car.center,grade=axleGrade(p,car.heading,sedan.front,sedan.rear).slope
    const grip=1-.255*clamp(wet)
    const offRoad=nearestRoad(p,false,1,3).distance>1.4
    const limit=offRoad?5.58:roadSpeeds.car/3.6
    // Keep bumper motion close to 18 cm per collision test at high speeds.
    const n=Math.max(1,Math.ceil(dt*Math.max(this.rollover.active?240:120,this.speed/.18))),step=dt/n
    const next={...car,center:{...p}}
    const lock=clamp(-turn,-1,1),pedal=clamp(input,-1,1)
    let travel=0
    for(let i=0;i<n;i++){
      if(this.rollover.tipped){
        travel+=this.slide(car,next,step,grip,traffic)
        continue
      }
      this.settle(step,grip)
      this.hold=Math.max(0,this.hold-step)
      const old=this.velocity,stop=brake||this.hold>0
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
    }
    return travel
  }
}
