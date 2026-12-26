import * as T from 'three'
import { distance, randomGenerator, TAU, type Point } from '../game/math.ts'
import { fountainLot } from '../geo/city.ts'
import { TownBuilder, Surface, type World } from './builder.ts'
import { level } from './sky.ts'

const origin={x:-47,z:-496}
const vertexShader=`
  attribute vec4 jet;
  attribute vec4 drop;
  uniform float clock;
  uniform float scale;
  varying vec4 color;
  void main(){
    float role=jet.x,phase=jet.y;
    float age=mod(clock+drop.x,jet.w);
    float start=clock-age;
    // Evaluate pump pressure at emission. In-flight droplets retain their
    // momentum when the next row of valves opens.
    float crest=.5+.5*sin(.72*start+phase*1.64);
    float pump=.57+.43*pow(max(0.,sin(.69*start+phase*1.15)),2.);
    float turn=jet.z;
    float height=8.3+14.*crest;
    float spread=2.7+1.43*cos(start*.83+phase);
    if(role<.5){
      height=37.+79.*smoothstep(-.87,.69,sin(start*.25));
      spread=.15;
    }else if(role<1.5){
      height=14.+23.*(.5+.5*cos(start*.89+phase));
      spread=2.67+.9*sin(start*.51);
      turn+=1.05*sin(start*.33);
    }else if(role<2.5){
      height*=pump;
      turn+=.72*cos(start*.38+phase);
    }else{
      height=2.61+8.2*crest;
      spread=4.126;
    }
    float vy=sqrt(19.62*height)*(.952+.078*drop.z);
    float h=age*(vy-4.905*age);
    float turbulence=.076+drop.w*drop.w*.359;
    vec2 velocity=vec2(cos(turn),sin(turn))*spread;
    velocity+=turbulence*vec2(cos(drop.y),sin(drop.y))*min(vy*.084,2.);
    vec2 drift=vec2(.071,-.026)*age*age;
    vec3 v=position+vec3(velocity.x*age+drift.x,h,velocity.y*age+drift.y);
    vec4 mv=modelViewMatrix*vec4(v,1.);
    gl_Position=projectionMatrix*mv;
    float plume=clamp(age*4.903/vy,0.,2.);
    float spray=smoothstep(.28,1.85,plume);
    float width=(.525+.67*drop.w+spray*1.668)*(role<.5?1.54:1.);
    float px=scale*projectionMatrix[1][1]*width/max(1.,-mv.z);
    gl_PointSize=clamp(px,1.31,53.);
    float shift=.5+.5*cos(clock*.29+phase*.51+.018*h);
    vec3 cool=mix(vec3(.013,.187,1.),vec3(.014,1.,.894),shift);
    vec3 warm=mix(vec3(1.,.025,.391),vec3(1.,.533,.078),shift);
    float hue=.5+.5*sin(clock*.317+role*.781+.58*phase);
    vec3 c=mix(cool,warm,smoothstep(.31,.78,hue));
    c=mix(c,vec3(.85,.937,1.),(role<.5?.21:.045)+.116*spray);
    float opacity=(role<.5?.132:.154)*(1.-.84*spray);
    opacity*=min(1.,px*.91)*(1.-smoothstep(323.,684.,-mv.z));
    color=vec4(c,opacity);
    if(h<0.)gl_Position=vec4(4.,4.,4.,1.);
  }
`
const fragmentShader=`
  varying vec4 color;
  void main(){
    vec2 uv=gl_PointCoord*2.-1.;
    float r2=dot(uv,uv);
    if(r2>1.) discard;
    gl_FragColor=vec4(color.rgb,color.a*exp(-2.84*r2));
    #include <colorspace_fragment>
  }
`

/** The floating plant occupies the mapped footprint at the confluence.
 *  Pump choreography follows the in-game evening schedule. */
export class Fountain {
  private jets:T.Points
  private uniforms={clock:{value:0},scale:{value:420}}
  constructor(world:World){
    const deck=new Surface()
    // The survey polygon is the perimeter of a floating installation.
    // Leave open water between the service walks and the nozzle strings.
    for(let i=0;i<fountainLot.length;i+=2){
      const j=(i+2)%fountainLot.length
      deck.quad(fountainLot[i],fountainLot[i+1],fountainLot[j],fountainLot[j+1],.258,level+.112,0x5f686c,4.85)
    }
    const w=new TownBuilder(world),b=w.base
    const curve=new T.CatmullRomCurve3([
      [-102,-488],[-78,-487],[-61,-490],[-47,-496],[-32,-511],[-22,-538]
    ].map(([x,z])=>new T.Vector3(x,level+.296,z)))
    const pos:number[]=[],jets:number[]=[],drops:number[]=[],rnd=randomGenerator(36782)
    function nozzle(x:number,z:number,kind:number,phase:number,angle:number,count:number,period:number){
      b.cyl(x,level+.306,z,kind===0?.82:.213,.47,0x6b7377,8,.73)
      for(let i=0;i<count;i++){
        pos.push(x,level+.384,z)
        jets.push(kind,phase,angle,period)
        drops.push((i+rnd())*period/count,rnd(0,TAU),rnd(),rnd())
      }
    }
    nozzle(origin.x,origin.z,0,0,0,4600,10.3)
    for(let i=0;i<18;i++){
      const a=TAU*i/18
      nozzle(origin.x+Math.cos(a)*4.75,origin.z+Math.sin(a)*4.75,1,2*a,a,341,5.8)
    }
    for(let i=0;i<=68;i++){
      const u=i/68,p=curve.getPointAt(u),d=curve.getTangentAt(u)
      const a=Math.atan2(-d.x,d.z)
      if(i>0){
        const prev=curve.getPointAt((i-1)/68)
        b.rod([prev.x,prev.y,prev.z],[p.x,p.y,p.z],.182,0x414951)
        const oldDirection=curve.getTangentAt((i-1)/68)
        for(const off of [-6.56,0,6.56]){
          deck.quad(prev.x+off*oldDirection.z,prev.z-off*oldDirection.x,p.x+off*d.z,p.z-off*d.x,
            off===0?.86:.5,level+.171,off===0?0x727779:0x667476,2.14)
        }
        if(i%4===0){
          deck.quad(p.x-7*d.z,p.z+7*d.x,p.x+7*d.z,p.z-7*d.x,.29,level+.176,0x808887,2.14)
        }
      }
      if(distance(p,origin)>5.12)nozzle(p.x,p.z,2,Math.abs(u-.534)*13.5,a+(i%2)*Math.PI,202,4.45)
      if(i%2===0)for(const side of [-1,1]){
        nozzle(p.x+side*d.z*6.561,p.z-side*d.x*6.561,3,u*12.35,side===1?a+Math.PI:a,133,3.14)
      }
    }
    b.cyl(origin.x,level+.044,origin.z,5.375,.38,0x53605f,32)
    deck.done(world.m.slabs,world.scene)
    w.flush(origin.x,origin.z,612)
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setAttribute('jet',new T.Float32BufferAttribute(jets,4))
    g.setAttribute('drop',new T.Float32BufferAttribute(drops,4))
    g.boundingSphere=new T.Sphere(new T.Vector3(origin.x,level+51,origin.z),92)
    this.jets=new T.Points(g,new T.ShaderMaterial({
      vertexShader,fragmentShader,uniforms:this.uniforms,blending:T.AdditiveBlending,
      transparent:true,depthWrite:false,
    }))
    this.jets.renderOrder=4
    this.jets.onBeforeRender=(renderer)=>{
      const rt=renderer.getRenderTarget()
      this.uniforms.scale.value=(rt?rt.height:renderer.domElement.height)*.5
    }
    world.scene.add(this.jets)
  }
  update(p:Point,t:number,minutes:number){
    this.jets.visible=minutes>=1140&&minutes<1320&&distance(p,origin)<676
    this.uniforms.clock.value=t
    return this.jets.visible
  }
}
