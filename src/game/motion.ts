import { clamp, damp, distance, angleDiff, type Point } from './math.ts'
import { overlap, sidestep, type Footprint } from './contact.ts'
import { Rider, constrainBike, frontHub, rearHub, tyreRadius, wheelbase } from './riding.ts'
import { groundHeight } from './town.ts'
import { constrain, isClear } from './physics.ts'
import { previewRoute } from './navigation.ts'
import type { Progress } from './progress.ts'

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
  readonly rider=new Rider()
  protected lookHold=0
  traffic:readonly Footprint[]=[]
  ride=false
  running=false
  speed=0
  constructor(state:Progress){this.state=state}
  toggleRide(){
    if(this.y>.01)return false
    this.ride=!this.ride
    if(this.ride)constrainBike(this.state.position,this.state.heading,this.traffic)
    this.stop()
    return true
  }
  jump(){
    if(this.ride||this.y>.001)return false
    this.vy=5.46
    return true
  }
  wave(){this.waving=1.32}
  stop(){
    this.rider.stop()
    this.vx=0;this.vz=0
    this.speed=0
    this.running=false
    this.wasMoving=false
  }
  get path():readonly Point[]{return this.tour}
  get planning(){return this.destination!==undefined}
  get guiding(){return this.planning||this.tour.length>0}
  guide(to:Point){
    this.cancel()
    this.destination={...to}
    this.stuck=0
    // Accept a cached map preview immediately. Start at most one search
    // slice in an input handler, then continue on animation frames.
    this.plan(0)
    return this.guiding
  }
  private plan(budgetMs:number){
    const path=previewRoute(this.state.position,this.destination!,budgetMs)
    // Keep the start fixed until the next slice, even if the player was
    // coasting on a scooter. Steering and braking still cancel immediately.
    if(!path){this.stop();return}
    this.destination=undefined
    this.tour=path.length>1?path.slice(1):path
  }
  cancel(){this.tour=[];this.destination=undefined}
  brake(){
    if(!this.ride)return
    this.cancel()
    this.rider.brake()
  }
  protected grade(){
    const s=this.state,p=s.position,dx=Math.sin(s.heading),dz=Math.cos(s.heading)
    const h=(d:number)=>groundHeight({x:p.x+d*dx,z:p.z+d*dz})
    const front=h(frontHub),rear=h(rearHub)
    return {height:(front+rear)*.5,slope:clamp((front-rear)/wheelbase,-.38,.38)}
  }
  private drive(dt:number,turn:number,throttle:number,fast:boolean,brake:boolean){
    const s=this.state,p=s.position,r=this.rider
    this.vx=this.vz=0
    const steps=Math.max(1,Math.ceil(dt*90)),tick=dt/steps
    const grade=this.grade()
    let travelled=0
    for(let i=0;i<steps;i++){
      const delta=r.drive(tick,turn,throttle,fast,brake,grade.slope)
      const a=s.heading+delta*.5,v=r.velocity
      if(!v)continue
      const x=p.x,z=p.z,dx=Math.sin(a),dz=Math.cos(a)
      p.x+=dx*v*tick;p.z+=dz*v*tick
      s.heading+=delta
      constrainBike(p,s.heading,this.traffic)
      const metres=(p.x-x)*dx+(p.z-z)*dz
      const speed=clamp(metres/tick,Math.min(v,0),Math.max(v,0))
      r.velocity=Math.abs(speed)<Math.abs(v)*.25?0:speed
      r.spin+=speed*tick/tyreRadius
      travelled+=Math.hypot(p.x-x,p.z-z)
    }
    s.totalMeters+=travelled
    this.speed=Math.abs(r.velocity)
    if(this.speed>.3&&this.lookHold<=0){
      s.yaw+=angleDiff(s.yaw,Math.PI-s.heading)*(1-Math.exp(-dt*4.9))
    }
  }
  move(dt:number,t:number,horizontal:number,forward:number,run:boolean,brake=false):'step'|'stuck'|'arrived'|'land'|'unreachable'|null {
    const s=this.state,p=s.position,az=s.yaw
    let dx=Math.cos(az)*horizontal+Math.sin(az)*forward
    let dz=Math.sin(az)*horizontal-Math.cos(az)*forward
    let result:ReturnType<Motion['move']>=null
    if(dx||dz||brake&&this.ride)this.cancel()
    this.lookHold=this.looking?1.65:Math.max(0,this.lookHold-dt)
    if(this.planning){
      this.plan(3)
      if(!this.guiding)result='unreachable'
    }
    const beforeHeading=s.heading
    if(this.tour.length){
      const last=this.tour[this.tour.length-1]
      const d=distance(p,last)
      if(d<(isClear(last,1.55)?.93:.631)) {
        this.stop()
        this.cancel()
        result='arrived'
      }else {
        if(this.tour.length>1&&distance(p,this.tour[0])<(this.ride?.79:.52))this.tour.shift()
        dx=this.tour[0].x-p.x;dz=this.tour[0].z-p.z
        const l=Math.hypot(dx,dz)||1
        dx/=l;dz/=l
        for(const car of this.traffic){
          const side=sidestep(p,dx,dz,this.ride?.54:.341,car)
          if(side){dx=side.x;dz=side.z;break}
        }
        if(!this.looking)s.yaw+=angleDiff(s.yaw,Math.atan2(dx,-dz))*clamp(dt*5.47)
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
      this.drive(dt,horizontal,forward,run,brake)
      return result
    }
    let top=this.running?5.3:1.935
    if(!this.ride&&active&&this.y<.01){
      const h=groundHeight(p)
      if(h>.028){
        const scale=.58/input
        const rise=groundHeight({x:p.x+dx*scale,z:p.z+dz*scale})-h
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
      top=Math.min(9.8,this.speed+dt*5.94/(1-Math.exp(-24*dt)),Math.sqrt(corner*corner+13*Math.max(0,distance(p,first)-.8)))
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
      for(const car of this.traffic)overlap(p,radius,car,true)
      constrain(p,radius)
    }
    const delta=Math.hypot(p.x-ox,p.z-oz)
    this.speed=delta/Math.max(.001,dt)
    s.totalMeters+=delta
    if(this.ride){
      this.rider.follow(this.speed,angleDiff(beforeHeading,s.heading)/Math.max(.001,dt),dt)
      this.rider.spin+=delta/tyreRadius
    }
    if(this.tour.length) {
      this.stuck=this.speed<.48?this.stuck+dt:0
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
