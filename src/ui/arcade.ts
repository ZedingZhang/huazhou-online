import type { WebGLRenderer } from 'three'
import { ClawRun } from '../game/claw.ts'
import type { Controls } from '../game/controls.ts'
import { KartRun, laps, timeText, track } from '../game/kart.ts'
import { finishRace, prizes, winPrize } from '../game/shopping.ts'
import type { Progress } from '../game/progress.ts'
import type { Soundscape } from '../game/sound.ts'
import { ClawView } from '../world/clawView.ts'
import { KartView } from '../world/kartView.ts'
import { icon } from './icons.ts'
import './arcade.css'

type Session={type:'kart',run:KartRun,view:KartView}|{type:'claw',run:ClawRun,view:ClawView}
const trackPath=track.map(p=>p.x.toFixed(2)+','+p.z.toFixed(2)).join(' ')
const pad=(name:string,label:string,key:string)=>`<button data-hold="${name}" aria-label="${label}"><b>${label}</b><kbd>${key}</kbd></button>`
function dashboard(kart:boolean){
  return `<div class="play-top"><div class="play-title"><small>化州万达 · 3F</small><b>${kart?'橘城竞速':'橘城玩偶屋'}</b></div>
    <div id="play-stat"></div><div class="play-menu">
      <button data-game="pause">暂停</button><button data-action="close">退出</button>
    </div></div>
    ${kart?`<svg id="kart-map" viewBox="-20 -11 40 22" aria-label="赛道路线">
      <polygon points="${trackPath}" stroke="#b8c5d4" stroke-width="1.62" fill="none"/>
      <path d="M-6.5 4.9v3.2" stroke="#fff" stroke-width=".65"/>
      <circle id="kart-pace" r="1.03" fill="#23e3f1"/><circle id="kart-you" r="1.33" stroke="#fff" stroke-width=".38" fill="#ff9f0a"/>
    </svg><button data-game="assist" aria-pressed="true">辅助转向 · 开</button>`:''}
    <div class="play-status" aria-live="polite"><b id="play-label"></b><span id="play-hint"></span></div>
    <div class="play-controls">${kart?
      `<div>${pad('left','左转','A')}${pad('right','右转','D')}</div><div>${pad('back','减速','S')}${pad('brake','刹车','空格')}${pad('up','油门','W')}</div>`:
      `<div class="play-arrows">${pad('left','左','A')}${pad('right','右','D')}${pad('up','前','W')}${pad('back','后','S')}</div>
        <button data-game="grab">下爪<kbd>空格</kbd></button>`}</div>
    <div id="play-result" hidden></div>`
}

export class Arcade{
  private game:Session
  private s:Progress
  private input:Controls
  private sound:Soundscape
  private persist:()=>void
  private root:HTMLElement
  private pressed=new Map<number,string>()
  private stopped=false
  private done=false
  constructor(mode:'kart'|'claw',s:Progress,input:Controls,sound:Soundscape,persist:()=>void){
    this.s=s;this.input=input;this.sound=sound;this.persist=persist
    this.game=mode==='kart'?{type:mode,run:new KartRun(),view:new KartView()}:{type:mode,run:new ClawRun(),view:new ClawView()}
    this.root=document.getElementById('cabinet')!
    this.root.className=mode
    this.root.innerHTML=dashboard(mode==='kart')
    this.root.addEventListener('click',e=>{
      const b=(e.target as HTMLElement).closest<HTMLButtonElement>('[data-game]')
      if(!b)return
      b.blur()
      this.command(b.dataset.game!)
    })
    this.root.addEventListener('pointerdown',e=>{
      const b=(e.target as HTMLElement).closest('button')
      if(b){
        if(b.dataset.hold){
          e.preventDefault()
          b.setPointerCapture(e.pointerId)
          this.pressed.set(e.pointerId,b.dataset.hold)
          b.classList.add('held')
        }
        return
      }
      if(this.game.type==='claw'&&!this.stopped)this.game.view.point(e.clientX/innerWidth,e.clientY/innerHeight,this.game.run)
    })
    for(const name of ['pointerup','pointercancel','lostpointercapture'] as const)this.root.addEventListener(name,e=>{
      this.pressed.delete(e.pointerId)
      ;(e.target as HTMLElement).closest('button')?.classList.remove('held')
    })
  }
  private get(id:string){return this.root.querySelector<HTMLElement>('#'+id)!}
  private write(id:string,text:string){
    const node=this.get(id)
    if(node.textContent!==text)node.textContent=text
  }
  private reset(){
    this.input.reset()
    this.pressed.clear()
    this.root.querySelectorAll('.held').forEach(b=>b.classList.remove('held'))
  }
  get speed(){return this.game.type==='kart'&&!this.stopped&&!this.done?Math.abs(this.game.run.speed):0}
  pause(){
    if(this.done||this.stopped)return
    this.reset()
    this.stopped=true
    this.modal('已暂停',this.game.type==='kart'?'计时已停止，继续后按住油门。':'夹爪已停在原位。','继续','pause')
  }
  private modal(title:string,body:string,label:string,action:string){
    const node=this.get('play-result')
    node.hidden=false
    this.root.classList.add('game-modal')
    node.innerHTML=`<div role="dialog" aria-label="${title}">
      <small>${this.game.type==='kart'?'橘城竞速':'橘城玩偶屋'}</small>
      <h2>${title}</h2><p>${body}</p>
      <div><button data-action="close">回到商场</button>
      <button data-game="${action}">${label} ${icon('enter',17)}</button></div></div>`
  }
  private resume(){
    this.root.classList.remove('game-modal')
    this.get('play-result').hidden=true
    this.reset()
  }
  private command(key:string){
    const g=this.game
    if(key==='pause'&&!this.done){
      if(this.stopped){this.stopped=false;this.resume()}
      else this.pause()
    }else if(!this.stopped){
      if(this.done&&key==='retry'){
        if(g.type==='claw')g.run.retry()
        else{
          const assist=g.run.assist
          g.run=new KartRun()
          g.run.assist=assist
        }
        this.resume()
        this.done=false
      }else if(!this.done&&key==='assist'&&g.type==='kart'){
        const b=this.root.querySelector('[data-game="assist"]')!
        g.run.assist=!g.run.assist
        b.textContent='辅助转向 · '+(g.run.assist?'开':'关')
        b.setAttribute('aria-pressed',String(g.run.assist))
      }else if(g.type==='claw'&&key==='grab'&&g.run.phase==='aim'){
        g.run.grab()
        this.sound.effect('tap')
      }
    }
  }
  key(key:string){
    if(key==='KeyP')this.command('pause')
    else if(['Enter','KeyE','Space'].includes(key)){
      this.command(this.stopped?'pause':this.done?'retry':'grab')
    }else if(this.done&&key==='KeyR')this.command('retry')
  }
  frame(renderer:WebGLRenderer,dt:number){
    const g=this.game,ratio=innerWidth/innerHeight
    const held=(name:string)=>Number([...this.pressed.values()].includes(name))
    const x=this.input.horizontal+held('right')-held('left'),gas=this.input.forward+held('up')-held('back')
    if(g.type==='kart'){
      const run=g.run
      if(!this.stopped&&!this.done){
        const hits=run.hits,boost=run.boost
        run.step(dt,gas,x,this.input.brake||!!held('brake'))
        if(run.hits!==hits)this.sound.effect('impact',.32)
        if(run.boost>boost)this.sound.effect('bell')
        if(run.finished){
          this.done=true
          this.reset()
          const record=finishRace(this.s,run.time)
          this.persist()
          this.sound.effect('pop')
          this.modal(record?'刷新最佳成绩':'冲线成功',
            `两圈用时 ${timeText(run.time)} · +3 金币<br>个人最佳 ${timeText(this.s.mall.best)} · 碰撞 ${run.hits} 次`,'再跑两圈','retry')
        }
      }
      g.view.update(run,ratio)
      for(const [id,v] of [['kart-pace',run.pace],['kart-you',run.pose]] as const){
        const p=this.get(id)
        p.setAttribute('cx',String(v.x));p.setAttribute('cy',String(v.z))
      }
      this.write('play-stat',`第 ${run.lap} / ${laps} 圈　${run.elapsed.toFixed(2)} s`)
      this.write('play-label',run.started?`${Math.round(Math.abs(run.speed)*3.6)} km/h`:'按住油门起步')
      this.write('play-hint',!run.started?'跑完两圈 · 驶过绿色箭头加速':run.impact?'擦到护栏，转回赛道':run.boost?'加速中！':run.lap===laps?'最后一圈':'青色为陪跑车')
    }else{
      const run=g.run
      if(!this.stopped&&!this.done){
        const before=run.phase,id=run.step(dt,x,gas)
        if(before!=='lift'&&run.phase==='lift')this.sound.effect('tap')
        if(run.phase==='result'){
          this.done=true
          this.reset()
          if(id!==undefined){
            winPrize(this.s,id)
            this.persist()
            this.sound.effect('pop')
            const count=this.s.mall.plush.filter(Boolean).length
            this.modal('抓到「'+prizes[id]+'」','已放进背包 · 收集了 '+count+' / '+prizes.length+' 款玩偶','再抓一次','retry')
          }else this.modal('这次抓空了','等光圈变绿再按下爪，也可以直接点选玩偶。','再试一次','retry')
        }
      }
      g.view.update(run,ratio)
      const aim=run.aligned
      this.write('play-stat','已收集 '+this.s.mall.plush.filter(Boolean).length+' / '+prizes.length)
      const status={aim:run.centering?'移到目标上方':aim?'已瞄准 · '+prizes[aim.kind]:'移动夹爪',lower:'正在下爪',close:'夹紧',lift:'提起夹爪',carry:'运往出奖口',release:'松开夹爪',drop:'领取玩偶',result:''}
      this.write('play-label',status[run.phase])
      this.write('play-hint',run.phase==='aim'&&!run.centering?'点选玩偶或用方向键移动 · 绿圈时下爪':'')
      this.root.querySelector<HTMLButtonElement>('[data-game="grab"]')!.disabled=run.phase!=='aim'||run.centering
    }
    g.view.render(renderer)
  }
  dispose(){
    this.reset()
    this.game.view.dispose()
  }
}
