import { clamp } from './math.ts'

// One permanent displacement in model metres. The half-span describes
// a flat contact patch (a wall across the bumper vs a single bollard).
export type Dent={x:number,y:number,z:number,dx:number,dy:number,dz:number,span:number}
export type Dents=readonly Dent[]
const maxDents=10
const size=(d:Dent)=>Math.hypot(d.dx,d.dy,d.dz)

export function readDents(raw:unknown):Dents|undefined{
  if(!Array.isArray(raw)||!raw.length)return
  const result:Dent[]=[]
  for(const entry of raw.slice(0,maxDents)){
    if(!entry)continue
    const {x,y,z,dx,dy,dz,span}=entry
    if(![x,y,z,dx,dy,dz,span].every(Number.isFinite)||Math.abs(x)>1||y<0||y>1.5||
      Math.abs(z)>2.5||span<0||span>2.5||Math.hypot(dx,dy,dz)>.8)continue
    result.push({x,y,z,dx,dy,dz,span})
  }
  if(result.length)return result
}

// Replace the list only on actual damage. Repeated hits at the same spot
// compact the existing fold instead of stacking more geometry every tick.
export function addDent(old:Dents|undefined,d:Dent):Dents|undefined{
  const depth=size(d)
  if(depth<.009)return old
  const next=old?.slice()??[]
  let weakest=0
  for(let i=0;i<next.length;i++){
    const b=next[i],prev=size(b)
    if(Math.hypot(d.x-b.x,d.y-b.y,d.z-b.z)<.52&&
      d.dx*b.dx+d.dy*b.dy+d.dz*b.dz>depth*prev*.76){
      const major=depth>prev?d:b,base=Math.max(depth,prev)
      const k=Math.min(.76,Math.hypot(depth,prev))/base
      if(k<1.006&&major===b)return old
      next[i]={...major,dx:major.dx*k,dy:major.dy*k,dz:major.dz*k,span:Math.max(d.span,b.span)}
      return next
    }
    if(prev<size(next[weakest]))weakest=i
  }
  if(next.length<maxDents)next.push(d)
  else if(depth>size(next[weakest]))next[weakest]=d
  else return old
  return next
}

// Project the signed yaw lever back from the supporting plane. A door has
// much less crush travel than the bonnet. Spring travel and flexible trim
// absorb parking taps before they can leave a permanent crease.
export function crush(old:Dents|undefined,width:number,long:number,nx:number,nz:number,
  arm:number,span:number,deltaV:number,height=.57,runout=0){
  if(deltaV<1.7)return old
  const h=(Math.abs(nx)*width+Math.abs(nz)*long)*.5
  let x=clamp(-nx*h-nz*arm,-width*.5,width*.5)
  let z=clamp(-nz*h+nx*arm,-long*.5,long*.5)
  const energy=clamp((deltaV-1.45)/27)
  if(runout>0&&!span){
    // How far across the bumper can this displacement reach before
    // running off the post or meeting the far corner of the vehicle?
    const front=Math.abs(nz)>Math.abs(nx)
    const slope=front?Math.abs(nx):Math.abs(nz)
    const reach=energy*(front?.66:.25)/Math.max(.0001,slope)
    span=.5*Math.min(front?width:long,runout,reach)*clamp(1-slope/.48)
    if(front)x-=Math.sign(x)*span
    else z-=Math.sign(z)*span
  }
  const severity=energy*(1-.14*clamp(span))
  return addDent(old,{x,y:Math.min(height,.62),z,dx:nx*.32*severity,
    dy:0,dz:nz*.755*severity,span})
}
