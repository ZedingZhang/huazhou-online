import { local, nearestRoad, roadSegmentsNear } from '../geo/city.ts'
import { angleDiff, clamp, damp, distance, type Point } from './math.ts'
import { clearance, overlap, type Footprint } from './contact.ts'
import { isClear, roomFor } from './physics.ts'
import { groundHeight } from './town.ts'

export type Transport='foot'|'bicycle'|'scooter'|'car'
export type VehicleKind=Exclude<Transport,'foot'>
export type VehicleBody=Footprint&{kind:VehicleKind}
export const vehicleNames={bicycle:'自行车',scooter:'电动车',car:'轿车'}

// Manual road speeds in km/h. All simulation velocities are in m/s.
export const roadSpeeds={
  scooter:{normal:45,boost:60},
  car:{normal:100,boost:130},
} as const

export function speedRatio(mode:Transport,speed:number){
  const top=mode==='car'||mode==='scooter'?roadSpeeds[mode].boost/3.6:13.5
  return clamp(speed/top)
}

// Wheel and bumper positions in the sedan's model frame, in metres.
export const sedan={front:1.475,rear:-1.355,track:1.59,radius:.334,width:1.87,long:4.91}
const wheelbase=sedan.front-sedan.rear
export function vehicleBody(kind:VehicleKind,center:Point,heading:number):VehicleBody{
  return {kind,center,heading,width:kind==='car'?sedan.width:kind==='scooter'?.745:.61,
    long:kind==='car'?sedan.long:kind==='scooter'?1.904:1.82}
}
export function carFits(car:Footprint,traffic:readonly Footprint[],gap=0,previous?:Footprint){
  if(!roomFor(car))return false
  for(const other of traffic){
    const space=clearance(car,other)
    // Re-entering a populated street can leave a bumper already inside
    // another hull. Always let the driver back out of an existing overlap.
    if(space>=gap)continue
    if(!previous)return false
    const before=clearance(previous,other)
    if(before>=gap||space<before-1e-7)return false
    // The narrow axis stays constant while two parallel vehicles slide
    // apart lengthwise. Accept a tie only if their centres move apart.
    if(space<=before+1e-7&&distance(car.center,other.center)<=distance(previous.center,other.center))return false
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
export class Motorist{
  velocity=0
  steer=0
  spin=0
  roll=0
  pitch=0
  braking=false
  reversing=false
  private delay=0
  private hold=0
  private brakingTime=0
  stop(){
    this.velocity=this.steer=this.roll=this.pitch=this.delay=this.hold=this.brakingTime=0
    this.braking=this.reversing=false
  }
  brake(){this.hold=.225}
  advance(car:Footprint,dt:number,turn:number,input:number,fast:boolean,brake:boolean,wet:number,traffic:readonly Footprint[]){
    const p=car.center,grade=axleGrade(p,car.heading,sedan.front,sedan.rear).slope
    const grip=1-.255*clamp(wet)
    const offRoad=nearestRoad(p,false,1,3).distance>1.4
    const limit=offRoad?5.58:(fast?roadSpeeds.car.boost:roadSpeeds.car.normal)/3.6
    // Keep bumper motion close to 18 cm per collision test at high speeds.
    const n=Math.max(1,Math.ceil(dt*Math.max(120,Math.abs(this.velocity)/.18))),step=dt/n
    const next={...car,center:{...p}}
    const lock=clamp(-turn,-1,1),pedal=clamp(input,-1,1)
    let travel=0
    for(let i=0;i<n;i++){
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
      const force=brakeOn?9.28:coast?drag:this.reversing?2.68:(fast?5.85:4.65)/(1+Math.abs(old)*.033)
      const change=Math.max(.42,force*grip-clamp(9.81*grade,-2.4,2.4)*Math.sign(target-old))
      const speed=this.velocity=old+clamp(target-old,-change*step,change*step)
      const maxAngle=Math.min(.657,Math.atan(7.36*grip*wheelbase/(speed*speed+.001)))
      this.steer=clamp(damp(this.steer,lock*maxAngle,lock?6.9:10.8,step),-maxAngle,maxAngle)
      const curvature=Math.tan(this.steer)/wheelbase
      const ds=(old+speed)*.5*step
      let acceleration=(speed-old)/step
      if(ds){
        const a=car.heading,delta=ds*curvature,mid=a+delta*.5
        next.heading=a+delta
        next.center.x=p.x+Math.sin(mid)*ds-sedan.rear*(Math.sin(a+delta)-Math.sin(a))
        next.center.z=p.z+Math.cos(mid)*ds-sedan.rear*(Math.cos(a+delta)-Math.cos(a))
        if(carFits(next,traffic,0,car)){
          p.x=next.center.x;p.z=next.center.z;car.heading=next.heading
          travel+=Math.abs(ds)
          this.spin+=ds/sedan.radius
        }else{
          this.velocity=0
          acceleration=-Math.sign(speed)*Math.min(15,Math.abs(speed)*2)
          this.brakingTime=.26
        }
      }
      this.brakingTime=Math.max(0,this.brakingTime-step)
      this.braking=brakeOn||this.brakingTime>0
      this.roll=damp(this.roll,this.velocity**2*curvature*.007,6,step)
      this.pitch=damp(this.pitch,-acceleration*.0039,7.7,step)
    }
    return travel
  }
}
