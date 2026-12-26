import * as T from 'three'
import { clamp, type Point } from '../game/math.ts'
import type { Pedestrian } from '../game/contact.ts'
import type { Traffic } from './vehicles.ts'

type Car=Traffic['fleet'][number]
type Walker={body:Pedestrian,person:{root:T.Object3D}}
const limit=2
const vectors=()=>({value:Array.from({length:limit},()=>new T.Vector4())})
export const projectors={
  trafficLights:{value:0},trafficSource:vectors(),trafficAxis:vectors(),trafficStop:{value:Array.from({length:limit},()=>new T.Vector3())},
}

// Only the nearest pairs of bulbs use projected lighting. The same uniforms
// are read by people, kerbs, buildings and road markings in the main pass
// and in reflections. Distant lamps keep their cheaper pavement decals.
export class Headlights {
  private candidates:Car[]=[]
  private last:Car[]=[]
  update(eye:T.Vector3,cars:readonly Car[],walkers:readonly Walker[],hero:T.Object3D,night:number,enabled:boolean){
    projectors.trafficLights.value=0
    const list=this.candidates
    list.length=0
    for(const c of cars){
      if(c.motion.motor?.rollover.tipped||c.motion.motor?.fallen){c.beam.visible=false;continue}
      c.beam.visible=c.car.visible&&night>.13
      c.beam.material.opacity=night*.28
      if(enabled&&night>=.035&&c.car.visible&&c.car.position.distanceToSquared(eye)<38**2)list.push(c)
    }
    if(!list.length){this.last.length=0;return}
    // A little hysteresis keeps passing cars from trading places in the
    // lighting budget every frame at an intersection.
    const cost=(c:Car)=>c.car.position.distanceToSquared(eye)*(this.last.includes(c)?.72:1)
    list.sort((a,b)=>cost(a)-cost(b))
    list.length=Math.min(limit,list.length)
    for(const [i,c] of list.entries()){
      const pos=c.car.position,grade=-Math.tan(c.car.rotation.x)
      const power=clamp((38-pos.distanceTo(eye))/14)*clamp((night-.035)*5.5)
      c.beam.material.opacity*=1-power
      if(power>.995)c.beam.visible=false
      const {z:front,y,x:separation}=c.headlamp
      const light=projectors.trafficSource.value[i].set(
        pos.x+front*Math.sin(c.heading),pos.y+y+front*grade,
        pos.z+front*Math.cos(c.heading),separation)
      const yaw=c.heading+(c.rider?c.steer*.84:0)
      const dx=Math.sin(yaw),dz=Math.cos(yaw)
      projectors.trafficAxis.value[i].set(dx,dz,grade,power)
      // Project the nearest crossing silhouette from each bulb. The two
      // shadows separate at close range and soften with the throw distance.
      const stop=projectors.trafficStop.value[i].set(22,0,0)
      const check=(p:Point,width:number,depth:number)=>{
        const x=p.x-light.x,z=p.z-light.z
        const t=x*dx+z*dz-depth,side=x*dz-z*dx
        if(t<.16||t>=stop.x||Math.abs(side)>width+.236*t+.301)return
        stop.set(t,side,width)
      }
      if(hero.visible&&hero.position.y<light.y+.16)check(hero.position,.215,0)
      for(const {person,body} of walkers)if(person.root.visible)check(body.center,body.width*.408,0)
      for(const v of cars){
        if(v===c||!v.car.visible)continue
        const a=v.heading-yaw,along=Math.abs(Math.cos(a)),across=Math.abs(Math.sin(a))
        check(v.center,(along*v.width+across*v.long)*.5,(along*v.long+across*v.width)*.5)
      }
    }
    projectors.trafficLights.value=list.length
    this.candidates=this.last;this.last=list
  }
}

export const projectedLight=`
  uniform int trafficLights;
  uniform vec4 trafficSource[${limit}],trafficAxis[${limit}];
  uniform vec3 trafficStop[${limit}];
  float bulb(float offset,float x,float y,float t,vec3 barrier){
    float side=x-offset;
    vec2 p=vec2(side/(.352+.304*t),(y+.141*t)/(.219+.223*t));
    float beam=exp2(-1.45*dot(p,p));
    if(t>barrier.x){
      float miss=abs(offset+side*(barrier.x/t)-barrier.y);
      float penumbra=.029+.105*(1.-barrier.x/t);
      beam*=mix(.078,1.,smoothstep(barrier.z-penumbra,barrier.z+penumbra,miss));
    }
    return beam;
  }
  vec3 castTraffic(vec3 point,vec3 n,vec3 paint){
    float sum=0.;
    for(int i=0;i<${limit};i++){
      if(i>=trafficLights)break;
      vec4 origin=trafficSource[i],axis=trafficAxis[i];
      vec3 delta=point-origin.xyz;
      float t=dot(delta.xz,axis.xy);
      if(t<.05||t>19.)continue;
      float x=delta.x*axis.y-delta.z*axis.x;
      float y=delta.y-axis.z*t;
      if(abs(x)>1.7+.584*t||y>.42+.028*t||y< -3.4)continue;
      float top=1.-smoothstep(-.055,.42,y-.028*t);
      float beam=bulb(origin.w,x,y,t,trafficStop[i]);
      if(origin.w>0.)beam=.647*(beam+bulb(-origin.w,x,y,t,trafficStop[i]));
      float incidence=max(0.,dot(-normalize(delta),n));
      float attenuation=top*(1.-smoothstep(12.,19.,t))/(1.+.041*t*t);
      sum+=beam*axis.w*(.44+1.11*incidence)*attenuation;
    }
    return sum*vec3(3.23,2.937,2.491)*(paint+.011);
  }
`
