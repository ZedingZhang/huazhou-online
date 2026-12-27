import * as T from 'three'
import { cycle } from '../game/riding.ts'
import { fitSaddle } from './modelParts.ts'
import { rig } from './assets.ts'

// Retain the bike's native pivots. The handles turn around a raked column,
// and each pedal counter-rotates to keep its platform horizontal.
const pivot=new T.Vector3(0,.93,.384)
const axis=new T.Vector3(0,Math.cos(.367),-Math.sin(.367))
export function bicycleGrip(side:number,steer:number){
  const p=new T.Vector3(side*.263,1.172,.202).sub(pivot).applyAxisAngle(axis,steer).add(pivot)
  p.multiplyScalar(cycle.scale)
  p.z+=cycle.offset
  return p
}
export function pedalAnkle(side:number,crank:number){
  return new T.Vector3(side*.149*cycle.scale,(.282+.17*side*Math.sin(crank))*cycle.scale+.151,
    cycle.offset-.17*side*Math.cos(crank)*cycle.scale-.079)
}

export class Bicycle{
  readonly root=new T.Group()
  private frame=rig('city-bicycle').scene.clone()
  private fork=this.frame.getObjectByName('handlebar')!
  private front=this.frame.getObjectByName('wheel_F')!
  private rear=this.frame.getObjectByName('wheel_R')!
  private stand=this.frame.getObjectByName('kickstand')!
  private cranks=this.frame.getObjectByName('cranks')!
  private pedals=['pedal_L','pedal_R'].map(k=>this.frame.getObjectByName(k)!)
  private offset=this.front.rotation.x
  private head!:T.MeshStandardMaterial
  private tail!:T.MeshStandardMaterial
  constructor(){
    this.frame.scale.setScalar(cycle.scale)
    this.frame.position.z=cycle.offset
    this.root.add(this.frame)
    fitSaddle(this.frame)
    this.frame.traverse(o=>{
      if(!(o instanceof T.Mesh))return
      o.castShadow=o.receiveShadow=true
      if(o.material.name==='lamp.001'){
        this.head=o.material=o.material.clone()
        this.head.emissive.setHex(0xffebc5)
      }else if(o.material.name==='red.001'){
        this.tail=o.material=o.material.clone()
        this.tail.emissive.setHex(0xff1607)
      }
    })
  }
  update(spin:number,crank:number,angle:number,night:number,parked:boolean){
    this.stand.visible=parked
    this.front.rotation.x=this.offset+spin
    this.rear.rotation.x=spin
    this.fork.rotation.y=angle
    this.cranks.rotation.x=crank
    for(const pedal of this.pedals)pedal.rotation.x=-crank
    this.tail.emissiveIntensity=parked?0:night*1.2
    this.head.emissiveIntensity=parked?0:night*2
  }
}
