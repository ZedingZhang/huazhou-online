import * as T from 'three'
import { airShader, climateUniforms, conditions } from './air.ts'
import { roadProbe, probeStrength } from './reflections.ts'

const mirrorMatrix={value:new T.Matrix4()}
const reflectedRoad={value:null as T.Texture|null}
const useMirror={value:0}
export function wetUniforms(){
  return {...climateUniforms(),mirrorMatrix,reflectedRoad,useMirror,roadProbe,probeStrength}
}
export const wetLibrary=airShader+`
uniform mat4 mirrorMatrix;
uniform sampler2D reflectedRoad;
uniform samplerCube roadProbe;
uniform float useMirror,probeStrength;
float puddleNoise(vec2 p){
  vec2 grid=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  vec4 n=grid.x+71.*grid.y+vec4(0.,1.,71.,72.);
  vec4 a=fract(n*.1031);
  a*=a+13.717;
  a=fract(a*(a+a));
  return mix(mix(a.x,a.y,f.x),mix(a.z,a.w,f.x),f.y);
}
`

export const wetAsphalt=`
  if(weather.z>.005&&farDistance<142.){
    float wet=weather.z*rainSurface(streetPos.xz).g;
    float fall=1.-smoothstep(35.,142.,farDistance);
    vec2 xz=streetPos.xz;
    float flow=puddleNoise(xz*vec2(.492,.317))*.61+
        puddleNoise(xz*vec2(1.311,1.753))*.27+puddleNoise(xz*9.837)*.12;
    float pool=smoothstep(.538,.661,flow-(1.-wet)*.287);
    vec3 V=normalize(cameraPosition-streetPos);
    vec3 N=inverseTransformDirection(normal,viewMatrix);
    float fres=.095+.715*pow(1.-clamp(V.y,0.,1.),3.);
    vec3 up=normalize(mix(vec3(0.,1.,0.),N,.214-.171*pool));
    vec3 refl=reflect(-V,up);
    vec3 skyTint=mix(vec3(.328,.376,.418),vec3(.032,.039,.064),dark);
    vec3 env=mix(skyTint,textureCube(roadProbe,refl).rgb,.69*probeStrength);
    float rip=weather.y*(puddleNoise(xz*12.26+gameTime*.86)-.5);
    if(useMirror>.5&&abs(streetPos.y)<.27){
      vec4 reflected=mirrorMatrix*vec4(streetPos,1.);
      vec2 uv=reflected.xy/max(.001,reflected.w)*.5+.5;
      vec2 warp=vec2(N.x+flow-.5,N.z+flow-.52)*vec2(.012,.033)*(1.-.74*pool);
      uv+=warp+vec2(rip,rip*.8)*.007;
      float valid=(1.-smoothstep(.421,.497,max(abs(uv.x-.5),abs(uv.y-.5))))*step(.0,reflected.w);
      vec3 detail=textureLod(reflectedRoad,clamp(uv,.005,.995),1.72-1.49*pool).rgb;
      env=mix(env,detail,valid);
    }
    float strength=wet*fall*(.41+pool*.59)*fres;
    vec3 dampSurface=outgoingLight*(1.-wet*fall*vec3(.41,.384,.354));
    float sparkle=pow(max(0.,dot(refl,solar)),186.)*(1.-weather.x)*(1.-dark);
    outgoingLight=mix(dampSurface,env,strength)+vec3(.96,.818,.623)*sparkle*wet*fall;
  }
`

// Ground-level planar reflection. Clip everything below the road in the
// reflected camera's projection, so the road never reflects its underside.
export class RoadMirror{
  private target=new T.WebGLRenderTarget(512,288,{
    minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true,
  })
  private camera=new T.PerspectiveCamera()
  private aim=new T.Vector3()
  private previous=new T.Vector3(1e4,1e4,1e4)
  private facing=new T.Vector3()
  private plane=new T.Plane()
  private clip=new T.Vector4()
  private corner=new T.Vector4()
  private next=0
  update(renderer:T.WebGLRenderer,scene:T.Scene,eye:T.PerspectiveCamera,t:number,enabled:boolean){
    if(!enabled||conditions.value.z<.033||eye.position.y>6.7||eye.position.y<.16){
      useMirror.value=0
      return
    }
    const c=this.camera,aim=eye.getWorldDirection(this.aim)
    const turn=aim.dot(this.facing)
    if(useMirror.value&&t<this.next&&this.previous.distanceToSquared(eye.position)<.89&&turn>.976)return
    const move=this.previous.distanceToSquared(eye.position)>.004||turn<.9995
    this.next=t+(move?.093:.221)
    this.previous.copy(eye.position);this.facing.copy(aim)
    c.position.copy(eye.position);c.position.y*=-1
    c.up.set(0,-1,0)
    aim.y*=-1
    c.lookAt(aim.add(c.position))
    c.aspect=eye.aspect;c.fov=eye.fov;c.zoom=eye.zoom;c.near=.106;c.far=162
    c.updateProjectionMatrix()
    c.updateMatrixWorld()
    const cut=this.plane
    cut.normal.set(0,1,0);cut.constant=-.052
    cut.applyMatrix4(c.matrixWorldInverse)
    const m=c.projectionMatrix.elements
    const v=this.clip.set(cut.normal.x,cut.normal.y,cut.normal.z,cut.constant)
    const corner=this.corner.set(Math.sign(v.x)/m[0],Math.sign(v.y)/m[5],-1,(1+m[10])/m[14])
    if(v.dot(corner)<.012){useMirror.value=0;return}
    v.multiplyScalar(2/v.dot(corner))
    m[2]=v.x;m[6]=v.y;m[10]=v.z+1;m[14]=v.w
    c.projectionMatrixInverse.copy(c.projectionMatrix).invert()
    mirrorMatrix.value.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse)
    const current=renderer.getRenderTarget(),shadows=renderer.shadowMap.autoUpdate
    renderer.shadowMap.autoUpdate=false
    reflectedRoad.value=null;useMirror.value=0
    renderer.setRenderTarget(this.target)
    renderer.render(scene,c)
    renderer.setRenderTarget(current)
    reflectedRoad.value=this.target.texture;useMirror.value=1
    renderer.shadowMap.autoUpdate=shadows
  }
}
