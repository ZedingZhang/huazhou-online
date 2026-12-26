import { clamp, type Point } from './math.ts'

// A vehicle carries its oriented footprint, separate from render visibility.
// It stays solid when the follow camera has to hide its bodywork.
export type Footprint={center:Point,heading:number,width:number,long:number}

export function overlap(p:Point,r:number,car:Footprint,resolve=false){
  const x=p.x-car.center.x,z=p.z-car.center.z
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
export function clearance(a:Footprint,b:Footprint){
  const x=b.center.x-a.center.x,z=b.center.z-a.center.z
  const dx=Math.sin(a.heading),dz=Math.cos(a.heading),ux=Math.sin(b.heading),uz=Math.cos(b.heading)
  const c=Math.abs(dx*ux+dz*uz),s=Math.abs(dx*uz-dz*ux)
  return Math.max(
    Math.abs(x*dz-z*dx)-(a.width+c*b.width+s*b.long)*.5,
    Math.abs(x*dx+z*dz)-(a.long+c*b.long+s*b.width)*.5,
    Math.abs(x*uz-z*ux)-(b.width+c*a.width+s*a.long)*.5,
    Math.abs(x*ux+z*uz)-(b.long+c*a.long+s*a.width)*.5)
}

export type Pedestrian=Footprint&{vx:number,vz:number}

// Project a pedestrian into the lane at the time the front bumper will
// arrive. Someone walking along the pavement should not hold up traffic.
export function crossingLimit(car:Footprint,speed:number,actor:Pedestrian,wet:number){
  const x=actor.center.x-car.center.x,z=actor.center.z-car.center.z
  if(x*x+z*z>24*24)return Infinity
  const dx=Math.sin(car.heading),dz=Math.cos(car.heading)
  const depth=x*dx+z*dz
  if(depth<=0)return Infinity
  const across=x*dz-z*dx,side=actor.vx*dz-actor.vz*dx,along=actor.vx*dx+actor.vz*dz
  const gap=depth-car.long*.5-actor.long*.5
  const horizon=clamp(gap/Math.max(2.3,speed-along),0,1.28)
  const margin=car.width*.5+actor.width*.5+.191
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

// A short local detour around a stopped vehicle. Keep the original street
// route so the next waypoint takes over again once the side clears.
export function sidestep(p:Point,dx:number,dz:number,r:number,car:Footprint){
  const x=p.x-car.center.x,z=p.z-car.center.z
  if(x*x+z*z>(car.long*.5+4)**2)return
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
