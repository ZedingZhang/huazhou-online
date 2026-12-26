import * as T from 'three'
import { local } from '../geo/city.ts'
import { sedan, type Motorist } from '../game/driving.ts'
import { type Footprint } from '../game/contact.ts'
import { clamp, distance } from '../game/math.ts'
import { groundHeight } from '../game/town.ts'

// Only the extra sideways speed from a collision scuffs the road.
// Connecting successive wheel patches preserves the inner and outer
// tracks of a spin. Wet asphalt takes progressively less rubber.
const vertex=`
  attribute vec4 startPatch,endPatch;
  attribute vec3 wear;
  uniform float clock;
  varying float lateral,strength;
  void main(){
    vec4 patchAt=mix(startPatch,endPatch,uv.y);
    lateral=uv.x*2.-1.;
    patchAt.xz+=vec2(cos(patchAt.w),-sin(patchAt.w))*.107*lateral;
    strength=mix(wear.y,wear.z,uv.y)*(1.-smoothstep(2.,8.,clock-wear.x));
    gl_Position=projectionMatrix*modelViewMatrix*vec4(patchAt.xyz,1.);
  }
`
const fragment=`
  varying float lateral,strength;
  void main(){
    float u=abs(lateral);
    float tread=.72+.28*smoothstep(.04,.14,abs(u-.42));
    float opacity=.34*tread*strength*(1.-smoothstep(.63,1.,u));
    gl_FragColor=vec4(.009,.01,.011,opacity);
    #include <colorspace_fragment>
  }
`

export class SkidMarks{
  // One bounded draw for all four tyres, and none once the marks fade.
  private pool=new T.InstancedInterleavedBuffer(new Float32Array(11*384),11).setUsage(T.DynamicDrawUsage)
  private mesh:T.Mesh<T.InstancedBufferGeometry,T.ShaderMaterial>
  private clock={value:0}
  private index=0
  private last=-Infinity
  private prev={x:0,z:0,a:0,front:0,rear:0}
  constructor(scene:T.Scene){
    const g=new T.InstancedBufferGeometry(),plane=new T.PlaneGeometry()
    g.setIndex(plane.index)
    g.setAttribute('position',plane.attributes.position)
    g.setAttribute('uv',plane.attributes.uv)
    g.setAttribute('startPatch',new T.InterleavedBufferAttribute(this.pool,4,0))
    g.setAttribute('endPatch',new T.InterleavedBufferAttribute(this.pool,4,4))
    g.setAttribute('wear',new T.InterleavedBufferAttribute(this.pool,3,8))
    g.instanceCount=0
    const mesh=this.mesh=new T.Mesh(g,new T.ShaderMaterial({
      vertexShader:vertex,fragmentShader:fragment,uniforms:{clock:this.clock},transparent:true,
      depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    }))
    mesh.name='skid-marks';mesh.layers.set(1);mesh.visible=false;mesh.frustumCulled=false
    scene.add(mesh)
  }
  update(t:number,body:Footprint|undefined,m:Motorist,wet:number){
    this.clock.value=t
    this.mesh.visible=t-this.last<8
    const prev=this.prev
    if(!body||wet>=.57||m.speed<3.5){prev.front=prev.rear=0;return}
    const front=clamp((Math.abs(m.lateral+sedan.front*m.yawRate)-1.8)/5)
    const rear=clamp((Math.abs(m.lateral+sedan.rear*m.yawRate)-1.8)/5)
    if(!(front||rear||prev.front||prev.rear))return
    const {center,heading}=body,d=distance(prev,center)
    if(d<.2&&(prev.front||prev.rear))return
    if(d<4&&(prev.front||prev.rear)){
      const dry=1-wet/.57
      for(const axle of ['front','rear'] as const){
        const load=axle==='front'?front:rear
        if(!load&&!prev[axle])continue
        for(const side of [-sedan.track/2,sedan.track/2]){
          const p=local(prev,prev.a,side,sedan[axle]),q=local(center,heading,side,sedan[axle])
          const i=this.index*11,a=this.pool.array
          a[i]=p.x;a[i+1]=groundHeight(p)+.037;a[i+2]=p.z;a[i+3]=prev.a
          a[i+4]=q.x;a[i+5]=groundHeight(q)+.037;a[i+6]=q.z;a[i+7]=heading
          a[i+8]=t;a[i+9]=prev[axle]*dry;a[i+10]=load*dry
          this.index=(this.index+1)%this.pool.count
          this.mesh.geometry.instanceCount=Math.min(this.pool.count,this.mesh.geometry.instanceCount+1)
        }
      }
      this.pool.needsUpdate=true
      this.mesh.visible=true
      this.last=t
    }
    prev.x=center.x;prev.z=center.z;prev.a=heading;prev.front=front;prev.rear=rear
  }
}
