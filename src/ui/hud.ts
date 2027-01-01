import * as T from 'three'
import { atMaoheGuide, maohe } from '../game/maohe.ts'
import { atCounter, guideAt } from '../game/plazas.ts'
import { parkingArea, retailSpot } from '../game/retail.ts'
import { floorName, inGallery } from '../game/mallLevels.ts'
import { vehicleNames } from '../game/driving.ts'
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
      <div id="recovery" role="status" hidden><i id="bike-direction">${icon('arrow',17)}</i><span id="recovery-label"></span></div>
      <button data-action="interact" id="prompt" hidden><kbd>E</kbd><b></b>${icon('enter',16)}</button>
      <button data-action="repair" id="repair" hidden><kbd>T</kbd><b id="repair-label">修复车身</b></button>
      <button data-action="cancelGuide" id="auto" hidden><i id="guide-icon">${icon('run',18)}</i><span id="guide-state">前往目的地</span> · 结束</button>
    </div>
    <div id="keys">
      <span><kbd>WASD</kbd> <b id="move-label">移动</b></span>
      <span>${icon('mouse',22)} 拖动视角</span>
      <span id="sprint-key"><kbd>Shift</kbd> <b>奔跑</b></span>
      <span><kbd>空格</kbd> <b id="jump-label">跳跃</b></span>
      <button data-action="bicycle"><kbd>X</kbd> <b id="cycle-label">自行车</b></button>
      <button data-action="ride"><kbd>V</kbd> <b id="ride-label">电动车</b></button>
      <button data-action="car"><kbd>F</kbd> <b id="car-label">开车</b></button>
      <button id="go-key" data-action="guide" title="自动前往目标，再按一次停止"><kbd>G</kbd> <b>带路</b></button>
    </div>
    <div id="ride-status" hidden><button id="rear-view" aria-label="按住后视" title="按住查看后方（L）" aria-pressed="false">后视</button><button data-action="wave" id="vehicle-sound" title="鸣笛（H）" aria-label="鸣笛">${icon('horn',19)}</button><i id="ride-icon"></i><span id="gear"></span><b id="kmh">0</b> km/h</div>
    <div id="transport">
      <button data-action="bicycle">${icon('bicycle',23)}<b>自行车</b></button>
      <button data-action="ride">${icon('bike',23)}<b>电动车</b></button>
      <button data-action="car">${icon('car',23)}<b>开车</b></button>
    </div>
    <div id="touch-keys">
      <button aria-label="切换奔跑" aria-pressed="false" data-action="sprint" id="dash">${icon('run',25)}</button>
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
  toast(label:string,immediate=false) {
    if(immediate||label.startsWith('已到达')){
      this.popups=[];this.toastTime=0
    }
    if(this.popups[this.popups.length-1]!==label)this.popups.push(label)
    if(this.popups.length>3)this.popups.shift()
  }
  dismissArrival(){
    this.popups=this.popups.filter(text=>!text.startsWith('已到达'))
    const box=el('toast')
    if(box.textContent?.startsWith('已到达')){box.hidden=true;this.toastTime=0}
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
    const hit=actor.reaction
    const fallen=!!hit?.fall
    el('hud').classList.toggle('fallen',fallen)
    if(!fallen&&g&&distance(p,g.point)>2.89) {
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
        const angle=Math.atan2(g.point.x-p.x,p.z-g.point.z)-(actor.rearView?-s.heading:s.yaw)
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
    const f=actor.escalator
    const store=retailSpot(p)
    text('area',f?floorName(f.from)+' → '+floorName(f.from+f.dir)+' · 扶梯':store?.area??parkingArea(p)??(inGallery(p)&&!p.y?'化州万达 · 1F':streetName(p)))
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
    el('go-key').querySelector('b')!.textContent=actor.guiding?'结束':actor.driving?'导航':'带路'
    if(g){text('task-name',g.title);text('task-hint',g.hint)}
    const spot=nearby(s)
    const parked=actor.byVehicle
    const tipped=actor.driving&&actor.motor.rollover.tipped
    el('repair').hidden=!actor.canRepair
    if(actor.canRepair)text('repair-label',tipped?'扶正并修复':'修复车身')
    const standing=hit?.fall&&hit.groundTime>.58+.65*hit.strength
    const bike=actor.parked,loose=actor.loose
    const find=loose&&bike&&!hit&&!parked&&!spot&&distance(p,bike.center)<15
    el('recovery').hidden=!standing&&!find
    const arrow=el('bike-direction')
    arrow.hidden=!find
    if(standing)text('recovery-label','正在起身')
    else if(find){
      const angle=Math.atan2(bike.center.x-p.x,p.z-bike.center.z)-s.yaw
      arrow.style.transform='rotate('+angle+'rad)'
      text('recovery-label',vehicleNames[bike.kind]+'在 '+Math.ceil(distance(p,bike.center))+' 米外 · 走近后扶车')
    }
    const flight=actor.boarding
    const plaza=!actor.mounted&&!store&&!spot&&!parked&&actor.lift===undefined&&(atMaoheGuide(p)?maohe:guideAt(p))
    const stand=plaza&&atCounter(p)
    const service=plaza?(stand?stand.label+' · 买小吃':plaza.name+' · 广场导览'):flight?(flight.dir>0?'上行':'下行')+'扶梯 · '+floorName(flight.from+flight.dir):actor.lift!==undefined?'乘直梯 · 选择楼层':!actor.mounted?store?.title??'':''
    el('prompt').hidden=!!hit||tipped||(!spot&&!parked&&!service)||actor.guiding||!!f||actor.driving&&actor.speed>.5
    if(service)el('prompt').querySelector('b')!.textContent=service
    else if(spot||parked)el('prompt').querySelector('b')!.textContent=parked&&loose?'扶起并骑上'+vehicleNames[parked]:
      actor.driving?'下车 · '+spot?.name:spot?.name??(parked==='car'?'上车':'骑上'+vehicleNames[parked!])
    el('auto').hidden=!actor.guiding
    if(actor.guiding)text('guide-state',actor.driving?actor.directions.instruction:actor.planning?'规划路线中':actor.waitingTraffic?'等车辆通过':'前往目的地')
    const mode=actor.transport,mounted=actor.mounted
    el('ride-status').hidden=!mounted
    const keys=el('transport')
    if(keys.dataset.mode!==mode){
      keys.dataset.mode=mode
      el('go-key').title=actor.driving?'驾车导航，再按一次结束':'自动前往目标，再按一次停止'
      el('guide-icon').innerHTML=icon(actor.driving?'car':'run',18)
      for(const [kind,id,label,art] of [
        ['bicycle','cycle-label','自行车','bicycle'],['scooter','ride-label','电动车','bike'],['car','car-label','开车','car'],
      ] as const){
        const out=kind===mode
        text(id,out?'下车':label)
        const command=kind==='scooter'?'ride':kind
        const touch=keys.querySelector('button[data-action="'+command+'"]')!
        touch.innerHTML=icon(out?'exit':art,23)+'<b>'+(out?'下车':label)+'</b>'
        touch.setAttribute('aria-pressed',String(out))
        if(out)el('ride-icon').innerHTML=icon(art,23)
      }
      const action=mounted?'刹车':'跳跃'
      text('jump-label',action)
      text('move-label',actor.driving?'驾驶':actor.ride?'骑行':'移动')
      el('sprint-key').hidden=mounted
      const jump=el('jump-key')
      jump.setAttribute('aria-label',action)
      jump.innerHTML=icon(mounted?'brake':'jump',27)
      el('dash').hidden=mounted
      const bell=el('vehicle-sound')
      bell.title=(actor.driving?'鸣笛':'按铃')+'（H）'
      bell.setAttribute('aria-label',actor.driving?'鸣笛':'按铃')
    }
    const state=actor.driveState
    if(mounted)el('rear-view').setAttribute('aria-pressed',String(actor.rearView))
    text('gear',tipped?(actor.motor.rollover.active?'失控':'侧翻'):state.braking?'制动':state.velocity<0?(actor.driving?'R':'倒车'):actor.driving?(actor.speed>.05?'D':'P'):'')
    text('kmh',String(Math.round(actor.speed*3.6)))
    el('stamina').hidden=actor.mounted||s.energy>99.6&&!s.boost
    const bar=el('stamina').firstElementChild as HTMLElement
    bar.style.width=clamp(s.energy,0,100)+'%'
    bar.style.background=s.boost?'#ffb845':s.energy>20?'#81ebae':'#ff7464'
  }
}
