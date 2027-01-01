import * as T from 'three'
import { clamp, mix, TAU, type Point } from '../game/math.ts'
import { clipAbove } from './clip.ts'
import { riverLevel } from '../game/boating.ts'
import { maohe } from '../game/maohe.ts'
import { rect } from '../game/mallLevels.ts'
import { plazaPoint } from '../game/wanda.ts'
import { tunnels } from '../game/underpass.ts'
import { hill } from '../game/sites.ts'
import { distanceToBank } from '../geo/city.ts'
import { conditions } from './air.ts'
import { sunlight } from './skyline.ts'
import { texture } from './assets.ts'

const skyShader=`
varying vec3 ray;
uniform sampler2D morning, golden, midnight;
uniform float clock, sunset, night;
uniform vec4 weather;
uniform vec3 sun, haze;
void main(){
  vec3 d=normalize(ray);
  vec2 uv=vec2(atan(d.z,d.x)/6.283185+.5+clock*.00023,asin(clamp(d.y,-1.,1.))/3.141593+.5);
  vec3 c=mix(textureLod(morning,uv,0.).rgb,textureLod(golden,uv,0.).rgb,sunset);
  c=mix(c,textureLod(midnight,uv,0.).rgb,night);
  c=mix(haze,c,smoothstep(.004,.21,d.y)*.965);
  float above=smoothstep(.01,.414,d.y);
  float sunDot=max(0.,dot(d,sun));
  c+=(pow(sunDot,256.)+.88*smoothstep(.99981,.99993,sunDot))*(1.-night)*vec3(.97,.81,.59);
  if(weather.x>.002){
    vec2 flow=vec2(clock*.000283,0.);
    float bank=dot(textureLod(morning,uv+flow,1.3).rgb,vec3(.52,.32,.16));
    float hazeBand=textureLod(morning,vec2(-uv.x+flow.x,uv.y+.088),2.).r;
    vec3 cloud=mix(haze,vec3(.228,.273,.312)*(.64+.72*bank+.313*hazeBand),above);
    vec3 storm=mix(cloud,haze*(.73+.59*bank),night);
    c=mix(c,storm,weather.x);
  }
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
}`
const waterShader=`
varying vec3 point;
varying vec4 lookup;
uniform float clock,night,show,hasReflection,mirrorHeight;
uniform vec4 weather;
uniform vec2 fogSpan;
uniform sampler2D reflection;
uniform vec3 haze,sun;
float hash(vec2 p){
  vec3 h=fract(vec3(p.xyx)*.1031);
  h+=dot(h,h.yzx+33.33);
  return fract((h.x+h.y)*h.z);
}
float noise(vec2 p){
  vec2 a=floor(p),b=fract(p);
  b=b*b*(3.-2.*b);
  return mix(mix(hash(a),hash(a+vec2(1.,0.)),b.x),mix(hash(a+vec2(0.,1.)),hash(a+1.),b.x),b.y);
}
void main(){
  vec3 view=normalize(cameraPosition-point);
  float dist=length(cameraPosition-point);
  vec2 p=point.xz;
  vec2 drift=vec2(clock*.46,clock*.29);
  float filterSize=max(length(dFdx(p)),length(dFdy(p)));
  float crisp=1.-smoothstep(.14,1.84,filterSize);
  vec2 waves=vec2(noise(p*vec2(.61,3.84)+drift),noise(p*vec2(2.73,.49)-drift))-.5;
  waves+=.58*crisp*(vec2(noise(p*vec2(1.4,8.2)-drift),noise(p*vec2(4.6,1.39)+drift))-.5);
  bool pond=point.y>0.;
  waves*=(.49+.46*crisp+.313*weather.w)*(pond?.35:1.);
  if(weather.y>.01&&dist<81.){
    vec2 cell=p*2.77;
    vec2 place=fract(cell)-.5;
    vec2 k=floor(cell);
    float t=fract(clock*1.93+hash(k));
    float d=length(place)-t*.458;
    float ring=exp(-abs(d)*38.)*sin(d*69.);
    waves+=ring*place*(1.-t)*weather.y*3.2;
  }
  vec3 norm=normalize(vec3(waves.x*.194,1.,waves.y*.138));
  vec2 uv=lookup.xy/max(.001,lookup.w)*.5+.5;
  vec3 mirror=texture2D(reflection,clamp(uv+waves*vec2(.021,.052),.002,.998)).rgb;
  float inside=(1.-smoothstep(.427,.498,max(abs(uv.x-.5),abs(uv.y-.5))))*step(.01,lookup.w);
  float matching=1.-step(.05,abs(mirrorHeight-point.y));
  mirror=mix(haze*(pond?.41:.74),mirror,inside*matching*hasReflection);
  float fres=.096+.785*pow(1.-clamp(dot(view,norm),0.,1.),3.);
  float sunSpot=pow(max(0.,dot(reflect(-sun,norm),view)),214.+crisp*206.)*(1.-night)*(1.-weather.x);
  vec3 surface=mix(pond?vec3(.031,.096,.074):vec3(.047,.139,.137),vec3(.009,.018,.032),night);
  surface*=(1.+.25*waves.y+.105*waves.x)*(1.-.287*weather.x);
  vec3 c=mix(surface,mirror,fres)+vec3(1.,.87,.61)*sunSpot;
  if(show>.5&&!pond){
    vec2 delta=p-vec2(-47.,-496.);
    vec2 eye=normalize(view.xz);
    float across=dot(delta,vec2(eye.y,-eye.x))+waves.x*11.;
    float along=dot(delta,eye);
    float fleck=smoothstep(-.17,.46,waves.y+.55*waves.x);
    float fall=smoothstep(-28.,4.,along)*(1.-smoothstep(36.,213.,along));
    float bands=exp(-abs(across)*.19)+.412*exp(-across*across*.00043);
    float k=.5+.5*sin(clock*.317+.059*across);
    vec3 reflectionColor=mix(vec3(.06,.47,1.),vec3(1.,.38,.176),smoothstep(.31,.78,k));
    c+=reflectionColor*bands*fall*fleck*fleck*.454;
  }
  float mist=smoothstep(fogSpan.x,fogSpan.y,-(viewMatrix*vec4(point,1.)).z);
  c=mix(c,haze,mist);
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
}`
const ca=new T.Color(),cb=new T.Color()
function tint(t:T.Color,d:number,s:number,n:number,f:number,k:number){t.setHex(d).lerp(ca.setHex(s),f).lerp(cb.setHex(n),k)}
export const level=riverLevel
// Keep the river surface out of the underpass and both underground car
// parks, including the full depth of their sloped approaches.
function waterPlane(){
  const sheet=new T.Shape([[-3800,-3800],[3800,-3800],[3800,3800],[-3800,3800]].map(([x,y])=>new T.Vector2(x,y)))
  const x1=Math.min(...tunnels.map(t=>t.x1)),x2=Math.max(...tunnels.map(t=>t.x2))
  const z1=Math.min(...tunnels.map(t=>t.z1)),z2=Math.max(...tunnels.map(t=>t.z2))
  sheet.holes.push(new T.Path([[x1,-z2],[x1,-z1],[x2,-z1],[x2,-z2]].map(([x,y])=>new T.Vector2(x,y))))
  sheet.holes.push(new T.Path(rect(4,0,266,78).map(({x,z})=>{
    const p=plazaPoint(x,z)
    return new T.Vector2(p.x,-p.z)
  })))
  sheet.holes.push(new T.Path(rect(maohe.x+66.5,maohe.z-23.5,134,42).map(p=>new T.Vector2(p.x,-p.z))))
  return new T.ShapeGeometry(sheet)
}
export class Sky {
  private hemi=new T.HemisphereLight()
  private key=new T.DirectionalLight()
  private fog=new T.Fog(0xc9dce2,14,673)
  private u={weather:conditions,mirrorHeight:{value:level},hasReflection:{value:0},fogSpan:{value:new T.Vector2()},show:{value:0},clock:{value:0},night:{value:0},sunset:{value:0},sun:sunlight,haze:{value:this.fog.color}}
  private mirror=new T.WebGLRenderTarget(640,360,{minFilter:T.LinearFilter,magFilter:T.LinearFilter})
  private cam=new T.PerspectiveCamera()
  private look=new T.Vector3()
  private matrix=new T.Matrix4()
  private river=new T.Mesh(waterPlane(),new T.ShaderMaterial({
    uniforms:{...this.u,reflection:{value:this.mirror.texture},mirrorMatrix:{value:this.matrix}},
    vertexShader:`
      varying vec3 point;varying vec4 lookup;uniform mat4 mirrorMatrix;
      void main(){
        vec4 pos=modelMatrix*vec4(position,1.);
        point=pos.xyz;lookup=mirrorMatrix*pos;gl_Position=projectionMatrix*viewMatrix*pos;
      }`,
    fragmentShader:waterShader,side:T.DoubleSide
  }))
  private lastReflect=-5
  private eyeTest=new T.Vector3(1e5,1e5,1e5)
  private shore=0
  private lastShadow=-1
  private shadowFocus=new T.Vector3()
  private shadowRadius=0
  private shadowSun=new T.Vector3()
  private reflectedFrom=new T.Vector3(1e5,1e5,1e5)
  private environment:T.Scene
  night=0
  private pondCenter?:T.Vector3
  private pond?:T.Mesh
  constructor(scene:T.Scene,pond?:T.Mesh){
    // The inland courtyard and the river are never close to the player
    // together. Reuse the water shader and the single reflection target.
    if(pond){
      this.pond=pond
      pond.geometry.computeBoundingSphere()
      this.pondCenter=pond.geometry.boundingSphere!.center
      pond.material=this.river.material
      pond.renderOrder=12
    }
    scene.fog=this.fog;this.environment=scene
    const day=texture('day'),dusk=texture('sunset'),dark=texture('night')
    // The dome samples UVs explicitly. Give it and the reflections one
    // texture so a quality change also frees the old WebGL allocation.
    // A clone would keep the smaller allocation alive through its source.
    day.mapping=T.EquirectangularReflectionMapping
    scene.environment=day
    const dome=new T.Mesh(new T.SphereGeometry(800,48,30),new T.ShaderMaterial({
      side:T.BackSide,depthWrite:false,uniforms:{...this.u,morning:{value:day},golden:{value:dusk},midnight:{value:dark}},
      vertexShader:`varying vec3 ray;
        void main(){ray=position;gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+position,1.);gl_Position.z=gl_Position.w;}`,
      fragmentShader:skyShader,
    }))
    dome.frustumCulled=false
    dome.renderOrder=15
    this.river.position.set(0,level,0)
    this.river.rotation.x=-Math.PI/2
    this.river.renderOrder=12
    this.key.castShadow=true
    const sh=this.key.shadow
    sh.mapSize.set(2048,2048)
    sh.camera.left=-36;sh.camera.right=36;sh.camera.top=36;sh.camera.bottom=-36
    sh.camera.near=.1;sh.camera.far=210
    sh.camera.updateProjectionMatrix()
    sh.bias=-.000117;sh.normalBias=.031;sh.radius=1.6
    scene.add(this.hemi,this.key,this.key.target,dome,this.river)
  }
  update(t:number,hour:number,p:Point,high=false,show=false,aerial=false) {
    const a=(hour-6.15)*TAU/24,h=Math.sin(a)
    const k=this.night=clamp((.039-h)*4.3)
    const f=clamp(1-Math.abs(h)*2.02)**1.36
    // Keep one shader variant for street, tower and aerial views. Swapping
    // fog types recompiles every city material the first time the drone flies.
    const {x:cloud,y:rain}=conditions.value
    this.fog.near=aerial?185:high?41:14
    this.fog.far=(aerial?893:high?861:673-k*23)*(1-(.173*cloud+.36*rain)*(aerial?.316:1))
    this.u.fogSpan.value.set(this.fog.near,this.fog.far)
    this.u.show.value=show?1:0
    this.u.clock.value=t;this.u.night.value=k;this.u.sunset.value=f
    this.u.sun.value.set(Math.cos(a)*.88,.155+Math.abs(h)*1.015,.53).normalize()
    this.key.target.position.set(Math.round(p.x),Math.round(hill(p.x,p.z)),Math.round(p.z))
    // At street level reserve the shadow map for kerbs and pedestrians. An
    // elevated camera needs the silhouettes of entire blocks on the ground.
    const sh=this.key.shadow,radius=aerial?457:high?182:36
    if(sh.camera.right!==radius){
      const c=sh.camera
      c.left=c.bottom=-radius;c.right=c.top=radius
      c.far=radius*3+102
      sh.normalBias=radius*.000738+.0045
      c.updateProjectionMatrix()
    }
    this.key.position.copy(this.u.sun.value).multiplyScalar(1.5*radius+40).add(this.key.target.position)
    this.key.intensity=(mix(2.92,.23,k)-.72*f*(1-k))*(1-.908*cloud)
    this.hemi.intensity=(mix(1.93,.61,k)-.16*f*(1-k))*(1+.098*cloud-.116*rain)
    this.environment.environmentIntensity=mix(.47,.045,k)*(1-.38*cloud)
    tint(this.key.color,0xffeed6,0xffab6b,0x91a7c5,f,k)
    tint(this.hemi.color,0xddeaff,0xffdec2,0x91aacd,f,k)
    tint(this.hemi.groundColor,0xf4e9d7,0xd69e80,0x947560,f,k)
    tint(this.fog.color,0xcbdbe4,0xe8b391,0x20334e,f,k)
    this.fog.color.lerp(ca.setHex(0xa4b3bd).lerp(cb.setHex(0x263143),k),cloud)
    this.hemi.color.lerp(ca.setHex(0xdce5ed).lerp(cb.setHex(0x8da9c7),k),cloud*.81)
    this.hemi.groundColor.lerp(ca.setHex(0xced7d8).lerp(cb.setHex(0x8a7b65),k),cloud*.81)
  }
  shadows(r:T.WebGLRenderer,t:number,q:number,high:boolean){
    const sh=this.key.shadow
    const size=q===1?2048:1024
    if(sh.mapSize.width!==size){
      sh.map?.dispose()
      sh.map=null
      sh.mapSize.set(size,size)
    }
    r.shadowMap.autoUpdate=false
    const focus=this.key.target.position
    const changed=this.shadowRadius!==sh.camera.right||focus.distanceToSquared(this.shadowFocus)>36||
      this.shadowSun.dot(this.u.sun.value)<.999
    if(!sh.map||changed||t-this.lastShadow>=(high?.083:q===1?.021:.041)){
      this.shadowRadius=sh.camera.right
      this.shadowFocus.copy(focus)
      this.shadowSun.copy(this.u.sun.value)
      r.shadowMap.needsUpdate=true
      this.lastShadow=t
    }
  }
  invalidate(){
    this.lastReflect=this.lastShadow=-5
    this.u.hasReflection.value=0
  }
  reflect(renderer:T.WebGLRenderer,scene:T.Scene,camera:T.PerspectiveCamera,t:number,q:number,afloat=false) {
    const eye=camera.position
    if(t-this.lastReflect<(q===1?.078:.23)&&eye.distanceToSquared(this.reflectedFrom)<25)return
    // Inland frames have no visible close reflection. A cached distance
    // check also avoids visiting the entire riverbank when standing still.
    const garden=this.pondCenter
    const pondDist=garden&&!afloat?garden.distanceTo(eye):Infinity
    const planeY=pondDist<46?garden!.y:level
    if(planeY===level&&eye.distanceToSquared(this.eyeTest)>100){
      this.eyeTest.copy(eye)
      this.shore=distanceToBank(eye,true)
    }
    const range=eye.y>105?370:152
    this.u.mirrorHeight.value=planeY
    this.u.hasReflection.value=planeY!==level?clamp((46-pondDist)/17):afloat?1:clamp((range-this.shore)/43)
    if(!this.u.hasReflection.value)return
    this.lastReflect=t
    this.reflectedFrom.copy(eye)
    const c=this.cam
    camera.getWorldDirection(this.look)
    c.position.copy(eye);c.position.y=planeY*2-eye.y
    this.look.y*=-1
    c.up.set(0,-1,0)
    c.lookAt(this.look.add(c.position))
    c.projectionMatrix.copy(camera.projectionMatrix)
    c.updateMatrixWorld()
    if(!clipAbove(c,planeY-.026)){this.u.hasReflection.value=0;return}
    this.matrix.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse)
    const visible=this.pond?.visible
    if(this.pond)this.pond.visible=false
    this.river.visible=false
    const update=renderer.shadowMap.autoUpdate
    renderer.shadowMap.autoUpdate=false
    const last=renderer.getRenderTarget()
    renderer.setRenderTarget(this.mirror)
    renderer.render(scene,c)
    renderer.setRenderTarget(last)
    renderer.shadowMap.autoUpdate=update
    this.river.visible=true
    if(this.pond)this.pond.visible=!!visible
  }
}
