import * as T from 'three'
import { skyIcon } from '../game/weather.ts'
import { clockText, goal, nearby, type Progress } from '../game/progress.ts'
import { distance, clamp } from '../game/math.ts'
import { groundHeight, streetName } from '../game/town.ts'
import type { Player } from '../game/player.ts'
import { icon } from './icons.ts'
import { Maps } from './map.ts'

export const el = <T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T
const roundButton=(key:string,label:string,iconKey:string,hotkey:string)=>`<button class="round" data-action="${key}" aria-label="${label}" title="${label}（${hotkey}）">${icon(iconKey,25)}<span>${label}<small>${hotkey}</small></span></button>`
function text(id:string,label:string) {
  const element=el(id)
  if(element.textContent!==label)element.textContent=label
}
export class Hud {
  readonly maps:Maps
  private s:Progress
  private player:Player
  private popups:string[]=[]
  private toastTime=0
  private sky='sun'
  private project=new T.Vector3()
  private prevGold=-1
  private lastTick=-2
  private pointer=el('ui')
  private goalEl=el('ui')
  private distanceEl=el('ui')
  constructor(s:Progress,player:Player){
    this.s=s
    this.player=player
    el('ui').innerHTML=`<div id="hud">
    <div class="top-left">
      <button data-action="map" class="location" title="打开地图（M）" aria-label="当前位置与地图">
        <div class="town-title"><strong>化州</strong><i></i><b id="area">中山路</b></div>
        <div class="time"><span id="sun">${icon('sun',17)}</span><b id="clock">08:30</b><i></i><span id="day">第 1 天</span></div>
      </button>
      <button id="quest" data-action="journal" aria-label="查看当前任务">
        <i class="mission-line"></i>
        <div><h2 id="task-name"></h2><p id="task-hint"></p></div>
        <em>${icon('enter',15)}</em>
      </button>
    </div>
    <div class="top-right">
      <button id="wallet" data-action="bag" title="背包（B）" aria-label="查看背包">${icon('bag',18)}<b id="cash"></b></button>
      ${roundButton('journal','手账','book','J')}
      ${roundButton('photo','拍照','camera','C')}
      ${roundButton('menu','菜单','menu','Esc')}
    </div>
    <button id="map-button" data-action="map" aria-label="橘城地图" title="橘城地图（M）">
      <canvas id="minimap"></canvas><i class="mini-n">N</i><kbd>M</kbd><span class="tap-expand">${icon('map',15)}</span>
    </button>
    <div id="waypoint"><div id="tag"></div><span id="meters"></span></div>
    <div id="direction">${icon('arrow',22)}</div>
    <div id="under">
      <div id="stamina" hidden><span></span></div>
      <button data-action="interact" id="prompt" hidden><kbd>E</kbd><b></b>${icon('enter',16)}</button>
      <button data-action="cancelGuide" id="auto" hidden>${icon('run',18)}<span id="guide-state">前往目的地</span> · 点击停止</button>
    </div>
    <div id="keys">
      <span><kbd>WASD</kbd> <b id="move-label">移动</b></span>
      <span>${icon('mouse',22)} 拖动视角</span>
      <span><kbd>Shift</kbd> <b id="sprint-label">奔跑</b></span>
      <span><kbd>空格</kbd> <b id="jump-label">跳跃</b></span>
      <button data-action="ride"><kbd>V</kbd> <b id="ride-label">骑车</b></button>
      <button id="go-key" data-action="guide" title="自动前往目标，再按一次停止"><kbd>G</kbd> <b>带路</b></button>
    </div>
    <div id="ride-status" hidden>${icon('bike',25)}<span id="gear"></span><b id="kmh">0</b> km/h</div>
    <div id="touch-keys">
      <button aria-label="骑车或下车" data-action="ride">${icon('bike',24)}</button>
      <button aria-label="切换奔跑" data-action="sprint" id="dash">${icon('run',25)}</button>
      <button id="jump-key" aria-label="跳跃" data-action="jump">${icon('jump',27)}</button>
    </div>
    </div>
    <div id="overlay" hidden></div><div id="toast" role="status" hidden></div>
    <div id="stick" aria-label="移动摇杆"><div></div></div>
    <div id="flash"></div>`
    this.maps=new Maps(el<HTMLCanvasElement>('minimap'),s)
    this.pointer=el('direction')
    this.goalEl=el('waypoint')
    this.distanceEl=el('meters')
    if(matchMedia('(pointer:coarse)').matches)document.body.classList.add('touch')
  }
  toast(label:string) {
    if(label.startsWith('已到达')){
      this.popups=[];this.toastTime=0
    }
    if(this.popups[this.popups.length-1]!==label)this.popups.push(label)
    if(this.popups.length>3)this.popups.shift()
  }
  notify(t:number){
    if(this.toastTime>t)return
    const box=el('toast')
    if(!this.popups.length){box.hidden=true;return}
    box.hidden=false
    box.getAnimations().forEach(a=>a.cancel())
    box.innerHTML=icon('pin',16)
    box.append(document.createTextNode(this.popups.shift()!))
    box.animate([{opacity:0,transform:'translateY(-8px)'},{opacity:1,transform:'none',offset:.11},{opacity:1,offset:.84},{opacity:0}],{duration:2360,fill:'both'})
    this.toastTime=t+2.395
  }
  render(t:number,force=false) {
    const s=this.s,p=s.position,g=goal(s),actor=this.player
    this.maps.tick(t,force,actor.path)
    this.goalEl.hidden=true
    this.pointer.hidden=true
    if(g&&distance(p,g.point)>2.89) {
      const cam=actor.camera
      const lift=g.key==='school'||g.key==='arch'?2.91:2.242
      const v=this.project.set(g.point.x,lift+groundHeight(g.point),g.point.z).project(cam)
      const x=innerWidth*(v.x*.5+.5),y=innerHeight*(.5-v.y*.5)
      const titleEdge=innerWidth<740?205:287
      const titleHeight=innerWidth<740||innerHeight<485?146:208
      const onBack=Math.abs(x-innerWidth*.5)<65&&y>innerHeight*.43&&y<innerHeight*.89
      const clear=!onBack&&(x>titleEdge||y>titleHeight+48)
      if(clear&&v.z<=1&&v.z>=0&&x>26&&x<innerWidth-26&&y>120&&y<innerHeight-52){
        this.goalEl.hidden=false
        this.goalEl.style.transform=`translate3d(${Math.round(x)}px,${Math.round(y)}px,0)`
        const range=Math.ceil(distance(p,g.point))+' m'
        if(this.distanceEl.textContent!==range)this.distanceEl.textContent=range
      }else {
        const angle=Math.atan2(g.point.x-p.x,p.z-g.point.z)-s.yaw
        const vx=Math.sin(angle),vy=-Math.cos(angle)
        const scale=Math.min(innerWidth*.41/Math.max(.01,Math.abs(vx)),innerHeight*.296/Math.max(.01,Math.abs(vy)))
        this.pointer.hidden=false
        const left=innerWidth/2+vx*scale
        const margin=left<titleEdge?titleHeight:innerWidth-left<146&&document.body.classList.contains('touch')?212:102
        const offset=Math.max(Math.min(margin,innerHeight*.45)-innerHeight/2,vy*scale)
        this.pointer.style.transform=`translate(${vx*scale}px,${offset}px) rotate(${angle}rad)`
      }
    }
    if(!force&&t-this.lastTick<.084)return
    this.lastTick=t
    text('area',streetName(p))
    text('day','第 '+s.day+' 天')
    text('clock',clockText(s.minutes))
    const sky=skyIcon(s)
    if(this.sky!==sky){
      this.sky=sky
      const slot=el('sun')
      slot.innerHTML=icon(sky,17)
      slot.className=sky
    }
    if(this.prevGold!==s.coins) {
      text('cash',String(s.coins))
      if(this.prevGold>=0)el('wallet').animate([{scale:1},{scale:1.14},{scale:1}],{duration:360})
      this.prevGold=s.coins
    }
    el('quest').hidden=!g
    el('go-key').hidden=!g&&!actor.guiding
    el('go-key').querySelector('b')!.textContent=actor.guiding?'停止':'带路'
    if(g){text('task-name',g.title);text('task-hint',g.hint)}
    const spot=nearby(s)
    el('prompt').hidden=!spot||actor.guiding
    if(spot)el('prompt').querySelector('b')!.textContent=spot.name
    el('auto').hidden=!actor.guiding
    if(actor.guiding)text('guide-state',actor.planning?'规划路线中':'前往目的地')
    el('ride-status').hidden=!actor.ride
    text('ride-label',actor.ride?'下车':'骑车')
    const action=actor.ride?'刹车':'跳跃'
    text('jump-label',action)
    text('move-label',actor.ride?'驾驶':'移动')
    text('sprint-label',actor.ride?'加速':'奔跑')
    const jump=el('jump-key')
    if(jump.getAttribute('aria-label')!==action){
      jump.setAttribute('aria-label',action)
      jump.innerHTML=icon(actor.ride?'brake':'jump',27)
      el('dash').setAttribute('aria-label',actor.ride?'切换加速':'切换奔跑')
    }
    text('gear',actor.rider.braking?'制动':actor.rider.velocity<0?'倒车':'')
    text('kmh',String(Math.round(actor.speed*3.6)))
    el('stamina').hidden=actor.ride||s.energy>99.6&&!s.boost
    const bar=el('stamina').firstElementChild as HTMLElement
    bar.style.width=clamp(s.energy,0,100)+'%'
    bar.style.background=s.boost?'#ffb845':s.energy>20?'#81ebae':'#ff7464'
  }
}
