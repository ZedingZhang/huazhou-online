import { AreaIndex, blockedWater, bounds, buildings, extent, inside, rectangle, type Line } from '../geo/city.ts'
import type { Footprint } from './contact.ts'
import { hill } from './sites.ts'
import { clamp, type Point } from './math.ts'

export type Obstacle=ReturnType<typeof extent>&{
  p:Line, h:number, kind:'wall'|'plant'|'prop'|'water'|'ceiling',base:number
}
export const obstacles:Obstacle[]=[]
const index=new AreaIndex<Obstacle>(18)
export function polygon(p:Line,h:number,kind:Obstacle['kind']='wall',base=0){
  register({p,h,kind,base,...extent(p)})
}
function register(o:Obstacle){
  obstacles.push(o)
  index.add(o,o.x1-1.85,o.z1-1.85,o.x2+1.85,o.z2+1.85)
}
export const wall=(x:number,z:number,w:number,d:number,h:number,kind:Obstacle['kind']='wall',angle=0)=>
  polygon(rectangle({x,z},w,d,angle),h,kind)
export const prop=(x:number,z:number,w:number,d:number,h=1,angle=0)=>wall(x,z,w,d,h,'prop',angle)
export const overhang=(x:number,z:number,w:number,d:number,low:number,high:number,angle=0)=>
  polygon(rectangle({x,z},w,d,angle),high,'ceiling',low)
export function resetTown(){
  obstacles.length=0;index.clear()
  for(const p of blockedWater)polygon(p,1,'water')
  for(const {p,height,x,z,x1,z1,x2,z2} of buildings)
    register({p,h:height,kind:'wall',base:0,x,z,x1,z1,x2,z2})
}

// Closest edge in the local bin. Signed interior checks handle river bends,
// concave buildings and corners where two rectangular collision boxes fail.
let edgeX=0,edgeZ=0
function closest(p:Point,o:Obstacle,r:number){
  if(p.x<o.x1-r||p.x>o.x2+r||p.z<o.z1-r||p.z>o.z2+r)return Infinity
  const x=p.x,z=p.z,a=o.p
  let best=Infinity
  for(let i=0,j=a.length-2;i<a.length;j=i,i+=2){
    const dx=a[j]-a[i],dz=a[j+1]-a[i+1]
    if(!dx&&!dz)continue
    const k=clamp(((x-a[i])*dx+(z-a[i+1])*dz)/(dx*dx+dz*dz))
    const rx=x-a[i]-k*dx,rz=z-a[i+1]-k*dz
    const d=rx*rx+rz*rz
    if(d<best){edgeX=rx;edgeZ=rz;best=d}
  }
  const d=Math.sqrt(best)
  return inside(x,z,a)?-d:d
}
// Share the collision bins with rain cover and the moving light texture.
// Long obstacles span multiple bins and must only be painted once.
export function obstaclesNear(p:Point,r:number){
  return new Set(index.within(p.x,p.z,r))
}
export function sheltered(p:Point,y=1.68){
  for(const o of index.at(p.x,p.z)){
    if((o.kind==='wall'||o.kind==='ceiling')&&o.h>y&&inside(p.x,p.z,o.p))return true
  }
  return false
}
export function isClear(p:Point,r=.38) {
  if(p.x<bounds.west+r||p.x>bounds.east-r||p.z<bounds.north+r||p.z>bounds.south-r)return false
  for(const o of index.at(p.x,p.z))if(!o.base&&closest(p,o,r)<r)return false
  return true
}
export function constrain(p:Point,r=.34) {
  for(let i=0;i<3;i++){
    p.x=clamp(p.x,bounds.west+r,bounds.east-r)
    p.z=clamp(p.z,bounds.north+r,bounds.south-r)
    let moved=false
    for(const o of index.at(p.x,p.z)){
      if(o.base)continue
      let d=closest(p,o,r)
      if(d>=r)continue
      if(Math.abs(d)<1e-7) {
        p.x+=.00012;p.z+=.00008
        d=closest(p,o,r)
        if(Math.abs(d)<1e-9)continue
      }
      const v=(r+.0001)/d-1
      p.x+=edgeX*v;p.z+=edgeZ*v
      moved=true
    }
    if(!moved)break
  }
}
// A moving car needs the entire oriented rectangle clear, even at oblique
// angles. Check the hull against each polygon edge in the vehicle frame.
// This also handles a thin fence crossing the body with both ends outside it.
export function roomFor({center,heading,width,long}:Footprint){
  const {x,z}=center,dx=Math.sin(heading),dz=Math.cos(heading),w=width*.5,h=long*.5
  const rx=Math.abs(dx)*h+Math.abs(dz)*w,rz=Math.abs(dz)*h+Math.abs(dx)*w
  if(x-rx<bounds.west||x+rx>bounds.east||z-rz<bounds.north||z+rz>bounds.south)return false
  // A half-car fits within the 1.85 m margin of the obstacle bins.
  const front=index.at(x+dx*h*.5,z+dz*h*.5),back=index.at(x-dx*h*.5,z-dz*h*.5)
  for(let pass=0;pass<(front===back?1:2);pass++)for(const o of pass?back:front){
    if(o.base>=1.55||x+rx<o.x1||x-rx>o.x2||z+rz<o.z1||z-rz>o.z2)continue
    const p=o.p
    if(inside(x,z,p))return false
    const u=p[p.length-2]-x,v=p[p.length-1]-z
    let a=u*dz-v*dx,b=u*dx+v*dz
    for(let i=0;i<p.length;i+=2){
      const q=p[i]-x,r=p[i+1]-z,c=q*dz-r*dx,d=q*dx+r*dz
      // A segment and a rectangle are disjoint on at least one of the
      // two body axes or on the normal of the segment.
      if(Math.min(a,c)<=w&&Math.max(a,c)>=-w&&Math.min(b,d)<=h&&Math.max(b,d)>=-h&&
        Math.abs(a*d-b*c)<=w*Math.abs(d-b)+h*Math.abs(c-a))return false
      a=c;b=d
    }
  }
  return true
}
const probe={x:0,z:0}
export function cameraClearance(p:Point,y:number,dx:number,dy:number,dz:number){
  const n=Math.ceil(Math.hypot(dx,dy,dz)/.14)
  let bin=index.at(p.x,p.z),bx=p.x,bz=p.z
  for(let j=1;j<=n;j++){
    const t=j/n,cy=y+t*dy
    probe.x=p.x+dx*t;probe.z=p.z+dz*t
    if(probe.x< -489&&probe.z>28&&probe.z<216&&cy<hill(probe.x,probe.z)+.32)return (j-1)/n
    if(Math.abs(bx-probe.x)>1.4||Math.abs(bz-probe.z)>1.4){
      bin=index.at(probe.x,probe.z);bx=probe.x;bz=probe.z
    }
    for(const o of bin){
      if(o.kind==='water'||cy>o.h+.16||cy<o.base-.16)continue
      if(closest(probe,o,.19)<.19)return (j-1)/n
    }
  }
  return 1
}
