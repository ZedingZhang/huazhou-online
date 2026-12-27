import { Matrix4, Object3D, Quaternion, Vector3 } from 'three'
import type { Point } from '../game/math.ts'
import { isPedestrian, overlap, type Footprint } from '../game/contact.ts'
import { FallContacts } from '../game/fallContacts.ts'
import type { FallFit, FallPose, Ragdoll, SidePose } from '../game/ragdoll.ts'
import { groundHeight } from '../game/town.ts'
import { orient, solveLimb } from './limbs.ts'
import { skinContacts } from './skinContacts.ts'

type Bones=Record<string,Object3D>
const a=new Vector3(),b=new Vector3(),c=new Vector3(),d=new Vector3()
const origin=new Vector3(),across=new Vector3(),up=new Vector3(),front=new Vector3()
const rootInverse=new Quaternion(),identity=new Quaternion()
const rest=new Quaternion()
const sides=[['Left',1],['Right',3]] as const
const matrix=new Matrix4(),q=new Quaternion(),parent=new Quaternion(),turn=new Quaternion()

function skull(rig:Bones,k:number,out:Vector3){
  const face=rig.Head.children.find(node=>node.type==='Mesh'&&node.visible)
  if(face)return face.localToWorld(out.set(0,.104,0))
  const head=rig.Head.getWorldPosition(out)
  a.subVectors(head,rig.neck.getWorldPosition(b)).normalize()
  b.subVectors(rig.headfront.getWorldPosition(c),head).normalize()
  return head.addScaledVector(a,.117*k).addScaledVector(b,.061*k)
}

// Dimensions in metres measured on the fitted meshes at unit scale.
const bounds:Record<string,FallFit>={
  'hoodie-teen':{pack:.329},
  'farmer-woman':{hat:.236},
  fisherman:{coat:.2}
}

// Read the neutral stance once, before any walking or riding animations.
export function standingFeet(root:Object3D,rig:Bones,k:number){
  const offset=(bone:Object3D)=>{
    const p=root.worldToLocal(bone.getWorldPosition(a))
    return {x:p.x/k,z:p.z/k}
  }
  return {Left:offset(rig.LeftFoot),Right:offset(rig.RightFoot)}
}

// Sample the animated skeleton once, before a riding or walking pose is
// reset. The last rendered root can be a frame behind the actual impact.
export function captureFall(root:Object3D,rig:Bones,k:number,at:Point,lift:number,id?:string,feet?:ReturnType<typeof standingFeet>):FallPose{
  root.getWorldPosition(origin)
  const offset=new Vector3(at.x-origin.x,groundHeight(at)+.008+lift-origin.y,at.z-origin.z)
  const side=(name:'Left'|'Right'):SidePose=>{
    const p=(bone:string)=>rig[name+bone].getWorldPosition(new Vector3()).add(offset)
    const wrist=p('Hand'),elbow=p('ForeArm')
    const palm=wrist.clone().addScaledVector(a.subVectors(wrist,elbow).normalize(),.133*k)
    return {arm:[p('Arm'),elbow,wrist,palm],leg:[p('UpLeg'),p('Leg'),p('Foot'),p('ToeBase')],stance:feet?.[name]}
  }
  return {scale:k,fit:id?bounds[id]:undefined,left:side('Left'),right:side('Right'),head:skull(rig,k,new Vector3()).add(offset)}
}

function align(bone:Object3D,from:Vector3,to:Vector3,limit?:number){
  const pivot=bone.getWorldPosition(d)
  turn.setFromUnitVectors(from.sub(pivot).normalize(),to.sub(pivot).normalize())
  // The skull centre is above the actual cervical pivot. The same
  // displacement subtends a larger angle there than at the shoulders.
  if(limit){
    const angle=turn.angleTo(identity)
    if(angle>limit)turn.rotateTowards(identity,angle-limit)
  }
  turn.multiply(bone.getWorldQuaternion(q))
  bone.quaternion.copy(bone.parent!.getWorldQuaternion(parent).invert().multiply(turn))
}

const anchors={Left:new Vector3(),Right:new Vector3()}

// Match the rest skeleton's hip/shoulder frame to the physical torso.
// Keep the actor root upright: it is also the navigation and camera anchor.
export function skinFall(body:Object3D,rig:Bones,fall:Ragdoll){
  const root=body.parent!,blend=fall.restBlend
  body.position.set(0,0,0);body.quaternion.identity()
  // Sample the destination before rotating the torso. Sampling after
  // that rotation would sweep both planted feet backwards mid-blend.
  if(blend)for(const [key] of sides)rig[key+'Foot'].getWorldPosition(anchors[key])
  rig.LeftUpLeg.getWorldPosition(a);rig.RightUpLeg.getWorldPosition(b)
  origin.lerpVectors(a,b,.5)
  rig.LeftArm.getWorldPosition(a);rig.RightArm.getWorldPosition(b)
  up.lerpVectors(a,b,.5).sub(origin).normalize()
  front.crossVectors(across.subVectors(a,b),up).normalize()
  across.crossVectors(up,front).normalize()
  q.setFromRotationMatrix(matrix.makeBasis(across,up,front)).invert()
  turn.setFromRotationMatrix(matrix.makeBasis(fall.left,fall.up,fall.front)).multiply(q)
  root.getWorldQuaternion(rootInverse).invert()
  body.getWorldQuaternion(q)
  body.quaternion.copy(rootInverse).multiply(turn).multiply(q).slerp(identity,blend)
  origin.y-=.007
  origin.lerp(fall.pelvis.p,1-blend)
  rig.LeftUpLeg.getWorldPosition(a);rig.RightUpLeg.getWorldPosition(b)
  body.position.subVectors(origin,a.lerp(b,.5)).applyQuaternion(rootInverse)
  // The head may turn independently of the shoulder axis.
  rest.copy(rig.Head.quaternion)
  skull(rig,body.scale.y,origin)
  align(rig.Head,origin,a.copy(fall.skull.p),.635)
  rig.Head.quaternion.slerp(rest,blend)
  limbs(rig,fall,blend)
  fitSkin(body,rig,fall.contacts)
}

// The first walking stride can reach well outside the hip footprint.
// Sample the animated sleeves and boots on the latest vehicle transforms,
// including a parked player car. Skip distant walkers and open streets.
const standing=new FallContacts()
function nearTraffic(p:Point,v:Footprint){
  if(isPedestrian(v))return false
  // Include the next tenth of a second of travel. At low frame rates
  // the last walking stride can already be under an approaching hood.
  const reach=.72+Math.min(1.06,Math.abs(v.motion?.speed??0)*.1)
  return overlap(p,reach,v)
}
export function clearStanding(body:Object3D,rig:Bones,traffic:readonly Footprint[],extra?:Footprint,settling=false){
  const root=body.parent!,p=root.position
  if(!settling&&!(extra&&nearTraffic(p,extra))&&!traffic.some(v=>nearTraffic(p,v)))return
  standing.prepare(p,traffic,extra)
  root.getWorldQuaternion(rootInverse).invert()
  fitSkin(body,rig,standing)
}

function fitSkin(body:Object3D,rig:Bones,contacts:FallContacts){
  let shifted=false
  for(let pass=0;pass<3;pass++){
    const offsets=skinContacts(body,contacts)
    if(!offsets.some(o=>o.lengthSq()>1e-8))return
    body.position.add(a.copy(offsets[0]).applyQuaternion(rootInverse))
    adjustLimbs(rig,offsets)
    // Give a trapped limb one extra bend before moving the whole body.
    if(!pass&&contacts.confined&&offsets.some(o=>o.lengthSq()>.0004))continue
    const residual=skinContacts(body,contacts,true)[0]
    body.position.add(a.copy(residual).applyQuaternion(rootInverse))
    // A large sideways shift may press the opposite hand into a door.
    if(shifted||!contacts.confined||residual.x**2+residual.z**2<=.000144)break
    shifted=true
  }
}

function adjustLimbs(rig:Bones,offsets:Vector3[]){
  for(const [key,i] of sides){
    adjust(rig[key+'Arm'],rig[key+'ForeArm'],rig[key+'Hand'],offsets[0],offsets[i],offsets[i+4])
    adjust(rig[key+'UpLeg'],rig[key+'Leg'],rig[key+'Foot'],offsets[0],offsets[i+1],offsets[i+5])
  }
}

// A shoe or palm can be caught against the opposite side of a gap from
// the torso. Solve from the current skinned position, retaining its world
// orientation, so moving the chest doesn't drive the toes into the bumper.
function adjust(upper:Object3D,lower:Object3D,end:Object3D,root:Vector3,foot:Vector3,knee:Vector3){
  if(root.lengthSq()+foot.lengthSq()+knee.lengthSq()<1e-8)return
  end.getWorldQuaternion(q)
  end.getWorldPosition(b).add(foot).sub(root)
  lower.getWorldPosition(a).sub(upper.getWorldPosition(c)).addScaledVector(knee,2.5)
  solveLimb(upper,lower,end,b,a)
  end.quaternion.copy(lower.getWorldQuaternion(parent).invert().multiply(q))
}

// Blend in world space before solving the elbow or knee. Interpolating
// the two bone rotations independently can swing a planted foot out in
// a wide arc when the knee has folded around a bumper.
function pose(upper:Object3D,lower:Object3D,end:Object3D,l:Ragdoll['sides'][number]['leg'],blend:number,anchor?:Vector3){
  a.subVectors(l.hinge.p,l.base.p)
  b.copy(l.end.p)
  if(blend){
    rest.copy(end.quaternion)
    a.lerp(lower.getWorldPosition(c).sub(upper.getWorldPosition(d)),blend)
    b.lerp(anchor??end.getWorldPosition(c),blend)
  }
  solveLimb(upper,lower,end,b,a)
}
function limbs(rig:Bones,fall:Ragdoll,blend:number){
  for(const {arm,leg,sign} of fall.sides){
    const key=sign===1?'Left':'Right'
    const upper=rig[key+'Arm'],fore=rig[key+'ForeArm'],hand=rig[key+'Hand']
    const thigh=rig[key+'UpLeg'],shin=rig[key+'Leg'],foot=rig[key+'Foot']
    pose(upper,fore,hand,arm,blend)
    hand.getWorldPosition(a);fore.getWorldPosition(b)
    align(hand,a.lerp(b,-.38),c.copy(arm.tip.p))
    if(blend)hand.quaternion.slerp(rest,blend)
    pose(thigh,shin,foot,leg,blend,anchors[key])
    orient(foot,rig[key+'ToeBase'],leg.tip.p)
    if(blend)foot.quaternion.slerp(rest,blend)
  }
}
