import { isPedestrian, type Footprint } from './contact.ts'
import { advancePedestrian } from './pedestrian.ts'
import type { Point } from './math.ts'

// Advance the recipients of an impact between the player's own collision
// tests. A lead car can clear the bumper or hit the next car in the queue
// in the same render frame, even when the browser only manages 12 fps.
export class StreetImpacts{
  private nearby:Footprint[]=[]
  private elapsed=0
  private users:Footprint[]
  constructor(users:Footprint[]){this.users=users}

  private collect(body:Footprint,player?:Footprint,parked?:Footprint){
    const near=this.nearby
    near.length=0
    if(player)near.push(player)
    if(parked)near.push(parked)
    for(const v of this.users)if(v!==body&&!(isPedestrian(v)&&v.separating===body)){
      const range=(v.long+body.long)*.5+3.8
      if(Math.abs(body.center.x-v.center.x)<range&&Math.abs(body.center.z-v.center.z)<range)near.push(v)
    }
    return near
  }

  step(dt:number,wet:number,player:Footprint,parked?:Footprint){
    this.elapsed+=dt
    for(const body of this.users){
      const motion=body.motion,m=motion?.motor
      if(!motion||!m?.detached)continue
      if(!m.speed&&!m.yawRate&&!m.rollover.active&&m.sinceHit>1.4){
        m.sinceHit+=dt
        continue
      }
      m.advance(body,dt,0,0,true,wet,this.collect(body,player,parked))
      motion.dents=m.dents
      motion.speed=m.velocity
    }
    for(const w of this.users)if(isPedestrian(w)&&w.reaction){
      advancePedestrian(w,dt,wet,this.collect(w,undefined,parked),player)
    }
  }

  // The player may have stopped moving, dismounted or opened a panel.
  // Spend only the part of the frame not already advanced during driving.
  finish(dt:number,wet:number,p:Point,player?:Footprint,riding=false,exposed?:Footprint){
    const remaining=dt-this.elapsed
    if(remaining>.000001){
      const size=riding?1.82:.82
      const hero=exposed??(player?.center===p?player:{center:p,heading:0,width:size,long:size})
      const n=Math.ceil(remaining*120)
      for(let i=0;i<n;i++)this.step(remaining/n,wet,hero,hero===player?undefined:player)
    }
    this.elapsed=0
  }
}
