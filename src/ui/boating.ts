import { base, dot, marker } from './cartography.ts'
import { icon } from './icons.ts'
import { profiles } from '../game/bridges.ts'
import { mooring, type Launch } from '../game/boating.ts'
import { fountainLot, local } from '../geo/city.ts'
import type { Point } from '../game/math.ts'
import './boating.css'

let last=-1
export function cruisePanel(){
  return `<div class="photo-top">
    <div>${icon('compass',21)}<strong id="reach">北京桥</strong><span>鉴江一号</span></div>
    <button data-action="close" title="返回岸上（E）">返回岸上 ${icon('close',19)}</button>
  </div>
  <div id="boat-buttons">
    <button class="view-option" data-action="helm" aria-label="镜头回正" title="镜头回正（Z）">${icon('compass',22)}</button>
    <button class="view-option" data-action="follow" title="切换视角（V）">跟船视角</button>
    <button class="view-option" data-action="next-view" title="跳到下一景（N）">下一景</button>
    <button class="view-option" data-action="shutter" aria-label="夜游拍照" title="夜游拍照（C）">${icon('camera',22)}</button>
  </div>
  <div class="helm-help">拖动环顾　V 切换视角　N 下一景　C 拍照</div>`
}

export function boatPanel(){
  last=-1
  return `<div class="photo-top">
    <div>${icon('compass',21)}<strong id="reach">鉴江钓台</strong><span id="speed">0 km/h</span></div>
    <button data-action="close" title="返回钓台（E）">返回钓台 ${icon('close',19)}</button>
  </div>
  <canvas id="channel" aria-label="江上小地图，橙色为障碍，金色为钓台，青色为画舫"></canvas>
  <div id="boat-message" role="status" hidden></div>
  <div id="boat-buttons">
    <button class="view-option" data-action="helm" aria-label="镜头回正" title="镜头回正（Z）">${icon('compass',22)}</button>
    <button class="view-option" data-action="shutter" aria-label="江上拍照" title="江上拍照（C）">${icon('camera',22)}</button>
    <button class="view-option" data-action="anchor" id="anchor" aria-pressed="false">${icon('brake',22)}停船</button>
  </div>
  <div class="helm-help">W / S 前进倒车　A / D 转向　空格 减速　拖动环顾　C 拍照</div>`
}

export function updatePanel(boat:Launch,t:number,stop:boolean){
  if(t-last<.098)return
  last=t
  const el=(id:string)=>document.getElementById(id)!
  const text=(id:string,s:string)=>{if(el(id).textContent!==s)el(id).textContent=s}
  text('reach',boat.location)
  const pace=Math.abs(boat.speed)
  text('speed',(boat.speed<-.2?'倒车  ':'')+(pace*3.6).toFixed(0)+' km/h')
  const notice=boat.notice
  el('boat-message').hidden=!notice&&!stop
  text('boat-message',notice?(notice==='桥下净空不足'?notice+'，请掉头':'靠近'+notice+'，请转向或倒车'):
    pace>.126?'正在减速':'已停船 · 前进或倒车继续')
  const c=el('channel') as HTMLCanvasElement
  const w=c.clientWidth,h=c.clientHeight,dpr=Math.min(2,devicePixelRatio*1.41)
  if(!w||!h)return
  if(c.width!==Math.round(w*dpr)||c.height!==Math.round(h*dpr)){
    c.width=Math.round(w*dpr);c.height=Math.round(h*dpr)
  }
  const ctx=c.getContext('2d')!,scale=w/389,p=boat.position
  ctx.setTransform(dpr,0,0,dpr,0,0)
  base(ctx,p,scale,w,h,true)
  const point=(a:Point)=>[w*.5+(a.x-p.x)*scale,h*.5+(a.z-p.z)*scale] as const
  ctx.fillStyle='#de8149'
  ctx.beginPath()
  for(let i=0;i<fountainLot.length;i+=2)ctx.lineTo(...point({x:fountainLot[i],z:fountainLot[i+1]}))
  ctx.closePath();ctx.fill()
  for(const b of profiles){
    if(Math.abs(p.x-b.centre.x)>430||Math.abs(p.z-b.centre.z)>430)continue
    if(!b.amplitude){
      ctx.strokeStyle='#de8149';ctx.lineWidth=2
      ctx.beginPath()
      ctx.moveTo(...point(local(b.centre,b.angle,0,-b.length/2)))
      ctx.lineTo(...point(local(b.centre,b.angle,0,b.length/2)))
      ctx.stroke()
    }else for(const z of b.piers)for(const s of [-1,1]){
      const [x,y]=point(local(b.centre,b.angle,s*b.width*.277,z))
      ctx.fillRect(x-1,y-1,2,2)
    }
  }
  dot(ctx,...point(mooring),4,'#ffce80','#392f26',1)
  if(boat.cruise.active)dot(ctx,...point(boat.cruise.position),4,'#83fff2','#134745',1)
  marker(ctx,w*.5,h*.5,Math.PI-boat.heading,true)
}
