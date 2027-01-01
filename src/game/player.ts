import * as T from 'three'
import { profiles } from './bridges.ts'
import { atMaoheGuide } from './maohe.ts'
import { photoStop, type Viewpoint } from './viewpoints.ts'
import { Aerial } from './aerial.ts'
import { Motion } from './motion.ts'
import { garageCameraLimit, inBasement, flightYaw, nearMall, rampAt, rideTime } from './mallLevels.ts'
import { settle } from './underpass.ts'
import { angleDiff, clamp, damp, distance, type Point } from './math.ts'
import { Person } from '../world/people.ts'
import { Bicycle } from '../world/bicycle.ts'
import { fallenBike } from '../world/chassis.ts'
import { overlap } from './contact.ts'
import { reactionPose } from './pedestrian.ts'
import { Sedan } from '../world/sedan.ts'
import { vehiclePlates } from '../world/numberPlates.ts'
import type { World } from '../world/builder.ts'
import { axleGrade, speedRatio, type VehicleKind } from './driving.ts'
import { cycle, frontHub, rearHub } from './riding.ts'
import { Scooter } from '../world/scooter.ts'
import { afterDark, riderLight } from '../world/lighting.ts'
import { Boat } from '../world/boat.ts'
import { Fishing } from '../world/fishing.ts'
import { cameraClearance, constrain, isClear, home, approach, bearings, pagoda, pavilion, groundHeight, type Place } from './town.ts'
import type { Progress } from './progress.ts'

export class Player extends Motion {
  readonly boat:Boat
  readonly actor:Person
  readonly fishing:Fishing
  inZone=false
  rearView=false
  private world:World
  private scooter?:Scooter
  private bicycle?:Bicycle
  private sedan?:Sedan
  private gradeAngle=0
  private groundView=0
  private fallOrbit=0
  private speedFov=0
  private reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)')
  readonly camera=new T.PerspectiveCamera(55,1,.081,1050)
  private zoom=4.45
  private arm=4.45
  private shoulder=0
  private lead=new T.Vector3()
  private arrival?:Viewpoint
  private talk?:{focus:T.Vector3,eye:T.Vector3}
  readonly aerial=new Aerial()
  view:'walk'|'aerial'|'tower'|'photo'|'talk'|'fish'|'feast'|'boat'|'cruise'='walk'
  photoHero=true
  constructor(world:World,state:Progress) {
    super(state)
    const scene=world.scene
    this.world=world
    if(this.driving)this.pitch=.237
    this.boat=new Boat(scene)
    this.actor=new Person()
    this.actor.dress(state.outfit,state.shoes)
    this.walker.capture=this.actor.captureFall
    this.fishing=new Fishing(scene,this.actor)
    this.actor.root.rotation.order='YXZ'
    scene.add(this.actor.root)
    if(!isClear(state.position,.1)) {
      constrain(state.position)
      if(!isClear(state.position,.04))state.position={...home}
    }
    this.lead.set(state.position.x,0,state.position.z)
    this.updateBody(0,0)
    this.resize()
    this.updateCamera(0,true)
  }
  resize(){
    this.camera.aspect=innerWidth/innerHeight
    this.camera.fov=innerWidth<innerHeight?65:56
    this.camera.updateProjectionMatrix()
  }
  // The last leg from the lift often runs past a counter rather than
  // towards it. Only reframe a named stop, and yield at once to input.
  protected override onArrival(to:Point){
    if(this.mounted||!atMaoheGuide(to))return
    const shot=photoStop(to)
    if(shot&&distance(shot.point,to)<.03)this.arrival=shot
  }
  private faceArrival(dt:number){
    const shot=this.arrival,s=this.state
    if(!shot)return
    if(this.view!=='walk'||this.speed>.01||this.escalator||this.guiding||this.mounted||this.recovering){
      this.arrival=undefined
      return
    }
    const k=this.reducedMotion.matches?1:1-Math.exp(-dt*7.55)
    s.yaw+=angleDiff(s.yaw,shot.yaw)*k
    s.heading+=angleDiff(s.heading,Math.PI-shot.yaw)*k
    this.pitch+=(shot.pitch-this.pitch)*k
    const framing=this.camera.aspect<.85?shot.portrait??0:0
    this.sightseeing+=(framing-this.sightseeing)*k
    if(framing)this.shoulder=1.23
    const remaining=Math.abs(angleDiff(s.yaw,shot.yaw))+Math.abs(this.pitch-shot.pitch)+Math.abs(framing-this.sightseeing)
    if(remaining<.004)this.arrival=undefined
  }
  rotate(x:number,y:number){
    this.arrival=undefined
    if(this.view==='cruise'){this.boat.cruise.look(x,y);return}
    if(this.view==='boat'){this.boat.look(x,y);return}
    if(this.view==='aerial'){this.aerial.turn(x,y);return}
    this.state.yaw+=x
    this.sightseeing=0
    this.pitch=clamp(this.pitch+y,this.view==='photo'?-1.28:-.861,1.07)
    this.looking=true
  }
  lookAt(heading:number,pitch=.068) {
    this.arrival=undefined
    if(this.view==='walk'&&pitch===.068)this.sightseeing=0
    this.state.yaw=heading
    this.pitch=pitch
    this.zoom=4.45
    this.updateCamera(.04,true)
  }
  talkTo(target:Point) {
    const p=this.state.position
    const dx=target.x-p.x,dz=target.z-p.z
    const mid={x:p.x+dx*.54,z:p.z+dz*.54}
    const facing=Math.atan2(dx,-dz)
    const portrait=this.camera.aspect<.9
    const radius=portrait?4.73:3.467
    let best=-Infinity
    // Find a clear three-quarter angle that keeps both faces above the text.
    for(const offset of [.96,-.96,1.37,-1.37,.65,-.65,1.83,-1.83,2.28,-2.28]){
      const a=facing+offset
      const ux=-Math.sin(a),uz=Math.cos(a)
      const span=cameraClearance(mid,1.465,ux*radius,.51,uz*radius)*radius
      const score=span-.31*Math.abs(1.14-Math.abs(offset))
      if(score<=best)continue
      best=score
      this.talk={
        focus:new T.Vector3(mid.x,portrait?.982:1.022,mid.z),
        eye:new T.Vector3(mid.x+span*ux,1.96,mid.z+span*uz),
      }
    }
    this.view='talk'
    this.state.heading=Math.atan2(dx,dz)
  }
  travel(key:Place|null,point:Point=home,roadYaw?:number,viewPitch?:number,portrait=0){
    const parked=this.parked
    this.resetTransport()
    if(!key&&parked?.kind==='car'&&inBasement(parked.center)&&
      (nearMall(parked.center)?nearMall(point):atMaoheGuide(point))&&!overlap(point,.4,parked)){
      this.state.parked=parked
    }
    this.y=this.vy=this.shake=this.waving=this.speedFov=this.gradeAngle=this.groundView=this.fallOrbit=0
    const destination=key?approach(key):{x:point.x,z:point.z,y:point.y}
    settle(destination)
    constrain(destination,.41)
    this.state.position=destination
    const bridge=!key&&profiles.find(b=>Math.abs((point.x-b.centre.x)*b.dz-(point.z-b.centre.z)*b.dx)<b.width/2&&
      Math.abs((point.x-b.centre.x)*b.dx+(point.z-b.centre.z)*b.dz)<b.span/2)
    const angle=key?bearings[key]:roadYaw??(bridge?Math.PI-bridge.angle+.144:0)
    this.state.heading=Math.PI-angle
    this.shoulder=key==='show'?2.18:key==='square'?1.68:key==='hotel'?1.41:key==='station'?1.34:0
    this.sightseeing=key==='tower'?1:key==='drum'?.83:key==='hotel'?.93:key==='show'?.62:key==='square'?.5:key==='arch'?.46:key==='station'?.953:key==='school'?.32:key==='market'?.42:0
    if(bridge){this.sightseeing=.324;this.shoulder=bridge.width>34?.41:.998}
    // Tall shop signs need more headroom on narrow displays. The regular
    // sightseeing transition restores the walking view on the first step.
    if(portrait&&this.camera.aspect<.85){
      this.sightseeing=portrait
      this.shoulder=1.23
    }
    const pitch=bridge?-.041:key==='tower'?-.472:key==='drum'?-.265:key==='school'?-.108:key==='arch'?-.194:key==='show'?-.11:key==='hotel'?-.412:key==='square'?-.119:key==='station'?-.252:key==='market'?-.137:key==='baosh'?-.156:.082
    this.lookAt(angle,viewPitch??pitch)
    this.updateBody(0,.25)
  }
  distanceChange(change:number){this.zoom=clamp(this.zoom+change,2.61,7.81)}
  override takeLift(floor:number){
    if(!super.takeLift(floor))return false
    this.lookAt(this.state.yaw,.095)
    return true
  }
  override toggleRide(kind:VehicleKind='scooter'){
    if(!super.toggleRide(kind))return false
    this.sightseeing=this.shoulder=this.speedFov=0
    this.lookAt(Math.PI-this.state.heading,this.driving?.237:.068)
    this.updateBody(0,.38)
    return true
  }
  get parkedBike(){
    return this.parked?.kind==='bicycle'?this.bicycle?.root:this.parked?.kind==='scooter'?this.scooter?.root:undefined
  }
  private showVehicle(t:number,visible:boolean){
    const {position,heading}=this.state
    const parked=this.parked,kind=parked?.kind??this.transport
    if(this.scooter)this.scooter.root.visible=false
    if(this.bicycle)this.bicycle.root.visible=false
    this.sedan?.hide()
    if(!visible||kind==='foot')return
    if(kind==='car'){
      this.sedan??=new Sedan(this.world)
      this.sedan.update(this.body!,this.motor,t,parked?undefined:this.actor)
      return
    }
    if(kind==='scooter'&&!this.scooter){
      this.scooter=new Scooter()
      this.scooter.root.add(vehiclePlates('motor-scooter',this.world.m.plates))
      this.world.scene.add(this.scooter.root)
    }else if(kind==='bicycle'&&!this.bicycle){
      this.bicycle=new Bicycle()
      this.world.scene.add(this.bicycle.root)
    }
    const root=kind==='scooter'?this.scooter!.root:this.bicycle!.root
    root.visible=true
    const r=this.rider,night=parked?0:afterDark.value
    if(parked){
      const p=parked.center,a=parked.heading
      const grade=kind==='bicycle'?axleGrade(p,a,cycle.front,cycle.rear):axleGrade(p,a,frontHub,rearHub)
      root.position.set(p.x,grade.height+.008,p.z)
      root.rotation.set(-Math.atan(grade.slope),a,this.loose?0:.061,'YXZ')
      if(this.loose){
        const {spin,crank,steer,motor}=this.loose
        const support=this.loose.body.motion?.forkSupport
        fallenBike(root,motor.fallAngle,false,kind==='bicycle',support)
        if(kind==='bicycle')this.bicycle!.update(spin,crank,steer,0,false)
        else this.scooter!.update(spin,steer,false,0)
        return
      }
    }else{
      root.position.copy(this.actor.root.position)
      root.quaternion.copy(this.actor.root.quaternion)
      riderLight(position,root.position.y,heading+r.steer*.84,-this.gradeAngle,r.braking,true,kind)
    }
    if(kind==='scooter')this.scooter!.update(r.spin,r.steer,r.braking,night,!!parked)
    else{
      this.bicycle!.update(r.spin,r.crank,r.steer,night,!!parked)
      if(!parked)this.actor.pedal(r.crank,r.steer,this.speed)
    }
  }
  updateBody(t:number,dt:number){
    const s=this.state,p=s.position,a=this.actor
    a.root.visible=this.view!=='aerial'&&this.view!=='tower'&&this.view!=='cruise'&&(this.view!=='photo'||this.photoHero)
    const grade=this.ride?this.grade():null
    this.gradeAngle=grade?damp(this.gradeAngle,-Math.atan(grade.slope),24,dt):0
    const floor=grade?.height??groundHeight(p)
    const reaction=this.reaction
    a.root.position.set(p.x,floor+.008+(reaction?.lift??this.y),p.z)
    a.root.rotation.set(this.gradeAngle+(this.ride?this.rider.dip*.44:0),s.heading,
      this.ride?this.rider.lean+this.rider.sway:0)
    riderLight(p,floor,s.heading,0,false,false)
    const foot=this.view==='walk'||this.view==='photo'
    const plant=foot&&!this.mounted&&floor>.065
    this.waving=Math.max(0,this.waving-dt)
    a.animate(t,dt,{speed:this.speed,air:this.y,run:this.running,ride:this.mounted,wave:this.waving>0,
      steer:this.rider.steer,braking:this.driveState.braking,land:clamp(this.shake/.067),
      umbrella:foot&&!reaction,plant:plant&&!reaction,reaction,helmet:!!reaction?.ejected})
    this.showVehicle(t,a.root.visible&&foot)
    const eye=this.view==='aerial'?this.aerial.target:this.view==='cruise'?this.boat.cruise.position:p
    this.boat.update(t,eye,a,this.view==='boat')
    if(this.view==='fish')this.fishing.animate(t,this.inZone)
  }
  updateCamera(dt:number,instant=false){
    this.faceArrival(dt)
    const s=this.state,p=s.position,cam=this.camera
    const airborne=this.view==='aerial'
    const near=airborne?4:.081
    const pace=this.view==='walk'&&this.mounted?speedRatio(this.transport,this.speed):0
    this.speedFov=damp(this.speedFov,pace**2*(this.driving?6.6:4.4),4,dt)
    const fov=airborne?(cam.aspect<1?67:55):this.view==='cruise'?(cam.aspect<1?73:59):
      (cam.aspect<1?65:56)+this.speedFov+(this.view==='tower'?0:this.sightseeing*21)
    if(Math.abs(fov-cam.fov)>.08||cam.near!==near){cam.near=near;cam.fov=fov;cam.updateProjectionMatrix()}
    if(airborne){
      const {x,y,z}=this.aerial.pose()
      cam.position.set(x,y,z)
      cam.lookAt(this.aerial.target.x,3,this.aerial.target.z)
      cam.updateMatrixWorld()
      return
    }
    if(this.view==='cruise'){
      this.boat.painted.frameCamera(cam,this.boat.cruise,dt)
      return
    }
    if(this.view==='boat'){
      this.boat.frameCamera(cam,dt)
      return
    }
    if(this.view==='fish'){
      this.fishing.frameCamera(cam)
      return
    }
    if(this.view==='talk'&&this.talk) {
      cam.position.lerp(this.talk.eye,instant?1:1-Math.exp(-dt*12))
      cam.lookAt(this.talk.focus)
      cam.updateMatrixWorld()
      return
    }
    if(this.view==='feast'){
      const portrait=cam.aspect<.85
      cam.position.set(pavilion.x+1.244,2.31,pavilion.z+(portrait?7.29:4.55))
      cam.lookAt(pavilion.x,portrait?.09:.363,pavilion.z-.91)
      cam.updateMatrixWorld()
      return
    }
    if(this.view==='tower'){
      // Orbit outside the eaves so every azimuth looks out over the river or the city.
      const dx=Math.sin(s.yaw),dz=-Math.cos(s.yaw)
      cam.position.set(pagoda.x+dx*6.64,39.53,pagoda.z+dz*6.64)
      cam.lookAt(cam.position.x+dx*55,cam.position.y-Math.tan(this.pitch)*55,cam.position.z+dz*55)
      cam.updateMatrixWorld()
      return
    }
    const follow=instant?1:1-Math.exp(-dt*17)
    this.lead.x+=(p.x-this.lead.x)*follow
    this.lead.z+=(p.z-this.lead.z)*follow
    if(this.escalator&&this.view==='walk'){
      // Track just behind the rider within the width of the well. A full
      // chase boom would intersect the landing as the stair descends.
      const {dir,elapsed}=this.escalator
      const yaw=flightYaw(this.escalator.bank,dir*Math.PI/2),h=p.y??0
      const dx=Math.sin(yaw),dz=-Math.cos(yaw)
      const angle=clamp((elapsed-.18)*1.8)*clamp((rideTime-.15-elapsed)*1.8)
      const rise=dir*angle
      this.lead.y=h
      cam.position.set(p.x-dx*2.31,h+2.21-rise*.86,p.z-dz*2.31)
      cam.lookAt(p.x+dx*1.61,h+1.46+rise*.78,p.z+dz*1.61)
      cam.updateMatrixWorld()
      return
    }
    const liftY=this.driving&&this.motor.rollover.active?Math.max(0,this.motor.rollover.y-.8):0
    this.lead.y+=(groundHeight(p)+this.y*.71+liftY*.55-this.lead.y)*follow
    this.shake=damp(this.shake,0,12,dt)
    // Lower the focal point with the hips but keep the camera above the
    // road. A falling rider must never rotate the chase camera with them.
    const hit=this.view==='walk'?this.reaction:undefined
    const pose=hit?.fall?reactionPose(hit):undefined
    const f=hit?.ragdoll
    const down=f?clamp((groundHeight(p)+1.11-(f.pelvis.p.y+f.chest.p.y)*.5)/.95):pose?.down??0
    this.groundView=instant?down:damp(this.groundView,down,9,dt)
    const low=this.reducedMotion.matches?0:this.groundView
    const focusY=this.lead.y+(this.driving?1.76:this.ride?1.835:1.71)-this.shake-this.groundView*.61-low*.335
    // Keep the riding distance at release to avoid snapping the camera
    // forward on the exact frame the player goes over the bars.
    const trail=hit?.ejected&&pose ? .889*(1-pose.rise) : 0
    const d=this.zoom+(this.driving?(cam.aspect<.85?4.86:2.92):this.ride?.889:Math.max(trail,low*1.23))+this.sightseeing*1.368
    // If a vehicle hits from behind, ease the camera towards the open
    // shoulder while falling. Leave the player's orbit and controls intact.
    if(!pose||this.reducedMotion.matches)this.fallOrbit=0
    else if(hit&&hit.age<.24&&!this.fallOrbit){
      const behind={x:p.x-Math.sin(s.yaw)*2.68,z:p.z+Math.cos(s.yaw)*2.68}
      if(this.traffic.some(v=>v.long>3&&v.motion?.motor?.detached&&overlap(behind,.48,v))){
        this.fallOrbit=-.51*Math.sign(hit.avoidX*Math.cos(s.yaw)+hit.avoidZ*Math.sin(s.yaw))
      }
    }
    // Looking back never mutates the player's steering, orbit or saved yaw.
    const yaw=this.rearView?-s.heading:s.yaw+this.fallOrbit*(pose?.down??0)
    const garage=inBasement(p)
    const road=garage&&this.driving&&rampAt(p)
    const grade=road?Math.atan(axleGrade(p,s.heading,1.5,-1.5).slope):0
    const pitch=(this.rearView?.255:this.pitch+low*clamp(.373-this.pitch,0,.37))+(this.rearView?grade:-grade)
    const x=-Math.sin(yaw)*Math.cos(pitch)
    const z=Math.cos(yaw)*Math.cos(pitch)
    const y=Math.sin(pitch)
    // On wide landmark views keep the player to the left of the sightline.
    // Keep the road visible beyond the canopy. Retain the framing for
    // photos, and taper the offset on portrait screens and near walls.
    const side=(this.shoulder*Math.min(1,this.sightseeing*2)+
      (this.view==='walk'?this.actor.carryingUmbrella*.967:0))*Math.min(cam.aspect,1)
    const dx=side*Math.cos(s.yaw),dz=side*Math.sin(s.yaw)
    const rise=side*.443
    let fraction=cameraClearance(this.lead,focusY,x*d+dx,y*d+rise,z*d+dz)
    // Raise the chase camera instead of letting a wall push it through
    // the rear glass. Keep the same sightline again when the street opens.
    let climb=0
    if(this.driving&&!garage&&fraction*d<4.48){
      climb=clamp(1-fraction*d/4.48)
      fraction=cameraClearance(this.lead,focusY,x*d+dx,(y+climb)*d+rise,z*d+dz)
    }
    const maxD=d*fraction
    this.arm=instant?maxD:Math.min(maxD,damp(this.arm,maxD,8,dt))
    const len=Math.max(.27,this.arm)
    const lift=clamp(1-len/3.26)
    // Keep the road visible while moving, but frame the complete vehicle
    // when a rider zooms in or composes a photo from the side.
    const close=clamp((4.45-this.zoom)/1.84)
    const lower=this.mounted&&!this.rearView?close*.455+(this.view==='photo'?.29:0):0
    const lookY=focusY-lift*.661+this.sightseeing*.53-lower
    const swerve=Math.min(1,len/d)
    const cx=this.lead.x+dx*swerve,cz=this.lead.z+dz*swerve
    cam.position.set(cx+x*len,Math.max(this.lead.y+(this.driving?1.54:.345),focusY+y*len+lift*.115+rise*swerve+climb*3.4),cz+z*len)
    cam.position.y=Math.min(cam.position.y,garageCameraLimit(cam.position,p))
    // Keep looking up after the camera reaches ground level, e.g. at
    // the foot of Wenguang Pagoda. Preserve landmark arrival framing.
    const raised=pitch<-.16&&this.sightseeing===0
      ?cam.position.y-Math.sin(pitch)*len:-Infinity
    cam.lookAt(cx,Math.max(raised,lookY+rise*swerve),cz)
    // One small, damped jolt in the chase view. Never perturb the
    // saved orbit, a composed photograph or a reduced-motion camera.
    if(this.view==='walk'&&this.mounted&&!instant&&!this.reducedMotion.matches){
      const {dip,sway}=this.driveState
      if(dip)cam.rotateX(-dip*.33)
      if(sway)cam.rotateZ(sway*(this.rearView?.17:-.17))
    }
    cam.updateMatrixWorld()
  }
}
