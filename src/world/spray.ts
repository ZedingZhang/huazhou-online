import * as T from 'three'
import { clamp, randomGenerator, TAU, type Point } from '../game/math.ts'
import { groundHeight } from '../game/town.ts'
import { treadAt } from '../game/sites.ts'
import { sheltered } from '../game/physics.ts'
import type { TrafficMotion } from '../game/contact.ts'
import { sedan } from '../game/driving.ts'
import { cycle, rearHub, frontHub } from '../game/riding.ts'
import type { Player } from '../game/player.ts'
import { conditions } from './air.ts'
import { afterDark } from './lighting.ts'

const vertex=`
  attribute vec4 origin,velocity;
  uniform float clock;
  varying vec2 coords;
  varying float alpha,ring;
  void main(){
    coords=uv*2.-1.;
    float age=clock-origin.w;
    float duration=velocity.w<0.?.381:velocity.y*.204;
    if(age<0.||age>=duration||velocity.w==0.){
      gl_Position=vec4(2.,2.,2.,1.);
      return;
    }
    float t=age/duration;
    ring=step(velocity.w,0.);
    vec4 view;
    if(ring>.5){
      vec3 p=origin.xyz;
      p.xz+=coords*(-velocity.w)*(.18+.82*t);
      view=viewMatrix*vec4(p,1.);
      alpha=(1.-t)*(1.-t)*.39;
    }else{
      vec3 p=origin.xyz+velocity.xyz*age;
      p.y-=4.905*age*age;
      view=viewMatrix*vec4(p,1.);
      vec3 v=mat3(viewMatrix)*(velocity.xyz-vec3(0.,age*9.81,0.));
      vec2 axis=normalize(v.xy+vec2(.001,0.));
      float r=velocity.w*(.81+.34*t);
      view.xy+=r*coords.x*vec2(-axis.y,axis.x)+(r+.005*length(v.xy))*coords.y*axis;
      alpha=.574*(1.-t*t);
    }
    alpha*=1.-smoothstep(12.,25.,-view.z);
    gl_Position=projectionMatrix*view;
  }
`
const fragment=`
  uniform float wet,night;
  varying vec2 coords;
  varying float alpha,ring;
  void main(){
    float d=length(coords);
    float shape=ring>.5?1.-smoothstep(.01,.139,abs(d-.84)):1.-smoothstep(.161,1.,d);
    vec3 tint=mix(vec3(.855,.93,1.),vec3(.244,.318,.415),night);
    gl_FragColor=vec4(tint,wet*alpha*shape);
    #include <colorspace_fragment>
  }
`

type Tyre={x:number,z:number,remainder:number}
type Car={car:T.Group,width:number,long:number,motion:TrafficMotion,heading:number,bus:boolean,rider?:unknown}
type Step='step'|'land'|null

export class RoadSpray{
  private pool=new T.InstancedInterleavedBuffer(new Float32Array(8*512),8).setUsage(T.DynamicDrawUsage)
  private mesh:T.Mesh<T.InstancedBufferGeometry,T.ShaderMaterial>
  private tyres=new WeakMap<object,Tyre>()
  private random=randomGenerator(4715)
  private index=0
  private last=-1
  private time=0
  private high=true
  private foot=1
  private clock={value:0}
  private wet={value:0}
  private cars:readonly Car[]
  constructor(scene:T.Scene,cars:readonly Car[]){
    this.cars=cars
    const g=new T.InstancedBufferGeometry(),plane=new T.PlaneGeometry()
    g.setIndex(plane.index)
    g.setAttribute('position',plane.attributes.position)
    g.setAttribute('uv',plane.attributes.uv)
    g.setAttribute('origin',new T.InterleavedBufferAttribute(this.pool,4,0))
    g.setAttribute('velocity',new T.InterleavedBufferAttribute(this.pool,4,4))
    g.instanceCount=this.pool.count
    const m=new T.ShaderMaterial({
      vertexShader:vertex,fragmentShader:fragment,depthWrite:false,transparent:true,side:T.DoubleSide,forceSinglePass:true,
      uniforms:{clock:this.clock,wet:this.wet,night:afterDark},
    })
    const mesh=this.mesh=new T.Mesh(g,m)
    mesh.layers.set(1);mesh.name='spray';mesh.frustumCulled=false;mesh.visible=false;mesh.renderOrder=9
    scene.add(mesh)
  }
  private drop(x:number,y:number,z:number,vx:number,vy:number,vz:number,r:number){
    const a=this.pool.array,i=this.index*8
    a[i]=x;a[i+1]=y;a[i+2]=z;a[i+3]=this.time
    a[i+4]=vx;a[i+5]=vy;a[i+6]=vz;a[i+7]=r
    this.index=(this.index+1)%this.pool.count
    this.last=this.time
  }
  private splash(p:Point,heading:number,land:boolean){
    const y=treadAt(p)??groundHeight(p)
    if(sheltered(p,y+1.37))return
    const rnd=this.random
    this.foot*=-1
    const offset=land?0:this.foot*.131
    const x=p.x+Math.cos(heading)*offset,z=p.z-Math.sin(heading)*offset
    this.drop(x,y+.048,z,0,0,0,land?-.526:-.317)
    const n=(land?32:13)*(this.high?1:.57)
    for(let i=0;i<n;i++){
      const a=rnd(0,TAU),v=rnd(.346,land?2.327:1.41)
      this.drop(x,y+.043,z,Math.sin(a)*v,rnd(.431,land?1.97:1.44),Math.cos(a)*v,rnd(.008,.023))
    }
  }
  private tracks(id:object,p:Point,y:number,a:number,v:number,axle:number,width=0){
    // Emit by wheel travel, not frame count. A teleport starts a new run.
    let tire=this.tyres.get(id)
    if(!tire){tire={x:p.x,z:p.z,remainder:0};this.tyres.set(id,tire)}
    const x=tire.x,z=tire.z,d=Math.hypot(p.x-x,p.z-z)
    tire.x=p.x;tire.z=p.z
    const speed=Math.abs(v)
    if(speed<1.55||d>Math.max(2.1,speed*.1)){tire.remainder=0;return}
    const gap=(width?.166:.067)*(this.high?1:1.78)
    const dx=Math.sin(a),dz=Math.cos(a),rnd=this.random
    const push=clamp(speed/10)
    const rear=axle-(v<0?-.181:.181)
    let s=tire.remainder
    for(;s<d;s+=gap){
      const u=x+(p.x-x)*s/d+dx*rear,w=z+(p.z-z)*s/d+dz*rear
      for(let k=-1;k<=1;k+=2){
        const side=width?k:rnd()<.5?1:-1
        const lateral=side*(width+rnd(.017,.062))
        const off=side*rnd(.233,.634+1.134*push)
        const back=-v*rnd(.034,.248)
        this.drop(u+dz*lateral,y+.038,w-dx*lateral,dx*back+dz*off,rnd(.32,.764+push*1.49),
          dz*back-dx*off,rnd(.006,.016+push*.006))
        if(!width)break
      }
    }
    tire.remainder=s-d
  }
  update(t:number,player:Player,step:Step,quality:number){
    const wet=conditions.value.z
    this.mesh.visible=false
    if(wet<.069||player.view!=='walk'){
      if(this.wet.value>0){this.tyres=new WeakMap();this.wet.value=0}
      return
    }
    this.clock.value=this.time=t;this.wet.value=wet;this.high=quality===1
    const hero=player.actor.root,p=hero.position
    if(step)this.splash(p,hero.rotation.y,step==='land')
    if(player.driving&&!player.motor.rollover.tipped&&player.body&&!sheltered(p,p.y+1.52)){
      const {center,heading}=player.body,v=player.motor.velocity
      const axle=v<0?sedan.front:sedan.rear
      const ground=groundHeight({x:center.x+Math.sin(heading)*axle,z:center.z+Math.cos(heading)*axle})
      this.tracks(player.motor,center,ground,heading,v,axle,sedan.track/2)
    }else this.tyres.delete(player.motor)
    if(player.ride&&!sheltered(p,p.y+1.19)){
      const v=player.rider.velocity
      const axle=player.rider.bicycle?(v<0?cycle.front:cycle.rear):(v<0?frontHub:rearHub)
      this.tracks(player,p,p.y,hero.rotation.y,v,axle)
    }else this.tyres.delete(player)
    for(const c of this.cars){
      const {position:q,visible}=c.car
      if(!visible||c.motion.motor?.rollover.tipped||c.motion.motor?.fallen||q.distanceToSquared(p)>(this.high?22:12)**2){this.tyres.delete(c);continue}
      this.tracks(c,q,q.y,c.heading,c.motion.speed,c.rider?rearHub:c.bus?-2.48:-c.long*.29,c.rider?0:c.width*.41)
    }
    if(this.last===t)this.pool.needsUpdate=true
    this.mesh.visible=t-this.last<.47
  }
}
