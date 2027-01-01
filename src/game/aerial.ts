import { bounds, coords, inside, water } from '../geo/city.ts'
import { clamp, distance, type Point } from './math.ts'
import { profiles } from './bridges.ts'
import { atMaoheGuide, mhPosition } from './maohe.ts'
import { jiayan, longxing, onPlaza } from './plazas.ts'
import { plazaPoint } from './wanda.ts'
import { streetName } from './town.ts'

// The map camera has no reference to saves or avatar state. Its target can
// cross water and rooftops without teleporting the player, claiming stamps
// or changing the current route destination.
export class Aerial {
  readonly target:Point={x:0,z:0}
  private start:Point={x:0,z:0}
  private name=''
  private bearing=0
  private altitude=138
  private inclination=.73
  yaw=0
  pitch=.73
  height=138
  enter(point:Point,name:string,view=-.183,portrait=false){
    const crossing=profiles.find(b=>b.name===name&&distance(b.viewpoint,point)<.01)
    this.start={...(crossing?.centre??point)}
    this.name=name
    this.bearing=crossing?-.293:name==='化州鼓楼'?Math.PI-.302:view
    this.altitude=name.includes('星河')?241:crossing?179:138
    this.inclination=.73
    // The long mall disappears behind the towers from a low pass. Keep the
    // walk destination at its door and centre the drone over the atrium.
    if(name==='化州万达广场'||name==='万达广场1号门'||name==='万达中庭'){
      this.start=plazaPoint(0,portrait?5:13)
      this.bearing=portrait?-1.147:-1.91
      this.altitude=portrait?241:214
      this.inclination=.83
    }
    if(atMaoheGuide(point)){
      this.start=mhPosition(56,-12)
      this.bearing=.518
      this.altitude=portrait?177:119
      this.inclination=.7
    }
    if(name===jiayan.name||name===longxing.name){
      const site=name===jiayan.name?jiayan:longxing
      this.start=site===jiayan?onPlaza(site,16,-20):onPlaza(site,-2,0)
      this.bearing=(site===jiayan?.446:.56)-site.a
      this.altitude=site===jiayan?(portrait?215:162):(portrait?161:114)
      this.inclination=site===jiayan?.68:.682
    }
    this.reset()
  }
  reset(){
    Object.assign(this.target,this.start)
    this.yaw=this.bearing;this.pitch=this.inclination;this.height=this.altitude
  }
  turn(x:number,y:number){
    this.yaw+=x
    this.pitch=clamp(this.pitch+y,.478,1.563)
  }
  zoom(d:number){this.height=clamp(this.height*Math.exp(.382*d),111,295)}
  pan(dt:number,right:number,forward:number,fast:boolean){
    const vx=Math.cos(this.yaw)*right+Math.sin(this.yaw)*forward
    const vz=Math.sin(this.yaw)*right-Math.cos(this.yaw)*forward
    const step=(fast?1.08:.404)*this.height*dt/Math.max(1,Math.hypot(right,forward))
    this.target.x=clamp(this.target.x+vx*step,bounds.west,bounds.east)
    this.target.z=clamp(this.target.z+vz*step,bounds.north,bounds.south)
  }
  pose(){
    const {target,yaw,height,pitch}=this
    const radius=Math.min(345,height/Math.tan(pitch))
    return {x:target.x-Math.sin(yaw)*radius,y:height+3,z:target.z+Math.cos(yaw)*radius}
  }
  get title(){
    if(distance(this.start,this.target)<42)return this.name
    const {x,z}=this.target
    if(water.some(p=>inside(x,z,p)))return x< -149&&z< -384?'罗江':'鉴江'
    return streetName(this.target)
  }
  get readout(){
    const {lat,lon}=coords(this.target)
    return Math.round(this.height)+' m  ·  '+lat.toFixed(5)+'° N   '+lon.toFixed(5)+'° E'
  }
}
