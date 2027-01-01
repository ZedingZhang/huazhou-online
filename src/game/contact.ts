import type { Motorist } from './driving.ts'
import type { Rider } from './riding.ts'
import type { Dents } from './damage.ts'
import type { CapturePose } from './ragdoll.ts'
import type { Reaction } from './pedestrian.ts'
import { apart, clamp, type Point } from './math.ts'

// A vehicle carries its oriented footprint, separate from render visibility.
// It stays solid when the follow camera has to hide its bodywork.
export type TrafficMotion={
  mass:number,speed:number,stopLight:number,
  bump?:{age:number,pitch:number,roll:number}
  dents?:Dents
  motor?:Motorist
  rider?:Rider
  parked?:boolean
  forkSupport?:number
}
export type Footprint={center:Point,heading:number,width:number,long:number,height?:number,motion?:TrafficMotion}

// Unit normal pointing out of the obstacle and signed yaw lever in metres.
// People and wheeled traffic have finite mass. Scenery and trains stay fixed.
export type Contact={nx:number,nz:number,arm:number,span?:number,runout?:number,height?:number,other?:Footprint,otherArm?:number}

// Project the contacting bumper or corner onto the tangent (-nz,nx).
// Flush bumpers share the load at the centre. While rotating, use
// the leading corner so its actual normal velocity is brought to rest.
function support(body:Footprint,nx:number,nz:number){
  const s=Math.sin(body.heading),c=Math.cos(body.heading)
  const x=nx*c-nz*s,z=nx*s+nz*c
  const u=Math.abs(x)<1e-8?0:Math.sign(x),v=Math.abs(z)<1e-8?0:Math.sign(z)
  const mid=(body.width*u*z-body.long*v*x)*.5
  const span=(body.width*(1-Math.abs(u))*Math.abs(z)+body.long*(1-Math.abs(v))*Math.abs(x))*.5
  const inward=Math.abs(z)>Math.abs(x)?-u*v:u*v
  return {mid,span,inward}
}
export function surface(hit:Contact,body:Footprint,nx:number,nz:number,lo=-Infinity,hi=Infinity){
  const {mid,span,inward}=support(body,nx,nz)
  hit.nx=nx;hit.nz=nz
  const start=clamp(lo,mid-span,mid+span),end=clamp(hi,mid-span,mid+span)
  hit.arm=(start+end)*.5
  hit.span=Math.abs(end-start)*.5
  // Length of the obstacle face towards the other corner. A wide wall
  // can engage a whole crumple zone even a few degrees off square.
  hit.runout=span?0:Math.max(0,inward>0?hi-hit.arm:hit.arm-lo)
  hit.height=hit.other=hit.otherArm=undefined
}

export function overlap(p:Point,r:number,car:Footprint,resolve=false){
  if(apart(p,car.center))return false
  const x=p.x-car.center.x,z=p.z-car.center.z
  if(isPedestrian(car)){
    const limit=r+car.width*.5,dd=x*x+z*z
    if(dd>=limit*limit)return false
    if(resolve){
      if(dd<1e-14)p.x+=limit
      else{
        const k=(limit+.00001)/Math.sqrt(dd)-1
        p.x+=x*k;p.z+=z*k
      }
    }
    return true
  }
  const w=car.width*.5,l=car.long*.5
  if(Math.abs(x)>w+l+r||Math.abs(z)>w+l+r)return false
  const s=Math.sin(car.heading),c=Math.cos(car.heading)
  const a=x*c-z*s,b=x*s+z*c
  let u=a-clamp(a,-w,w),v=b-clamp(b,-l,l)
  const dd=u*u+v*v
  if(dd>=r*r)return false
  if(!resolve)return true
  if(dd>1e-12){
    const k=(r+.00001)/Math.sqrt(dd)-1
    u*=k;v*=k
  }else if(w-Math.abs(a)<l-Math.abs(b))u=(a<0?-1:1)*(w+r)-a
  else v=(b<0?-1:1)*(l+r)-b
  p.x+=c*u+s*v;p.z+=c*v-s*u
  return true
}

// Separating axes of both vehicles. Negative values are penetration depths.
// Rectangles include the front corners, which sweep out on a tight turn.
export function clearance(a:Footprint,b:Footprint,hit?:Contact){
  if(apart(a.center,b.center))return Infinity
  if(isPedestrian(b))return personGap(a,b,hit)
  const x=b.center.x-a.center.x,z=b.center.z-a.center.z
  const dx=Math.sin(a.heading),dz=Math.cos(a.heading),ux=Math.sin(b.heading),uz=Math.cos(b.heading)
  const c=Math.abs(dx*ux+dz*uz),s=Math.abs(dx*uz-dz*ux)
  const ax=x*dz-z*dx,az=x*dx+z*dz,bx=x*uz-z*ux,bz=x*ux+z*uz
  const left=Math.abs(ax)-(a.width+c*b.width+s*b.long)*.5
  const front=Math.abs(az)-(a.long+c*b.long+s*b.width)*.5
  const side=Math.abs(bx)-(b.width+c*a.width+s*a.long)*.5
  const end=Math.abs(bz)-(b.long+c*a.long+s*a.width)*.5
  const gap=Math.max(left,front,side,end)
  if(hit&&gap<0){
    let nx:number,nz:number
    if(gap===left){nx=dz;nz=-dx}
    else if(gap===front){nx=dx;nz=dz}
    else if(gap===side){nx=uz;nz=-ux}
    else{nx=ux;nz=uz}
    if(x*nx+z*nz>0){nx=-nx;nz=-nz}
    const {mid,span}=support(b,nx,nz)
    const offset=z*nx-x*nz-mid
    surface(hit,a,nx,nz,offset-span,offset+span)
    hit.other=b
    hit.otherArm=z*nx-x*nz-hit.arm
  }
  return gap
}

export type Pedestrian=Footprint&{vx:number,vz:number,reaction?:Reaction,capture?:CapturePose,separating?:Footprint}
export function isPedestrian(v:Footprint):v is Pedestrian{return 'vx' in v&&'vz' in v}

// A walking person's shoulders turn independently of their direction of
// travel. A round contact also lets them slide off a bumper corner without
// a change of pose abruptly flipping the collision normal.
function personGap(car:Footprint,w:Pedestrian,hit?:Contact,p=w.center,r=w.width*.5){
  const x=p.x-car.center.x,z=p.z-car.center.z
  const s=Math.sin(car.heading),c=Math.cos(car.heading)
  const a=x*c-z*s,b=x*s+z*c
  const u=Math.abs(a)-car.width*.5,v=Math.abs(b)-car.long*.5
  const d=Math.hypot(Math.max(0,u),Math.max(0,v))
  const gap=d+Math.min(0,Math.max(u,v))-r
  if(hit&&gap<0){
    const left=(a<0?1:-1)*(d?Math.max(0,u)/d:u>v?1:0)
    const front=(b<0?1:-1)*(d?Math.max(0,v)/d:u>v?0:1)
    hit.nx=left*c+front*s;hit.nz=front*c-left*s
    hit.arm=b*left-a*front
    hit.span=hit.runout=0
    hit.height=hit.otherArm=undefined
    hit.other=w
  }
  return gap
}

// Project a pedestrian into the lane at the time the front bumper will
// arrive. Someone walking along the pavement should not hold up traffic.
export function crossingLimit(car:Footprint,speed:number,actor:Pedestrian,wet:number){
  const x=actor.center.x-car.center.x,z=actor.center.z-car.center.z
  if(x*x+z*z>24*24||apart(actor.center,car.center))return Infinity
  const dx=Math.sin(car.heading),dz=Math.cos(car.heading)
  const depth=x*dx+z*dz
  if(depth<=0)return Infinity
  const across=x*dz-z*dx,side=actor.vx*dz-actor.vz*dx,along=actor.vx*dx+actor.vz*dz
  let halfWidth=actor.width*.5,halfLength=actor.long*.5
  const fall=actor.reaction?.ragdoll
  if(fall)for(const j of fall.joints){
    const u=j.p.x-actor.center.x,v=j.p.z-actor.center.z
    halfWidth=Math.max(halfWidth,Math.abs(u*dz-v*dx)+j.radius)
    halfLength=Math.max(halfLength,j.radius-u*dx-v*dz)
  }
  const gap=depth-car.long*.5-halfLength
  const horizon=clamp(gap/Math.max(2.3,speed-along),0,1.28)
  const margin=car.width*.5+halfWidth+.191
  if(Math.abs(across)>margin&&Math.abs(across+side*horizon)>margin&&across*(across+side*horizon)>0)return Infinity
  const wait=Math.max(0,gap-.941-.593*wet)
  return Math.max(0,Math.min(wait*1.218,Math.sqrt(2*wait*(5.94-1.44*wet)))+.61*along)
}

// Minimise corner penetration during turns as well as forward movement.
// A bus can sweep into a bystander even while its centre moves away.
export function crowds(p:Point,r:number,before:Footprint,after:Footprint){
  if(!overlap(p,r,after))return false
  if(!overlap(p,r,before))return true
  const depth=(car:Footprint)=>{
    const dx=p.x-car.center.x,dz=p.z-car.center.z
    const co=Math.cos(car.heading),si=Math.sin(car.heading)
    const x=Math.abs(co*dx-si*dz)-car.width*.5,z=Math.abs(si*dx+co*dz)-car.long*.5
    return Math.hypot(Math.max(x,0),Math.max(z,0))+Math.min(0,Math.max(x,z))
  }
  return depth(after)<depth(before)-1e-7
}

// Test the limbs before committing vehicle motion. A shoulder trapped
// against a wall cannot make room by moving the hip. Keep the contact
// lever of the limb that was actually hit and always allow retreat.
export function crowdsLimbs(actor:Footprint,before:Footprint,after:Footprint,hit?:Contact){
  if(!isPedestrian(actor))return false
  const fall=actor.reaction?.ragdoll
  if(!fall||apart(actor.center,after.center))return false
  const reach=after.long*.5+after.width*.5+1.9
  if(Math.abs(actor.center.x-after.center.x)>reach||Math.abs(actor.center.z-after.center.z)>reach)return false
  // Reserve the space needed for the trunk to turn through a crouch.
  // An impact at the hip otherwise lets both bumpers close to 53 cm.
  if(crowds(actor.center,.342,before,after)){
    if(hit)personGap(after,actor,hit,actor.center,.342)
    return true
  }
  const height=after.height??(after.long>5.3?3.42:after.long>2.1?1.55:1.2)
  for(const j of fall.joints){
    if(j.p.y-j.floor>height)continue
    const r=j.radius+.027
    const gap=personGap(after,actor,undefined,j.p,r)
    if(gap>=0||gap>=personGap(before,actor,undefined,j.p,r)-1e-7)continue
    if(hit)personGap(after,actor,hit,j.p,r)
    return true
  }
  return false
}

// Compare the times at which the guided walker and the moving body
// would occupy the crossing. Work in the vehicle's frame, so a long bus
// blocks the path until its tail clears. Do not stop in an occupied lane
// or wait for stationary traffic that the route can walk around.
export function waitToCross(p:Point,dx:number,dz:number,pace:number,remaining:number,cars:readonly Footprint[]){
  for(const car of cars){
    const v=car.motion?.speed??0
    if(v<.65||car.motion?.parked||apart(p,car.center))continue
    const x=p.x-car.center.x,z=p.z-car.center.z
    if(x*x+z*z>38*38)continue
    const s=Math.sin(car.heading),c=Math.cos(car.heading)
    const side=x*c-z*s,cross=(dx*c-dz*s)*pace
    if(side*cross>=0||Math.abs(cross)<.44)continue
    const width=car.width*.5+.72
    const enter=(Math.abs(side)-width)/Math.abs(cross)
    if(enter<0||enter>1.1||enter*pace>remaining)continue
    const leave=Math.min(1.68,remaining/pace,(Math.abs(side)+width)/Math.abs(cross))
    const along=x*s+z*c,relative=(dx*s+dz*c)*pace-v
    const a=along+relative*enter,b=along+relative*leave,half=car.long*.5+.76
    if(Math.min(a,b)<half&&Math.max(a,b)>-half)return true
  }
  return false
}

// A short local detour around a stopped vehicle. Keep the original street
// route so the next waypoint takes over again once the side clears.
export function sidestep(p:Point,dx:number,dz:number,r:number,car:Footprint){
  const x=p.x-car.center.x,z=p.z-car.center.z
  if(x*x+z*z>(car.long*.5+4)**2||apart(p,car.center))return
  if(Math.abs(dx)+Math.abs(dz)<.001)return
  const s=Math.sin(car.heading),c=Math.cos(car.heading)
  const a=x*c-z*s,b=x*s+z*c,da=dx*c-dz*s,db=dx*s+dz*c
  const w=car.width*.5+r+.13,l=car.long*.5+r+.13
  // Pick the face that the route points into, then continue parallel to
  // its edge until the far corner has passed. Re-aiming at the near corner
  // on every step would make guidance oscillate on either side of it.
  let u:number,v:number
  if(Math.abs(da)>=Math.abs(db)){
    if(a*da>=0||Math.abs(a)>w+2.25||Math.abs(b)>l+.12)return
    const gap=Math.max(0,Math.abs(a)-w)
    if(Math.abs(b+db*gap/Math.abs(da))>l+.12)return
    u=Math.sign(da)*Math.max(.09,gap)
    v=(b+.12*db<0?-l:l)-b
  }else{
    if(b*db>=0||Math.abs(b)>l+2.7||Math.abs(a)>w+.12)return
    const gap=Math.max(0,Math.abs(b)-l)
    if(Math.abs(a+da*gap/Math.abs(db))>w+.12)return
    u=(a+.12*da<0?-w:w)-a
    v=Math.sign(db)*Math.max(.09,gap)
  }
  const d=Math.hypot(u,v)
  return {x:(c*u+s*v)/d,z:(c*v-s*u)/d}
}
