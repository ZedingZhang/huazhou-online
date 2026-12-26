import * as T from 'three'
import { rig } from './assets.ts'
import { shadowTexture } from './geometry.ts'

// Local pivot and axis of the raked steering column in the bundled model.
const pivot=new T.Vector3(0,.86,.318)
const axis=new T.Vector3(0,.891,-.454).normalize()
export function wrist(side:number,angle:number){
  return new T.Vector3(side*.274,1.112,.082).sub(pivot).applyAxisAngle(axis,angle).add(pivot)
}

export class Scooter{
  readonly root=rig('motor-scooter').scene.clone()
  private fork=this.root.getObjectByName('fork')!
  private front=this.root.getObjectByName('wheel_F')!
  private rear=this.root.getObjectByName('wheel_R')!
  private stand=this.root.getObjectByName('kickstand')!
  private offset=this.front.rotation.x
  private tail!:T.MeshStandardMaterial
  private lamp!:T.MeshStandardMaterial
  private halo=new T.Sprite(new T.SpriteMaterial({
    map:shadowTexture,color:0xff351b,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  }))
  constructor(){
    this.stand.visible=false
    this.root.traverse(o=>{
      if(!(o instanceof T.Mesh))return
      const m=o.material as T.MeshStandardMaterial
      o.castShadow=o.receiveShadow=true
      if(m.name==='red'){
        this.tail=o.material=m.clone()
        this.tail.emissive.setHex(0xff1909)
      }else if(m.name==='lamp'){
        this.lamp=o.material=m.clone()
        this.lamp.emissive.setHex(0xffefd3)
      }
    })
    this.halo.position.set(0,.685,-.979)
    this.halo.scale.set(.46,.31,1)
    this.root.add(this.halo)
  }
  update(spin:number,angle:number,brake:boolean,night:number,parked=false){
    this.stand.visible=parked
    this.front.rotation.x=this.offset+spin
    this.rear.rotation.x=spin
    this.fork.rotation.y=angle
    this.tail.emissiveIntensity=brake?2.72:night*.59
    this.lamp.emissiveIntensity=night*2.22
    this.halo.material.opacity=brake?.77:night*.251
    this.halo.visible=this.halo.material.opacity>.01
  }
}
