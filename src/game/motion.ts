import { clamp, damp, distance, angleDiff, type Point } from './math.ts'
import { constrain, isClear } from './physics.ts'
import { route } from './navigation.ts'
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
  private stuck=0
  ride=false
  running=false
  speed=0
  constructor(state:Progress){this.state=state}
  toggleRide(){
    if(this.y>.01)return false
    this.ride=!this.ride
    if(this.ride)constrain(this.state.position,.547)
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
    this.vx=0;this.vz=0
    this.speed=0
    this.running=false
    this.wasMoving=false
  }
  get path():readonly Point[]{return this.tour}
  get guiding(){return this.tour.length>0}
  guide(to:Point){
    this.tour=route(this.state.position,to).slice(1)
    this.stuck=0
    return this.guiding
  }
  cancel(){this.tour=[]}
  move(dt:number,t:number,horizontal:number,forward:number,run:boolean):'step'|'stuck'|'arrived'|'land'|null {
    const s=this.state,p=s.position,az=s.yaw
    let dx=Math.cos(az)*horizontal+Math.sin(az)*forward
    let dz=Math.sin(az)*horizontal-Math.cos(az)*forward
    let result:ReturnType<Motion['move']>=null
    if(dx||dz)this.cancel()
    if(this.guiding){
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
    const top=this.ride?(this.guiding?9.8:run?13.5:8.65):this.running?5.3:1.935
    const v=top/Math.max(1,input)
    const rate=this.guiding?24:this.ride?active?6.2:9:this.y>.03?7.5:15
    this.vx=damp(this.vx,dx*v,rate,dt)
    this.vz=damp(this.vz,dz*v,rate,dt)
    if(active) {
      if(this.sightseeing>0){
        this.sightseeing=damp(this.sightseeing,0,4.9,dt)
        this.pitch=damp(this.pitch,.068,4.9,dt)
        if(this.sightseeing<.01)this.sightseeing=0
      }
      const target=Math.atan2(dx,dz)
      s.heading+=angleDiff(s.heading,target)*(1-Math.exp(-(this.ride?8.6:17)*dt))
      this.waving=0
    }
    this.vy-=16.2*dt
    this.y+=this.vy*dt
    if(this.y<=0){
      if(this.vy< -4){this.shake=.067;result='land'}
      this.y=0
      this.vy=0
    }
    const ox=p.x,oz=p.z
    const steps=Math.max(1,Math.ceil(top*dt/.16))
    for(let i=0;i<steps;i++){
      p.x+=this.vx*dt/steps
      p.z+=this.vz*dt/steps
      constrain(p,this.ride?.54:.341)
    }
    const delta=Math.hypot(p.x-ox,p.z-oz)
    this.speed=delta/Math.max(.001,dt)
    s.totalMeters+=delta
    if(this.guiding) {
      this.stuck=this.speed<.48?this.stuck+dt:0
      if(this.stuck>.914){this.cancel();result='stuck'}
    }
    if(!this.ride&&this.y===0&&this.speed>1.08&&t-this.lastStep>(this.running?.207:.306)){
      this.lastStep=t;result??='step'
    }
    if(active&&!this.wasMoving)this.lastStep=t
    this.wasMoving=active
    return result
  }

}
