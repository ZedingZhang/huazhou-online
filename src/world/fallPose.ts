import { Matrix4, Object3D, Quaternion, Vector3 } from 'three'
import type { Point } from '../game/math.ts'
import type { FallFit, FallPose, Ragdoll, SidePose } from '../game/ragdoll.ts'
import { groundHeight } from '../game/town.ts'
import { orient, solveLimb } from './limbs.ts'
import { skinContacts } from './skinContacts.ts'

type Bones=Record<string,Object3D>
const a=new Vector3(),b=new Vector3(),c=new Vector3(),d=new Vector3()
const origin=new Vector3(),across=new Vector3(),up=new Vector3(),front=new Vector3()
const rootInverse=new Quaternion(),identity=new Quaternion()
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

// Sample the animated skeleton once, before a riding or walking pose is
// reset. The last rendered root can be a frame behind the actual impact.
export function captureFall(root:Object3D,rig:Bones,k:number,at:Point,lift:number,id?:string):FallPose{
  root.getWorldPosition(origin)
  const offset=new Vector3(at.x-origin.x,groundHeight(at)+.008+lift-origin.y,at.z-origin.z)
  const side=(name:string):SidePose=>{
    const p=(bone:string)=>rig[name+bone].getWorldPosition(new Vector3()).add(offset)
    const wrist=p('Hand'),elbow=p('ForeArm')
    const palm=wrist.clone().addScaledVector(a.subVectors(wrist,elbow).normalize(),.133*k)
    return {arm:[p('Arm'),elbow,wrist,palm],leg:[p('UpLeg'),p('Leg'),p('Foot'),p('ToeBase')]}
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

// Match the rest skeleton's hip/shoulder frame to the physical torso.
// Keep the actor root upright: it is also the navigation and camera anchor.
export function skinFall(body:Object3D,rig:Bones,fall:Ragdoll){
  const root=body.parent!
  body.position.set(0,0,0);body.quaternion.identity()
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
  body.quaternion.copy(rootInverse).multiply(turn).multiply(q)
  rig.LeftUpLeg.getWorldPosition(a);rig.RightUpLeg.getWorldPosition(b)
  body.position.subVectors(fall.pelvis.p,a.lerp(b,.5)).applyQuaternion(rootInverse)
  // The head may turn independently of the shoulder axis.
  skull(rig,body.scale.y,origin)
  align(rig.Head,origin,a.copy(fall.skull.p),.635)
  limbs(rig,fall)
  const offsets=skinContacts(body,fall.contacts)
  if(offsets.some(o=>o.lengthSq()>1e-8)){
    body.position.add(a.copy(offsets[0]).applyQuaternion(rootInverse))
    limbs(rig,fall,offsets)
    // A fully extended limb cannot reach a target beyond its length.
    // Clear any residual contact by moving the skeleton as a unit.
    const residual=skinContacts(body,fall.contacts,true)[0]
    body.position.add(a.copy(residual).applyQuaternion(rootInverse))
  }
}

const zero=new Vector3()
function limbs(rig:Bones,fall:Ragdoll,offsets?:Vector3[]){
  for(const {arm,leg,sign} of fall.sides){
    const key=sign===1?'Left':'Right',side=sign===1?1:3
    const palm=offsets?.[side]??zero,sole=offsets?.[side+1]??zero
    const elbow=offsets?.[side+4]??zero,knee=offsets?.[side+5]??zero
    const upper=rig[key+'Arm'],fore=rig[key+'ForeArm'],hand=rig[key+'Hand']
    const thigh=rig[key+'UpLeg'],shin=rig[key+'Leg'],foot=rig[key+'Foot']
    solveLimb(upper,fore,hand,b.copy(arm.end.p).add(palm).addScaledVector(elbow,.7),
      a.subVectors(arm.hinge.p,arm.base.p).addScaledVector(elbow,1.65))
    if(!offsets){
      hand.getWorldPosition(a);fore.getWorldPosition(b)
      align(hand,a.lerp(b,-.38),c.copy(arm.tip.p))
    }
    solveLimb(thigh,shin,foot,b.copy(leg.end.p).add(sole).addScaledVector(knee,.7),
      a.subVectors(leg.hinge.p,leg.base.p).addScaledVector(knee,1.65))
    orient(foot,rig[key+'ToeBase'],b.copy(leg.tip.p).add(sole).addScaledVector(knee,.7))
  }
}
