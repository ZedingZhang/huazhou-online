import * as T from 'three'
import { clamp, damp, distance, type Point } from '../game/math.ts'
import { Launch, mooring, riverLevel, cameraReach, bridgeRoom } from '../game/boating.ts'
import { conditions } from './air.ts'
import { afterDark } from './lighting.ts'
import type { Person } from './people.ts'
import { skiff } from './skiff.ts'
import { Wake } from './wake.ts'
import { PaintedBoat } from './cruise.ts'

export class Boat extends Launch{
  readonly painted:PaintedBoat
  private hull=skiff()
  private wake=new Wake()
  private arm=10
  private last=false
  constructor(scene:T.Scene){
    super()
    this.painted=new PaintedBoat(scene)
    scene.add(this.hull.root,this.wake.mesh)
  }
  update(t:number,p:Point,hero:Person,active:boolean){
    this.painted.update(t,this.cruise,active?this.position:p)
    const {root,motor,wheel,jacket,lights}=this.hull
    if(this.last!==active){
      this.last=active
      this.reset()
      this.wake.clear()
      this.arm=this.zoom
    }
    root.visible=active||distance(p,mooring)<290
    if(!root.visible)return
    const {x,z}=this.position
    const idle=active?0:.49+.45*conditions.value.w
    root.position.set(x,riverLevel+this.heave+.054*idle*Math.sin(1.71*t),z)
    root.rotation.set(this.pitch+.027*idle*Math.sin(1.94*t),this.heading+.026*idle*Math.sin(.86*t),this.roll+.041*idle*Math.cos(1.13*t),'YXZ')
    motor.rotation.y=this.rudder*.508
    wheel.rotation.z=this.rudder*1.76
    lights.color.setScalar(.61+2.9*afterDark.value)
    jacket.visible=active
    if(!active)return
    this.wake.update(t,this)
    // The body shares the deck's moving frame. Feet, hands and life
    // jacket follow the pitch and roll together, without moving the save.
    jacket.position.set(0,.127,-.445)
    hero.root.visible=true
    hero.root.position.copy(jacket.position).applyQuaternion(root.quaternion).add(root.position)
    hero.root.quaternion.copy(root.quaternion)
    hero.poseHelm(this.rudder)
  }
  frameCamera(cam:T.PerspectiveCamera,dt:number){
    const p=this.position,tilt=this.elevation,d=this.zoom*(cam.aspect<1?1.17:1)
    const dx=-Math.sin(this.yaw)*Math.cos(tilt),dz=Math.cos(this.yaw)*Math.cos(tilt)
    const reach=cameraReach(p,dx*d,dz*d,this.cruise)*d
    this.arm=Math.min(reach,damp(this.arm,d,4.65,dt))
    const arm=Math.max(.61,this.arm)
    const room=bridgeRoom(p)
    const high=1.58+Math.sin(tilt)*arm+clamp((5-arm)*.47)*2.73
    cam.position.set(p.x+dx*arm,riverLevel+Math.min(room,high),p.z+dz*arm)
    cam.lookAt(p.x,riverLevel+Math.min(1.3+.24*clamp(arm/8),room-.154),p.z)
    cam.updateMatrixWorld()
  }
}
