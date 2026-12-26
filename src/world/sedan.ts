import * as T from 'three'
import { axleGrade, sedan, type Motorist, type VehicleBody } from '../game/driving.ts'
import type { World } from './builder.ts'
import { Chassis } from './chassis.ts'
import { Bodywork } from './bodywork.ts'
import { part } from './geometry.ts'
import { afterDark, riderLight } from './lighting.ts'
import type { Person } from './people.ts'
import { roadFinish } from './reflections.ts'
import { personalSedan } from './vehicles.ts'

// The street fleet has opaque windows. Only the player's car needs a
// visible cabin, moving steering wheel and seat for the actual character.
export class Sedan{
  private model:ReturnType<typeof personalSedan>
  private bodywork=new Bodywork()
  private shell=new T.Group()
  private wheel=new T.Group()
  private chassis=new Chassis()
  private backup:T.Mesh
  private stopLight:T.Mesh
  constructor(world:World){
    const car=this.model=personalSedan(world)
    const cabin=this.shell
    for(const child of [...car.car.children]){
      if(child.name==='axle')continue
      if(child instanceof T.Mesh&&child.name==='glass'){
        const glass=child.material=child.material.clone()
        glass.transparent=true
        glass.opacity=.55
        glass.depthWrite=false
        roadFinish(glass,true)
      }
      cabin.add(child)
    }
    car.car.add(cabin)
    car.beam.visible=false
    part(cabin,0,0,0,b=>{
      const lining=0x21282b,seat=0x383b3b,leather=0x262626
      b.box(0,.424,-.322,1.68,.137,2.67,lining)
      b.soft(0,.827,.562,1.51,.259,.671,lining)
      b.box(0,.925,.37,1.477,.036,.38,0x272829)
      b.box(0,.827,.219,1.418,.03,.019,0x777a79)
      b.soft(0,.811,.195,.29,.168,.031,0x141a22)
      b.soft(0,.657,-1.049,1.391,.245,.511,seat)
      b.soft(0,.911,-1.266,1.361,.458,.165,seat,0,-.183)
      b.box(0,1.089,-1.48,1.27,.038,.31,lining)
      b.box(0,1.338,-.345,1.052,.018,1.007,lining)
      b.rod([0,1.34,.154],[0,1.269,.225],.012,lining)
      b.soft(0,1.253,.213,.244,.068,.039,leather)
      for(const side of [-1,1]){
        const x=.372*side
        b.soft(x,.477,-.405,.487,.102,.453,seat)
        b.soft(x,.791,-.597,.495,.604,.142,leather,0,-.154)
        b.soft(x,.816,-.54,.365,.526,.061,seat,0,-.154)
        b.soft(x,1.154,-.666,.251,.206,.134,leather,0,-.14)
        b.soft(x,1.128,-1.284,.242,.148,.126,leather)
        b.box(.75*side,.708,-.216,.114,.488,1.91,lining)
      }
      b.rod([.372,.836,.248],[.372,.929,-.023],.042,leather,12)
    })
    const wheel=this.wheel
    const steering=new T.Mesh(new T.TorusGeometry(.173,.017,7,30),new T.MeshStandardMaterial({color:0x1e2021}))
    wheel.add(steering)
    part(wheel,0,0,0,b=>{
      b.soft(0,0,0,.138,.084,.054,0x2c3031)
      for(const a of [0,Math.PI,Math.PI*1.5])b.rod([0,0,0],[.17*Math.cos(a),.17*Math.sin(a),0],.018,0x535658)
    })
    const pivot=new T.Group()
    pivot.rotation.x=.38
    pivot.position.set(.372,.929,-.023)
    pivot.add(wheel);cabin.add(pivot)
    this.stopLight=part(cabin,0,0,0,b=>b.box(0,1.163,-1.759,.281,.025,.039,0xffffff),
      new T.MeshBasicMaterial({color:0xff180b}))
    this.backup=part(cabin,0,0,0,b=>{
      for(const s of [-1,1])b.box(s*.532,.916,-2.399,.126,.033,.029,0xffffff)
    },new T.MeshBasicMaterial({color:0xfff9e6}))
  }
  hide(){this.model.car.visible=this.model.shade.visible=false}
  update(body:VehicleBody,m:Motorist,t:number,driver?:Person){
    const {center:p,heading}=body
    const {height,slope}=axleGrade(p,heading,sedan.front,sedan.rear)
    const {car,shade,lamps,tails,indicators,wheels}=this.model
    car.visible=shade.visible=true
    const roll=m.rollover
    car.position.set(p.x,height+.015,p.z)
    car.rotation.set(-Math.atan(slope),heading,0,'YXZ')
    if(indicators){
      indicators.visible=!!driver&&Math.abs(m.steer)>.124&&t%.86<.412
      indicators.position.x=Math.sign(m.steer)*.814
    }
    this.bodywork.update(this.shell,m.dents)
    this.chassis.apply(car,shade,roll,this.bodywork)
    shade.position.set(p.x,height+.046,p.z)
    shade.rotation.set(-Math.PI/2+car.rotation.x,heading,0,'YXZ')
    this.shell.rotation.set(roll.tipped?0:m.pitch+m.dip,0,roll.tipped?0:m.roll+m.sway)
    this.wheel.rotation.z=m.steer*2.34
    // Steer the front wheels at different angles on the same turning circle.
    const curve=Math.tan(m.steer)/(sedan.front-sedan.rear)
    for(const wheel of wheels){
      wheel.rotation.x=m.spin
      if(wheel.position.z>0)wheel.rotation.y=Math.atan(Math.tan(m.steer)/(1-wheel.position.x*curve))
    }
    lamps.visible=!!driver&&afterDark.value>.145
    tails.visible=!!driver&&(m.braking||afterDark.value>.145)
    const red=tails.material as T.MeshBasicMaterial
    red.color.setRGB(m.braking?3.36:.696,.013,.004)
    this.stopLight.visible=!!driver&&m.braking
    this.backup.visible=!!driver&&!roll.tipped&&(m.reversing||m.velocity<-.01&&!m.braking)
    if(!driver)return
    if(!roll.tipped)riderLight(p,height,heading,slope,m.braking,true,'car')
    // Keep the person in the scene graph shared with boat and walking
    // animations. Resolve the seat in the moving suspension frame.
    driver.root.position.set(.372,-.318,-.161)
    this.shell.localToWorld(driver.root.position)
    this.shell.getWorldQuaternion(driver.root.quaternion)
    driver.drive(m.steer)
  }
}
