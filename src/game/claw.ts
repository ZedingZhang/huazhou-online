import { clamp, distance, mix, type Point } from './math.ts'
import { prizes } from './shopping.ts'

export type Toy=Point&{kind:number}
export const chute={x:-2.14,z:1.52}
export const grabRadius=.426
const stage=['aim','lower','close','lift','carry','release','drop','result'] as const
const duration=[0,1.04,.43,.97,1.16,.37,.61,0]
type Stage=typeof stage[number]
const ease=(t:number)=>t*t*(3-2*t)
export const upperY=3.7,lowerY=1.21
export class ClawRun{
  toys:Toy[]=[]
  head={x:0,z:0}
  y=upperY
  closed=0
  phase:Stage='aim'
  target?:Toy
  held?:Toy
  drop=0
  attempts=0
  private timer=0
  private origin={x:0,z:0}
  private row=0
  private aim?:Point
  private queued=false
  get centering(){return this.queued}
  constructor(){this.fill()}
  private fill(){
    for(let j=-1;j<=1;j++)for(let i=-2;i<=2;i++){
      if(j===1&&i===-2)continue
      const kind=(i+2+(j+1)*5+this.row)%prizes.length
      this.toys.push({x:i*1.08+.076*Math.sin(i+j),z:j*1.38+.078*Math.sin(i-j),kind})
    }
    this.row++
  }
  get aligned(){return this.phase==='aim'&&this.toys.find(q=>distance(this.head,q)<grabRadius)}
  point(p:Point){
    if(this.phase==='aim'&&!this.queued)this.aim={x:clamp(p.x,-2.55,2.55),z:clamp(p.z,-1.79,1.79)}
  }
  grab(){
    if(this.phase!=='aim')return
    // A quick tap on a toy followed by Grab should complete the move first.
    if(this.aim){this.queued=true;return}
    this.queued=false
    this.target=this.aligned||undefined
    this.origin={...this.head}
    this.aim=undefined
    this.attempts++
    this.phase='lower'
  }
  retry(){
    if(this.phase!=='result')return
    if(this.held)this.toys.splice(this.toys.indexOf(this.held),1)
    if(!this.toys.length)this.fill()
    this.target=this.held=undefined
    this.head={x:0,z:0}
    this.y=upperY
    this.drop=this.closed=0
    this.phase='aim'
  }
  // Return a prize only on the frame it reaches the chute.
  step(dt:number,right:number,forward:number):number|undefined{
    if(this.phase==='result')return
    if(this.phase==='aim'){
      const v=Math.hypot(right,forward)
      if(v&&!this.queued){
        this.aim=undefined
        this.head.x=clamp(this.head.x+right*dt*2.14/v,-2.55,2.55)
        this.head.z=clamp(this.head.z-forward*dt*2.14/v,-1.79,1.79)
      }else if(this.aim){
        const t=clamp(4.56*dt/Math.max(.0001,distance(this.head,this.aim)))
        this.head.x=mix(this.head.x,this.aim.x,t)
        this.head.z=mix(this.head.z,this.aim.z,t)
        if(t===1){
          this.aim=undefined
          if(this.queued)this.grab()
        }
      }
      return
    }
    this.timer+=dt
    const i=stage.indexOf(this.phase),f=clamp(this.timer/duration[i]),t=ease(f)
    switch(this.phase){
      case 'lower':this.y=mix(upperY,lowerY,t);break
      case 'close':
        this.closed=t
        if(f===1)this.held=this.target
        break
      case 'lift':
        this.y=mix(lowerY,upperY,t)
        if(!this.held)this.closed=1-t
        break
      case 'carry':
        this.head.x=mix(this.origin.x,chute.x,t)
        this.head.z=mix(this.origin.z,chute.z,t)
        break
      case 'release':this.closed=1-t;break
      case 'drop':this.drop=4.06*f*f;break
    }
    if(f===1){
      this.timer=0
      this.phase=this.phase==='lift'&&!this.held?'result':stage[i+1]
      if(this.phase==='result')return this.held?.kind
    }
  }
}
