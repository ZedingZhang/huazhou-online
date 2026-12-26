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
