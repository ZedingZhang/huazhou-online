import * as T from 'three'
import { clamp, TAU } from '../game/math.ts'
import { riverLevel as water } from '../game/boating.ts'
import { riverFish } from './riverfish.ts'
import { part } from './geometry.ts'
import type { Person } from './people.ts'

const start=new T.Vector3(90.1,.042,-492)
const lineSegments=16
export const castDuration=.72
export const reelDuration=1.07

// A fishing pose uses a clear gap in the railing. The walking position is
// never changed, so cancelling the cast restores the original viewpoint.
export class Fishing {
  private hero:Person
  private group=new T.Group()
  private rod:T.Mesh
  private float:T.Mesh
  private line:T.Line<T.BufferGeometry,T.LineBasicMaterial>
  private catch:T.Mesh[]=[]
  private ripple:T.Mesh<T.RingGeometry,T.MeshBasicMaterial>[]=[]
  private tip=new T.Vector3()
  private castAt=0
  private liftedAt=Infinity
  private fishId=-1
  constructor(scene:T.Scene,hero:Person) {
    this.hero=hero
    scene.add(this.group)
    this.rod=part(hero.root,-.045,1.189,.351,b=>{
      b.rod([0,0,-.191],[0,0,.295],.023,0x69452e,9)
      b.rod([0,0,.295],[0,0,2.011],.017,0x213c3d,10,.701)
      b.rod([0,0,2.011],[0,0,3.641],.012,0x954838,8,.39)
      b.cyl(.029,-.059,.113,.046,.078,0x8f9088,14,1,0,Math.PI/2)
      b.cyl(.067,-.059,.113,.029,.024,0xbca564,12,1,0,Math.PI/2)
      b.rod([0,0,.13],[.026,-.049,.11],.009,0x424843,7)
      for(const z of [.275,.387,1.337,2.017,2.874,3.604]) {
        const r=.021-z*.0037
        b.rod([0,0,z-.014],[0,0,z+.014],r,0xbfa977,8)
      }
    })
    this.float=part(this.group,0,0,0,b=>{
      b.oval(0,0,0,.058,.098,.058,0xea4f25)
      b.cyl(0,.041,0,.055,.039,0xfff5ea,12)
      b.cyl(0,.124,0,.014,.218,0x8f1e14,8)
      b.cyl(0,.234,0,.023,.07,0xffae28,8)
    })
    const positions=new T.BufferAttribute(new Float32Array((lineSegments+1)*3),3)
    positions.setUsage(T.DynamicDrawUsage)
    this.line=new T.Line(new T.BufferGeometry().setAttribute('position',positions),
      new T.LineBasicMaterial({color:0xfff7de,transparent:true,opacity:.87}))
    this.line.frustumCulled=false
    this.group.add(this.line)
    for(let i=0;i<3;i++){
      const r=new T.Mesh(new T.RingGeometry(.93,1,48),new T.MeshBasicMaterial({
        transparent:true,color:0xc3fff9,depthWrite:false,opacity:.5,
      }))
      r.rotation.x=-Math.PI*.5
      this.ripple.push(r)
      this.group.add(r)
    }
    for(let i=0;i<5;i++){
      const fish=riverFish(i)
      this.group.add(fish);this.catch.push(fish)
    }
    this.hide()
  }
  hide(){
    this.rod.visible=this.group.visible=false
  }
  cast(t:number){
    this.castAt=t
    this.liftedAt=Infinity
    this.fishId=-1
    this.group.visible=this.rod.visible=true
    this.catch.forEach(f=>f.visible=false)
  }
  lift(t:number,index:number){
    this.liftedAt=t
    this.fishId=index
  }
  frameCamera(cam:T.PerspectiveCamera){
    const portrait=clamp((1.37-cam.aspect)/.87)
    cam.position.set(92.5+portrait*1.15,3.39+portrait*1.487,-488.07-portrait*.57)
    cam.lookAt(87.81,-.162-portrait*.49,-491.9)
    cam.updateMatrixWorld()
  }
  animate(t:number,inZone:boolean){
    const now=t-this.castAt
    const launch=clamp(now/castDuration)
    const pull=clamp((t-this.liftedAt)/reelDuration)
    const retract=Math.sin(Math.PI*.5*pull)
    const a=this.hero
    a.root.position.copy(start)
    a.shadow.position.set(start.x,.061,start.z)
    a.root.rotation.y=-Math.PI*.5
    const cast=(1-launch)**3,raise=cast+.89*retract
    this.rod.rotation.x=-.205-.758*cast-.736*retract+.012*Math.sin(t*3)
    this.rod.position.set(-.051,1.196+.22*raise+.006*Math.cos(t*3.1),.331-.13*raise)
    a.poseFishing(t,cast,retract,this.rod.position,this.rod.rotation.x)
    this.rod.updateWorldMatrix(true,false)
    this.tip.set(0,0,3.641).applyMatrix4(this.rod.matrixWorld)
    const bob=Math.sin(t*4.7)*.039-(inZone?.066+.042*Math.cos(t*15):0)
    const fromX=84.13+Math.sin(t*1.8)*.14
    const fromZ=-491.75+.16*Math.cos(t*.938)
    const float=this.float.position
    const airborne=Math.sin(launch*Math.PI)*1.289
    const f=1-(1-launch)**2
    float.set(
      T.MathUtils.lerp(T.MathUtils.lerp(this.tip.x,fromX,f),this.tip.x-.154,retract),
      T.MathUtils.lerp(T.MathUtils.lerp(this.tip.y-.921,water+.057+bob,launch**2)+airborne,this.tip.y-1.968,retract),
      T.MathUtils.lerp(T.MathUtils.lerp(this.tip.z,fromZ,f),this.tip.z,retract)
    )
    this.float.rotation.z=inZone?.296*Math.sin(t*15):.095*Math.sin(t*3.17)
    const vertices=this.line.geometry.getAttribute('position')
    for(let i=0;i<=lineSegments;i++){
      const u=i/lineSegments
      vertices.setXYZ(i,
        this.tip.x+(float.x-this.tip.x)*u-.096*Math.sin(u*Math.PI),
        this.tip.y+(float.y+.21-this.tip.y)*u-.11*Math.sin(u*Math.PI),
        this.tip.z+(float.z-this.tip.z)*u)
    }
    vertices.needsUpdate=true
    for(let i=0;i<this.ripple.length;i++){
      const r=this.ripple[i],prog=((now-castDuration)*.67+i/3)%1
      r.visible=launch>=1&&pull<.39
      r.position.set(fromX,water+.019,fromZ)
      r.material.opacity=(1-prog)*(inZone?.85:.63)*(1-clamp(pull*3))
      r.scale.setScalar(.092+prog*(inZone?.91:.653)+retract)
    }
    if(this.fishId>=0) {
      const fish=this.catch[this.fishId]
      fish.visible=true
      fish.position.copy(float)
      fish.rotation.set(.314*Math.cos(t*16),-Math.PI*.245+.22*Math.cos(TAU*t),.442*Math.sin(t*14))
    }
  }
}
