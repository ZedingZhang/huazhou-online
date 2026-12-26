import * as T from 'three'
import { distance, type Point } from '../game/math.ts'
import { Motorist, vehicleBody } from '../game/driving.ts'
import { Rollover } from '../game/rollover.ts'
import type { Progress } from '../game/progress.ts'
import { clearance, type Footprint, type TrafficMotion } from '../game/contact.ts'
import { groundHeight } from '../game/town.ts'
import { propAt, type Obstacle } from '../game/physics.ts'
import { model, type Placement } from './assets.ts'
import { Bodywork } from './bodywork.ts'
import { Chassis, fallenBike } from './chassis.ts'
import { footShadow } from './geometry.ts'
import { vehiclePlates } from './numberPlates.ts'
import { trafficSlots } from './plateLayout.ts'
import { roadFinish } from './reflections.ts'
import type { World } from './builder.ts'
import { parkedSize } from '../game/furnishings.ts'

const types=['family-sedan','motor-scooter','city-bicycle'] as const
type Model=typeof types[number]
type Parked=Footprint&{
  name:Model,scale:number,spot:Placement,fixed?:Obstacle,
  motion:TrafficMotion&{motor:Motorist},view?:ReturnType<typeof release>
}

// Until the first physical contact the original draw call, paint and
// number plate remain instanced. Only the struck vehicle becomes a mesh.
function release(world:World,v:Parked){
  const {spot,name,scale}=v
  const body=model(name)
  const own:T.Material[]=[]
  body.scale.setScalar(scale)
  for(const mesh of body.children)if(mesh instanceof T.Mesh&&(mesh.name==='coating'||name==='motor-scooter')){
    const m=mesh.material=mesh.material.clone()
    own.push(m)
    m.color.multiply(spot.tint)
    if(mesh.name==='coating'&&name==='family-sedan')roadFinish(m,false,true)
  }
  const plate=name==='city-bicycle'?undefined:vehiclePlates(name,world.m.plates,trafficSlots+spot.plate!)
  if(plate)body.add(plate)
  const shade=footShadow(v.width*1.96,v.long*1.58)
  const panels=new Bodywork(),chassis=new Chassis()
  world.props.release(spot,true)
  world.scene.add(body,shade)
  return {
    update(){
      const m=v.motion.motor,h=groundHeight(v.center)
      body.position.set(v.center.x,h+.012,v.center.z)
      body.rotation.set(m.dip,v.heading,m.sway,'YXZ')
      shade.position.set(v.center.x,h+.043,v.center.z)
      shade.rotation.set(-Math.PI*.5,v.heading,0,'YXZ')
      if(m.twoWheels){
        fallenBike(body,m.fallAngle,true,name==='city-bicycle')
      }else{
        panels.update(body,m.dents)
        chassis.apply(body,shade,m.rollover,panels)
      }
    },
    close(){
      world.props.release(spot,false)
      world.scene.remove(body,shade)
      panels.restore()
      chassis.dispose()
      plate?.geometry.dispose()
      shade.material.dispose()
      for(const m of own)m.dispose()
    }
  }
}

// Only nearby spaces need an active collision body. When a street streams
// out, give it back its baked footprints and discard the private buffers.
export class Parking{
  private world:World
  private bySpot=new Map<Placement,Parked>()
  private vacant=new Map<Placement,Obstacle|undefined>()
  private last={x:Infinity,z:Infinity}
  private state?:Progress
  constructor(world:World,state?:Progress){
    this.world=world
    this.state=state
    if(!state)return
    // A save may put the driver (or a parked personal vehicle) in a
    // space cleared by an earlier impact. Do not respawn street furniture
    // through that save before Motion validates its footprint.
    const {position,heading,transport,parked,carRest}=state
    const body=transport==='foot'?{center:position,heading,width:.682,long:.682}:
      vehicleBody(transport,position,heading)
    if(carRest){
      const roll=new Rollover()
      roll.reset(carRest)
      body.width=roll.width
    }
    this.scan(position,6)
    if(parked)this.scan(parked.center,6)
    for(const [spot,v] of this.bySpot){
      if(clearance(body,v)>.001&&(!parked||clearance(parked,v)>.001))continue
      this.world.props.release(spot,true)
      this.vacant.set(spot,v.fixed)
      this.bySpot.delete(spot)
    }
  }
  get cars(){return this.bySpot.values()}
  overlaps(body:Footprint){
    for(const v of this.cars)if(distance(body.center,v.center)<12&&clearance(body,v)<.25)return true
    return false
  }
  private activate(name:Model,spot:Placement){
    const e=spot.mat.elements,scale=Math.hypot(e[8],e[10]),heading=Math.atan2(e[8],e[10])
    const car=name==='family-sedan',bike=name==='city-bicycle'
    const {width,long}=parkedSize(name,scale)
    const mass=car?1530:bike?18:109
    const fixed=propAt(spot)
    if(fixed)fixed.dynamic=true
    this.bySpot.set(spot,{name,spot,scale,fixed,center:{x:spot.x,z:spot.z},heading,width,long,
      motion:{mass,speed:0,stopLight:0,parked:true,motor:new Motorist(mass)}})
  }
  private scan(p:Point,r:number){
    for(const name of types){
      const bin=this.world.props.placements(name)
      if(!bin)continue
      for(const spot of bin.within(p.x,p.z,r)){
        if(!spot.released&&!this.bySpot.has(spot)&&distance(spot,p)<r)this.activate(name,spot)
      }
    }
  }
  update(p:Point,q:number,high:boolean){
    if(distance(p,this.last)>4){
      this.last={x:p.x,z:p.z}
      this.scan(p,24)
    }
    const anchor=this.state?.position??p
    let changed=false
    for(const [spot,fixed] of this.vacant){
      if(distance(p,spot)<108||distance(anchor,spot)<108)continue
      if(fixed)fixed.dynamic=false
      this.world.props.release(spot,false)
      this.vacant.delete(spot)
      changed=true
    }
    for(const [spot,v] of this.bySpot){
      if(v.motion.motor.detached){
        if(distance(p,spot)<108||distance(p,v.center)<108||distance(anchor,spot)<108){
          if(!v.view){v.view=release(this.world,v);changed=true}
          v.view.update()
          continue
        }
        v.view?.close()
        changed=true
      }else if(distance(p,spot)<30)continue
      if(v.fixed)v.fixed.dynamic=false
      this.bySpot.delete(spot)
    }
    // The scenery pass has already run this frame. Flush changed batches
    // before rendering so there is never a second copy in the old space.
    if(changed)this.world.props.update(p,q,high,this.world.m.plates)
  }
}
