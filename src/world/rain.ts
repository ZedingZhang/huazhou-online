import * as T from 'three'
import { randomGenerator } from '../game/math.ts'
import { airShader, climateUniforms, conditions } from './air.ts'
import { afterDark } from './lighting.ts'

const vertex=`
  ${airShader}
  attribute vec4 seed;
  uniform vec2 origin;
  uniform float ground;
  varying float alpha;
  varying vec2 layerUv;
  void main(){
    layerUv=uv*2.-1.;
    float time=gameTime;
    vec2 wind=weather.w*vec2(1.73+.33*sin(time*.643),-.617);
    #ifdef IMPACT
      vec2 center=origin+mod(seed.xz-origin+11.,22.)-11.;
      vec3 mask=rainSurface(center);
      float phase=fract(seed.y+time*(1.83+seed.w*.83));
      float height=(mask.r*255.-40.)/12.;
      float r=(.019+.078*phase)*(.51+.59*seed.w);
      vec3 p=vec3(center.x,height+.039,center.y);
      p.xz+=layerUv*r;
      vec4 v=modelViewMatrix*vec4(p,1.);
      alpha=step(.81,mask.g)*(1.-mask.b)*(1.-phase)*(1.-smoothstep(6.,12.,-v.z));
    #else
      float speed=7.31+seed.w*3.43;
      vec3 a=vec3(origin.x,ground,origin.y);
      vec3 velocity=vec3(wind.x,-speed,wind.y);
      vec3 bounds=vec3(40.,16.,40.);
      vec3 center=a+mod(seed.xyz+velocity*time-a+bounds*.5,bounds)-bounds*.5;
      vec3 cover=rainSurface(center.xz);
      float y=(cover.r*255.-40.)/12.;
      vec4 v=modelViewMatrix*vec4(center,1.);
      float d=-v.z;
      vec3 dir=mat3(viewMatrix)*velocity;
      vec2 tangent=normalize(vec2(-dir.y,dir.x)+vec2(.0001,0.));
      v.xyz+=position.y*dir*(.009+.012*seed.w);
      v.xy+=position.x*tangent*max(.008,d*.00147);
      alpha=(1.-smoothstep(11.,21.,d))*smoothstep(.79,2.4,d)*smoothstep(y,y+.251,center.y);
      alpha*=.42+.58*seed.w;
    #endif
    gl_Position=projectionMatrix*v;
    alpha*=smoothstep(.0,.41,weather.y)*(.412+.588*weather.y);
  }`
const fragment=`
  uniform float night;
  varying float alpha;
  varying vec2 layerUv;
  void main(){
    #ifdef IMPACT
      float ring=abs(length(layerUv)-.62);
      float a=(1.-smoothstep(.011,.192,ring))*.178;
    #else
      float a=(1.-layerUv.x*layerUv.x)*(1.-layerUv.y*layerUv.y)*.461;
    #endif
    gl_FragColor=vec4(mix(vec3(.827,.872,.926),vec3(.313,.404,.512),night),alpha*a);
    #include <colorspace_fragment>
  }`

function drops(n:number,impact:boolean){
  const g=new T.InstancedBufferGeometry(),plane=new T.PlaneGeometry()
  g.setIndex(plane.index)
  for(const name of ['position','uv'])g.setAttribute(name,plane.attributes[name])
  const values=new Float32Array(n*4),rnd=randomGenerator(287)
  for(let i=0;i<n;i++)values.set([rnd(-20,20),rnd(0,16),rnd(-20,20),rnd()],4*i)
  g.setAttribute('seed',new T.InstancedBufferAttribute(values,4))
  const m=new T.ShaderMaterial({
    vertexShader:vertex,fragmentShader:fragment,defines:impact?{IMPACT:1}:{},
    uniforms:{...climateUniforms(),origin:{value:new T.Vector2()},ground:{value:0},night:afterDark},
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
  })
  const mesh=new T.Mesh(g,m)
  mesh.frustumCulled=false
  mesh.renderOrder=10
  mesh.layers.set(1)
  return mesh
}

export class Rain {
  private rain=drops(6700,false)
  private splashes=drops(1410,true)
  constructor(scene:T.Scene,camera:T.Camera){
    // Keep camera-centred drops out of reflection probes and shadow maps.
    camera.layers.enable(1)
    scene.add(this.rain,this.splashes)
  }
  update(camera:T.Camera,q:number,aerial:boolean){
    const {x,y,z}=camera.position,rain=conditions.value.y
    this.rain.visible=rain>.008&&!aerial
    this.splashes.visible=this.rain.visible&&y<16&&q===1
    if(!this.rain.visible)return
    const density=.33+.67*rain
    this.rain.geometry.instanceCount=Math.ceil((q===1?6700:3510)*density)
    this.splashes.geometry.instanceCount=Math.floor(1410*density)
    for(const mesh of [this.rain,this.splashes]){
      mesh.material.uniforms.origin.value.set(x,z)
      mesh.material.uniforms.ground.value=y+2
    }
  }
}
