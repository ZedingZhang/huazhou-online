import * as T from 'three'
import { axleGrade, Motorist, sedan } from '../game/driving.ts'
import { suspension } from '../game/impact.ts'
import { conditions } from './air.ts'
import { clearance, crowds, crossingLimit, overlap, type Footprint, type Pedestrian, type TrafficMotion } from '../game/contact.ts'
import { leanAngle, tyreRadius, wheelbase } from '../game/riding.ts'
import { Scooter } from './scooter.ts'
import { bridgeHeight } from '../game/bridges.ts'
import { arms, bridgeHead, signalPhase } from '../game/jucheng.ts'
import { advance, crossroads, pose, safeSpeed, signalColor, startDrive, startsAround, type Drive } from '../game/traffic.ts'
import { type Point, angleDiff, clamp, damp, distance, randomGenerator } from '../game/math.ts'
import { local } from '../geo/city.ts'
import { isClear } from '../game/physics.ts'
import { roadFinish } from './reflections.ts'
import { model } from './assets.ts'
import { Chassis } from './chassis.ts'
import { Bodywork } from './bodywork.ts'
import { DetailLevel } from './detail.ts'
import { Person, scooter } from './people.ts'
import { footShadow, part } from './geometry.ts'
import { signUV } from './signs.ts'
import { vehiclePlates, type VehicleModel } from './numberPlates.ts'
import type { World } from './builder.ts'

type Vehicle=Footprint&{
  car:T.Group,headlamp:T.Vector3,shade:ReturnType<typeof footShadow>,
  motion:TrafficMotion,target:number,drive?:Drive,lamps:T.Mesh,beam:ReturnType<typeof footShadow>,
  tails:T.Mesh,indicators?:T.Mesh,bodywork?:Bodywork,chassis?:Chassis,spin:number,steer:number,
  mount?:{near:Scooter,far:T.Group},bus:boolean,rider?:Person,wheels:T.Mesh[],detail:DetailLevel,
}

class TrafficLights{
  private lights:{a:number,p:number,start:number,count:number}[]=[]
  private signals=new T.InstancedMesh(new T.CircleGeometry(.157,16),new T.MeshBasicMaterial(),crossroads.length*36+arms.reduce((n,a)=>n+a.heads.length*3,0))
  private palette=[0xfa280b,0xfead0a,0x27ff95,0x24272a].map(x=>new T.Color(x))
  private previous=-1
  constructor(world:World){
    let i=0
    for(const n of crossroads)for(const l of n.incoming){
      const a=l.a+Math.PI
      const q=local(n,l.a,l.r+1.16,10.86)
      if(!isClear(q,.515))continue
      world.props.add('traffic-signal-mast',q.x,q.z,a,1,135)
      this.lights.push({a:l.a,p:n.signal!,start:i,count:6})
      for(const side of [0,1])for(let k=0;k<3;k++){
        const p=local(q,a,3.25+side*2.2,.149)
        this.signals.setMatrixAt(i++,new T.Matrix4().makeRotationY(a).setPosition(p.x,5.432+side*.092-k*.33,p.z))
      }
    }
    for(const {heads,a,reach} of arms){
      this.lights.push({a,p:signalPhase,start:i,count:heads.length*3})
      for(const x of heads){
        const p=local(bridgeHead,a,x,reach-.141)
        for(let k=0;k<3;k++)this.signals.setMatrixAt(i++,new T.Matrix4().makeRotationY(a+Math.PI).setPosition(p.x,6.431-k*.395,p.z))
      }
    }
    this.signals.count=i
    world.scene.add(this.signals)
  }
  update(t:number){
    if(t-this.previous<.11)return
    this.previous=t
    for(const {a,p,start,count} of this.lights){
      const on=signalColor(t,p,a),k=on==='green'?2:on==='amber'?1:0
      for(let i=0;i<count;i++)this.signals.setColorAt(start+i,this.palette[i%3===k?k:3])
    }
    if(this.signals.instanceColor)this.signals.instanceColor.needsUpdate=true
  }
}

const models:VehicleModel[]=['motor-scooter','family-sedan','city-bus','motor-scooter','delivery-van','family-sedan','family-sedan',
  'motor-scooter','family-sedan','delivery-van','family-sedan','family-sedan','motor-scooter','family-sedan']
const tint=[0x655650,0xd8dbdb,0xb2b7bd,0x8badaf,0x8b3429,0x3c4952,0xbbb7af,0xc6c6c7,0xf0efec,0x576169,0x243443,0x892f32,0x838480,0x889199]
const axles=new WeakMap<T.BufferGeometry,{centre:T.Vector3,geometry:T.BufferGeometry}>()
export function personalSedan(world:World){
  return build(world,'family-sedan',1,0x537887)
}
function build(world:World,id:VehicleModel,i:number,personalCoat?:number):Vehicle{
  const bus=id==='city-bus',van=id==='delivery-van',bike=id==='motor-scooter'
  const width=bike?.72:bus?2.55:van?2.04:1.84,long=bike?1.859:bus?12:van?5.95:4.85
  const rider=bike?new Person(0,1,(i+2)%3+1,0,[2,1,5,0][i%4]):undefined
  const car=rider?rider.root:model(id)
  const wheels:T.Mesh[]=[]
  const detail=new DetailLevel()
  let mount:Vehicle['mount']
  if(rider){
    const bike=scooter()
    mount={near:new Scooter(),far:bike}
    mount.near.root.visible=false
    bike.traverse(m=>{
      if(m instanceof T.Mesh&&m.name==='coating'){m.material=m.material.clone();m.material.color.setHex(tint[i])}
    })
    for(const m of bike.children)if(m instanceof T.Mesh)detail.add(m)
    car.add(bike,mount.near.root)
    rider.animate(0,.5,{speed:0,ride:true})
  }else for(const child of car.children){
    if(!(child instanceof T.Mesh))continue
    if(child.name==='axle'){
      const g=child.geometry as T.BufferGeometry
      if(!axles.has(g)){
        g.computeBoundingBox()
        const v=g.boundingBox!.getCenter(new T.Vector3())
        axles.set(g,{centre:v,geometry:g.clone().translate(-v.x,-v.y,-v.z)})
      }
      const axle=axles.get(g)!
      child.position.copy(axle.centre)
      child.geometry=axle.geometry
      child.rotation.order='YXZ'
      wheels.push(child)
    }
    detail.add(child)
    if(child.name!=='coating')continue
    child.material=child.material.clone()
    roadFinish(child.material,false,true)
    // Moving and parked sedans share the neutralised, textured panels.
    // Removing the map would expose the colour correction on its own.
    if(van)child.material.color.setHex(i%2===1?0x737e87:0xadada9)
    else if(!bus)child.material.color.setHex(personalCoat??tint[i])
  }
  const face=bus?.813:van?.926:.759
  const headlamp=bike?new T.Vector3(0,1.101,.376):
    new T.Vector3(width*.366,face,bus?5.973:van?2.858:2.349)
  car.rotation.order='YXZ'
  const lamps=part(car,0,0,0,b=>{
    if(bike)b.oval(0,headlamp.y,headlamp.z,.051,.05,.019,0xfff6e1)
    else for(const s of [-1,1])b.box(headlamp.x*s,headlamp.y,headlamp.z,bus?.46:.308,.056,.089,0xffefd0)
  },new T.MeshBasicMaterial({vertexColors:true}))
  const tailZ=bike?-.954:bus?-5.973:van?-2.945:-2.391
  const tailY=bike?.684:bus?.997:van?1.02:.96
  const tails=part(car,0,0,0,b=>{
    if(bike)b.box(0,tailY,tailZ,.122,.052,.025,0xffffff)
    else for(const s of [-1,1])b.box((bus?1.181:van?.925:.695)*s,tailY,tailZ,
      van?.102:bus?.121:.291,van?.514:bus?.341:.071,.037,0xffffff)
    if(!bus&&!van&&!bike&&personalCoat===undefined)b.box(0,1.163,-1.759,.281,.025,.039,0xffffff)
  },new T.MeshBasicMaterial({color:0xff2310}))
  const indicators=bike?undefined:part(car,0,0,0,b=>{
    b.box(0,face-.054,bus?5.981:van?2.884:2.308,.097,.054,.066,0xff9d16)
    b.box(0,tailY+(van?.361:bus?.32:.061),tailZ,.097,.057,.044,0xff9d16)
  },new T.MeshBasicMaterial({vertexColors:true}))
  car.add(vehiclePlates(id,world.m.plates,personalCoat===undefined?i:undefined))
  if(bus)part(car,0,0,0,b=>{
    b.plane(0,2.615,6.019,1.81,.239,0xfeedd0,0,0,signUV('化州站  ⇄  河西'))
  },world.m.signs)
  const shade=footShadow(width*1.96,long*1.58)
  shade.material.opacity=.7;shade.rotation.order='YXZ'
  const beam=footShadow(bike?2.2:4.93,bike?6.78:9.09)
  beam.material.color.setHex(0xffebcd)
  beam.material.blending=T.AdditiveBlending
  beam.position.set(0,.048,long*.46+(bike?2:3.66))
  car.add(beam)
  car.visible=shade.visible=false
  world.scene.add(car,shade)
  return {car,headlamp,rider,mount,shade,wheels,detail,width,long,target:0,lamps,tails,bus,beam,indicators,
    center:car.position,heading:0,spin:0,steer:0,
    motion:{mass:bike?184:bus?11400:van?2870:1530,speed:0,stopLight:0,
      motor:id==='family-sedan'?new Motorist():undefined}}
}

export class Traffic {
  readonly nearby:Footprint[]=[]
  readonly streetUsers:Footprint[]=[]
  playerBody?:Footprint
  private traffic:Vehicle[]
  get fleet():readonly Vehicle[]{return this.traffic}
  private lights:TrafficLights
  private rnd=randomGenerator(49863)
  constructor(world:World){
    this.lights=new TrafficLights(world)
    this.traffic=models.map((id,i)=>build(world,id,i))
  }
  occupies(p:Point,r:number){
    return !!this.playerBody&&overlap(p,r,this.playerBody)||this.traffic.some(c=>c.drive&&overlap(p,r,c))
  }
  populate(p:Point,initial:boolean,q:number,walkers:Pedestrian[]){
    const choices=startsAround(p,initial),rnd=this.rnd
    if(initial)for(const c of this.traffic)c.drive=undefined
    if(!choices.length)return
    for(const [i,c] of this.traffic.entries()){
      if(c.drive||q<1&&i>7)continue
      for(let j=0;j<32;j++){
        const limit=initial&&i<2&&j<14?Math.min(choices.length,12):choices.length
        const pick=choices[Math.floor(rnd()*limit)]
        if(c.bus&&(pick.lane.rank!==3||pick.lane.len<28))continue
        const d=startDrive(pick,!!c.rider,rnd),s=pose(d)
        if(!isClear(s,c.width*.557)||distance(p,s)<(initial?13:63))continue
        if(this.traffic.some(u=>u.drive&&distance(s,u.car.position)<(u.long+c.long)*.5+6.4))continue
        const start={width:c.width,long:c.long,center:s,heading:s.a}
        if(this.playerBody&&clearance(this.playerBody,start)<3)continue
        if(!initial&&walkers.some(w=>overlap(w.center,.656,start)))continue
        c.drive=d
        c.target=c.rider?rnd(5.88,7.66):d.lane.rank===3?rnd(8.9,12.75):rnd(5.65,7.49)
        c.motion.speed=safeSpeed(d,0,c.target,c.long)
        c.heading=c.car.rotation.y=s.a
        c.motion.bump=undefined
        c.motion.dents=undefined
        c.bodywork?.restore()
        if(c.motion.motor?.detached){
          c.motion.motor=new Motorist()
          c.chassis?.hide()
          c.center=c.car.position
          c.width=1.84;c.height=undefined
          c.shade.material.opacity=.7
        }
        c.car.rotation.z=c.steer=c.motion.stopLight=0
        c.car.position.set(s.x,.018,s.z)
        break
      }
    }
  }
  private surroundings:Footprint[]=[]
  private displaced(c:Vehicle,m:Motorist,p:Point,dt:number,night:number,walkers:Pedestrian[]){
    const {car,shade,motion}=c
    // Keep the collision centre separate from the rolling model origin.
    if(c.center===car.position)c.center={x:car.position.x,z:car.position.z}
    const objects=this.surroundings
    objects.length=0
    if(this.playerBody)objects.push(this.playerBody)
    if(this.playerBody?.center!==p)objects.push({center:p,width:.82,long:.82,heading:0})
    for(const actor of walkers)if(distance(actor.center,c.center)<8)objects.push(actor)
    for(const other of this.traffic){
      if(other!==c&&other.drive&&distance(other.center,c.center)<15)objects.push(other)
    }
    m.dents=motion.dents
    if(m.speed||m.yawRate||m.rollover.tipped)m.advance(c,dt,0,0,true,conditions.value.z,objects)
    motion.dents=m.dents
    motion.speed=m.velocity
    motion.stopLight=Math.max(0,motion.stopLight-dt)
    const grade=axleGrade(c.center,c.heading,sedan.front,sedan.rear)
    car.position.set(c.center.x,grade.height+.015,c.center.z)
    car.rotation.set(-Math.atan(grade.slope),c.heading,0,'YXZ')
    shade.position.set(c.center.x,grade.height+.042,c.center.z)
    shade.rotation.set(car.rotation.x-Math.PI/2,c.heading,0,'YXZ')
    for(const wheel of c.wheels){
      wheel.rotation.x=m.spin
      wheel.rotation.y=0
    }
    c.detail.update(0,1)
    c.bodywork??=new Bodywork()
    c.bodywork.update(car,m.dents)
    c.chassis??=new Chassis()
    c.chassis.apply(car,shade,m.rollover,c.bodywork)
    if(m.rollover.tipped)c.beam.visible=false
    c.lamps.visible=night>.21
    c.tails.visible=night>.17||motion.stopLight>0
    if(c.indicators)c.indicators.visible=false
    this.streetUsers.push(c)
    if(distance(c.center,p)<c.long*.5+7)this.nearby.push(c)
  }
  update(p:Point,t:number,dt:number,night:number,view:string,eye:T.Vector3,q:number,riding:boolean,walkers:Pedestrian[]){
    const player=this.playerBody
    this.nearby.length=this.streetUsers.length=0
    for(const w of walkers){
      this.streetUsers.push(w)
      if(distance(p,w.center)<7)this.nearby.push(w)
    }
    const safety=riding?.956:.408
    this.lights.update(t)
    for(const [i,c] of this.traffic.entries()){
      const a=c.car,s=c.shade,d=c.drive
      a.visible=s.visible=!!d
      if(!d)continue
      const motor=c.motion.motor
      if(motor?.detached){
        if(distance(c.center,p)>152){c.drive=undefined;a.visible=s.visible=false}
        else this.displaced(c,motor,p,dt,night,walkers)
        continue
      }
      const from=pose(d),range=distance(p,from)
      if(range>152){a.visible=s.visible=false;c.drive=undefined;continue}
      const dx=Math.sin(from.a),dz=Math.cos(from.a)
      let target=safeSpeed(d,t,c.target*(1-conditions.value.z*.17),c.long)
      const brake=(other:Point,halfWidth:number,halfLength:number,velocity:number)=>{
        const x=other.x-from.x,z=other.z-from.z
        const forward=x*dx+z*dz
        if(forward<=0||forward>17||Math.abs(x*dz-z*dx)>c.width*.5+halfWidth+.295)return
        const gap=forward-halfLength-c.long*.5-.947-conditions.value.z*.635
        target=Math.min(target,Math.max(0,gap*1.233+velocity*.54))
      }
      brake(p,safety,safety,0)
      let near=range<c.long*.5+3,obstructed=false
      if(player){
        const along=Math.abs(Math.cos(from.a-player.heading)),cross=Math.abs(Math.sin(from.a-player.heading))
        brake(player.center,(player.width*along+player.long*cross)*.5,(player.long*along+player.width*cross)*.5,0)
        if(distance(from,player.center)<c.long*.5+player.long*.5+2.8)near=true
      }
      for(const w of walkers){
        target=Math.min(target,crossingLimit(c,c.motion.speed,w,conditions.value.z))
        if(!near&&distance(from,w.center)<c.long*.5+2.14)near=true
      }
      for(const [j,v] of this.traffic.entries())if(c!==v&&v.drive){
        const u=Math.abs(Math.cos(a.rotation.y-v.car.rotation.y))
        // Resolve crossing traffic in a stable order to avoid both cars waiting.
        if(v.motion.motor?.detached){
          if(distance(v.center,from)<15)near=obstructed=true
          const cross=Math.abs(Math.sin(c.heading-v.heading))
          brake(v.center,(v.width*u+v.long*cross)*.5,(v.long*u+v.width*cross)*.5,0)
        }else if(u>=.765||j<=i){
          brake(v.car.position,(v.width*u+v.long*(1-u))*.5,(v.long*u+v.width*(1-u))*.5,v.motion.speed*u)
        }
      }
      const previous=c.motion.speed,bump=c.motion.bump
      // Let the struck vehicle coast under braking instead of damping
      // away the transferred momentum in a single low-rate frame.
      c.motion.speed=bump?Math.max(0,previous-dt*(8.5-2*conditions.value.z)):
        damp(previous,target,target<previous?8.5:1.43,dt)
      // A player can step in from the side during a turn. Reject only an
      // encroaching step, never push the player along with a moving bus.
      const old=near||bump?{...d}:undefined
      if(!advance(d,c.motion.speed*dt,this.rnd)){c.drive=undefined;a.visible=s.visible=false;continue}
      let pos=pose(d)
      const yaw=a.rotation.y
      let turn=angleDiff(yaw,pos.a)*clamp(17.4*dt)
      if(old){
        const candidate={center:pos,heading:yaw+turn,width:c.width,long:c.long}
        const encroaches=player&&clearance(candidate,player)<.09&&clearance(candidate,player)<clearance(c,player)
        // Do not pass an impulse on through the next stopped vehicle.
        const queued=(bump||obstructed)&&this.traffic.some(v=>v!==c&&v.drive&&clearance(candidate,v)<0&&clearance(candidate,v)<clearance(c,v))
        if(encroaches||queued||crowds(p,safety,c,candidate)||walkers.some(w=>crowds(w.center,.316,c,candidate))){
          c.drive=old;c.motion.speed=0;pos=from;turn=0
        }
      }
      this.streetUsers.push(c)
      if(range<c.long*.5+7)this.nearby.push(c)
      c.heading=a.rotation.y+=turn
      s.rotation.y=c.heading
      const metres=distance(from,pos),rate=turn/Math.max(.001,dt)
      const axle=c.rider?wheelbase:c.bus?5.89:c.long*.58
      const steer=clamp(Math.atan(rate*axle/Math.max(c.motion.speed,1.4)),-.58,.58)
      c.steer=damp(c.steer,steer,10,dt)
      for(const wheel of c.wheels){
        wheel.rotation.x+=metres/wheel.position.y
        if(wheel.position.z>0)wheel.rotation.y=c.steer
      }
      const braking=previous-c.motion.speed>dt*1.41||target<.35||c.motion.speed<.3
      c.motion.stopLight=Math.max(braking?.34:0,c.motion.stopLight-dt)
      if(c.mount&&c.rider){
        const {near,far}=c.mount
        const close=a.position.distanceToSquared(eye)<(q===1?22:13)**2
        near.root.visible=close;far.visible=!close
        a.rotation.z=damp(a.rotation.z,leanAngle(c.motion.speed,rate),7.8,dt)
        c.spin+=metres/tyreRadius
        if(close){
          near.update(c.spin,c.steer,c.motion.stopLight>0,night)
          c.rider.animate(t,dt,{speed:c.motion.speed,ride:true,braking:c.motion.stopLight>0,steer:c.steer})
        }
      }
      const h=bridgeHeight(pos)
      if(h>.001||a.rotation.x!==0){
        const slope=h>.001?Math.atan((bridgeHeight(local(pos,pos.a,0,1.1))-bridgeHeight(local(pos,pos.a,0,-1.1)))/2.2):0
        a.rotation.order='YXZ';a.rotation.x=-slope
        s.rotation.x=-Math.PI/2-slope
      }
      if(!c.rider)a.rotation.z=0
      if(bump){
        bump.age+=dt
        const spring=suspension(bump.age)
        a.rotation.x+=bump.pitch*spring
        if(!c.rider)a.rotation.z=bump.roll*spring
        if(bump.age>.7)c.motion.bump=undefined
      }
      a.position.set(pos.x,h+.015,pos.z)
      s.position.set(pos.x,h+.042,pos.z)
      // Omit only cars in the boom of the follow camera. The traffic
      // simulation still advances so the driver can move out of the way.
      let blocked=false
      if(range<19&&eye.y<h+4.66){
        const ox=eye.x-p.x,oz=eye.z-p.z
        const ex=eye.x-pos.x,ez=eye.z-pos.z
        const near=(x:number,z:number,margin:number)=>
          Math.abs(x*dz-z*dx)<c.width*.5+margin&&Math.abs(x*dx+z*dz)<c.long*.5+margin
        blocked=near(ex,ez,1.49)||near(ex-ox*.43,ez-oz*.43,.87)||near(ex-ox*.77,ez-oz*.77,.425)
      }
      a.visible=s.visible=!blocked&&(view!=='talk'||range>6)&&(view!=='photo'||range>3.5)
      c.detail.update(a.position.distanceTo(eye),q===1?29:19)
      c.rider?.setDetail(eye,q)
      const detailed=!!c.mount?.near.root.visible
      c.lamps.visible=!detailed&&night>.21
      c.tails.visible=!detailed&&(night>.17||c.motion.stopLight>0)
      const red=c.tails.material as T.MeshBasicMaterial
      red.color.setRGB(c.motion.stopLight>0?2.8:.69,.014,.003)
      if(c.indicators){
        const next=d.next,angle=next&&d.lane.len-d.at<21?angleDiff(d.lane.a,next.a):c.steer
        c.indicators.visible=Math.abs(angle)>.242&&(t+i*.19)%.86<.417
        c.indicators.position.x=Math.sign(angle)*c.width*.444
      }
      if(c.motion.dents){
        c.bodywork??=new Bodywork(!c.bus&&c.long<5)
        c.bodywork.update(a,c.detail.reduced?undefined:c.motion.dents)
      }
    }
  }
}
