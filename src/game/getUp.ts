import { Matrix4, Quaternion, Vector3 } from 'three'
import type { Pedestrian } from './contact.ts'
import { angleDiff, clamp, mix } from './math.ts'
import type { Ragdoll } from './ragdoll.ts'
import { groundHeight } from './town.ts'

type Joint=Ragdoll['pelvis']
type Limb=Ragdoll['sides'][number]['leg']
const axis=new Vector3(),pole=new Vector3(),spin=new Quaternion(),lean=new Quaternion()
const vertical=new Vector3(0,1,0),across=new Vector3(1,0,0),forward=new Vector3(0,0,1)
function phase(t:number,start:number,end:number){
  const a=clamp((t-start)/(end-start))
  return a*a*(3-2*a)
}

// Aim the knee or elbow at a reachable point on the bend plane. The
// actual links still yield to vehicle and floor contacts in the solver.
function bend(l:Limb){
  const {upper:a,lower:b}=l
  const origin=l.base.goal
  axis.subVectors(l.end.goal,origin)
  const d=clamp(axis.length(),Math.abs(a-b)+.01,a+b-.001)
  axis.normalize()
  const along=(a*a-b*b+d*d)/(2*d)
  pole.addScaledVector(axis,-pole.dot(axis)).normalize()
  l.hinge.goal.copy(origin).addScaledVector(axis,along).addScaledVector(pole,Math.sqrt(Math.max(0,a*a-along*along)))
}

// Shorten a reach or step when there is no room for the palm or toe.
// Move both targets together before computing the bend plane. Pulling
// against an unreachable target can otherwise trap a knee at a bumper.
function fit(f:Ragdoll,l:Limb,r:number){
  const {end,tip}=l
  axis.copy(tip.goal)
  f.contacts.project(tip.goal,r*f.scale)
  end.goal.add(axis.subVectors(tip.goal,axis))
  axis.copy(end.goal)
  f.contacts.project(end.goal,(r+.025)*f.scale)
  tip.goal.add(axis.subVectors(end.goal,axis))
}

// A single support sequence for a fall. Capture the actual resting pose
// only after the slide stops. All targets are in world space so a planted
// foot can stay put while the hips move forward over it.
export class GetUp{
  private readonly start:Quaternion
  private readonly lift:Quaternion
  private readonly yaw:number
  readonly heading:number
  private readonly prone:boolean
  private readonly lead:number
  private readonly positions=new Map<Joint,Vector3>()
  blend=0
  constructor(f:Ragdoll,heading:number){
    this.start=new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(f.left,f.up,f.front))
    this.lift=new Quaternion().setFromUnitVectors(f.up,vertical)
    // A tumble can finish facing away from the original impact. Get up
    // over the resting support side. Leave any larger turn for walking.
    const twist=angleDiff(2*Math.atan2(this.start.y,this.start.w),heading)
    this.yaw=clamp(twist,-.52,.52)
    this.heading=heading-twist+this.yaw
    this.prone=f.front.y<0
    const diff=axis.subVectors(f.sides[0].leg.end.p,f.sides[1].leg.end.p)
    this.lead=diff.x*Math.sin(this.heading)+diff.z*Math.cos(this.heading)<0?-1:1
    for(const j of f.joints)this.positions.set(j,j.p.clone())
  }
  guide(f:Ragdoll,w:Pedestrian,t:number,ground:number){
    const {start,lift,yaw,heading,prone,lead,positions}=this
    const x=Math.sin(heading),z=Math.cos(heading),k=f.scale
    const push=phase(t,.015,.23),gather=phase(t,prone?.13:.28,.54),stand=phase(t,.53,.965)
    const settle=phase(t,.66,.985),shift=gather*(1-stand)
    this.blend=phase(t,.82,.995)
    // Push off the palms when prone. From the back, first turn onto
    // one elbow and curl up. Defer the yaw until the head is clear.
    const sit=phase(t,.025,prone?.49:.43)
    const leanIn=phase(t,prone?.13:.26,.53)*(1-settle)
    const tilt=(prone?.93:.84)*leanIn
    spin.identity().slerp(lift,sit).multiply(start)
    spin.premultiply(lean.setFromAxisAngle(vertical,yaw*phase(t,.13,.55)))
    spin.multiply(lean.setFromAxisAngle(across,tilt))
    spin.multiply(lean.setFromAxisAngle(forward,lead*(prone?.115:-.44)*push*(1-gather)))
    const guide=(j:Joint,u:number,y:number,v:number)=>{
      j.goal.set(w.center.x+k*(u*z+v*x),ground+k*y,w.center.z+k*(v*z-u*x))
    }
    const {leg}=f.sides[0]
    const height=(leg.upper+leg.lower)/k+.145
    const y=mix(mix((positions.get(f.pelvis)!.y-ground)/k,.42,gather),height,stand)
    const sitBack=prone?0:.133*push*(1-gather)
    guide(f.pelvis,.07*lead*shift,y,-.045-.12*shift-sitBack)
    const hip=f.pelvis.goal,chest=f.chest.goal.set(0,f.height,0).applyQuaternion(spin).add(hip)
    f.skull.goal.set(0,f.neck,(.045+.075*push*(1-settle))*k).normalize()
      .multiplyScalar(f.neck).applyQuaternion(spin).add(chest)
    for(const {sign:u,arm,leg,stance} of f.sides){
      const first=u===lead
      leg.base.goal.set(u*f.hip,0,0).applyQuaternion(spin).add(hip)
      arm.base.goal.set(u*f.shoulder,0,0).applyQuaternion(spin).add(chest)
      // Draw one foot under the body. The other knee stays low until
      // the weight has moved over the sole, then the back foot steps in.
      const plant=phase(t,first?.055:.12,first?.415:.455)
      const trail=prone&&!first,step=trail?phase(t,.535,.717):1
      // Land in this rig's actual idle stance. The ankles can be
      // asymmetric, especially on the shorter characters.
      const ankle=mix(-.355,stance?.z??(first?.008:-.035),step)
      const width=stance?.x??u*.158
      leg.plant=phase(plant,.08,.86)
      guide(leg.end,width,mix(.19,.153,step),ankle)
      guide(leg.tip,width+.023*u,.043,ankle+mix(-.107,.1,step))
      // Break contact before the horizontal step. Let the leading foot
      // finish moving before it bears weight and the back heel lifts.
      const pickup=phase(t,first?.025:.055,first?.21:.245)*(1-phase(t,first?.295:.355,first?.49:.535))
      const stride=trail?phase(t,.49,.605)*(1-phase(t,.636,.755)):0
      const liftFoot=k*(.13*pickup+.14*stride)
      for(const j of [leg.end,leg.tip]){
        j.goal.y+=groundHeight(j.goal)-ground
        j.goal.lerp(positions.get(j)!,1-plant)
        j.goal.y+=liftFoot
      }
      if(f.contacts.nearby)fit(f,leg,.111)
      pole.set(x+.38*z*u,-.08,z-.38*x*u)
      bend(leg)
      leg.hinge.goal.lerp(positions.get(leg.hinge)!,1-plant)
      // A supporting palm stays low, the opposite arm swings forward
      // for balance. The hands return to the sides after the legs extend.
      const leave=phase(t,first?.29:.37,first?.55:.64)
      const reach=1-phase(t,.61,.97)
      const side=u*mix(.231,.337,reach)
      const brace=prone?.375:first?-.156:-.294
      const wristY=mix(.082,y-.014+.064*reach,leave)
      const wristZ=mix(brace,.039+reach*(first?.45:.33),leave)
      guide(arm.end,side,wristY,wristZ)
      guide(arm.tip,side+u*.018,wristY-mix(.035,.128,leave),wristZ+mix(.115,.048,leave))
      if(f.contacts.nearby)fit(f,arm,.082)
      pole.set(z*u*.78-x,-.54,-x*u*.78-z)
      bend(arm)
      const hand=phase(t,0,prone?.245:.285)
      for(const j of [arm.hinge,arm.end,arm.tip])j.goal.lerp(positions.get(j)!,1-hand)
    }
    for(const j of [f.pelvis,f.chest,f.skull])j.goal.lerp(positions.get(j)!,1-push)
    return .31*phase(t,0,.165)+.21*stand
  }
}
