import { Quaternion, Vector3 } from 'three'
import type { Footprint, Pedestrian } from './contact.ts'
import { FallContacts } from './fallContacts.ts'
import { GetUp } from './getUp.ts'
import { clamp, type Point } from './math.ts'
import type { Reaction } from './pedestrian.ts'
import { groundHeight } from './town.ts'

export type LimbPose=[Vector3,Vector3,Vector3,Vector3]
export type SidePose={arm:LimbPose,leg:LimbPose,stance?:Point}
export type FallFit={coat?:number,hat?:number,pack?:number}
export type FallPose={left:SidePose,right:SidePose,head:Vector3,scale:number,fit?:FallFit}
export type CapturePose=(at:Point,lift:number)=>FallPose

// Wait for the slide to settle. Use the same clock for the physical
// stand-up, trailing camera and the return of player control.
export function riseProgress(r:Reaction){
  return clamp((r.groundTime-.58-.65*r.strength)/(r.ragdoll?1.48:1.16))
}

// Position based dynamics. Inverse masses distribute constraint impulses
// so a wrist can yield to a bumper without dragging the trunk through it.
class Joint{
  readonly p:Vector3
  readonly old=new Vector3()
  readonly goal=new Vector3()
  readonly v=new Vector3()
  readonly inv:number
  readonly radius:number
  floor=0
  constructor(p:Vector3,mass:number,radius:number){
    this.inv=1/mass;this.radius=radius;this.p=p
  }
}
const spin=new Quaternion()
const delta=new Vector3(),axis=new Vector3(),target=new Vector3(),mid=new Vector3()

// A damped reach, in the moving frame of its parent. Bound muscle
// acceleration so the hand can yield as soon as it meets the road.
function reach(j:Joint,parent:Joint,goal:Vector3,dt:number,drive:number){
  delta.subVectors(goal,j.p).multiplyScalar(84).addScaledVector(j.v,-10).addScaledVector(parent.v,10)
  j.v.addScaledVector(delta.clampLength(0,32),dt*drive)
}
function span(a:Joint,b:Joint,min:number,max=min,stiffness=1){
  delta.subVectors(b.p,a.p)
  const d=delta.length()
  if(d<1e-8||d>=min&&d<=max)return
  delta.multiplyScalar(stiffness*(1-clamp(d,min,max)/d)/(a.inv+b.inv))
  a.p.addScaledVector(delta,a.inv)
  b.p.addScaledVector(delta,-b.inv)
}

// Limit swing to a cone without changing bone length.
function cone(a:Joint,b:Joint,dir:Vector3,cos:number){
  delta.subVectors(b.p,a.p)
  const along=dir.dot(delta),d=delta.length()
  if(along>=d*cos)return
  delta.addScaledVector(dir,-along).normalize().multiplyScalar(Math.sqrt(1-cos*cos)*d)
  b.p.copy(a.p).addScaledVector(dir,cos*d).add(delta)
}

class Limb{
  readonly base:Joint
  readonly hinge:Joint
  readonly end:Joint
  readonly tip:Joint
  readonly upper:number
  readonly lower:number
  plant=0
  private last:number
  constructor(p:LimbPose,leg:boolean,scale:number){
    this.base=new Joint(p[0],leg?4:3,(leg?.117:.105)*scale)
    this.hinge=new Joint(p[1],leg?5:1.65,(leg?.094:.074)*scale)
    this.end=new Joint(p[2],leg?2.5:1.05,(leg?.103:.069)*scale)
    this.tip=new Joint(p[3],leg?1.1:.51,(leg?.063:.066)*scale)
    this.upper=p[0].distanceTo(p[1]);this.lower=p[1].distanceTo(p[2])
    this.last=p[2].distanceTo(p[3])
  }
  solve(leg:boolean,up:Vector3,front:Vector3,left:Vector3,sign:number){
    const {base:a,hinge:b,end:c,tip:d,upper:l,lower:m}=this
    span(a,c,Math.max(Math.abs(l-m)+.025,(l+m)*(leg?.33:.266)),(l+m)*.998)
    if(leg){
      axis.copy(up).multiplyScalar(-.756).addScaledVector(front,.63).addScaledVector(left,.176*sign).normalize()
      cone(a,b,axis,.176-.7*this.plant)
    }
    // Bend toward the kneecap or the olecranon. Only correct the pole
    // when the hinge would flip to the wrong side of a straight limb.
    axis.subVectors(c.p,a.p).normalize()
    target.copy(front).multiplyScalar(leg?1:-1).addScaledVector(left,sign*(leg?.19:.74))
    target.addScaledVector(axis,-target.dot(axis))
    // The pole becomes undefined when the forearm points along it. Fade
    // the correction near this singularity and never invert a folded
    // elbow in one iteration just because the torso turned past it.
    target.multiplyScalar(1/Math.max(.28,target.length()))
    const bend=delta.subVectors(b.p,a.p).dot(target)
    if(bend<.008)b.p.addScaledVector(target,Math.min(.004,(.008-bend)*.55))
    span(a,b,l);span(b,c,m)
    // Toes point out from the shin. The palm follows the forearm.
    axis.subVectors(c.p,b.p).normalize()
    if(leg){
      const sole=target.crossVectors(axis,left).normalize()
      axis.multiplyScalar(.742).addScaledVector(sole,.671).normalize()
      // When the foot is bearing weight the ankle flexes independently
      // of the shin. Otherwise a bent knee twists the toes backwards.
      if(this.plant)axis.lerp(target.subVectors(d.goal,c.goal).normalize(),this.plant).normalize()
    }
    cone(c,d,axis,leg?.881+.118*this.plant:.66)
    span(c,d,this.last)
  }
}

class Side{
  readonly leg:Limb
  readonly arm:Limb
  readonly sign:number
  readonly stance?:Point
  constructor(p:SidePose,sign:number,scale:number){
    this.sign=sign
    this.stance=p.stance
    this.leg=new Limb(p.leg,true,scale)
    this.arm=new Limb(p.arm,false,scale)
  }
}

export class Ragdoll{
  readonly pelvis:Joint
  readonly chest:Joint
  readonly skull:Joint
  readonly sides:Side[]
  readonly joints:Joint[]
  readonly left=new Vector3()
  readonly up=new Vector3()
  readonly front=new Vector3()
  readonly contacts=new FallContacts()
  readonly height:number
  readonly shoulder:number
  readonly hip:number
  readonly neck:number
  private readonly mass:number
  private pack:number
  readonly scale:number
  private elapsed=0
  private last=new Vector3()
  private offset=new Vector3()
  private rollSpeed=0
  private lead:number
  landed=false
  constructor(pose:FallPose,w:Pedestrian,r:Reaction){
    const {left:l,right:b,scale:k,fit}=pose
    this.scale=k
    this.pack=(fit?.pack??0)*k
    this.pelvis=new Joint(l.leg[0].clone().lerp(b.leg[0],.5),14,(fit?.coat??.149)*k)
    this.chest=new Joint(l.arm[0].clone().lerp(b.arm[0],.5),15,(fit?.coat??.136)*k)
    this.skull=new Joint(pose.head,5.1,(r.ejected?.164:fit?.hat??.134)*k)
    this.height=this.pelvis.p.distanceTo(this.chest.p)
    this.neck=this.skull.p.distanceTo(this.chest.p)
    this.shoulder=this.chest.p.distanceTo(l.arm[0])
    this.hip=this.pelvis.p.distanceTo(l.leg[0])
    this.sides=[new Side(l,1,k),new Side(b,-1,k)]
    this.joints=[this.pelvis,this.chest,this.skull]
    for(const s of this.sides)for(const a of [s.arm,s.leg]){
      this.joints.push(a.base,a.hinge,a.end,a.tip)
    }
    this.mass=this.joints.reduce((m,j)=>m+1/j.inv,0)
    this.basis()
    this.last.set(w.center.x,groundHeight(w.center),w.center.z)
    this.offset.subVectors(this.pelvis.p,this.last)
    this.lead=r.side||Math.sign(l.leg[2].z-b.leg[2].z)||1
    this.launch(r,Math.hypot(w.vx,w.vz))
  }
  // Resolve the release pose right on the impact frame, even when there
  // is no time left for another physics step. This is positional only.
  fit(center:Point,others:readonly Footprint[],extra?:Footprint){
    this.contacts.prepare(center,others,extra)
    for(const j of this.joints)j.floor=groundHeight(j.p)+j.radius+.006
    if(!this.contacts.nearby)return
    for(let i=0;i<5;i++){
      this.structure()
      this.collide()
    }
    this.basis()
    this.offset.subVectors(this.pelvis.p,this.last)
  }
  private basis(){
    const [l,r]=this.sides
    this.up.subVectors(this.chest.p,this.pelvis.p).normalize()
    this.left.subVectors(l.arm.base.p,r.arm.base.p)
      .add(delta.subVectors(l.leg.base.p,r.leg.base.p)).normalize()
    this.front.crossVectors(this.left,this.up).normalize()
    this.left.crossVectors(this.up,this.front).normalize()
  }
  private launch(r:Reaction,speed:number){
    // A low bumper sweeps the feet first. Pitch about the pelvis. A
    // released rider retains the tangential speed of the moving saddle.
    const fast=clamp((speed-8)/12)
    const pitch=(r.forward?1:-1)*(2.19+1.98*r.strength+fast*.91)
    const roll=this.lead*(r.ejected?1.93:1.21)*r.strength
    const sx=Math.sin(r.heading)*pitch+Math.cos(r.heading)*roll
    const sz=Math.cos(r.heading)*pitch-Math.sin(r.heading)*roll
    const yaw=this.lead*(.38+fast*.87)*r.strength
    for(const j of this.joints){
      const {x,y,z}=delta.subVectors(j.p,this.pelvis.p)
      j.v.set(sx*y+yaw*z,r.vy-x*sx-z*sz,sz*y-yaw*x)
    }
    for(const {arm,sign} of this.sides){
      const spread=sign*(.96+.39*r.strength)
      for(const j of [arm.end,arm.tip]){
        j.v.addScaledVector(this.left,spread).addScaledVector(this.front,r.forward?2.94:1.42)
        j.v.y+=sign===this.lead?.54:.86
      }
    }
  }
  private brace(w:Pedestrian,r:Reaction,dt:number){
    const speed=Math.hypot(w.vx,w.vz)
    // When a boot or the pelvis is arrested, the shoulders keep moving.
    // Retain that pitch after a rider has cleared the handlebars.
    const held=this.contacts.nearby&&!r.ejected&&!this.landed&&r.age>.55&&!r.lift&&speed<1.5&&this.up.y>.64
    if(this.up.y>.38&&r.age>.08&&(r.ejected||this.landed||held)){
      axis.set(this.up.x,0,this.up.z)
      if(speed>1)axis.addScaledVector(target.set(w.vx,0,w.vz),.68/speed)
      // The shoulders can wedge upright when a glancing impact has
      // exhausted its momentum across a narrow gap. Tip into free space.
      if(held){
        if(!this.rollDir.lengthSq())this.chooseRoll(r)
        axis.copy(this.rollDir)
        const turn=axis.dot(this.left)*Math.sign(axis.dot(this.front))
        for(const {arm,leg,sign} of this.sides){
          arm.base.v.addScaledVector(this.front,-sign*turn*dt*9)
          leg.base.v.addScaledVector(this.front,-sign*turn*dt*6)
          leg.end.v.addScaledVector(axis,-dt*5)
        }
      }
      if(axis.lengthSq()<.01)axis.copy(this.front).multiplyScalar(r.forward?1:-1)
      axis.y=0;axis.normalize()
      axis.addScaledVector(this.up,-axis.dot(this.up))
      const tip=dt*(held?16:this.landed?7.5:5.3)*clamp((this.up.y-.38)*3)
      this.chest.v.addScaledVector(axis,tip)
      this.skull.v.addScaledVector(axis,tip*1.45)
    }
    if(this.landed)return
    const k=this.scale,load=clamp((r.age-.035)*9),prone=clamp(.25-this.front.y)
    for(const {arm,leg,sign} of this.sides){
      // Reach down on the leading side. On a back fall the elbows
      // bend beside the ribs and the hands come in towards the chest.
      const first=sign===this.lead
      target.copy(arm.base.p).addScaledVector(this.left,sign*k*(first?.105:.175))
        .addScaledVector(this.front,k*(.25+.22*prone)).addScaledVector(this.up,k*(.29*prone-.26))
      reach(arm.end,arm.base,target,dt,load*(first?1:.79))
      target.copy(arm.base.p).addScaledVector(this.left,sign*.16*k)
        .addScaledVector(this.up,-.19*k).addScaledVector(this.front,(prone*.21-.08)*k)
      reach(arm.hinge,arm.base,target,dt,load*.75)
      // A single flexing knee breaks the straight-legged lever in flight
      // and leaves one leg trailing when the shoulder takes the load.
      const tuck=load*r.strength*(first?.88:.36)
      target.copy(leg.base.p).addScaledVector(this.up,-.25*k)
        .addScaledVector(this.front,.265*k).addScaledVector(this.left,sign*.095*k)
      reach(leg.hinge,leg.base,target,dt,tuck)
      target.copy(leg.base.p).addScaledVector(this.up,-.52*k).addScaledVector(this.front,-.09*k)
      reach(leg.end,leg.base,target,dt,tuck)
    }
  }
  private angularSpeed(){
    const [l,r]=this.sides
    return -delta.subVectors(l.arm.base.v,r.arm.base.v).dot(this.front)/(2*this.shoulder)
  }
  // Transfer part of the remaining slide into a roll about the long
  // axis. The lower shoulder and the sign of slip choose the direction.
  // Friction bleeds it away. There is no prescribed number of turns.
  private land(w:Pedestrian,wet:number){
    this.landed=true
    const speed=Math.hypot(w.vx,w.vz)
    const spin=this.angularSpeed()
    const slip=this.left.x*w.vx+this.left.z*w.vz
    const side=Math.abs(this.left.y)>.07?-Math.sign(this.left.y):Math.sign(slip)||this.lead
    const sign=Math.abs(spin)>1.25?Math.sign(spin):side*(this.front.y>0?1:-1)
    const gain=clamp((speed-3.5)*1.78,0,9.6)*(1-.34*wet)
    if(!gain)return
    this.rollSpeed=sign*gain
    const keep=Math.sqrt(1-(.23*gain/speed)**2)
    w.vx*=keep;w.vz*=keep
  }
  private tumble(dt:number,wet:number){
    const change=clamp(this.rollSpeed-this.angularSpeed(),-190*dt,190*dt)
    // Apply a couple, leaving the centre of mass free to rise as the
    // outside shoulder or pack passes under the torso.
    for(const j of this.joints){
      delta.subVectors(j.p,this.pelvis.p).cross(this.up).clampLength(0,.35*this.scale)
      j.v.addScaledVector(delta,-change)
    }
    const tuck=clamp((Math.abs(this.rollSpeed)-1.4)*.24)
    for(const {arm,sign} of this.sides){
      target.copy(this.chest.p).addScaledVector(this.left,sign*.18*this.scale)
        .addScaledVector(this.front,.29*this.scale)
      reach(arm.end,this.chest,target,dt,tuck)
    }
    const drag=dt*(9-1.5*wet)
    this.rollSpeed-=clamp(this.rollSpeed,-drag,drag)
  }
  // A subsequent impact transfers momentum to the already moving body.
  // Keep existing hinge angles, contact velocities and the current pose.
  impulse(x:number,z:number){
    const hit=Math.hypot(x,z)
    if(hit>=1.7&&this.recovery){
      this.recovery=undefined
      this.landed=this.pelvis.p.y<this.pelvis.floor+.18
    }
    const force=Math.min(1,5.8/Math.max(.001,hit))
    for(const j of this.joints){
      const k=force*clamp(.41-j.p.y+this.last.y,-.35,.36)
      j.v.x+=x*k;j.v.z+=z*k
      j.v.clampLength(0,6.3)
    }
  }
  private socket(root:Joint,socket:Joint,width:number){
    delta.subVectors(socket.p,root.p).addScaledVector(this.left,-width)
    const k=root.inv/(root.inv+socket.inv)
    root.p.addScaledVector(delta,k)
    socket.p.addScaledVector(delta,k-1)
  }
  private structure(){
    const {pelvis:h,chest:c,skull:head,scale:k}=this
    span(h,c,this.height)
    this.basis()
    // Give the neck a limited swing around the slightly forward rest pose.
    axis.copy(this.up).addScaledVector(this.front,.173).normalize()
    cone(c,head,axis,.84)
    span(c,head,this.neck)
    for(const {sign,leg,arm} of this.sides){
      this.socket(h,leg.base,sign*this.hip)
      this.socket(c,arm.base,sign*this.shoulder)
      leg.solve(true,this.up,this.front,this.left,sign)
      arm.solve(false,this.up,this.front,this.left,sign)
      for(const j of [arm.hinge,arm.end,arm.tip]){
        span(h,j,.225*k,Infinity)
        span(c,j,.212*k,Infinity)
        span(head,j,head.radius+j.radius,Infinity)
        span(leg.hinge,j,.158*k,Infinity)
      }
      span(h,leg.end,.25*k,Infinity)
      span(c,leg.hinge,.256*k,Infinity)
    }
    const [a,b]=this.sides
    span(a.leg.hinge,b.leg.hinge,.188*k,Infinity)
    span(a.leg.end,b.leg.end,.171*k,Infinity)
    span(a.leg.tip,b.leg.tip,.123*k,Infinity)
    span(a.arm.end,b.arm.end,.124*k,Infinity)
  }
  // Distribute a capsule contact between its ends using the point of
  // impact and the inverse masses of the two joints.
  private segment(a:Joint,b:Joint,r:number){
    mid.lerpVectors(a.p,b.p,.5)
    target.copy(mid)
    const t=this.contacts.segment(mid,delta.subVectors(b.p,mid),r*this.scale)
    mid.sub(target)
    if(!mid.lengthSq())return
    const u=(1-t)*.5,v=1-u
    const w=u*u*a.inv+v*v*b.inv
    a.p.addScaledVector(mid,u*a.inv/w);b.p.addScaledVector(mid,v*b.inv/w)
  }
  // A shoe extends behind the ankle as well as beyond the toe joint.
  // Approximate the sole using the shin axis and its local forward vector.
  private shoe(leg:Limb){
    const ankle=leg.end.p,toe=leg.tip.p,k=this.scale
    const shin=axis.subVectors(ankle,leg.hinge.p).normalize()
    const forward=target.crossVectors(shin,this.left).normalize()
    if(leg.plant){
      shin.lerp(delta.set(0,-1,0),leg.plant).normalize()
      delta.subVectors(leg.tip.goal,leg.end.goal);delta.y=0
      forward.lerp(delta.normalize(),leg.plant).normalize()
    }
    mid.copy(ankle).addScaledVector(shin,.108*k).addScaledVector(forward,-.099*k)
    delta.copy(mid)
    if(this.contacts.nearby)this.contacts.project(mid,.06*k)
    mid.y=Math.max(mid.y,leg.end.floor-.056*k)
    ankle.add(mid.sub(delta))
    mid.copy(toe).addScaledVector(forward,.065*k)
    delta.copy(mid)
    if(this.contacts.nearby)this.contacts.project(mid,.048*k)
    mid.y=Math.max(mid.y,leg.tip.floor-.022*k)
    toe.add(mid.sub(delta))
  }
  // A pack bears load on the spine. Constrain its rear surface before
  // skinning so gravity still brings the hands, heels and head down.
  private backpack(){
    const h=this.pelvis.p,c=this.chest.p,r=.151*this.scale
    mid.lerpVectors(h,c,.49).addScaledVector(this.front,r-this.pack)
    delta.copy(mid)
    if(this.contacts.nearby)this.contacts.project(mid,r)
    mid.y=Math.max(mid.y,groundHeight(mid)+r+.008)
    mid.sub(delta)
    h.addScaledVector(mid,.92);c.addScaledVector(mid,1.08)
    if(this.contacts.nearby){
      // The lower corners of the bag can carry load independently
      // when the shoulders lean away from a door.
      for(const s of this.sides){
        mid.lerpVectors(h,c,.365).addScaledVector(this.front,-.214*this.scale)
          .addScaledVector(this.left,s.sign*.075*this.scale)
        delta.copy(mid)
        this.contacts.project(mid,.112*this.scale)
        mid.sub(delta)
        h.addScaledVector(mid,1.32);c.addScaledVector(mid,.68)
      }
    }
  }
  private collide(){
    if(this.pack)this.backpack()
    if(this.contacts.nearby){
      this.segment(this.pelvis,this.chest,.175)
      this.segment(this.chest,this.skull,.111)
      // The fitted head rotates about a short cervical joint above the
      // shoulders. Constrain that support as well as the free skull so
      // the renderer doesn't have to move an entire backpack to turn it.
      mid.copy(this.chest.p).addScaledVector(this.up,this.neck*.91).addScaledVector(this.front,.05*this.scale)
      delta.copy(mid)
      this.contacts.project(mid,this.skull.radius+.01)
      mid.sub(delta)
      this.chest.p.addScaledVector(mid,.72)
      this.pelvis.p.addScaledVector(mid,-.18)
      for(const {arm,leg} of this.sides){
        this.segment(leg.base,leg.hinge,.112)
        this.segment(leg.hinge,leg.end,.087)
        this.segment(arm.base,arm.hinge,.087)
        this.segment(arm.hinge,arm.end,.069)
        if(this.contacts.confined){
          this.segment(arm.end,arm.tip,.063)
          this.segment(leg.end,leg.tip,.061)
        }
      }
    }
    for(const side of this.sides)this.shoe(side.leg)
    for(const j of this.joints){
      if(this.contacts.nearby)this.contacts.project(j.p,j.radius+.009)
      j.p.y=Math.max(j.floor,j.p.y)
    }
  }
  private rollDir=new Vector3()
  // Find the nearest arc clear of a wall or bumper. Commit to one side
  // of the loaded shoulder until the torso has rolled off the neck.
  private chooseRoll(r:Reaction){
    const h=this.pelvis.p,dir=this.rollDir,side=r.side||1
    const start=Math.atan2(this.up.x+this.left.x*side*.24,this.up.z+this.left.z*side*.24)
    const reach=this.height+this.neck
    let best=Infinity
    for(let i=0;i<12;i++){
      const angle=start+side*(i%2?1:-1)*Math.ceil(i/2)*Math.PI/6
      const x=Math.sin(angle),z=Math.cos(angle)
      mid.set(h.x+x*reach,this.skull.floor+.13,h.z+z*reach)
      target.copy(mid)
      if(this.contacts.nearby)this.contacts.project(mid,.214*this.scale)
      const score=mid.distanceToSquared(target)+i*.001
      if(score<best){dir.set(x,0,z);best=score}
      if(best<(i+1)*.001)break
    }
  }
  // A helmet is a rolling contact, not a support polygon. When the
  // pelvis passes above the neck, roll over the loaded shoulder, letting
  // the centre of mass descend instead of balancing on a pinned skull.
  private rollOff(r:Reaction,dt:number){
    if(this.up.y>-.14||r.age<.21){
      if(this.up.y<.46)this.rollDir.set(0,0,0)
      return
    }
    // The chest or shoulder can also be supported by a bonnet. Let
    // gravity finish the turn once the downward motion is arrested.
    if(this.skull.p.y>this.skull.floor+.175&&
      (!this.contacts.nearby||r.age<.54||this.up.y>-.38||this.skull.v.y< -1.6))return
    const h=this.pelvis.p
    if(!this.rollDir.lengthSq())this.chooseRoll(r)
    axis.crossVectors(this.up,this.rollDir).normalize()
    const a=dt*(2.6+2.2*Math.abs(this.up.y)+clamp((r.age-.58)*7,0,4.5))
    spin.setFromAxisAngle(axis,a)
    const drop=this.height*Math.max(0,delta.copy(this.up).applyQuaternion(spin).y-this.up.y)
    for(const j of this.joints)if(j!==this.pelvis){
      j.p.sub(h).applyQuaternion(spin).add(h)
      j.p.y-=drop
    }
    h.y-=drop
  }
  private recovery?:GetUp
  get restBlend(){return this.recovery?.blend??0}
  get settled(){
    return this.landed&&!this.rollSpeed&&this.up.y>-.28&&
      Math.abs(this.pelvis.v.y)<.68&&Math.abs(this.chest.v.y)<.68
  }
  advance(w:Pedestrian,r:Reaction,dt:number,wet:number,others:readonly Footprint[],extra?:Footprint){
    // Coalesce the shorter wheel-contact ticks. Never tie the number of
    // constraint iterations, gravity or friction to the display frame rate.
    this.elapsed+=dt
    const release=r.ejected&&r.age<.34
    const travel=Math.hypot(w.center.x-this.last.x,w.center.z-this.last.z)
    if(!release&&travel<.066&&this.elapsed<1/144-1e-8)return
    const steps=Math.ceil(this.elapsed*90-1e-8),step=this.elapsed/steps
    this.elapsed=0
    this.contacts.prepare(w.center,others,extra)
    const floor=groundHeight(w.center)
    const recover=riseProgress(r)
    for(let n=steps;n>0;n--){
      const x=this.last.x+(w.center.x-this.last.x)/n,z=this.last.z+(w.center.z-this.last.z)/n
      // The bicycle saddle can be thirty centimetres behind the axle
      // midpoint. Carry that offset out of the seat instead of snapping
      // the hips to the wheelbase centre in the first simulation tick.
      const f=Math.exp(-step*7.3)
      let dx=x-this.last.x+(f-1)*this.offset.x,dz=z-this.last.z+(f-1)*this.offset.z
      this.offset.multiplyScalar(f)
      const hip=this.pelvis.p
      if(release&&this.contacts.nearby){
        // Project the proposed saddle displacement before translating
        // the skeleton. If the handlebar catches the hips, the upper body
        // can still pitch over it. Store the delay in the seat offset.
        mid.set(hip.x+dx,hip.y+this.pelvis.v.y*step,hip.z+dz)
        this.contacts.project(mid,.175*this.scale)
        dx=mid.x-hip.x;dz=mid.z-hip.z
        this.offset.x=mid.x-x;this.offset.z=mid.z-z
      }
      if(!recover){
        this.brace(w,r,step)
        if(this.rollSpeed)this.tumble(step,wet)
      }else this.rollSpeed=0
      const damp=Math.exp(-step*(this.landed&&!this.rollSpeed?4.5:1.12))
      let budget=0,energy=0,vertical=0
      for(const j of this.joints){
        j.old.copy(j.p)
        j.v.multiplyScalar(damp)
        j.v.y-=9.81*step
        budget+=j.v.lengthSq()/j.inv
        j.p.x+=dx;j.p.z+=dz
        j.p.addScaledVector(j.v,step)
        j.floor=groundHeight(j.p)+j.radius+.006
      }
      if(!recover){
        this.recovery=undefined
        for(const {leg} of this.sides)leg.plant=0
        this.rollOff(r,step)
      }
      if(recover&&!this.recovery){
        this.recovery=new GetUp(this,w.heading)
        r.heading=this.recovery.heading
      }
      const pull=this.recovery?.guide(this,w,recover,floor)??0
      if(pull)for(const {leg} of this.sides)leg.tip.floor-=leg.plant*.029*this.scale
      // Use a softer coupling until the feet clear the pedals.
      // The traffic solver has already integrated the whole-body slide,
      // including braking, oblique impacts and separating from the bike.
      // Couple the pelvis horizontally and let gravity set its height.
      const k=recover?0:release?.155:.46
      const limit=pull?step*3.85+Math.hypot(dx,dz):step*(this.landed?5.5:8.2)
      for(let i=0;i<(release?8:6);i++){
        hip.x+=(x+this.offset.x-hip.x)*k;hip.z+=(z+this.offset.z-hip.z)*k
        // Limit the pull per iteration. If a bus blocks the direct path,
        // ease along its side instead of jumping across the corner.
        if(pull)for(const j of this.joints){
          delta.subVectors(j.goal,j.p).multiplyScalar(pull).clampLength(0,step*.55)
          j.p.add(delta)
        }
        this.structure()
        // A bent knee can drag the support foot along the pavement.
        // Restore its grip before the speed limit and hard contacts, so
        // a moving bumper can still displace the ankle or interrupt it.
        if(pull)for(const {leg} of this.sides)if(leg.plant){
          // Let the legs fold without twisting the shoulders. Take
          // the load as the leading ankle reaches its foothold.
          const grip=leg.plant*(.38+.4*clamp((recover-.34)/.08))
          leg.end.p.lerp(leg.end.goal,grip)
          leg.tip.p.lerp(leg.tip.goal,grip)
        }
        // Releasing a pinned joint can otherwise apply the accumulated
        // error in one tick. Bound motion relative to the sliding body,
        // then let hard contacts take precedence over the speed limit.
        if(pull||i<4)for(const j of this.joints){
          target.set(j.old.x+dx,j.old.y,j.old.z+dz)
          if(j.p.distanceToSquared(target)>limit*limit)j.p.sub(target).setLength(limit).add(target)
        }
        this.collide()
      }
      this.basis()
      this.last.set(x,floor,z)
      if(release)this.offset.subVectors(hip,this.last)
      if(!this.landed&&(this.pelvis.p.y<this.pelvis.floor+.02||this.chest.p.y<this.chest.floor+.02||
        this.skull.p.y<this.skull.floor+.02||
        r.age>.32&&this.joints.some(j=>j.p.y<j.floor+.012)&&this.pelvis.p.y<floor+.58))this.land(w,wet)
      for(const j of this.joints){
        const down=j.v.y
        j.v.subVectors(j.p,j.old)
        j.v.x-=dx;j.v.z-=dz
        j.v.multiplyScalar(1/step)
        // Clamp correction speed relative to the moving pelvis. Deep
        // penetration corrections should never turn into a second launch.
        j.v.clampLength(0,this.landed?4.4:6.3)
        if(j.p.y<=j.floor+.001){
          j.v.y=down< -1.14?-down*.089:0
          const vx=j.v.x+dx/step,vz=j.v.z+dz/step
          const k=clamp((1-.35*wet)*(5.2*step+Math.max(0,-down)*.42)/Math.max(.001,Math.hypot(vx,vz)))
          j.v.x-=vx*k;j.v.z-=vz*k
        }
        energy+=j.v.lengthSq()/j.inv
        vertical+=j.v.y/j.inv
      }
      // Opposing horizontal contacts can redirect all the velocity of
      // a pinned limb upwards. Keep the angular motion, but don't let
      // that correction relaunch the centre of mass over the vehicles.
      if(!recover&&!release&&this.contacts.nearby){
        const excess=vertical/this.mass-Math.max(.3,r.vy)
        if(excess>0)for(const j of this.joints)j.v.y-=excess
      }
      // Work in the translating frame. Constraint projection, including
      // clearing a seat or handlebar, must not create kinetic energy.
      if(energy>budget){
        const limit=Math.sqrt(budget/energy)
        for(const j of this.joints)j.v.multiplyScalar(limit)
      }
    }
  }
}
