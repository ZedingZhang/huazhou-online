import { clockText, nearby, storyStep, type Photo, type Progress } from '../game/progress.ts'
import { places, streetName } from '../game/town.ts'
import type { Aerial } from '../game/aerial.ts'
import { cruiseMinutes } from '../game/cruise.ts'
import { retailSpot } from '../game/retail.ts'
import { photoStop } from '../game/viewpoints.ts'
import { button, icon } from './icons.ts'

// The camera can relight a scene, including windows, reflections and the
// fountain, without moving the calendar, harvesting fruit or awarding sleep.
const daylight=[
  {name:'实时',minutes:null},
  {name:'晨光',minutes:6*60+48},
  {name:'正午',minutes:12*60},
  {name:'日落',minutes:17*60+54},
  {name:'蓝调',minutes:18*60+35},
  {name:'夜景',minutes:cruiseMinutes},
]
const tones=[
  {name:'原色',value:'none'},
  {name:'暖阳',value:'sepia(.26) contrast(1.08) saturate(1.21)'},
  {name:'江蓝',value:'hue-rotate(15deg) brightness(1.035) saturate(1.26)'},
  {name:'老相片',value:'grayscale(.93) sepia(.25) contrast(.95)'},
]
export class TravelCamera{
  private canvas:HTMLCanvasElement
  private state:Progress
  private filter=0
  private time=0
  get minutes(){return daylight[this.time].minutes??this.state.minutes}
  nextLight(){this.time=(this.time+1)%daylight.length}
  previewNight(){this.time=daylight.length-1}
  private original=''
  private downloadUrl=''
  requested=false
  constructor(canvas:HTMLCanvasElement,state:Progress){
    this.canvas=canvas
    this.state=state
  }
  private get name() {
    const spot=nearby(this.state)
    const p=this.state.position
    return spot?.kind==='place'?places[spot.key].name:photoStop(p)?.name??retailSpot(p)?.area??streetName(p)
  }
  overlay(tower:boolean,showHero:boolean,air?:Aerial) {
    const cycle=button('filter',icon('sun',18)+tones[this.filter].name,'view-option')
    const model=button('model',showHero?'隐藏人物':'显示人物','view-option')
    return `<div class="corners"><i></i><i></i><i></i><i></i></div>
      <div class="photo-top">
        <div>${icon('camera',22)}<strong id="camera-place">${air?air.title+'航拍':this.name}</strong></div>
        <button data-action="lighting" class="photo-light" aria-keyshortcuts="T" title="切换取景时段，游戏时间不变（T）">
          ${icon('clock',18)}<span>${daylight[this.time].name} ${clockText(this.minutes)}</span>
        </button>
        <button data-action="close" aria-label="退出相机">${icon('close')}</button>
      </div>
      ${air?`<div class="flight-readout" id="flight-info">${air.readout}</div>`:''}
      <div class="reticle"></div>
      <div class="photo-bottom">
        <div>${air?button('air-reset','回到选点','view-option'):tower?'':model}${cycle}</div>
        <button data-action="shutter" aria-label="拍摄" data-primary class="shutter"><i></i></button>
        <div>
          <button data-action="zoom-in" class="view-option" aria-label="拉近">＋</button>
          <button data-action="zoom-out" class="view-option" aria-label="拉远">－</button>
        </div>
      </div>
      <div class="photo-help">
        <span class="keyboard-help">${air?'WASD 平移 · 拖动环绕 · 滚轮升降':'拖动画面取景 · '+(tower?'点击快门拍摄':'按空格或点击快门')} · T 切换时段</span>
        <span class="touch-help">${air?'摇杆平移 · 拖动环绕 · ＋ − 调整高度':'拖动取景 · 点时钟切换时段 · 点快门拍摄'}</span>
      </div>`
  }
  cycle(){
    this.filter=(this.filter+1)%tones.length
    this.canvas.style.filter=tones[this.filter].value
  }
  clear(){
    this.releaseUrl()
    this.requested=false;this.filter=0;this.time=0
    this.canvas.style.filter=''
  }
  take(air?:Aerial,river?:string,cruising=false){
    this.requested=false
    const s=this.state,name=river?river+(cruising?'夜游':'游船'):air?air.title+'航拍':this.name
    const pic=document.createElement('canvas')
    // Read the WebGL color buffer immediately after rendering, before the swap.
    const factor=Math.min(1,2000/Math.max(this.canvas.width,this.canvas.height))
    const w=pic.width=Math.floor(this.canvas.width*factor),h=pic.height=Math.floor(this.canvas.height*factor)
    const c=pic.getContext('2d')!
    c.filter=tones[this.filter].value
    c.drawImage(this.canvas,0,0,w,h)
    c.filter='none'
    const unit=Math.min(w,h)/520
    c.fillStyle='#fff'
    c.shadowColor='#0d181dea';c.shadowBlur=5*unit
    c.textAlign='left'
    c.font=`500 ${13*unit}px "Microsoft YaHei",sans-serif`
    c.fillText(`化州 · ${name}`,19*unit,h-17*unit)
    c.textAlign='right'
    c.font=`${12*unit}px system-ui,sans-serif`
    const time=clockText(cruising?cruiseMinutes:this.minutes)
    const label=cruising?'夜景  '+time:this.time?daylight[this.time].name+'  '+time:'第 '+s.day+' 天   '+time
    c.fillText(label,w-19*unit,h-17*unit)
    this.original=pic.toDataURL('image/jpeg',.95)
    const thumb=document.createElement('canvas')
    const ratio=Math.min(1,1072/Math.max(w,h))
    thumb.width=Math.round(w*ratio)
    thumb.height=Math.round(h*ratio)
    const small=thumb.getContext('2d')!
    small.imageSmoothingQuality='high'
    small.drawImage(pic,0,0,thumb.width,thumb.height)
    const shot:Photo={day:s.day,time,place:name,data:thumb.toDataURL('image/jpeg',.855)}
    s.photos=[shot,...s.photos.slice(0,5)]
    const next=!air&&s.stage===5&&name===places.school.name
    if(next)storyStep(s)
    this.clear()
    return next
  }
  private releaseUrl(){
    if(this.downloadUrl)URL.revokeObjectURL(this.downloadUrl)
    this.downloadUrl=''
  }
  preview(i?:number){
    this.releaseUrl()
    const pic=this.state.photos[i??0]
    const data=i===undefined?this.original:pic.data
    const jpeg=Uint8Array.from(atob(data.split(',')[1]),c=>c.charCodeAt(0))
    this.downloadUrl=URL.createObjectURL(new Blob([jpeg],{type:'image/jpeg'}))
    const name=`化州漫游-${pic.place}-第${pic.day}天-${pic.time.replace(':','')}.jpg`
    return `<figure class="picture"><img src="${pic.data}" alt="化州旅行照片" /></figure>
    <div class="controls-row">
      <a class="sub" role="button" href="${this.downloadUrl}" download="${name}">${icon('down',19)}下载照片</a>
      ${button('close','继续漫游','primary',true)}
    </div>`
  }
}
