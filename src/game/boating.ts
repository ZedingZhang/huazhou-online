import { AreaIndex, bounds, fountainLot, islands, local, rectangle, segments, water, type Line } from '../geo/city.ts'
import { profiles } from './bridges.ts'
import { Cruise } from './cruise.ts'
import { angleDiff, clamp, damp, distance, type Point } from './math.ts'
import { jetty } from './town.ts'

export const riverLevel=-2.64
export const mooring={x:70,z:-482}
export const bow=-1.09
export const dockSize={w:18,d:13}

type Obstruction='岸边'|'钓台'|'水秀设备'|'桥墩'|'桥下净空不足'|'城区边界'
type Edge={x:number,z:number,dx:number,dz:number,inv:number,label:Obstruction}
const barriers=new AreaIndex<Edge>(28)
function barrier(line:Line,label:Obstruction){
  segments(line,(x,z,u,v,len)=>{
    const e={x,z,dx:u-x,dz:v-z,inv:1/(len*len),label}
    barriers.add(e,Math.min(x,u)-4,Math.min(z,v)-4,Math.max(x,u)+4,Math.max(z,v)+4)
  },true)
}
for(const line of [...water,...islands])barrier(line,'岸边')
barrier(fountainLot,'水秀设备')
barrier(rectangle(jetty,dockSize.w,dockSize.d),'钓台')
const {east:E,west:W,north:N,south:S}=bounds
barrier([W,N,E,N,E,S,W,S],'城区边界')

// The bridge renderer and this controller share the same deck profile
// and support stations. Reserve headroom for the helmsman and the swell.
for(const b of profiles){
  const end=b.length/2+2
  let pass=0
  while(pass<b.span*.5&&b.height(pass)>1.24)pass+=.25
  if(!pass){
    barrier(rectangle(b.centre,b.width+1,2*end,b.angle),'桥下净空不足')
    continue
  }
  for(const side of [-1,1]){
    const p=local(b.centre,b.angle,0,(end+pass)*.5*side)
    barrier(rectangle(p,b.width+.78,end-pass,b.angle),'桥下净空不足')
  }
  for(const z of b.piers){
    if(Math.abs(z)>pass)continue
    const low=b.height(z)<1.93
    if(low)barrier(rectangle(local(b.centre,b.angle,0,z),b.width*.91,3.2,b.angle),'桥墩')
    else for(const s of [-1,1]){
      barrier(rectangle(local(b.centre,b.angle,s*b.width*.277,z),3.17,3.17,b.angle),'桥墩')
    }
  }
}

function gap(x:number,z:number,e:Edge){
  const dx=x-e.x,dz=z-e.z,k=clamp((dx*e.dx+dz*e.dz)*e.inv)
  return (dx-k*e.dx)**2+(dz-k*e.dz)**2
}

// Cast small spheres from above the helm towards the chase camera.
export function cameraReach(p:Point,dx:number,dz:number,cruise?:Cruise){
  const n=Math.ceil(Math.hypot(dx,dz)/.38)
  for(let i=1;i<=n;i++){
    const x=p.x+i*dx/n,z=p.z+i*dz/n
    if(cruise?.blocks(x,z,.42))return (i-1)/n
    for(const edge of barriers.at(x,z)){
      if(gap(x,z,edge)<.34)return (i-1)/n
    }
  }
  return 1
}
export function bridgeRoom(p:Point){
  let room=10
  for(const b of profiles){
    const x=p.x-b.centre.x,z=p.z-b.centre.z
    const across=Math.abs(x*b.dz-z*b.dx)-b.width/2
    if(across>22)continue
    const along=Math.abs(x*b.dx+z*b.dz)
    if(along>b.length*.5+3)continue
    const bottom=b.height(along+2)-1.67-riverLevel
    room=Math.min(room,Math.max(1.41,bottom)+Math.max(0,across-12)*.6)
  }
  return room
}

// Four overlapping contact circles enclose the tapered bow, rub rails
// and motor. Short steps keep a fast turn from tunnelling through a pile.
const stations=[-2.04,-.67,.72,2.06]
export function obstruction(p:Point,heading:number,cruise?:Cruise){
  const dx=Math.sin(heading),dz=Math.cos(heading)
  for(const a of stations){
    const x=p.x+dx*a,z=p.z+dz*a
    if(cruise?.blocks(x,z,1.26))return '画舫'
    for(const e of barriers.at(x,z))if(gap(x,z,e)<1.26*1.26)return e.label
  }
}

export class Launch {
  readonly cruise=new Cruise()
  readonly position={...mooring}
  heading=bow
  rudder=0
  turn=0
  throttle=0
  speed=0
  metres=0
  roll=0
  pitch=0
  heave=0
  private vx=0
  private vz=0
  private clock=0
  private glance=0
  private hit=0
  private message=''
  yaw=Math.PI-bow
  elevation=.216
  zoom=10.6
  reset(){
    Object.assign(this.position,mooring)
    this.heading=bow
    this.rudder=this.turn=this.throttle=this.speed=this.vx=this.vz=0
    this.metres=this.pitch=this.roll=this.heave=this.hit=0
    this.message=''
    this.center()
  }
  center(){
    this.glance=0
    this.yaw=Math.PI-this.heading
    this.elevation=.216;this.zoom=10.6
  }
  look(dx:number,dy:number){
    this.yaw+=dx
    this.elevation=clamp(this.elevation+dy,-.057,.936)
    this.glance=2.38
  }
  get notice(){return this.hit>0?this.message:''}
  get location(){
    for(const b of profiles){
      const x=this.position.x-b.centre.x,z=this.position.z-b.centre.z
      if(Math.abs(x*b.dz-z*b.dx)<b.width*.5+54&&Math.abs(x*b.dx+z*b.dz)<b.length*.55)return b.name
    }
    if(distance(this.position,mooring)<42)return '鉴江钓台'
    return this.position.x< -140&&this.position.z> -1300?'罗江':'鉴江'
  }
  advance(dt:number,steer:number,gas:number,brake:boolean,wind:number){
    const n=Math.max(1,Math.ceil(dt*90)),h=dt/n
    for(let i=0;i<n;i++)this.integrate(h,clamp(steer,-1,1),clamp(gas,-1,1),brake,wind)
  }
  private integrate(dt:number,steer:number,gas:number,brake:boolean,wind:number){
    this.clock+=dt
    this.hit=Math.max(0,this.hit-dt)
    this.rudder=damp(this.rudder,steer,6.1,dt)
    this.throttle=damp(this.throttle,brake?0:gas,brake?10:3.8,dt)
    const p=this.position,dx=Math.sin(this.heading),dz=Math.cos(this.heading)
    // Drag acts on the velocity relative to moving water. Keep momentum
    // through a turn and damp broadside motion faster than forward motion.
    const flow=clamp(Math.abs(this.speed)+Math.abs(this.throttle))
    const vx=this.vx-(.081*wind+.119)*flow,vz=this.vz-.254*flow
    const f=vx*dx+vz*dz,side=vx*dz-vz*dx
    const force=this.throttle*(this.throttle>0?4.12:2.71)-f*(.156+.032*Math.abs(f))
    const lateral=-side*(2.58+.067*Math.abs(f))
    this.vx+=dt*(dx*force+dz*lateral)
    this.vz+=dt*(dz*force-dx*lateral)
    if(brake){
      this.vx*=Math.exp(-dt*2.3)
      this.vz*=Math.exp(-dt*2.3)
    }
    const spin=.227+clamp(Math.abs(f)*.159)*.499
    const desired=-this.rudder*spin*(f<-.39?-1:1)
    this.turn=damp(this.turn,desired,3.12,dt)
    const a=this.heading+this.turn*dt
    const next={x:p.x+this.vx*dt,z:p.z+this.vz*dt}
    const block=obstruction(next,a,this.cruise)
    if(block){
      this.hit=1.72;this.message=block
      if(!obstruction(p,a,this.cruise))this.heading=a
      else this.turn=0
      // Resolve glancing blows along either free axis. Reversing away from
      // a blunt impact must always be possible, even in a narrow berth.
      const xFree=!obstruction({x:next.x,z:p.z},this.heading,this.cruise)
      const zFree=!obstruction({x:p.x,z:next.z},this.heading,this.cruise)
      if(xFree&&(!zFree||Math.abs(this.vx)>Math.abs(this.vz)))next.z=p.z
      else if(zFree)next.x=p.x
      else{next.x=p.x;next.z=p.z}
      if(next.x===p.x)this.vx*=-.12
      if(next.z===p.z)this.vz*=-.12
      this.throttle*=.83
    }else this.heading=a
    this.metres+=distance(next,p)
    p.x=next.x;p.z=next.z
    this.speed=dx*this.vx+dz*this.vz
    if(brake&&Math.hypot(this.vx,this.vz)<.066)this.speed=this.vx=this.vz=0
    const phase=this.clock*1.91+.19*p.x+.28*p.z
    const swell=.38+wind*.53+Math.abs(this.speed)*.049
    this.heave=(Math.sin(phase)*.049+Math.sin(phase*1.59)*.021)*swell
    this.roll=damp(this.roll,clamp(-this.speed*this.turn*.022,-.19,.19)+Math.sin(phase*.717)*.057*swell,4.39,dt)
    this.pitch=damp(this.pitch,-.009*force-.0029*this.speed+Math.sin(phase+.94)*.029*swell,4.9,dt)
    this.glance=Math.max(0,this.glance-dt)
    if(!this.glance&&Math.abs(this.speed)>.43)this.yaw+=angleDiff(this.yaw,Math.PI-this.heading)*(1-Math.exp(-dt*3.13))
  }
}
