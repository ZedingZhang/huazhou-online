import { Matrix4, Quaternion, Vector3 } from 'three'
import type { Footprint, Pedestrian } from './contact.ts'
import { FallContacts } from './fallContacts.ts'
import { angleDiff, clamp, type Point } from './math.ts'
import type { Reaction } from './pedestrian.ts'
import { groundHeight } from './town.ts'

export type LimbPose=[Vector3,Vector3,Vector3,Vector3]
export type SidePose={arm:LimbPose,leg:LimbPose}
export type FallFit={coat?:number,hat?:number,pack?:number}
export type FallPose={left:SidePose,right:SidePose,head:Vector3,scale:number,fit?:FallFit}
export type CapturePose=(at:Point,lift:number)=>FallPose

// Wait for the slide to settle. Use the same clock for the physical
// stand-up, trailing camera and the return of player control.
export function riseProgress(r:Reaction){
  return clamp((r.groundTime-.58-.65*r.strength)/1.16)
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
const spin=new Quaternion(),lean=new Quaternion()
const delta=new Vector3(),axis=new Vector3(),target=new Vector3(),mid=new Vector3()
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
      cone(a,b,axis,.176)
    }
    // Bend toward the kneecap or the olecranon. Only correct the pole
    // when the hinge would flip to the wrong side of a straight limb.
    axis.subVectors(c.p,a.p).normalize()
    target.copy(front).multiplyScalar(leg?1:-1).addScaledVector(left,sign*(leg?.19:.74))
    target.addScaledVector(axis,-target.dot(axis)).normalize()
    const bend=delta.subVectors(b.p,a.p).dot(target)
    if(bend<.008)b.p.addScaledVector(target,(.008-bend)*.79)
    span(a,b,l);span(b,c,m)
    // Toes point out from the shin. The palm follows the forearm.
    axis.subVectors(c.p,b.p).normalize()
    if(leg){
      const sole=target.crossVectors(axis,left).normalize()
      axis.multiplyScalar(.742).addScaledVector(sole,.671).normalize()
    }
    cone(c,d,axis,leg?.881:.66)
    span(c,d,this.last)
  }
}

class Side{
  readonly leg:Limb
  readonly arm:Limb
  readonly sign:number
  constructor(p:SidePose,sign:number,scale:number){
    this.sign=sign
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
  private height:number
  private shoulder:number
  private hip:number
  private neck:number
  private pack:number
  private scale:number
  private elapsed=0
  private last=new Vector3()
  private offset=new Vector3()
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
    this.basis()
    this.last.set(w.center.x,groundHeight(w.center),w.center.z)
    this.offset.subVectors(this.pelvis.p,this.last)
    this.launch(r)
  }
  // Resolve the release pose right on the impact frame, even when there
  // is no time left for another physics step. This is positional only.
  fit(center:Point,others:readonly Footprint[],extra?:Footprint){
    this.contacts.prepare(center,others,extra)
    if(!this.contacts.nearby)return
    for(const j of this.joints)j.floor=groundHeight(j.p)+j.radius+.006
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
  private launch(r:Reaction){
    // A low bumper sweeps the feet first. Pitch about the pelvis. A
    // released rider retains the tangential speed of the moving saddle.
    const pitch=(r.forward?1:-1)*(2.19+1.98*r.strength)
    const roll=r.side*(r.ejected?1.93:1.21)*r.strength
    const sx=Math.sin(r.heading)*pitch+Math.cos(r.heading)*roll
    const sz=Math.cos(r.heading)*pitch-Math.sin(r.heading)*roll
    for(const j of this.joints){
      const {x,y,z}=delta.subVectors(j.p,this.pelvis.p)
      j.v.set(sx*y,r.vy-x*sx-z*sz,sz*y)
    }
    for(const {arm,sign} of this.sides){
      const spread=sign*(1.24+.82*r.strength)
      for(const j of [arm.end,arm.tip]){
        j.v.addScaledVector(this.left,spread).addScaledVector(this.front,r.forward?2.64:1.12)
        j.v.y+=.67
      }
    }
  }
  // A subsequent impact transfers momentum to the already moving body.
  // Keep existing hinge angles, contact velocities and the current pose.
  impulse(x:number,z:number){
    for(const j of this.joints){
      const k=clamp(.41-j.p.y+this.last.y,-.35,.36)
      j.v.x+=x*k;j.v.z+=z*k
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
  // Capsules cover the abdomen, thighs and long
  // bones. Feed each contact back to both ends of the segment.
  private segment(a:Joint,b:Joint,r:number){
    mid.lerpVectors(a.p,b.p,.5)
    target.copy(mid)
    this.contacts.segment(mid,delta.subVectors(b.p,mid),r*this.scale)
    mid.sub(target)
    const f=2*a.inv/(a.inv+b.inv)
    a.p.addScaledVector(mid,f);b.p.addScaledVector(mid,2-f)
  }
  // A shoe extends behind the ankle as well as beyond the toe joint.
  // Approximate the sole using the shin axis and its local forward vector.
  private shoe(leg:Limb){
    const ankle=leg.end.p,toe=leg.tip.p,k=this.scale
    const shin=axis.subVectors(ankle,leg.hinge.p).normalize()
    const forward=target.crossVectors(shin,this.left).normalize()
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
  }
  private collide(){
    if(this.pack)this.backpack()
    if(this.contacts.nearby){
      this.segment(this.pelvis,this.chest,.175)
      this.segment(this.chest,this.skull,.111)
      for(const {arm,leg} of this.sides){
        this.segment(leg.base,leg.hinge,.112)
        this.segment(leg.hinge,leg.end,.087)
        this.segment(arm.base,arm.hinge,.087)
        this.segment(arm.hinge,arm.end,.069)
      }
    }
    for(const side of this.sides)this.shoe(side.leg)
    for(const j of this.joints){
      if(this.contacts.nearby)this.contacts.project(j.p,j.radius+.009)
      j.p.y=Math.max(j.floor,j.p.y)
    }
  }
  // A helmet is a rolling contact, not a support polygon. When the
  // pelvis passes above the neck, roll over the loaded shoulder, letting
  // the centre of mass descend instead of balancing on a pinned skull.
  private rollOff(r:Reaction,dt:number){
    if(this.up.y>-.14||this.skull.p.y>this.skull.floor+.175||r.age<.21)return
    const h=this.pelvis.p
    const side=(r.side||1)*.24
    const u=this.up.x+this.left.x*side,v=this.up.z+this.left.z*side
    axis.set(-v,0,u).normalize()
    const a=dt*(2.6+2.2*Math.abs(this.up.y))
    spin.setFromAxisAngle(axis,a)
    const drop=this.height*(Math.cos(a)*this.up.y+Math.sin(a)*Math.hypot(u,v)-this.up.y)
    for(const j of this.joints)if(j!==this.pelvis){
      j.p.sub(h).applyQuaternion(spin).add(h)
      j.p.y-=drop
    }
    h.y-=drop
  }
  private recovery?:{start:Quaternion,lift:Quaternion,yaw:number,positions:Vector3[]}
  private prepareRise(w:Pedestrian,t:number,ground:number){
    // Start the get-up from the actual landing orientation. Interpolate
    // the torso as a rigid frame, so it cannot collapse on the way from
    // face up / face down to a crouch. Feet are drawn in before standing.
    const k=this.scale,reach=Math.sin(Math.PI*t),stand=t*t*(3-2*t)
    const x=Math.sin(w.heading),z=Math.cos(w.heading)
    if(!this.recovery){
      const start=new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(this.left,this.up,this.front))
      const lift=new Quaternion().setFromUnitVectors(this.up,axis.set(0,1,0))
      const yaw=angleDiff(2*Math.atan2(start.y,start.w),w.heading)
      this.recovery={start,lift,yaw,positions:this.joints.map(j=>j.p.clone())}
    }
    const {start,lift,yaw,positions}=this.recovery
    const s=clamp(t/.705),blend=s*s*(3-2*s)
    // Lift the shoulders before turning. Keep one signed yaw arc even
    // for a half-turn so the head cannot sweep across a bumper corner.
    const a=clamp(t/.467),b=clamp((t-.27)/.47)
    spin.identity().slerp(lift,a*a*(3-2*a)).multiply(start)
    spin.premultiply(lean.setFromAxisAngle(axis.set(0,1,0),yaw*b*b*(3-2*b)))
    spin.multiply(lean.setFromAxisAngle(axis.set(1,0,0),.42*reach*blend))
    const {leg}=this.sides[0]
    const height=leg.upper+leg.lower+.136*k
    const y=.181*k+(height-.181*k)*stand-.077*reach*k
    const hip=this.pelvis.goal.set(w.center.x-k*x*.168*reach,ground+y,w.center.z-k*z*.168*reach)
    const chest=this.chest.goal.set(0,this.height,0).applyQuaternion(spin).add(hip)
    this.skull.goal.set(0,this.neck,.033*k).applyQuaternion(spin).add(chest)
    const guide=(j:Joint,u:number,y:number,v:number)=>{
      j.goal.set(w.center.x+k*(u*z+v*x),ground+k*y,w.center.z+k*(v*z-u*x))
    }
    for(const {sign:u,arm,leg} of this.sides){
      leg.base.goal.set(u*this.hip,0,0).applyQuaternion(spin).add(hip)
      arm.base.goal.set(u*this.shoulder,0,0).applyQuaternion(spin).add(chest)
      guide(leg.hinge,u*(.138+.081*reach),.51-.282*reach,.059+.139*reach)
      guide(leg.end,u*(.157+.081*reach),.152,.036+(u*.174-.119)*reach)
      guide(leg.tip,u*(.182+.081*reach),.062,.141+(u*.174-.119)*reach)
      guide(arm.hinge,u*(.241+.119*reach),1.128-.73*reach,-.041+.136*reach)
      guide(arm.end,u*(.226+.11*reach),.886-.789*reach,.055+.21*reach)
      guide(arm.tip,u*(.227+.113*reach),.761-.691*reach,.104+.28*reach)
    }
    const pull=clamp(3*t)
    for(let i=0;i<this.joints.length;i++){
      const j=this.joints[i]
      const core=i<3||j===this.sides[0].arm.base||j===this.sides[1].arm.base
      j.goal.lerp(positions[i],1-(core?pull:blend))
    }
    return .14*pull+.41*stand
  }
  advance(w:Pedestrian,r:Reaction,dt:number,wet:number,others:readonly Footprint[],extra?:Footprint){
    // Coalesce the shorter wheel-contact ticks. Never tie the number of
    // constraint iterations, gravity or friction to the display frame rate.
    this.elapsed+=dt
    const release=r.ejected&&r.age<.34
    if(!release&&this.elapsed<1/144-1e-8)return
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
      const dx=x-this.last.x+(f-1)*this.offset.x,dz=z-this.last.z+(f-1)*this.offset.z
      this.offset.multiplyScalar(f)
      const damp=Math.exp(-step*(this.landed?4.5:1.12))
      let budget=0,energy=0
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
        this.rollOff(r,step)
      }
      const pull=recover?this.prepareRise(w,recover,floor):0
      const hip=this.pelvis.p
      // Use a softer coupling until the feet clear the pedals.
      // The traffic solver has already integrated the whole-body slide,
      // including braking, oblique impacts and separating from the bike.
      // Couple the pelvis horizontally and let gravity set its height.
      const k=recover?.26:release?.155:.46
      for(let i=0;i<(release?8:6);i++){
        hip.x+=(x+this.offset.x-hip.x)*k;hip.z+=(z+this.offset.z-hip.z)*k
        // Limit the pull per iteration. If a bus blocks the direct path,
        // ease along its side instead of jumping across the corner.
        if(pull)for(const j of this.joints){
          delta.subVectors(j.goal,j.p).multiplyScalar(pull).clampLength(0,step*.46)
          j.p.add(delta)
        }
        this.structure()
        // Releasing a pinned joint can otherwise apply the accumulated
        // error in one tick. Bound motion relative to the sliding body,
        // then let hard contacts take precedence over the speed limit.
        if(pull)for(const j of this.joints){
          target.set(j.old.x+dx,j.old.y,j.old.z+dz)
          const limit=step*3.85
          if(j.p.distanceToSquared(target)>limit*limit)j.p.sub(target).setLength(limit).add(target)
        }
        this.collide()
      }
      this.basis()
      this.last.set(x,floor,z)
      if(!this.landed&&(this.pelvis.p.y<this.pelvis.floor+.02||this.chest.p.y<this.chest.floor+.02||
        this.skull.p.y<this.skull.floor+.02||
        r.age>.32&&this.joints.some(j=>j.p.y<j.floor+.012)&&this.pelvis.p.y<floor+.58))this.landed=true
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
