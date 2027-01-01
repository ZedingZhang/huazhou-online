import { availableFlight, availableLift, flightRun, floorIndex, heightOf, inBasement, landing, laneOffset, layers,
  flightPosition, flightYaw, liftDoor, mallYaw, restoreMallPosition, rideTime, type Flight } from './mallLevels.ts'
import { retailSpot } from './retail.ts'
import { inMaohe, mhDoor, mhFloors, mhGlass, mhGlassDoor, mhLevels } from './maohe.ts'
import { apart, clamp, damp, distance, angleDiff, mix, type Point } from './math.ts'
import { overlap, sidestep, waitToCross, type Footprint, type Pedestrian } from './contact.ts'
import { advancePedestrian, pedestrian, startFall, type Reaction } from './pedestrian.ts'
import { alignFall, LooseBike } from './spill.ts'
import { Rider, constrainBike, cycle, frontHub, rearHub } from './riding.ts'
import { axleGrade, carFits, doorSpace, Motorist, pickup, vehicleBody, type AfterStep, type VehicleBody, type VehicleKind } from './driving.ts'
import { groundHeight } from './town.ts'
import { constrain, isClear } from './physics.ts'
import { settle } from './underpass.ts'
import { Directions } from './roadRoute.ts'
import { previewRoute } from './navigation.ts'
import type { Progress } from './progress.ts'

const walkingPace=1.935,runningPace=5.3

// The kinematics controller also runs headlessly. Facing, acceleration, stamina,
// path following and collision steps are shared by the browser and route tests.
export class Motion {
  protected state:Progress
  protected y=0
  protected vy=0
  protected pitch=.068
  protected shake=0
  protected waving=0
  protected looking=false
  protected sightseeing=0
  private vx=0
  private vz=0
  private lastStep=0
  private tired=false
  private wasMoving=false
  private tour:Point[]=[]
  private destination?:Point
  private stuck=0
  waitingTraffic=false
  readonly rider=new Rider()
  protected lookHold=0
  traffic:readonly Footprint[]=[]
  streetUsers?:readonly Footprint[]
  afterStep?:AfterStep
  readonly directions=new Directions()
  readonly motor=new Motorist()
  get parked(){return this.state.parked}
  private set parked(body:VehicleBody|undefined){
    this.state.parked=body
    this.loose=undefined
  }
  protected walker:Pedestrian
  private activeBike?:VehicleBody
  private reacted?:Reaction
  loose?:LooseBike
  onKnock?:(r:Reaction)=>void
  get reaction(){return this.walker.reaction}
  get recovering(){return !!this.reaction}
  // The controlled person and the vehicle left in the street are two
  // different collision targets. Only an occupied car shields the driver.
  get exposed():Footprint|undefined{
    const {position,heading,transport}=this.state
    if(transport==='car')return
    if(transport==='foot'){
      const w=this.walker
      w.center=position
      if(!w.reaction){
        w.heading=heading;w.vx=this.vx;w.vz=this.vz
      }
      return w
    }
    if(!this.activeBike||this.activeBike.kind!==transport){
      const v=this.activeBike=vehicleBody(transport,position,heading)
      // Knees and feet project past the narrower bicycle frame.
      v.width=Math.max(.708,v.width)
      v.motion={mass:this.rider.mass,speed:0,stopLight:0,rider:this.rider}
    }
    const bike=this.activeBike
    bike.center=position;bike.heading=heading
    bike.motion!.speed=this.rider.velocity
    return bike
  }
  private car?:VehicleBody
  get transport(){return this.state.transport}
  get driving(){return this.transport==='car'}
  get ride(){return this.transport==='scooter'||this.transport==='bicycle'}
  get mounted(){return this.transport!=='foot'}
  get body(){return this.car??this.loose?.body??this.parked}
  get driveState(){return this.driving?this.motor:this.rider}
  get byVehicle(){
    const p=this.state.position,v=this.parked
    if(this.recovering||this.loose?.moving||!v||apart(p,v.center))return
    if(distance(p,v.center)<(v.kind==='car'?3.65:2.4))return v.kind
  }
  running=false
  speed=0
  constructor(state:Progress){
    this.state=state
    restoreMallPosition(state.position)
    settle(state.position)
    if(state.parked)settle(state.parked.center)
    this.walker=pedestrian(state.position,state.heading)
    this.walker.width=this.walker.long=.682
    this.motor.dents=state.carDents
    this.rider.bicycle=state.transport==='bicycle'
    if(this.parked?.fallen){
      this.loose=new LooseBike(this.parked)
      if(overlap(state.position,.341,this.parked)){
        const side=doorSpace(this.parked,[])
        if(side)Object.assign(state.position,side)
      }
    }
    if(this.parked&&(!carFits(this.parked,[])||overlap(state.position,.341,this.parked)))this.parked=undefined
    if(this.driving){
      const body=vehicleBody('car',state.position,state.heading)
      if(state.carRest){
        const roll=this.motor.rollover
        roll.reset(state.carRest)
        body.width=roll.width;body.height=roll.height
        if(!carFits(body,[])){
          roll.reset()
          state.carRest=undefined
          body.width=roll.width;body.height=roll.height
        }
      }
      if(carFits(body,[]))this.car=body
      else state.transport='foot'
    }
  }
  private flight?: Flight & {start:Point,elapsed:number}
  get escalator(){return this.flight}
  get boarding(){return !this.mounted&&!this.recovering&&!this.flight?availableFlight(this.state.position):undefined}
  get lift(){return !this.mounted&&!this.recovering&&!this.flight?availableLift(this.state.position):undefined}
  board(){
    const f=this.boarding
    if(!f||this.y>.04||this.loose?.moving)return false
    this.cancel()
    this.stop()
    this.vy=this.y=this.sightseeing=0
    this.flight={...f,start:{...this.state.position},elapsed:0}
    return true
  }
  takeLift(floor:number){
    const x=this.lift
    const mh=inMaohe(this.state.position),glass=mh&&x===mhGlass.x
    if(x===undefined||!(glass?mhFloors:mh?mhLevels:layers).includes(floor)||floor===floorIndex(this.state.position))return false
    this.stop()
    this.y=this.vy=this.sightseeing=0
    const s=this.state
    Object.assign(s.position,glass?mhGlassDoor(floor):mh?mhDoor(floor):liftDoor(x,floor))
    s.yaw=glass?-Math.PI/2:mh?Math.PI:mallYaw(Math.PI)
    s.heading=Math.PI-s.yaw
    this.pitch=.095
    return true
  }
  private carry(dt:number){
    const s=this.state,f=this.flight!
    const {bank,dir,from,start}=f
    const t=clamp((f.elapsed+=dt)/rideTime)
    const along=clamp((t-.1)/.8)
    const x=bank.x+dir*(flightRun*(along-.5)+1.78*clamp((t-.9)/.1))
    const q=flightPosition(bank,x,bank.z-dir*laneOffset)
    const align=clamp(10*t)
    s.position.x=mix(start.x,q.x,align)
    s.position.z=mix(start.z,q.z,align)
    s.position.y=mix(heightOf(from),heightOf(from+dir),along)
    s.heading+=angleDiff(s.heading,Math.PI-flightYaw(bank,dir*Math.PI/2))*clamp(dt*9)
    if(t<.1)s.yaw+=angleDiff(s.yaw,Math.PI-s.heading)*clamp(dt*8)
    if(t>=1)this.flight=undefined
  }
  resetTransport(){
    this.flight=undefined
    this.walker.reaction=this.reacted=undefined
    this.activeBike=undefined
    this.stop()
    this.cancel()
    this.motor.rollover.reset()
    this.state.carRest=undefined
    this.car=this.parked=undefined
    this.state.transport='foot'
    this.rider.bicycle=false
  }
  get canRepair(){
    return this.driving&&!this.motor.rollover.active&&this.speed<.45&&
      !!(this.motor.rollover.rest||this.motor.dents?.length)
  }
  repair(){
    if(!this.canRepair)return false
    const s=this.state,p=s.position,traffic=this.streetUsers??this.traffic
    // Right an overturned car on a clear stretch of road. If the slot is
    // busy, the upright footprint can also fit where the car came to rest.
    const slot=this.motor.rollover.rest?pickup(p,s.heading,traffic):undefined
    const body=slot??vehicleBody('car',p,s.heading)
    if(!carFits(body,traffic))return false
    this.stop()
    this.motor.rollover.reset()
    this.motor.dents=s.carDents=undefined
    s.carRest=undefined
    if(p!==body.center){
      delete p.y
      Object.assign(p,body.center)
    }
    s.heading=body.heading;s.yaw=Math.PI-s.heading
    this.car=vehicleBody('car',p,s.heading)
    return true
  }
  // One personal vehicle is on the street at a time. Leave it beside the
  // player on dismount, or call it back after walking away.
  toggleRide(kind:VehicleKind='scooter'){
    if(this.flight||floorIndex(this.state.position)>0||this.recovering||this.loose?.moving||this.y>.01||this.vy>0||this.driving&&this.motor.rollover.tipped)return false
    const s=this.state,p=s.position
    if(s.transport===kind){
      const parked=vehicleBody(kind,{...p},s.heading)
      const door=doorSpace(parked,this.traffic)
      this.resetTransport()
      if(door){p.x=door.x;p.z=door.z;settle(p);this.parked=parked}
      return true
    }
    if(!this.mounted&&retailSpot(p))return false
    let next=this.byVehicle===kind?this.parked:undefined
    if(kind==='car'){
      next??=pickup(p,s.heading,this.streetUsers??this.traffic)
      if(!next||!carFits(next,this.traffic))return false
    }
    this.resetTransport()
    if(next){
      delete p.y
      Object.assign(p,next.center)
      settle(p)
      s.heading=next.heading
    }
    s.transport=kind
    if(kind==='car')this.car=vehicleBody('car',p,s.heading)
    else{
      this.rider.bicycle=kind==='bicycle'
      constrainBike(p,s.heading,this.traffic)
    }
    s.yaw=Math.PI-s.heading
    this.lookHold=this.waving=this.sightseeing=0
    this.looking=false
    return true
  }
  jump(){
    if(this.flight||this.recovering||this.mounted||this.y>.001)return false
    this.vy=5.46
    return true
  }
  wave(){if(!this.recovering)this.waving=1.32}
  stop(){
    this.rider.stop()
    this.motor.stop()
    this.vx=0;this.vz=0
    this.speed=0
    this.running=false
    this.wasMoving=false
  }
  get path():readonly Point[]{return this.driving?this.directions.path:this.tour}
  get planning(){return this.destination!==undefined}
  get guiding(){return this.directions.active||this.planning||this.tour.length>0}
  protected onArrival?(destination:Point):void
  guide(to:Point){
    if(this.flight||this.recovering||this.loose?.moving)return false
    if(this.mounted&&(floorIndex(to)||floorIndex(this.state.position)))return false
    if(this.driving)return this.directions.start(this.state.position,this.state.heading,to)
    if(this.parked&&!inBasement(this.parked.center))this.parked=undefined
    this.cancel()
    this.destination={...to}
    this.stuck=0
    // Accept a cached map preview immediately. Start at most one search
    // slice in an input handler, then continue on animation frames.
    this.plan(0)
    return this.guiding
  }
  private plan(budgetMs:number){
    const path=previewRoute(this.state.position,this.destination!,budgetMs,this.parked)
    // Keep the start fixed until the next slice, even if the player was
    // coasting on a scooter. Steering and braking still cancel immediately.
    if(!path){this.stop();return}
    this.destination=undefined
    this.tour=path.length>1?path.slice(1):path
  }
  cancel(){this.waitingTraffic=false;this.tour=[];this.destination=undefined;this.directions.clear()}
  brake(){
    if(!this.mounted)return
    if(!this.driving)this.cancel()
    this.driveState.brake()
  }
  protected grade(){
    const {position,heading}=this.state
    return this.rider.bicycle?axleGrade(position,heading,cycle.front,cycle.rear):axleGrade(position,heading,frontHub,rearHub)
  }
  // Called both after the player's own contact step and when the traffic
  // advances into the player. A single impulse can only dismount once.
  resolveImpact(){
    const s=this.state,r=this.rider,w=this.walker
    if(r.unseat&&this.ride){
      const kind=r.bicycle?'bicycle':'scooter'
      const saved=vehicleBody(kind,{...s.position},s.heading)
      const bike=new LooseBike(saved)
      w.center=s.position
      if(bike.release(w,r,r.unseat,this.streetUsers??this.traffic)){
        this.parked=saved
        this.loose=bike
      }
      s.transport='foot'
      this.activeBike=undefined
      r.bicycle=false
    }
    const hit=w.reaction
    if(!hit||hit===this.reacted)return
    const first=!this.reacted||!this.reacted.fall&&hit.fall
    this.reacted=hit
    hit.lift=Math.max(this.y,hit.lift)
    startFall(w,this.streetUsers??this.traffic,this.body)
    this.y=this.vy=this.waving=this.shake=this.sightseeing=0
    this.stop()
    this.cancel()
    if(first)this.onKnock?.(hit)
  }
  private slide(dt:number){
    const s=this.state,w=this.walker,traffic=this.streetUsers??this.traffic
    const wet=this.rider.wetness
    const n=Math.ceil(dt*240)
    for(let i=0;i<n;i++){
      const step=dt/n
      this.loose?.advance(step,wet,traffic,w)
      if(w.reaction){
        advancePedestrian(w,step,wet,traffic,this.loose?this.loose.solid:this.parked,this.loose?.body)
        this.loose?.separate(w,step,traffic)
        alignFall(w,step,traffic,this.loose?this.loose.solid:this.parked)
        s.heading=w.heading
        if(!w.reaction){
          this.reacted=undefined
          if(this.loose&&!this.loose.solid&&overlap(s.position,.341,this.loose.body))this.parked=undefined
        }
      }
      this.afterStep?.(step,w,this.body)
      this.resolveImpact()
    }
  }
  private drive(dt:number,turn:number,throttle:number,brake:boolean){
    const s=this.state,p=s.position,r=this.rider
    const bike=this.afterStep&&this.exposed
    this.vx=this.vz=0
    const steps=Math.max(1,Math.ceil(dt*Math.max(90,r.speed/.15))),tick=dt/steps
    const grade=this.grade()
    let travelled=0
    for(let i=0;i<steps;i++){
      const delta=r.drive(tick,turn,throttle,brake,grade.slope)
      const x=p.x,z=p.z
      s.heading+=r.move(p,s.heading,delta,tick,this.traffic,throttle>.05)
      travelled+=Math.hypot(p.x-x,p.z-z)
      if(bike){
        bike.heading=s.heading;bike.motion!.speed=r.velocity
        this.afterStep!(tick,bike)
      }
      if(r.unseat){
        s.totalMeters+=travelled
        this.resolveImpact()
        this.slide(tick*(steps-i-1))
        return
      }
    }
    s.totalMeters+=travelled
    this.speed=r.speed
    if(this.speed>.3&&this.lookHold<=0){
      s.yaw+=angleDiff(s.yaw,Math.PI-s.heading)*(1-Math.exp(-dt*4.9))
    }
  }
  move(dt:number,t:number,horizontal:number,forward:number,run:boolean,brake=false){
    if(this.flight){this.carry(dt);return null}
    const event=this.step(dt,t,horizontal,forward,run,brake)
    settle(this.state.position)
    return event
  }
  private step(dt:number,t:number,horizontal:number,forward:number,run:boolean,brake:boolean):'step'|'stuck'|'arrived'|'land'|'unreachable'|null {
    const s=this.state,p=s.position,az=s.yaw
    this.resolveImpact()
    const recovering=this.recovering
    if(recovering||this.loose?.moving){
      // Use the actual landing for the thud and wet-road splash, even
      // when the ground is reached several frames after the impact.
      const hit=this.reaction
      const landed=()=>hit?.ragdoll?hit.ragdoll.landed:!!hit&&hit.age>=.39&&!hit.lift
      const falling=hit?.fall&&!landed()
      this.slide(dt)
      if(falling&&landed())return 'land'
      if(recovering||this.recovering)return null
    }
    let dx=Math.cos(az)*horizontal+Math.sin(az)*forward
    let dz=Math.sin(az)*horizontal-Math.cos(az)*forward
    let result:ReturnType<Motion['move']>=null
    if(!this.driving&&this.guiding&&(dx||dz||brake&&this.ride))this.cancel()
    this.lookHold=this.looking?1.65:Math.max(0,this.lookHold-dt)
    if(this.car){
      s.boost=Math.max(0,s.boost-dt)
      s.energy=clamp(s.energy+dt*12,0,100)
      s.totalMeters+=this.motor.advance(this.car,dt,horizontal,forward,brake,this.rider.wetness,this.traffic,this.afterStep)
      this.speed=this.motor.speed
      if(this.motor.dents)s.carDents=this.motor.dents
      if(this.motor.rollover.rest)s.carRest=this.motor.rollover.rest
      s.heading=this.car.heading
      const routeEvent=this.directions.step(p,s.heading,t)
      if(this.speed>.15&&this.lookHold<=0)s.yaw+=angleDiff(s.yaw,Math.PI-s.heading)*(1-Math.exp(-dt*5.5))
      this.looking=false
      return routeEvent??null
    }
    if(this.parked&&!inBasement(this.parked.center)&&distance(p,this.parked.center)>42)this.parked=undefined
    if(this.planning){
      this.plan(3)
      if(!this.guiding)result='unreachable'
    }
    this.rider.beginFrame()
    const beforeHeading=s.heading
    if(this.tour.length){
      const last=this.tour[this.tour.length-1]
      const d=distance(p,last)
      if(!apart(p,last)&&d<(isClear(last,1.55)?.93:.631)) {
        this.stop()
        this.cancel()
        this.onArrival?.(last)
        result='arrived'
      }else {
        if(this.tour.length>1&&!apart(p,this.tour[0])&&distance(p,this.tour[0])<(this.ride?.79:.52))this.tour.shift()
        const next=this.tour[0]
        if(distance(p,next)<.66&&floorIndex(next)!==floorIndex(p)&&this.lift!==undefined){
          this.takeLift(floorIndex(next))
          this.stuck=0
          return null
        }
        dx=next.x-p.x;dz=next.z-p.z
        const l=Math.hypot(dx,dz)||1
        dx/=l;dz/=l
        this.waitingTraffic=!this.ride&&waitToCross(p,dx,dz,this.tired?walkingPace:runningPace,l,this.streetUsers??this.traffic)
        if(this.waitingTraffic){
          dx=dz=0
        }else for(const car of this.traffic){
          const side=sidestep(p,dx,dz,this.ride?.54:.341,car)
          if(side){dx=side.x;dz=side.z;break}
        }
        if(!this.looking&&!this.waitingTraffic)s.yaw+=angleDiff(s.yaw,Math.atan2(dx,-dz))*clamp(dt*5.47)
      }
    }
    this.looking=false
    const input=Math.hypot(dx,dz)
    const active=input>.035
    if(s.energy>18)this.tired=false
    this.running=(run||this.guiding)&&active&&!this.tired&&!this.ride
    s.boost=Math.max(0,s.boost-dt)
    if(this.running&&s.boost===0) {
      s.energy=clamp(s.energy-dt*6.3,0,100)
      if(!s.energy)this.tired=true
    }else s.energy=clamp(s.energy+dt*(active?6.5:14.2),0,100)
    if(active) {
      if(this.sightseeing>0){
        this.sightseeing=damp(this.sightseeing,0,4.9,dt)
        this.pitch=damp(this.pitch,.068,4.9,dt)
        if(this.sightseeing<.01)this.sightseeing=0
      }
      if(!this.ride||this.guiding){
        const target=Math.atan2(dx,dz)
        s.heading+=angleDiff(s.heading,target)*(1-Math.exp(-(this.ride?8.6:17)*dt))
      }
      this.waving=0
    }
    if(this.ride&&!this.tour.length){
      if(this.planning)return null
      this.drive(dt,horizontal,forward,brake)
      return result
    }
    let top=this.running?runningPace:walkingPace
    if(!this.ride&&active&&this.y<.01){
      const h=groundHeight(p)
      if(h>.028){
        const scale=.58/input
        const rise=groundHeight({x:p.x+dx*scale,z:p.z+dz*scale,y:p.y})-h
        // Shorter climbing strides, with a smaller penalty on descents.
        top*=1-clamp(rise*(this.running?2.14:1.636),0,.39)-clamp(-rise*.955,0,.216)
      }
    }
    if(this.ride){
      // Route following has its own steering. Slow down before a sharp
      // corner or the final stop instead of snapping round it at full speed.
      const [first,next]=this.tour
      const turn=next?Math.abs(angleDiff(Math.atan2(dx,dz),Math.atan2(next.x-first.x,next.z-first.z))):Math.PI
      const corner=next?9.8-6.6*clamp(turn/1.42):1.55
      top=Math.min(this.rider.bicycle?7.26:9.8,this.speed+dt*5.94/(1-Math.exp(-24*dt)),Math.sqrt(corner*corner+13*Math.max(0,distance(p,first)-.8)))
    }
    const v=top/Math.max(1,input)
    const rate=this.guiding?24:this.y>.03?7.5:15
    this.vx=damp(this.vx,dx*v,rate,dt)
    this.vz=damp(this.vz,dz*v,rate,dt)
    this.y+=this.vy*dt-8.1*dt*dt
    this.vy-=16.2*dt
    if(this.y<=0){
      if(this.vy< -4){this.shake=.067;result='land'}
      this.y=0
      this.vy=0
    }
    const ox=p.x,oz=p.z
    const steps=Math.max(1,Math.ceil(Math.hypot(this.vx,this.vz)*dt/.16))
    for(let i=0;i<steps;i++){
      p.x+=this.vx*dt/steps
      p.z+=this.vz*dt/steps
      const radius=this.ride?.54:.341
      if(this.parked)overlap(p,radius,this.parked,true)
      for(const car of this.traffic)overlap(p,radius,car,true)
      constrain(p,radius)
    }
    if(active&&!this.guiding&&!this.mounted){
      const f=this.boarding
      if(f&&distance(p,landing(f.bank,f.dir,f.from))<1.23){
        const a=flightYaw(f.bank,f.dir*Math.PI/2)
        if(dx*Math.sin(a)-dz*Math.cos(a)>.72&&this.board())return null
      }
    }
    const delta=Math.hypot(p.x-ox,p.z-oz)
    this.speed=delta/Math.max(.001,dt)
    s.totalMeters+=delta
    if(this.ride){
      this.rider.follow(this.speed,angleDiff(beforeHeading,s.heading)/Math.max(.001,dt),dt)
      this.rider.roll(delta,true)
    }
    if(this.tour.length) {
      this.stuck=!this.waitingTraffic&&this.speed<.48?this.stuck+dt:0
      if(this.stuck>.914){this.cancel();result='stuck'}
    }
    const stride=this.running?1.096:.625
    const cadence=clamp(stride/Math.max(.3,this.speed),.194,.534)
    if(!this.ride&&this.y===0&&this.speed>.741&&t-this.lastStep>cadence){
      this.lastStep=t;result??='step'
    }
    if(active&&!this.wasMoving)this.lastStep=t
    this.wasMoving=active
    return result
  }

}
