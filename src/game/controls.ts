import { clamp } from './math.ts'

// A circular stick loses forward travel when tilted. Map the arc from
// twelve o'clock to either diagonal to the same throttle at a given radius.
export function stickThrottle(x:number,y:number){
  const edge=Math.max(Math.abs(x),Math.abs(y))
  return edge?y*Math.min(1,Math.hypot(x,y))/edge:0
}

export class Controls {
  keys = new Set<string>()
  touchSprint=false
  private brakeId=-1
  private rearId=-1
  private stickX=0
  private stickY=0
  private x=0
  private y=0
  private viewId=-1
  private stickId=-1
  private stick:HTMLElement
  private knob:HTMLElement
  private originX=0
  private originY=0
  private limit=46
  onCommand:(key:string)=>void=()=>{}
  onLook:(dx:number,dy:number)=>void=()=>{}
  onZoom:(delta:number)=>void=()=>{}
  onInput:()=>void=()=>{}
  onBlur:()=>void=()=>{}
  constructor(canvas:HTMLCanvasElement,stick:HTMLElement) {
    this.stick=stick
    this.knob=stick.firstElementChild as HTMLElement
    window.addEventListener('keydown',e=>{
      if(e.altKey||e.ctrlKey||e.metaKey||e.isComposing||(e.target instanceof HTMLInputElement&&e.code!=='Escape'))return
      if(e.target instanceof HTMLButtonElement&&(e.code==='Enter'||e.code==='Space'))return
      if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault()
      if(e.repeat)return
      this.onInput()
      this.keys.add(e.code)
      this.onCommand(e.code)
    })
    window.addEventListener('keyup',e=>this.keys.delete(e.code))
    window.addEventListener('blur',()=>{this.reset();this.onBlur()})
    window.addEventListener('pointerdown',e=>{
      this.onInput()
      if(e.pointerType==='touch')document.body.classList.add('touch')
    },true)
    canvas.addEventListener('pointerdown',e=>{
      if(this.viewId!==-1)return
      this.viewId=e.pointerId
      canvas.setPointerCapture(e.pointerId)
      this.x=e.clientX;this.y=e.clientY
      canvas.style.cursor='grabbing'
    })
    canvas.addEventListener('pointermove',e=>{
      if(e.pointerId!==this.viewId)return
      const factor=e.pointerType==='touch'?.0061:.0046
      this.onLook((e.clientX-this.x)*factor,(e.clientY-this.y)*factor*.83)
      this.x=e.clientX;this.y=e.clientY
    })
    const brake=document.getElementById('jump-key')!
    brake.addEventListener('pointerdown',e=>{
      this.brakeId=e.pointerId
      brake.setPointerCapture(e.pointerId)
    })
    const rear=document.getElementById('rear-view')!
    rear.addEventListener('pointerdown',e=>{
      e.preventDefault()
      this.rearId=e.pointerId
      rear.setPointerCapture(e.pointerId)
    })
    const drop=(e:PointerEvent)=>{
      if(e.pointerId===this.rearId)this.rearId=-1
      if(e.pointerId===this.brakeId)this.brakeId=-1
      if(e.pointerId===this.viewId){canvas.style.cursor='';this.viewId=-1}
      if(e.pointerId===this.stickId)this.resetStick()
    }
    for(const ev of ['pointerup','pointercancel','lostpointercapture'] as const){
      window.addEventListener(ev,drop)
    }
    canvas.addEventListener('wheel',e=>{
      e.preventDefault()
      this.onZoom(clamp(e.deltaY,-146,146)*.0046)
    },{passive:false})
    canvas.addEventListener('contextmenu',e=>e.preventDefault())
    const move=(e:PointerEvent)=>{
      if(e.pointerId!==this.stickId)return
      const dx=e.clientX-this.originX,dy=e.clientY-this.originY
      const d=Math.max(this.limit,Math.hypot(dx,dy))
      this.stickX=dx/d;this.stickY=-dy/d
      this.knob.style.transform='translate('+this.stickX*this.limit+'px,'+-this.stickY*this.limit+'px)'
    }
    stick.addEventListener('pointerdown',e=>{
      if(this.stickId!==-1)return
      const rect=stick.getBoundingClientRect()
      this.limit=rect.width*.373
      this.originX=rect.left+rect.width*.5;this.originY=rect.top+rect.height*.5
      this.stickId=e.pointerId
      stick.setPointerCapture(e.pointerId)
      move(e)
    })
    stick.addEventListener('pointermove',move)
  }
  get forward(){return this.stickY+Number(this.keys.has('KeyW')||this.keys.has('ArrowUp'))-Number(this.keys.has('KeyS')||this.keys.has('ArrowDown'))}
  get throttle(){return this.forward-this.stickY+stickThrottle(this.stickX,this.stickY)}
  get horizontal(){return this.stickX+Number(this.keys.has('KeyD')||this.keys.has('ArrowRight'))-Number(this.keys.has('KeyA')||this.keys.has('ArrowLeft'))}
  get sprint(){return this.keys.has('ShiftLeft')||this.keys.has('ShiftRight')||this.touchSprint}
  get brake(){return this.brakeId!==-1||this.keys.has('Space')}
  get rearView(){return this.rearId!==-1||this.keys.has('KeyL')}
  get spin(){return Number(this.keys.has('KeyR'))-Number(this.keys.has('KeyQ'))}
  private resetStick(){
    if(this.stickId!==-1&&this.stick.hasPointerCapture(this.stickId))this.stick.releasePointerCapture(this.stickId)
    this.stickId=-1;this.stickX=this.stickY=0
    this.knob.style.transform=''
  }
  reset(){
    this.keys.clear()
    this.brakeId=this.rearId=-1
    this.viewId=-1
    this.resetStick()
  }
}
