import type { WebGLRenderer } from 'three'
import { auditorium, duration, filmFor, hallName, seatName, type Ticket } from '../game/cinema.ts'
import type { Controls } from '../game/controls.ts'
import type { Soundscape } from '../game/sound.ts'
import { clamp } from '../game/math.ts'
import { Auditorium } from '../world/auditorium.ts'

export class Screening{
  private room:Auditorium
  private audio:ReturnType<Soundscape['projection']>
  private root:HTMLElement
  private ticket:Ticket
  private controls:Controls
  private save:()=>void
  private paused=false
  private tour=false
  private focus=false
  private subtitles=true
  private quiet=false
  private intro=0
  private idle=0
  private held=new Map<number,string>()
  private step=-1
  private checkpoint=0
  private duration:number
  readonly speed=0
  constructor(sale:Ticket,controls:Controls,sound:Soundscape,persist:()=>void){
    const movie=filmFor(sale.hall)
    this.ticket=sale
    this.room=new Auditorium(sale)
    this.audio=sound.projection(auditorium(sale.hall).movie)
    this.controls=controls
    this.duration=movie.length
    this.save=persist
    this.root=document.getElementById('projection')!
    this.intro=sale.elapsed||matchMedia('(prefers-reduced-motion: reduce)').matches?1:0
    this.root.innerHTML=`<div class="cinema-top">
        <div><b>${movie.title}</b><span>${hallName(sale.hall,sale.venue)}　${seatName(sale)}</span></div>
        <button data-action="close" aria-label="离场，保留未看完的进度">离场</button>
      </div>
      <div class="cinema-transport">
        <div><output>0:00</output><input type="range" aria-label="放映进度" min="0" max="${movie.length}" step="0.1" value="${sale.elapsed}"><span>${duration(movie.length)}</span></div>
        <nav>
          <button data-show="play" title="空格或 P">暂停</button>
          <button data-show="focus" title="F">只看银幕</button>
          <button data-show="tour">参观影厅</button>
          <button data-show="subtitle">字幕</button>
          ${sound.effectsEnabled?'<button data-show="mute">静音</button>':''}
        </nav>
      </div>
      <div class="room-tour" hidden>
        <div class="walk-pad">${['前','左','后','右'].map((label,i)=>'<button data-walk="'+i+'">'+label+'</button>').join('')}</div>
        <div><p>拖动环顾 · 方向键或 WASD 行走</p><button data-show="sit">回座放映</button></div>
      </div>
      <div class="roll-end" hidden><b>放映结束</b><span>${movie.title} · ${duration(movie.length)}</span><div><button data-show="again">重看</button><button data-action="close">回到大堂</button></div></div>`
    const root=this.root
    let revealOnly=false
    let drag:{id:number,x:number,y:number}|undefined
    root.addEventListener('click',e=>{
      const button=(e.target as HTMLElement).closest<HTMLButtonElement>('[data-show]')
      if(button){button.blur();this.action(button.dataset.show!)}
      else if(e.target===root&&!this.tour&&!revealOnly)this.action('play')
    })
    root.addEventListener('pointerdown',e=>{
      revealOnly=this.root.classList.contains('is-quiet')
      this.showControls()
      if(!this.tour)return
      const key=(e.target as HTMLElement).dataset.walk
      if(key){
        this.held.set(e.pointerId,key)
        ;(e.target as HTMLElement).setPointerCapture(e.pointerId)
      }else if(!drag&&e.target===root){
        drag={id:e.pointerId,x:e.clientX,y:e.clientY}
        root.setPointerCapture(e.pointerId)
      }
    })
    root.addEventListener('pointermove',e=>{
      this.showControls()
      if(!this.tour||drag?.id!==e.pointerId)return
      this.room.look((drag.x-e.clientX)*.006,(drag.y-e.clientY)*.005)
      drag.x=e.clientX;drag.y=e.clientY
    })
    const release=(e:PointerEvent)=>{
      this.held.delete(e.pointerId)
      if(drag?.id===e.pointerId)drag=undefined
    }
    root.onpointerup=root.onpointercancel=root.onlostpointercapture=release
    root.addEventListener('focusin',()=>this.showControls())
    const slider=root.querySelector('input')!
    slider.oninput=()=>{
      sale.elapsed=clamp(slider.valueAsNumber,0,movie.length)
      this.intro=1;this.step=-1
      if(this.ended)this.save()
      this.refresh()
    }
    slider.onchange=()=>{slider.blur();this.save()}
    sale.started=true
    this.save()
    this.refresh()
  }
  private get ended(){return this.ticket.elapsed>=this.duration}
  private showControls(){
    this.idle=0
    this.root.classList.remove('is-quiet')
  }
  private refresh(){
    this.showControls()
    const label=(key:string,text:string)=>{
      const b=this.root.querySelector<HTMLButtonElement>('[data-show="'+key+'"]')
      if(b)b.textContent=text
    }
    label('play',this.paused?'继续':this.intro<1?'直接入座':'暂停')
    label('focus',this.focus?'座位视角':'只看银幕')
    label('subtitle',this.subtitles?'关字幕':'开字幕')
    label('mute',this.quiet?'开声音':'静音')
    this.root.querySelector<HTMLElement>('.cinema-top')!.hidden=this.ended
    this.root.querySelector<HTMLElement>('.room-tour')!.hidden=!this.tour
    this.root.querySelector<HTMLElement>('.cinema-transport')!.hidden=this.tour||this.ended
    this.root.querySelector<HTMLElement>('.roll-end')!.hidden=!this.ended
    this.root.classList.toggle('in-seat',!this.tour)
  }
  private action(key:string){
    if(key==='again'){
      this.ticket.elapsed=0;this.paused=false;this.step=-1;this.save()
    }else if(this.ended)return
    else if(key==='play'&&!this.tour){
      if(this.intro<1){this.intro=1;this.paused=false}
      else this.paused=!this.paused
      if(this.paused)this.save()
    }else if(key==='focus'&&!this.tour){this.focus=!this.focus;this.intro=1}
    else if(key==='subtitle')this.subtitles=!this.subtitles
    else if(key==='mute')this.quiet=!this.quiet
    else if(key==='tour'||key==='sit'){
      this.tour=key==='tour'
      this.focus=false;this.paused=this.tour;this.intro=1
      this.controls.reset();this.held.clear();this.save()
    }
    this.refresh()
  }
  pause(){
    this.held.clear()
    this.paused=true
    this.audio.update(this.ticket.elapsed,false,0)
    this.refresh()
  }
  key(key:string){
    if(key==='Space'||key==='KeyP'||key==='KeyE'||key==='Enter')this.action(this.ended?'again':this.tour?'sit':'play')
    if(key==='KeyF')this.action('focus')
    if(key==='KeyT')this.action(this.tour?'sit':'tour')
  }
  frame(renderer:WebGLRenderer,dt:number){
    const t=this.ticket
    if(this.tour){
      const pressed=(i:string)=>Number([...this.held.values()].includes(i))
      this.room.walk(dt,this.controls.forward+pressed('0')-pressed('2'),this.controls.horizontal+pressed('3')-pressed('1'),this.controls.spin)
    }else if(!this.paused&&!this.ended){
      if(this.intro<1){
        this.intro=clamp(this.intro+dt/3.13)
        if(this.intro===1)this.refresh()
      }else{
        t.elapsed=Math.min(t.elapsed+dt,this.duration)
        this.checkpoint+=dt
        if(this.checkpoint>=4||this.ended){this.save();this.checkpoint=0}
        if(this.ended)this.refresh()
        else if((this.idle+=dt)>3.3)this.root.classList.add('is-quiet')
      }
    }
    if(this.step!==Math.floor(t.elapsed*5)){
      this.step=Math.floor(t.elapsed*5)
      this.root.querySelector('output')!.textContent=duration(t.elapsed)
      const bar=this.root.querySelector('input')!
      if(document.activeElement!==bar)bar.value=String(t.elapsed)
    }
    this.audio.update(t.elapsed,!this.paused&&!this.ended&&!this.quiet&&this.intro===1,this.duration-t.elapsed)
    this.room.render(renderer,dt,this.tour,this.focus,this.intro,this.subtitles)
  }
  dispose(){
    this.room.dispose()
    this.audio.dispose()
  }
}
