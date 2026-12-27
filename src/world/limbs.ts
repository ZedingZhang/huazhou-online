import * as T from 'three'
import { clamp, damp } from '../game/math.ts'
import { groundHeight } from '../game/town.ts'
import { stairRun, stairStart, treadAt } from '../game/sites.ts'

const aim=new T.Vector3(),origin=new T.Vector3(),current=new T.Vector3(),tip=new T.Vector3()
const dest=new T.Vector3(),bend=new T.Vector3(),joint=new T.Vector3()
const pivot=new T.Vector3(),axis=new T.Vector3(),desired=new T.Vector3()
const rotation=new T.Quaternion(),parentQ=new T.Quaternion(),worldQ=new T.Quaternion()
export function orient(bone:T.Object3D,child:T.Object3D,towards:T.Vector3){
  bone.getWorldPosition(pivot)
  child.getWorldPosition(axis).sub(pivot).normalize()
  desired.subVectors(towards,pivot).normalize()
  rotation.setFromUnitVectors(axis,desired).multiply(bone.getWorldQuaternion(worldQ))
  bone.quaternion.copy(bone.parent!.getWorldQuaternion(parentQ).invert().multiply(rotation))
}

// Two-link IK in world space. Clamp reach, keep the bend on the side of
// the pole and return the wrist/ankle to a reachable point on the ray.
export function solveLimb(upper:T.Object3D,lower:T.Object3D,end:T.Object3D,target:T.Vector3,pole:T.Vector3){
  upper.getWorldPosition(origin);lower.getWorldPosition(current);end.getWorldPosition(tip)
  const l1=current.distanceTo(origin),l2=tip.distanceTo(current)
  aim.subVectors(target,origin)
  const d=clamp(aim.length(),Math.abs(l1-l2)+.002,l1+l2-.0005)
  if(aim.lengthSq()<1e-12)aim.subVectors(tip,origin)
  aim.normalize()
  const forward=(l1*l1-l2*l2+d*d)/(2*d)
  bend.copy(pole).addScaledVector(aim,-aim.dot(pole))
  if(bend.lengthSq()<1e-9){
    if(Math.abs(aim.x)<.8)bend.set(1,0,0)
    else bend.set(0,0,1)
    bend.addScaledVector(aim,-aim.dot(bend))
  }
  joint.copy(origin).addScaledVector(aim,forward).addScaledVector(bend.normalize(),Math.sqrt(Math.max(0,l1*l1-forward*forward)))
  dest.copy(origin).addScaledVector(aim,d)
  orient(upper,lower,joint)
  orient(lower,end,dest)
}

function surface(p:T.Vector3,moving:number){
  const top=treadAt(p)
  if(top===undefined)return groundHeight(p)
  return moving>0?T.MathUtils.lerp(top,treadAt(p,true)!,moving):top
}
const heel=new T.Vector3(),front=new T.Vector3(),pole=new T.Vector3()
class Leg{
  thigh:T.Object3D
  shin:T.Object3D
  ankle:T.Object3D
  toe:T.Object3D
  side:number
  position=new T.Vector3()
  orientation=new T.Quaternion()
  constructor(bones:Record<string,T.Object3D>,side:number){
    const key=side===1?'Left':'Right'
    this.side=side
    this.thigh=bones[key+'UpLeg'];this.shin=bones[key+'Leg']
    this.ankle=bones[key+'Foot'];this.toe=bones[key+'ToeBase']
  }
  sample(base:number,moving:number){
    const p=this.ankle.getWorldPosition(this.position)
    this.ankle.getWorldQuaternion(this.orientation)
    this.toe.getWorldPosition(front)
    heel.copy(p).lerp(front,-.313)
    if(moving<1&&treadAt(p)!==undefined){
      // When stopping on an edge, settle both ends of the shoe on the
      // nearest step instead of freezing the mid-stride anticipation lift.
      const x=(front.x+heel.x)*.5
      const centre=stairStart-(Math.floor((stairStart-x)/stairRun)+.5)*stairRun
      const off=clamp(x-centre,-.116,.116)+centre-x
      const shift=off*(1-moving)
      p.x+=shift;heel.x+=shift;front.x+=shift
    }
    const a=surface(heel,moving),b=surface(front,moving)
    // Preserve the authored swing height of the boot over a stair edge.
    const gain=Math.max(a+.141-p.y,b+.034-front.y,(a+b)*.5-base)
    return clamp(gain,-.21,.29)
  }
  place(root:T.Object3D,offset:number){
    pole.set(.107*this.side,.02,1).transformDirection(root.matrixWorld)
    this.position.y+=offset
    solveLimb(this.thigh,this.shin,this.ankle,this.position,pole)
    this.ankle.quaternion.copy(this.shin.getWorldQuaternion(parentQ).invert().multiply(this.orientation))
  }
}

export class Footing{
  private left:Leg
  private right:Leg
  private pelvis=0
  constructor(bones:Record<string,T.Object3D>){
    this.left=new Leg(bones,1);this.right=new Leg(bones,-1)
  }
  update(root:T.Object3D,body:T.Object3D,dt:number,moving:number){
    const floor=root.position.y-.008
    const l=this.left.sample(floor,moving),r=this.right.sample(floor,moving)
    const low=Math.min(l,r)
    // Lower the pelvis for the trailing leg without bobbing the camera.
    const target=clamp(low-.068*Math.abs(l-r),-.206,.148)
    this.pelvis=dt>.15?target:damp(this.pelvis,target,28,dt)
    body.position.y+=Math.min(low+.024,this.pelvis)
    this.left.place(root,l);this.right.place(root,r)
  }
}
