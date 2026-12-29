import * as T from 'three'
import { clamp, distance, type Point } from '../game/math.ts'
import { nearestRoad } from '../geo/city.ts'
import { roadHeight } from '../game/underpass.ts'

// One street-level probe shared by the traffic. Capture one face on a frame,
// into a separate target so the cars never sample a target being rendered.
const front={value:null as T.CubeTexture|null}
const amount={value:0}
export { front as roadProbe, amount as probeStrength }
export function roadFinish(m:T.MeshStandardMaterial,glass:boolean,bodywork=false){
  m.customProgramCacheKey=()=>glass?'windscreen':bodywork?'vehicle-clearcoat':'body-clearcoat'
  m.onBeforeCompile=s=>{
    s.uniforms.streetProbe=front
    s.uniforms.coatStrength=amount
    s.fragmentShader='uniform samplerCube streetProbe; uniform float coatStrength;\n'+s.fragmentShader
      .replace('#include <opaque_fragment>',`
        vec3 direction=normalize(vViewPosition);
        vec3 reflected=inverseTransformDirection(reflect(-direction,normal),viewMatrix);
        float incidence=clamp(1.-dot(direction,normal),0.,1.);
        vec3 localSky=textureCube(streetProbe,reflected).rgb;
        float fresnel=${glass?'.303+.526*pow(incidence,3.)':'.067+.362*pow(incidence,4.)'};
        outgoingLight=mix(outgoingLight,localSky,coatStrength*fresnel);
        #include <opaque_fragment>
      `)
    // Keep scraped primer attached to bent panels, including during a
    // roll. Only the moving fleet needs this attribute or shader branch.
    if(bodywork){
      s.vertexShader='attribute float wear; varying vec4 scar;\n'+s.vertexShader.replace(
        '#include <begin_vertex>','#include <begin_vertex>\nscar=vec4(position,wear);')
      s.fragmentShader='varying vec4 scar;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
        if(scar.w>.12){
          float u=scar.x+scar.z*.84;
          float v=scar.y+scar.z*.19+.009*sin(u*8.)+.003*sin(u*32.);
          vec2 tile=floor(vec2(u*11.+.5*sin(v*200.),v*121.));
          float chips=fract(sin(dot(tile,vec2(17.23,3.43)))*4356.75);
          float tracks=abs(sin(v*119.+.33*sin(u*37.)));
          float grit=smoothstep(.975,1.14,chips*.77+tracks*.12+scar.w*.34);
          float scratch=grit*clamp(1.22-length(vViewPosition)*.073,0.,.61);
          vec3 metal=vec3(.81,.79,.74)*(.14+chips*.58);
          outgoingLight=mix(outgoingLight,metal*(.18+.82*clamp(length(outgoingLight)*3.,0.,1.)),scratch);
        }
        #include <opaque_fragment>
      `)
    }
  }
}

export class StreetProbe {
  private buffers=[new T.WebGLCubeRenderTarget(144),new T.WebGLCubeRenderTarget(144)]
  private face=0
  private index=0
  private next=.32
  private start=-1e6
  private exposure=0
  private location={x:-1e6,z:0}
  private cam=new T.PerspectiveCamera(-90,1,1.685,236)
  private directions=[new T.Vector3(1,0,0),new T.Vector3(-1,0,0),new T.Vector3(0,1,0),
    new T.Vector3(0,-1,0),new T.Vector3(0,0,1),new T.Vector3(0,0,-1)]
  private target=new T.Vector3()
  invalidate(){
    // Don't assemble a cube from faces lit at different times of day.
    this.next=this.face=0
    this.start=-1e6
    front.value=null
    amount.value=0
  }
  update(r:T.WebGLRenderer,scene:T.Scene,p:Point,t:number,night:number,q:number){
    if(!front.value)amount.value=0
    else amount.value=clamp(1-2*Math.abs(this.exposure-night))*clamp((142-distance(p,this.location))/100)
    if(t<this.next)return
    if(this.face===0||distance(p,this.cam.position)>75){
      this.face=0
      if(t-this.start<16&&distance(p,this.location)<(q===1?27:44)&&Math.abs(this.exposure-night)<.13){
        this.next=t+.333
        return
      }
      const {lane:l,distance:d}=nearestRoad(p,false,1)
      if(!l||d>43){this.next=t+1.3;return}
      const u=clamp(((p.x-l.x)*l.dx+(p.z-l.z)*l.dz)*l.q)
      const x=l.x+u*l.dx,z=l.z+u*l.dz
      this.cam.position.set(x,roadHeight({x,z,y:p.y})+1.514,z)
      this.start=t
    }
    const {cam,face}=this,axis=this.directions[face]
    cam.up.set(0,axis.y===0?1:0,-axis.y)
    cam.lookAt(this.target.copy(cam.position).add(axis))
    const saved=r.getRenderTarget(),shadows=r.shadowMap.autoUpdate
    r.shadowMap.autoUpdate=false
    r.setRenderTarget(this.buffers[this.index],face)
    r.render(scene,cam)
    r.setRenderTarget(saved)
    r.shadowMap.autoUpdate=shadows
    this.next=t+(q===1?.063:.137)
    if(++this.face===6){
      this.face=0
      this.exposure=night
      this.location={x:cam.position.x,z:cam.position.z}
      front.value=this.buffers[this.index].texture
      this.index=1-this.index
      this.next=t+.913
    }
  }
}
