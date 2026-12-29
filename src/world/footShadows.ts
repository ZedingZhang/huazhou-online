import * as T from 'three'
import { clamp } from '../game/math.ts'
import { treadAt } from '../game/sites.ts'
import { groundHeight } from '../game/town.ts'
import { cycle, frontHub, rearHub } from '../game/riding.ts'
import type { Player } from '../game/player.ts'
import type { Person } from './people.ts'
import type { Traffic } from './vehicles.ts'

// One transparent draw for the whole crowd. A diffuse patch anchors the
// body in shade, two smaller ones follow the skinned feet near the camera.
export class FootShadows {
  readonly mesh:T.InstancedMesh
  private strength:T.InstancedBufferAttribute
  private actors:Person[]
  private stamp=new T.Object3D()
  private toe=new T.Vector3()
  private ankle=new T.Vector3()
  private fleet:Traffic['fleet']
  constructor(actors:Person[],reserve=0,fleet:Traffic['fleet']=[]){
    this.actors=actors
    this.fleet=fleet
    const capacity=8*(actors.length+2+reserve+fleet.filter(v=>v.rider).length)
    const geo=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2)
    this.strength=new T.InstancedBufferAttribute(new Float32Array(capacity),1).setUsage(T.DynamicDrawUsage)
    geo.setAttribute('strength',this.strength)
    const mat=new T.ShaderMaterial({
      transparent:true,depthWrite:false,
      vertexShader:`
        attribute float strength;
        varying float falloff;
        varying vec2 delta;
        void main(){
          falloff=strength;
          delta=2.*uv-1.;
          gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        varying float falloff;
        varying vec2 delta;
        void main(){
          float k=max(0.,1.-dot(delta,delta));
          gl_FragColor=vec4(.0016,.0021,.0033,k*k*falloff);
          #include <colorspace_fragment>
        }`,
    })
    this.mesh=new T.InstancedMesh(geo,mat,capacity)
    this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    this.mesh.frustumCulled=false
    this.mesh.renderOrder=2
    this.mesh.count=0
  }
  track(person:Person){this.actors.push(person)}
  private add(x:number,y:number,z:number,yaw:number,w:number,d:number,opacity:number,pitch=0){
    if(opacity<.008)return
    const a=this.stamp
    a.position.set(x,y+.036,z)
    a.rotation.set(pitch,yaw,0,'YXZ')
    a.scale.set(w,1,d)
    a.updateMatrix()
    const i=this.mesh.count++
    this.mesh.setMatrixAt(i,a.matrix)
    this.strength.setX(i,opacity)
  }
  private bike(root:T.Object3D,bicycle:boolean){
    const {position:p,rotation:r}=root,floor=p.y-.008
    this.add(p.x,floor,p.z,r.y,1.28,2.76,.54,r.x)
    for(const dz of bicycle?[cycle.front,cycle.rear]:[frontHub,rearHub]){
      const offset=dz*Math.cos(r.x)
      this.add(p.x+Math.sin(r.y)*offset,floor-dz*Math.sin(r.x),p.z+Math.cos(r.y)*offset,r.y,.39,.685,.819,r.x)
    }
  }
  private person(a:Person,eye:T.Vector3,q:number,ride=false,bicycle=false){
    if(!a.root.visible)return
    const {position:p,rotation:r}=a.root
    const dist=eye.distanceTo(p)
    if(dist>58)return
    const floor=p.y-.008-a.lift
    if(ride)return this.bike(a.root,bicycle)
    if(a.fall){
      const stamp=(from:T.Vector3,to:T.Vector3,width:number,opacity:number)=>{
        const mid=this.toe.lerpVectors(from,to,.5),h=groundHeight(mid)
        const gap=clamp(mid.y-h-.093,0,1.52)
        const dx=to.x-from.x,dz=to.z-from.z
        this.add(mid.x,h,mid.z,Math.atan2(dx,dz),width+gap*.56,width+Math.hypot(dx,dz)*1.29+gap*.44,opacity/(1+gap*4))
      }
      const {pelvis,chest,skull,sides}=a.fall
      stamp(pelvis.p,chest.p,1.076,.8)
      stamp(chest.p,skull.p,.59,.53)
      for(const {arm,leg} of sides){
        stamp(leg.base.p,leg.hinge.p,.5,.41)
        stamp(leg.hinge.p,leg.tip.p,.413,.53)
        stamp(arm.hinge.p,arm.tip.p,.367,.42)
      }
      return
    }
    const tread=treadAt(p)
    const spread=1+.39*a.lift
    this.add(p.x,tread??floor,p.z,r.y,1.51*spread,1.328*spread,
      clamp((58-dist)/16)*(tread===undefined?.416:.24)/(spread*spread))
    const close=clamp(((q===1?17:10)-dist)/4)
    if(!close||a.lift>.295)return
    for(const {toe,ankle} of a.feet){
      // Updating the toe also updates all of its ancestors, including
      // the ankle. Project each sole onto its own step, never the hip's.
      const tip=toe.getWorldPosition(this.toe)
      const heel=this.ankle.setFromMatrixPosition(ankle.matrixWorld)
      const heading=Math.atan2(tip.x-heel.x,tip.z-heel.z)
      const y=Math.min(tip.y-.055,heel.y-.092)
      const sole=heel.lerp(tip,.519)
      const ground=treadAt(sole)??floor
      const gap=clamp((y-ground-.01)*4.81)
      this.add(sole.x,ground,sole.z,heading,.397+.343*gap,.606+.338*gap,close*(1-gap)*.784)
    }
  }
  update(player:Player,q:number){
    this.mesh.count=0
    const eye=player.camera.position
    if(player.view!=='boat'&&player.view!=='cruise'&&!player.driving)this.person(player.actor,eye,q,player.ride,player.transport==='bicycle')
    const parked=player.parkedBike
    if(parked?.visible){
      const body=player.loose?.body
      if(body)this.add(body.center.x,groundHeight(body.center),body.center.z,body.heading,body.width*1.68,body.long*1.53,.67,parked.rotation.x)
      else this.bike(parked,player.parked?.kind==='bicycle')
    }
    for(const a of this.actors)this.person(a,eye,q)
    for(const v of this.fleet)if(v.spill&&v.rider)this.person(v.rider,eye,q)
    this.mesh.visible=this.mesh.count>0
    if(!this.mesh.visible)return
    this.mesh.instanceMatrix.needsUpdate=this.strength.needsUpdate=true
  }
}
