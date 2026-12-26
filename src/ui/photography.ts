import { clockText, nearby, storyStep, type Photo, type Progress } from '../game/progress.ts'
import { places, streetName } from '../game/town.ts'
import type { Aerial } from '../game/aerial.ts'
import { icon } from './icons.ts'
import { button } from './pages.ts'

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
  private original=''
  private downloadUrl=''
  requested=false
  constructor(canvas:HTMLCanvasElement,state:Progress){
    this.canvas=canvas
    this.state=state
  }
  private get name() {
    const spot=nearby(this.state)
    return spot?.kind==='place'?places[spot.key].name:streetName(this.state.position)
  }
  overlay(tower:boolean,showHero:boolean,air?:Aerial) {
    const cycle=button('filter',icon('sun',18)+tones[this.filter].name,'view-option')
    const model=button('model',showHero?'隐藏人物':'显示人物','view-option')
    return `<div class="corners"><i></i><i></i><i></i><i></i></div>
      <div class="photo-top">
        <div>${icon('camera',22)}<strong id="camera-place">化州 · ${air?air.title+'航拍':this.name}</strong></div>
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
      <div class="photo-help">${air?'WASD 平移 · 拖动环绕 · 滚轮升降':'拖动画面取景 · '+(tower?'点击快门拍摄':'按空格或点击快门')}</div>`
  }
  cycle(){
    this.filter=(this.filter+1)%tones.length
    this.canvas.style.filter=tones[this.filter].value
  }
  clear(){
    this.releaseUrl()
    this.requested=false;this.filter=0
    this.canvas.style.filter=''
  }
  take(air?:Aerial,river?:string){
    this.requested=false
    const s=this.state,name=river?river+'游船':air?air.title+'航拍':this.name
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
    c.fillText(`第 ${s.day} 天   ${clockText(s.minutes)}`,w-19*unit,h-17*unit)
    this.original=pic.toDataURL('image/jpeg',.95)
    const thumb=document.createElement('canvas')
    const ratio=Math.min(1,1072/Math.max(w,h))
    thumb.width=Math.round(w*ratio)
    thumb.height=Math.round(h*ratio)
    const small=thumb.getContext('2d')!
    small.imageSmoothingQuality='high'
    small.drawImage(pic,0,0,thumb.width,thumb.height)
    const shot:Photo={day:s.day,time:clockText(s.minutes),place:name,data:thumb.toDataURL('image/jpeg',.855)}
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
