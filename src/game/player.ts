import * as T from 'three'
import { treadAt } from './sites.ts'
import { profiles } from './bridges.ts'
import { Aerial } from './aerial.ts'
import { Motion } from './motion.ts'
import { clamp, damp, type Point } from './math.ts'
import { Person } from '../world/people.ts'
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
  private vehicle:Scooter
  private gradeAngle=0
  private speedFov=0
  readonly camera=new T.PerspectiveCamera(55,1,.081,1050)
  private zoom=4.45
  private arm=4.45
  private shoulder=0
  private lead=new T.Vector3()
  private talk?:{focus:T.Vector3,eye:T.Vector3}
  readonly aerial=new Aerial()
  view:'walk'|'aerial'|'tower'|'photo'|'talk'|'fish'|'feast'|'boat'='walk'
  photoHero=true
  constructor(scene:T.Scene,state:Progress) {
    super(state)
    this.boat=new Boat(scene)
    this.actor=new Person(0,1,state.outfit)
    this.fishing=new Fishing(scene,this.actor)
    this.vehicle=new Scooter()
    this.actor.root.rotation.order='YXZ'
    this.actor.root.add(this.vehicle.root)
    this.vehicle.root.visible=false
    scene.add(this.actor.root,this.actor.shadow)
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
  rotate(x:number,y:number){
    if(this.view==='boat'){this.boat.look(x,y);return}
    if(this.view==='aerial'){this.aerial.turn(x,y);return}
    this.state.yaw+=x
    this.sightseeing=0
    this.pitch=clamp(this.pitch+y,this.view==='photo'?-1.28:-.861,1.07)
    this.looking=true
  }
  lookAt(heading:number,pitch=.068) {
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
  travel(key:Place|null,point:Point=home,roadYaw?:number){
    this.stop()
    this.cancel()
    if(this.ride){this.ride=false;this.vehicle.root.visible=false}
    this.y=this.vy=this.shake=this.waving=this.speedFov=this.gradeAngle=0
    const destination=key?approach(key):{x:point.x,z:point.z}
    constrain(destination,.41)
    this.state.position=destination
    const bridge=!key&&profiles.find(b=>Math.abs((point.x-b.centre.x)*b.dz-(point.z-b.centre.z)*b.dx)<b.width/2&&
      Math.abs((point.x-b.centre.x)*b.dx+(point.z-b.centre.z)*b.dz)<b.span/2)
    const angle=key?bearings[key]:bridge?Math.PI-bridge.angle+.144:roadYaw??0
    this.state.heading=Math.PI-angle
    this.shoulder=key==='show'?2.18:key==='square'?1.68:key==='hotel'?1.41:0
    this.sightseeing=key==='tower'?1:key==='drum'?.83:key==='hotel'?.93:key==='show'?.62:key==='square'?.5:key==='arch'?.46:key==='station'?.69:key==='school'?.32:key==='market'?.42:0
    if(bridge){this.sightseeing=.324;this.shoulder=bridge.width>34?.41:.998}
    this.lookAt(angle,bridge?-.041:key==='tower'?-.472:key==='drum'?-.265:key==='school'?-.108:key==='arch'?-.194:key==='show'?-.11:key==='hotel'?-.412:key==='square'?-.119:key==='station'?-.234:key==='market'?-.137:key==='baosh'?-.156:.082)
    this.updateBody(0,.25)
  }
  distanceChange(change:number){this.zoom=clamp(this.zoom+change,2.61,7.81)}
  override toggleRide(){
    if(!super.toggleRide())return false
    this.vehicle.root.visible=this.ride
    return true
  }
  updateBody(t:number,dt:number){
    const s=this.state,p=s.position,a=this.actor
    if(this.view==='aerial'||this.view==='photo'&&!this.photoHero) a.root.visible=a.shadow.visible=false
    else a.root.visible=a.shadow.visible=this.view!=='tower'
    const grade=this.ride?this.grade():null
    this.gradeAngle=grade?damp(this.gradeAngle,-Math.atan(grade.slope),24,dt):0
    const floor=grade?.height??groundHeight(p)
    a.root.position.set(p.x,floor+.008+this.y,p.z)
    a.root.rotation.set(this.gradeAngle,s.heading,this.ride?this.rider.lean:0)
    a.shadow.rotation.x=-Math.PI/2+this.gradeAngle
    riderLight(p,floor,s.heading+this.rider.steer*.84,-this.gradeAngle,this.rider.braking,this.ride&&a.root.visible)
    if(this.ride)this.vehicle.update(this.rider.spin,this.rider.steer,this.rider.braking,afterDark.value)
    a.shadow.material.opacity=.48-this.y*.199
    const foot=this.view==='walk'||this.view==='photo'
    const plant=foot&&!this.ride&&floor>.065
    a.shadow.position.set(p.x,(plant?treadAt(p)??floor:floor)+.034,p.z)
    this.waving=Math.max(0,this.waving-dt)
    a.animate(t,dt,{speed:this.speed,air:this.y,run:this.running,ride:this.ride,wave:this.waving>0,
      steer:this.rider.steer,braking:this.rider.braking,land:clamp(this.shake/.067),
      umbrella:foot,plant})
    this.boat.update(t,this.view==='aerial'?this.aerial.target:p,a,this.view==='boat')
    if(this.view==='fish')this.fishing.animate(t,this.inZone)
  }
  updateCamera(dt:number,instant=false){
    const s=this.state,p=s.position,cam=this.camera
    const airborne=this.view==='aerial'
    const near=airborne?4:.081
    this.speedFov=damp(this.speedFov,this.view==='walk'&&this.ride?clamp(this.speed/13.5)**2*4.4:0,4,dt)
    const fov=airborne?(cam.aspect<1?67:55):(cam.aspect<1?65:56)+this.speedFov+(this.view==='tower'?0:this.sightseeing*21)
    if(Math.abs(fov-cam.fov)>.08||cam.near!==near){cam.near=near;cam.fov=fov;cam.updateProjectionMatrix()}
    if(airborne){
      const {x,y,z}=this.aerial.pose()
      cam.position.set(x,y,z)
      cam.lookAt(this.aerial.target.x,3,this.aerial.target.z)
      cam.updateMatrixWorld()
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
    this.lead.y+=(groundHeight(p)+this.y*.71-this.lead.y)*follow
    this.shake=damp(this.shake,0,12,dt)
    const focusY=this.lead.y+(this.ride?1.835:1.71)-this.shake
    const d=this.zoom+(this.ride?.889:0)+this.sightseeing*1.368
    const x=-Math.sin(s.yaw)*Math.cos(this.pitch)
    const z=Math.cos(s.yaw)*Math.cos(this.pitch)
    const y=Math.sin(this.pitch)
    // On wide landmark views keep the player to the left of the sightline.
    // Keep the road visible beyond the canopy. Retain the framing for
    // photos, and taper the offset on portrait screens and near walls.
    const side=(this.shoulder*Math.min(1,this.sightseeing*2)+
      (this.view==='walk'?this.actor.carryingUmbrella*.967:0))*Math.min(cam.aspect,1)
    const dx=side*Math.cos(s.yaw),dz=side*Math.sin(s.yaw)
    const rise=side*.443
    const fraction=cameraClearance(this.lead,focusY,x*d+dx,y*d+rise,z*d+dz)
    const maxD=d*fraction
    this.arm=instant?maxD:Math.min(maxD,damp(this.arm,maxD,8,dt))
    const len=Math.max(.27,this.arm)
    const lift=clamp(1-len/3.26)
    const lookY=focusY-lift*.661+this.sightseeing*.53
    const swerve=Math.min(1,len/d)
    const cx=this.lead.x+dx*swerve,cz=this.lead.z+dz*swerve
    cam.position.set(cx+x*len,Math.max(this.lead.y+.345,focusY+y*len+lift*.115+rise*swerve),cz+z*len)
    // Keep looking up after the camera reaches ground level, e.g. at
    // the foot of Wenguang Pagoda. Preserve landmark arrival framing.
    const raised=this.pitch<-.16&&this.sightseeing===0
      ?cam.position.y-Math.sin(this.pitch)*len:-Infinity
    cam.lookAt(cx,Math.max(raised,lookY+rise*swerve),cz)
    cam.updateMatrixWorld()
  }
}
