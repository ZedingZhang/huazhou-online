import { clamp } from './math.ts'

// The wheel centres and shell are measured in the sedan's model frame.
// Cross section relative to the centre of mass, +X left, +Y up. Each
// contact carries its own restitution (tyres, sills, doors, roof rails).
export const sedan={front:1.475,rear:-1.355,track:1.59,radius:.334,width:1.87,long:4.91,cg:.56}
const halfTrack=sedan.track*.5,halfWidth=sedan.width*.5
const belt=.92,roofX=.623,roofY=1.386
const section=[
  [halfTrack,0,.23],[.908,.018,.18],[halfWidth,.235,.09],[halfWidth,belt,.075],
  [roofX,roofY,.065],[.51,1.445,.05]
].flatMap(([x,y,rebound])=>[-1,1].map(side=>({x:x*side,y:y-sedan.cg,rebound})))
const gravity=9.81,inertia=.465,quarter=Math.PI*.5
// The pillars can bridge the ground between the belt line and roof.
const pillar=quarter+Math.atan2(halfWidth-roofX,roofY-belt)
// ±1 rests on a door, ±3 on the pillars, and 2 on the roof.
export type RestingSide=-1|1|2|-3|3
export function validRest(side:unknown):side is RestingSide{
  return side===1||side===-1||side===2||side===3||side===-3
}
type Velocity={velocity:number,lateral:number,yawRate:number}
type Landing=(speed:number,x:number,y:number)=>void

// A rigid cross section coupled to the horizontal collision solver. The
// centre of mass can lose ground contact. Rotation, flight and which face
// comes to rest are consequences of the impulses, never a timed animation.
export class Rollover{
  angle=0
  omega=0
  y=sedan.cg
  vy=0
  width=sedan.width
  height=1.55
  active=false
  grounded=true
  rest?:RestingSide
  get tipped(){return this.active||this.rest!==undefined}
  reset(rest?:RestingSide){
    this.rest=rest
    this.active=false
    this.grounded=true
    this.angle=rest===3||rest===-3?Math.sign(rest)*pillar:(rest??0)*quarter
    this.omega=this.vy=0
    const bottom=this.project()
    this.y=-bottom
    if(!rest)this.height=1.55
    else this.height+=this.y
  }
  // An obstacle catching the wheels applies a much longer roll lever
  // than a door-height strike. Resolve the supporting tyre at the same
  // instant: I + m*r² about the tyre, and zero initial ground penetration.
  trip(side:number,height:number,grip:number,absorption=2.9){
    if(this.tipped)return
    const lever=.324+.173*clamp((1.65-height)/1.24)
    const spin=Math.max(0,Math.abs(side)-absorption)*lever*(.72+.28*grip)/(inertia+halfTrack**2)
    // Small impulses stay in the compliant suspension.
    if(spin<1.35)return
    this.omega=Math.sign(side)*Math.min(spin,7.3)
    this.vy=Math.abs(this.omega)*halfTrack
    this.active=true
  }
  // A wall or low overhang can stop a rolling body before it reaches
  // the next support. Rebound from that limit, losing angular energy.
  block(angle:number,y:number){
    this.angle=angle
    this.y=y
    this.omega*=-.16
    this.vy=Math.min(0,this.vy)
    this.grounded=y+this.project()<=.0001
    this.height+=y
  }
  private contact=section[0]
  private arm=0
  private project(){
    const c=Math.cos(this.angle),s=Math.sin(this.angle)
    let radius=halfWidth,top=0,bottom=0,contact=section[0],arm=0
    for(const point of section){
      const x=c*point.x-s*point.y,y=s*point.x+c*point.y
      radius=Math.max(radius,Math.abs(x))
      top=Math.max(top,y)
      if(y<bottom){bottom=y;arm=x;contact=point}
    }
    this.width=radius*2
    this.height=top+.04
    this.contact=contact;this.arm=arm
    return bottom
  }
  advance(dt:number,v:Velocity,grip:number,landing:Landing){
    if(!this.active)return
    this.vy-=gravity*dt
    this.y+=this.vy*dt
    this.angle+=this.omega*dt
    const bottom=this.project(),{arm,contact}=this
    this.grounded=this.y+bottom<=.0001
    if(this.grounded){
      this.y=-bottom
      const closing=-this.vy-arm*this.omega
      if(closing>0){
        const bounce=closing>1.2?contact.rebound:0
        const impulse=closing*(1+bounce)/(1+arm*arm/inertia)
        this.vy+=impulse
        this.omega+=arm*impulse/inertia
        // Coulomb friction at the actual contact (including the velocity
        // of the rotating roof). It damps a skid and exchanges spin and
        // sideways momentum without dragging the wheels in mid-air.
        const across=(v.lateral-bottom*this.omega)/(1+bottom*bottom/inertia)
        const speed=Math.hypot(across,v.velocity)
        // Blend into viscous drag near rest: a stationary wall may
        // pin translation, but must not lock the roll axis as well.
        const panel=contact.y+sedan.cg>.12
        const friction=Math.min(1,impulse*grip*(panel?.24:.56)/Math.max(.42,speed))
        v.velocity*=1-friction
        v.lateral-=across*friction
        this.omega+=bottom*across*friction/inertia
        // Bodywork consumes energy as it buckles under the load.
        if(panel)this.omega*=Math.exp(-.13*impulse)
        v.yawRate*=Math.exp(-.26*impulse*grip)
        if(closing>1.45)landing(closing,contact.x,contact.y+sedan.cg)
      }
      // Sleep only on a support face, never at the balance point on an
      // edge. A roof or door can continue to slide after it lands.
      if(Math.abs(this.omega)<.17&&Math.abs(this.vy)<.16){
        const angle=Math.atan2(Math.sin(this.angle),Math.cos(this.angle))
        const q=Math.round(angle/quarter)
        if(Math.abs(angle-q*quarter)<.012)this.reset(Math.abs(q)===2?2:q<0?-1:q>0?1:undefined)
        else if(Math.abs(Math.abs(angle)-pillar)<.012)this.reset(angle<0?-3:3)
      }
    }
    if(this.active)this.height+=this.y
  }
}
