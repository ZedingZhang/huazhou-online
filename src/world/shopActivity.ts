import * as T from 'three'
import { shops } from '../game/interiors.ts'
import { displays, hotPots, minzhu } from '../game/minzhu.ts'
import { local } from '../geo/city.ts'
import { distance, randomGenerator, TAU, type Point } from '../game/math.ts'
import { part, shadowTexture } from './geometry.ts'
import type { World } from './builder.ts'

// Warm vapour is simulated in pot coordinates. Particles expand and curl as
// they cool, then dissolve below the lintels. All pots share one draw call.
function cooking(){
  const pos:number[]=[],data:number[]=[]
  const rnd=randomGenerator(391)
  function steamAt(p:Point,height:number){
    for(let i=0;i<19;i++){
      pos.push(p.x+rnd(-.083,.083),height,p.z+rnd(-.072,.072))
      data.push(i/19,rnd(.44,.73),rnd(0,TAU),rnd(.61,1.19))
    }
  }
  function pot(shop:typeof shops.dessert,x:number,height:number){
    steamAt(local(shop,shop.a,shop.counter.x+x,shop.counter.z),height)
  }
  pot(shops.dessert,-.704,1.416)
  pot(shops.noodles,-.544,1.423)
  pot(shops.noodles,.041,1.423)
  for(const [kind,x,z,a,,dish] of displays){
    if(kind!=='stall'||(dish!=='老街牛杂'&&dish!=='韭菜油簸箕炊'))continue
    const pot=hotPots[dish],cart=local(minzhu,minzhu.a,x,z)
    steamAt(local(cart,minzhu.a+a,pot.x,pot.z),pot.rim)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('vapor',new T.Float32BufferAttribute(data,4))
  const m=new T.ShaderMaterial({
    uniforms:{sec:{value:0},pixels:{value:720},softness:{value:shadowTexture}},
    transparent:true,depthWrite:false,
    vertexShader:`
      attribute vec4 vapor;
      uniform float sec,pixels;
      varying float opacity;
      void main(){
        float t=fract(vapor.x+sec*vapor.y);
        float f=vapor.z+t*5.9;
        vec3 p=position+vec3(cos(f)*.069+.117,tan(t*.57)*1.53,sin(f)*.081)*vec3(t,1.,t);
        vec4 mv=viewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp((.119+t*.371)*pixels*vapor.w/max(.25,-mv.z),1.,132.);
        opacity=.198*smoothstep(0.,.176,t)*(1.-smoothstep(.172,1.,t))*(1.-smoothstep(14.,28.,-mv.z));
      }`,
    fragmentShader:`
      uniform sampler2D softness;
      varying float opacity;
      void main(){
        float d=texture2D(softness,gl_PointCoord).a;
        gl_FragColor=vec4(.866,.876,.89,opacity*d*d);
      }`,
  })
  const result=new T.Points(g,m)
  result.renderOrder=4
  return result
}
const ink=new T.MeshBasicMaterial({color:0x282521})

export class ShopActivity{
  private steam=cooking()
  private clocks:{hour:T.Mesh,minute:T.Mesh,origin:Point}[]=[]
  constructor(world:World){
    world.scene.add(this.steam)
    for(const shop of Object.values(shops)){
      const p=local(shop,shop.a,shop.width*.5-.516,-shop.depth+.141)
      const wall=new T.Group()
      wall.position.set(p.x,2.375,p.z)
      wall.rotation.y=shop.a
      const hour=part(wall,0,0,0,b=>b.box(0,.041,0,.014,.11,.008,0x292420),ink)
      const minute=part(wall,0,0,.012,b=>b.box(0,.056,0,.009,.149,.006,0x292420),ink)
      this.clocks.push({hour,minute,origin:p})
      world.add(wall,p.x,p.z,17)
    }
  }
  update(p:Point,t:number,minutes:number){
    this.steam.visible=distance(p,shops.dessert)<30||distance(p,shops.noodles)<30||distance(p,minzhu)<36
    if(this.steam.visible){
      const u=this.steam.material.uniforms
      u.sec.value=t;u.pixels.value=innerHeight*Math.min(1.59,devicePixelRatio)
    }
    for(const {hour,minute,origin} of this.clocks)if(distance(p,origin)<18){
      hour.rotation.z=-minutes*TAU/720
      minute.rotation.z=-minutes*TAU/60
    }
  }
}
