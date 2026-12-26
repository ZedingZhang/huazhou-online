import * as T from 'three'
import { riverLevel, type Launch } from '../game/boating.ts'
import { clamp } from '../game/math.ts'
import { seconds } from './air.ts'
import { afterDark } from './lighting.ts'

const samples=94
const lifespan=3.28
const vertexShader=`
attribute vec3 trail;
varying vec3 v;
varying vec2 world;
void main(){
  v=trail;
  world=position.xz;
  gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
}`
const fragmentShader=`
uniform float clock,night;
varying vec3 v;
varying vec2 world;
float hash(vec2 p){
  vec3 a=fract(vec3(p.xyx)*.1031);
  a+=dot(a,a.yzx+33.33);
  return fract((a.x+a.y)*a.z);
}
float foam(vec2 p){
  vec2 i=floor(p),t=fract(p);
  t=t*t*(3.-2.*t);
  vec2 a=mix(vec2(hash(i),hash(i+vec2(0.,1.))),vec2(hash(i+vec2(1.,0.)),hash(i+1.)),t.x);
  return mix(a.x,a.y,t.y);
}
void main(){
  float power=abs(v.z);
  float fade=(1.-smoothstep(.146,1.,v.y))*smoothstep(0.,.019,v.y);
  vec2 p=world*vec2(3.11,2.94);
  float billow=foam(.72*p+clock*.65);
  float ripples=foam(p*2.7-clock*.73);
  float flecks=hash(floor(p*16.-clock));
  float bubbles=.4*billow+.29*ripples+.31*flecks;
  float crosswake=abs(v.x+.416*(billow-.5));
  float weight=(1.-smoothstep(.141,.96,crosswake))*smoothstep(.22,.72,bubbles);
  float crest=1.-smoothstep(.0,.143,abs(crosswake-.446+.063*ripples));
  float whitecap=weight+crest*(.171+.203*ripples)*step(0.,v.z);
  float edge=1.-smoothstep(.76,1.,abs(v.x));
  vec3 water=mix(vec3(.221,.424,.396),vec3(.903,.992,.986),smoothstep(.137,.61,whitecap));
  water*=mix(vec3(1.),vec3(.203,.26,.33),night);
  gl_FragColor=vec4(water,fade*power*edge*(.088+.612*whitecap));
  #include <colorspace_fragment>
}`

// A time-stamped trail in world space keeps curving after the helm turns.
// Three ribbons share a single dynamic buffer and draw call.
export class Wake{
  private history=Array.from({length:samples},()=>({t:0,x:0,z:0,dx:0,dz:0,speed:0}))
  private pos=new T.BufferAttribute(new Float32Array(samples*18),3).setUsage(T.DynamicDrawUsage)
  private trail=new T.BufferAttribute(new Float32Array(samples*18),3).setUsage(T.DynamicDrawUsage)
  private count=0
  private head=0
  readonly mesh:T.Mesh<T.BufferGeometry,T.ShaderMaterial>
  constructor(){
    const g=new T.BufferGeometry(),index:number[]=[]
    g.setAttribute('position',this.pos)
    g.setAttribute('trail',this.trail)
    for(let i=0;i<samples-1;i++)for(let strip=0;strip<3;strip++){
      const a=i*6+strip*2
      index.push(a,a+1,a+6,a+1,a+7,a+6)
    }
    g.setIndex(index)
    this.mesh=new T.Mesh(g,new T.ShaderMaterial({
      vertexShader,fragmentShader,transparent:true,side:T.DoubleSide,depthWrite:false,
      uniforms:{clock:seconds,night:afterDark},
    }))
    this.mesh.material.forceSinglePass=true
    this.mesh.frustumCulled=false
    this.mesh.visible=false
  }
  clear(){this.count=this.head=0;this.mesh.visible=false}
  update(t:number,boat:Launch){
    const newest=this.history[this.head]
    if(!this.count||t-newest.t>=lifespan/(samples-2)){
      this.head=(this.head+1)%samples
      this.count=Math.min(this.count+1,samples-1)
      const item=this.history[this.head]
      item.t=t;item.x=boat.position.x;item.z=boat.position.z
      item.dx=Math.sin(boat.heading);item.dz=Math.cos(boat.heading);item.speed=boat.speed
    }
    let valid=0,power=0
    for(let i=0;i<=this.count;i++){
      const a=this.history[(this.head+1-i+samples)%samples]
      const age=i?t-a.t:0
      if(age>lifespan)break
      const x=i?a.x:boat.position.x,z=i?a.z:boat.position.z
      const dx=i?a.dx:Math.sin(boat.heading),dz=i?a.dz:Math.cos(boat.heading)
      const speed=i?a.speed:boat.speed
      const k=clamp((Math.abs(speed)-.34)/7)
      power=Math.max(power,k)
      const fade=age/lifespan
      for(let strip=0;strip<3;strip++){
        const side=strip-1
        const centre=side*(.641+age*(.84+1.22*k))
        const width=side?.269+.72*age:.195+.863*age
        const offset=(side?1.54:-2.653)*Math.sign(speed)
        for(let j=0;j<2;j++){
          const n=i*6+strip*2+j,u=j*2-1,d=centre+u*width
          this.pos.setXYZ(n,x+dx*offset+dz*d,riverLevel+.021,z+dz*offset-dx*d)
          this.trail.setXYZ(n,u,fade,side?k:-k)
        }
      }
      valid++
    }
    this.mesh.visible=valid>1&&power>.001
    if(!this.mesh.visible)return
    this.mesh.geometry.setDrawRange(0,(valid-1)*18)
    this.pos.needsUpdate=this.trail.needsUpdate=true
  }
}
