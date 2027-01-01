import { allPlaces, bounds, isClear, places, streetName, type Place } from '../game/town.ts'
import { previewDrive } from '../game/roadRoute.ts'
import { previewRoute } from '../game/navigation.ts'
import { clamp, distance, type Point } from '../game/math.ts'
import { goal, type Progress } from '../game/progress.ts'
import { profiles } from '../game/bridges.ts'
import { bayAt, parkingStops } from '../game/garage.ts'
import { inMhGarage, mhBayAt, passLeft } from '../game/mhGarage.ts'
import { inMaohe } from '../game/maohe.ts'
import { maoheMap, mallMap } from './mallMap.ts'
import { doorSpace } from '../game/driving.ts'
import { floorIndex, floorName, inBasement, inGallery, rampAt } from '../game/mallLevels.ts'
import { linkedStop, mallStops, mhParkingStops, plazaStops, placeMatch, shopStops, viewpoints } from '../game/viewpoints.ts'
import { streetTargets } from '../game/roadside.ts'
import { coords, readLocation } from '../geo/city.ts'
import { landing, inspectPoint, withinMap } from '../game/mapPoint.ts'
import { base, dot, label, labels, marker, onLandmark, pathLine, roadLabels } from './cartography.ts'
import { icon } from './icons.ts'

type Target={key:Place|null,point:Point,name:string,desc:string,yaw?:number,pitch?:number,portrait?:number,focus?:Point,airOnly?:boolean}
const destination=(key:Place):Target=>({key,point:places[key],name:places[key].name,desc:places[key].desc})
const mapDpr=()=>Math.min(2,Math.max(devicePixelRatio,1.3))
const mid={x:(bounds.west+bounds.east)/2,z:(bounds.north+bounds.south)/2}
const dictionary:Target[]=allPlaces.map(destination)
function custom(point:Point,name=streetName(point),desc='自选位置，沿附近可通行的道路和步道前往。'):Target{
  return {key:null,point,name,desc}
}
for(const {viewpoint,name} of profiles){
  if(name.includes('铁路'))continue
  dictionary.push(custom(viewpoint,name,'桥面观景点，可步行、骑车或开车过江。'))
}
const firstView=dictionary.length
for(const view of viewpoints)dictionary.push({key:null,...view})
const listed=dictionary.length
for(const view of plazaStops)dictionary.push({key:null,...view})
for(const view of mallStops)dictionary.push({key:null,...view})
const featured=[linkedStop('cinema')!,linkedStop('dining')!]
for(const view of featured)dictionary.push({key:null,...view})
for(const view of shopStops)if(!featured.includes(view))dictionary.push({key:null,...view})
for(const view of mhParkingStops)dictionary.push({key:null,...view})
for(const {point,yaw,pitch,code,floor,charge,parked} of parkingStops){
  const desc=charge?'西北门坡道旁的充电专区。':parked?'此车位已有车辆停放。':'此处可停车。'
  dictionary.push({key:null,point,yaw,pitch,name:code+' · '+floorName(floor)+' 车位',
    desc:desc+'游戏车位编号用于寻路。目的地在车位旁的通道上。'})
}
const pinOrder=[2,3,6,7,8,9,1,4,0,5,10,11,...Array.from({length:listed-12},(_,i)=>i+12)]
let named=false
function addStreetTargets(){
  if(named)return
  const sites=new Set(dictionary.map(t=>t.name))
  for(const [name,{point,yaw}] of streetTargets()){
    if(!sites.has(name))dictionary.push({...custom(point,name,'定位到这条道路在游戏范围内的可通行路段。'),yaw})
  }
  named=true
}

export class Maps{
  private mini:HTMLCanvasElement
  private state:Progress
  private next=0
  private map!:HTMLCanvasElement
  private center={...mid}
  private factor=1
  private hideInfill=false
  private pins:{x:number,z:number,index:number}[]=[]
  private path:Point[]=[]
  private ro?:ResizeObserver
  private frame=0
  private planning=0
  private reject:()=>void=()=>{}
  choice=destination('dessert')
  constructor(mini:HTMLCanvasElement,state:Progress){
    addStreetTargets()
    this.mini=mini;this.state=state
  }
  tick(t:number,force=false,path:readonly Point[]=[]){
    if(t<this.next&&!force)return
    this.next=t+.134
    const s=this.state,p=s.position,g=goal(s)
    const canvas=this.mini,w=canvas.clientWidth,h=canvas.clientHeight
    if(!w||!h)return
    const dpr=Math.min(2,devicePixelRatio*1.35)
    if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){
      canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)
    }
    const c=canvas.getContext('2d')!
    c.setTransform(dpr,0,0,dpr,0,0)
    const mh=inMaohe(p),indoor=mh||inGallery(p)||inBasement(p)||!!rampAt(p)
    const scale=w/(indoor?(s.transport==='car'?124:88):path.length?238:183)
    if(mh)maoheMap(c,p,scale,w,h)
    else if(indoor)mallMap(c,p,scale,w,h)
    else base(c,p,scale,w,h,true)
    const project=(a:Point)=>({x:w*.5+(a.x-p.x)*scale,z:h*.5+(a.z-p.z)*scale})
    if(path.length){
      const transfer=indoor?path.findIndex(q=>floorIndex(q)!==floorIndex(p)):-1
      pathLine(c,project,[p,...(transfer<0?path:path.slice(0,transfer))],true)
    }
    if(!indoor)for(const k of allPlaces){
      const a=project(places[k])
      dot(c,a.x,a.z,2.64,'#f3f1e6','#333938',1)
    }
    if(g&&(!indoor||g.manual&&floorIndex(g.point)===floorIndex(p))){
      const pt=project(g.point)
      const k=Math.max(1,Math.abs(pt.x-w*.5)/(w*.5-10),Math.abs(pt.z-h*.5)/(h*.5-10))
      const x=w*.5+(pt.x-w*.5)/k,z=h*.5+(pt.z-h*.5)/k
      dot(c,x,z,6,'#f3b760','#211f19',1.6);dot(c,x,z,2.64,'#49341c')
    }
    if(s.parked&&floorIndex(p)===floorIndex(s.parked.center)&&distance(p,s.parked.center)*scale>16){
      const a=project(s.parked.center)
      dot(c,a.x,a.z,7.2,'#256294','#fff',1.2)
      c.save()
      c.font='bold 10px system-ui';c.textAlign='center';c.fillStyle='white'
      c.fillText('P',a.x,a.z+3.5)
      c.restore()
    }
    marker(c,w*.5,h*.5,s.transport==='foot'?s.yaw:Math.PI-s.heading,true)
  }
  html(){
    return `<div class="atlas">
      <canvas id="large-map" aria-label="化州城区地图，拖动平移，滚轮缩放，点击选择目的地"></canvas>
      <div class="magnify"><button aria-label="放大地图" id="map-plus">＋</button><button aria-label="缩小地图" id="map-minus">−</button>
      <button aria-label="定位到自己" title="定位到自己" id="map-me">${icon('compass',20)}</button></div>
      <div class="range-switch"><button id="whole">全城</button><button id="detail">街区</button><button id="reference" aria-pressed="${this.hideInfill}" title="切换估算建筑与手工地标轮廓">${this.hideInfill?'显示补建':'隐藏补建'}</button><button data-action="aerial" title="从空中查看选中的地点">航拍</button></div>
      <div class="map-credit"><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a> · <a href="https://docs.overturemaps.org/attribution/" target="_blank" rel="noopener">Overture Maps</a> · ODbL</div>
    </div><div class="atlas-info">
      <label class="lookup">${icon('pin',18)}<input id="street-search" type="search" placeholder="搜路名、地点或经纬度" title="支持 WGS 84 十进制坐标，如 110.62749, 21.65611" autocomplete="off" aria-label="搜索路名、桥梁或地点"></label>
      <div id="place-list"></div>
      <section class="destination">
        <small id="spot-distance"></small>
        <h3 id="spot-name"></h3>
        <p id="spot-info"></p>
        <div id="coordinates"></div>
        <div class="map-choices">
          <button class="primary" data-action="go" data-primary>${this.state.transport==='car'?icon('car',17)+'驾车导航':icon('run',17)+'沿路前往'}</button>
          <button class="sub" data-action="travel">${icon('compass',17)}直接到达</button>
          <button class="text-btn" data-action="pin" id="pin-choice"></button>
          <button class="text-btn" data-action="objective" id="return-goal">任务地点</button>
        </div>
      </section>
    </div>`
  }
  release(){
    this.ro?.disconnect()
    cancelAnimationFrame(this.frame)
    clearTimeout(this.planning)
    this.frame=this.planning=0
  }
  private queueDraw(){
    if(this.frame)return
    this.frame=requestAnimationFrame(()=>{
      this.frame=0
      this.draw()
    })
  }
  drawLarge(k:Place|Point,reject:()=>void,initial?:typeof mallStops[number]){
    this.release()
    this.reject=reject
    const canvas=this.map=document.querySelector<HTMLCanvasElement>('#large-map')!
    const list=document.getElementById('place-list')!
    const search=document.querySelector<HTMLInputElement>('#street-search')!
    const vehicle=this.state.parked
    const car=vehicle?.kind==='car'&&inBasement(vehicle.center)?vehicle:undefined
    const door=car&&doorSpace(car,[])
    const maohe=car&&inMhGarage(car.center)
    const code=car&&(maohe?mhBayAt:bayAt)(car.center)?.code
    const pass=maohe&&passLeft(this.state)
    const parking:Target|undefined=door&&car?{
      key:null,point:door,name:'我的车位 · '+floorName(floorIndex(car.center)),
      yaw:Math.atan2(car.center.x-door.x,door.z-car.center.z),pitch:.2,
      desc:(pass?'中娱影城停车券剩 '+pass+' 分钟。':'')+(code?'停靠在 '+code+'。':'')+'选择「沿路前往」走回停在'+(maohe?'茂和':'万达')+'的轿车。到车旁按 F 或点「上车」继续驾驶。',
    }:undefined
    let coordinate:Target|undefined
    const suggestions=()=>{
      const value=search.value.trim()
      const items=value?dictionary.filter(t=>placeMatch(t.name,value))
        .sort((a,b)=>placeMatch(b.name,value)-placeMatch(a.name,value)).slice(0,38):dictionary.slice(0,listed+plazaStops.length+mallStops.length+featured.length)
      const input=readLocation(value)
      coordinate=input?{...custom(input,'坐标选点'),focus:input}:undefined
      if(parking&&(!value||parking.name.includes(value)||code===value.toUpperCase()))items.unshift(parking)
      if(coordinate)items.unshift(coordinate)
      list.innerHTML=items.map(item=>{
        const index=item===parking?-2:dictionary.indexOf(item)
        return `<button data-spot="${index}" aria-label="选择${item.name}">${icon(item.key?places[item.key].icon:'pin',16)}<span>${item.name}</span><em>${icon('enter',13)}</em></button>`
      }).join('')||'<p>这片城区里没有匹配的地点</p>'
      list.scrollTop=0
    }
    search.addEventListener('input',suggestions)
    search.addEventListener('keydown',e=>{
      if(e.key==='Enter'&&!e.isComposing){
        list.querySelector<HTMLButtonElement>('button')?.click()
        search.blur()
      }
    })
    list.onclick=e=>{
      const hit=(e.target as HTMLElement).closest<HTMLButtonElement>('[data-spot]')
      if(hit){
        const index=Number(hit.dataset.spot)
        const target=index===-2?parking:index===-1?coordinate:dictionary[index]
        if(target)this.select(target,true)
        search.blur()
      }
    }
    if(initial)search.value=initial.name
    suggestions()
    const action=(id:string,cb:()=>void)=>document.getElementById(id)!.onclick=cb
    action('map-me',()=>{this.center={...this.state.position};this.factor=9;this.queueDraw()})
    action('reference',()=>{
      this.hideInfill=!this.hideInfill
      const btn=document.getElementById('reference')!
      btn.textContent=this.hideInfill?'显示补建':'隐藏补建'
      btn.setAttribute('aria-pressed',String(this.hideInfill))
      if(this.choice.focus)this.updateInspection()
      this.queueDraw()
    })
    action('map-plus',()=>this.zoom(1.6))
    action('map-minus',()=>this.zoom(.625))
    action('whole',()=>{this.center={...mid};this.factor=1;this.queueDraw()})
    action('detail',()=>{this.center={...this.focus};this.factor=14;this.queueDraw()})
    canvas.onwheel=e=>{
      e.preventDefault()
      this.zoom(Math.exp(-clamp(e.deltaY,-180,180)*.0037),e.offsetX,e.offsetY)
    }
    const touches=new Map<number,Point>()
    let anchor:Point|undefined,old:Point|undefined,drag=false
    const pinch=()=>{const pts=[...touches.values()];return pts.length===2?distance(pts[0],pts[1]):0}
    canvas.onpointerdown=e=>{
      canvas.setPointerCapture(e.pointerId)
      const pos={x:e.offsetX,z:e.offsetY}
      touches.set(e.pointerId,pos)
      old=anchor=pos;drag=touches.size>1
    }
    canvas.onpointermove=e=>{
      if(!old||!anchor||!touches.has(e.pointerId))return
      const pos={x:e.offsetX,z:e.offsetY}
      const prev=pinch()
      touches.set(e.pointerId,pos)
      if(prev>2){
        this.zoom(pinch()/prev);old=pos;drag=true;return
      }
      if(touches.size>1||!drag&&distance(pos,anchor)<4)return
      drag=true
      const a=this.scale()
      this.center.x=clamp(this.center.x+(old.x-pos.x)/a,bounds.west,bounds.east)
      this.center.z=clamp(this.center.z+(old.z-pos.z)/a,bounds.north,bounds.south)
      old=pos;this.queueDraw()
    }
    canvas.onpointerup=e=>{
      touches.delete(e.pointerId)
      if(!drag&&anchor){
        const x=e.offsetX,z=e.offsetY
        const hit=this.pins.filter(m=>Math.hypot(x-m.x,z-m.z)<15).sort((a,b)=>Math.hypot(x-a.x,z-a.z)-Math.hypot(x-b.x,z-b.z))[0]
        if(hit)this.select(dictionary[hit.index],false)
        else {
          const focus={x:this.center.x+(x-canvas.clientWidth/2)/this.scale(),z:this.center.z+(z-canvas.clientHeight/2)/this.scale()}
          this.select({...custom(focus),focus},false)
        }
      }
      if(!touches.size)old=anchor=undefined
      else old=[...touches.values()][0]
    }
    canvas.onpointercancel=()=>{old=anchor=undefined;touches.clear()}
    this.ro=new ResizeObserver(()=>{
      // The initial notification often follows the first draw at the same size.
      const dpr=mapDpr()
      if(canvas.width!==Math.round(canvas.clientWidth*dpr)||canvas.height!==Math.round(canvas.clientHeight*dpr))this.queueDraw()
    })
    this.ro.observe(canvas)
    this.factor=1;this.center={...mid}
    if(initial)this.select({...initial,key:null},true)
    else this.select(typeof k==='string'?destination(k):custom(k),false)
  }
  private zoom(f:number,x?:number,y?:number){
    const s=1/this.scale()
    this.factor=clamp(this.factor*f,1,47)
    const delta=s-1/this.scale()
    if(x!=null&&y!=null){
      this.center.x+=delta*(x-this.map.clientWidth/2)
      this.center.z+=delta*(y-this.map.clientHeight/2)
    }
    if(this.factor===1)this.center={...mid}
    this.queueDraw()
  }
  private scale(){return Math.min(this.map.clientWidth/((bounds.east-bounds.west)*1.094),this.map.clientHeight/((bounds.south-bounds.north)*1.092))*this.factor}
  get focus(){return this.choice.focus??this.choice.point}
  private updateInspection(){
    const {focus,point,airOnly,desc}=this.choice
    document.getElementById('spot-info')!.textContent=focus?
      inspectPoint(focus,airOnly?null:point,!this.hideInfill&&onLandmark(focus),this.hideInfill):desc
  }
  private select(t:Target,fit:boolean){
    if(!withinMap(t.point)){this.reject();return}
    const bridge=profiles.some(b=>b.viewpoint===t.point)
    const predefined=!!t.key||((bridge||t.yaw!==undefined)&&isClear(t.point,.411))
    const spot=predefined?t.point:landing(t.point)
    if(!spot&&!t.focus){this.reject();return}
    this.choice={...t,point:spot??t.point,airOnly:!spot}
    const p=this.state.position,b=this.choice.point
    if(fit&&t.focus){
      this.factor=14;this.center={...t.focus}
    }else if(fit){
      this.factor=Math.min(14,Math.max(1,2200/Math.max(50,Math.abs(p.x-b.x),Math.abs(p.z-b.z))))
      this.center={x:(p.x+b.x)/2,z:(p.z+b.z)/2}
    }
    for(const btn of document.querySelectorAll<HTMLButtonElement>('.map-choices button:not(#return-goal)'))btn.disabled=!spot
    const air=document.querySelector<HTMLButtonElement>('.range-switch [data-action="aerial"]')!
    if(!spot)air.setAttribute('data-primary','')
    else air.removeAttribute('data-primary')
    air.classList.toggle('air-only',!spot)
    const el=(id:string)=>document.getElementById(id)!
    el('spot-name').textContent=t.name
    el('spot-info').classList.toggle('inspection',!!t.focus)
    this.updateInspection()
    const co=coords(this.focus)
    el('coordinates').textContent=co.lat.toFixed(5)+'° N   '+co.lon.toFixed(5)+'° E'
    el('pin-choice').textContent=this.isPinned?'取消导航':'标记地点'
    for(const btn of document.querySelectorAll<HTMLButtonElement>('[data-spot]')){
      const it=dictionary[Number(btn.dataset.spot)]??(t.name==='坐标选点'||t.name.startsWith('我的车位')?t:null)
      btn.classList.toggle('selected',it?.name===t.name)
    }
    this.updateRoute(el('spot-distance'))
    this.queueDraw()
  }
  private updateRoute(status:HTMLElement){
    clearTimeout(this.planning)
    this.path=[]
    const {point,key,airOnly}=this.choice
    if(airOnly){status.textContent='仅可航拍';return}

    const tag=key?(this.state.visited.includes(key)?'已到访':'未到访'):'自选地点'
    const plan=()=>{
      if(this.state.transport==='car'){
        if(floorIndex(point)||inBasement(this.state.position)){
          status.textContent=inBasement(this.state.position)?'沿出口指示驾驶 · 下车后可步行带路':'请先下车或驾车前往对应的车库入口'
          return
        }
        const route=previewDrive(this.state.position,this.state.heading,point,3)
        if(route===undefined){
          this.planning=window.setTimeout(plan,0)
          return
        }
        this.planning=0
        if(route){
          this.path=[this.state.position,...route.line]
          const d=route.metres
          status.textContent='驾车 '+(d>999?(d/1000).toFixed(2)+' 公里':Math.ceil(d)+' 米')+' · 停车后距目标 '+Math.ceil(route.walk)+' 米'
        }else status.textContent='暂无驾车路线'
        this.queueDraw()
        return
      }
      const path=previewRoute(this.state.position,point,4,this.state.parked)
      if(!path){
        this.planning=window.setTimeout(plan,0)
        return
      }
      this.planning=0
      this.path=path
      let meters=0
      for(let j=1;j<path.length;j++)meters+=distance(path[j-1],path[j])
      const length=meters>999?(meters/1000).toFixed(2)+' 公里':Math.ceil(meters)+' 米'
      status.textContent=tag+'  ·  '+(path.length?'路程 '+length:'暂无步行路线')
      this.queueDraw()
    }
    status.textContent=tag+'  ·  正在规划路线…'
    plan()
  }
  get isPinned(){return this.choice.key?this.state.pin===this.choice.key:!!this.state.waypoint&&floorIndex(this.state.waypoint)===floorIndex(this.choice.point)&&distance(this.state.waypoint,this.choice.point)<1}
  private draw(){
    const canvas=this.map,w=canvas.clientWidth,h=canvas.clientHeight,dpr=mapDpr()
    if(!w||!h)return
    if(canvas.width!==Math.round(w*dpr))canvas.width=Math.round(w*dpr)
    if(canvas.height!==Math.round(h*dpr))canvas.height=Math.round(h*dpr)
    const c=canvas.getContext('2d')!
    c.setTransform(dpr,0,0,dpr,0,0)
    const s=this.scale(),p=this.center
    const screen=(q:Point)=>({x:w/2+(q.x-p.x)*s,z:h/2+(q.z-p.z)*s})
    base(c,p,s,w,h,false,this.hideInfill)
    const a=screen({x:bounds.west,z:bounds.north}),b=screen({x:bounds.east,z:bounds.south})
    c.fillStyle='#293a443c';c.beginPath();c.rect(0,0,w,h);c.rect(a.x,a.z,b.x-a.x,b.z-a.z);c.fill('evenodd')
    c.strokeStyle='#5b6c715e';c.lineWidth=1;c.strokeRect(a.x,a.z,b.x-a.x,b.z-a.z)
    pathLine(c,screen,this.path)
    const here=screen(this.state.position),target=screen(this.focus)
    const title=this.choice.name
    c.font='bold 13px "Microsoft YaHei",sans-serif'
    const width=c.measureText(title).width+25
    const cx=clamp(target.x,width/2+8,w-width/2-8)
    // Close stops can be only a few metres apart. Prefer a label away
    // from the player marker, leaving the last part of the route visible.
    const dy=target.z<82?1:target.z>h-73?-1:target.z>here.z?1:-1
    const clash=Math.abs(here.x-cx)<width/2+18&&Math.abs(here.z-(target.z+dy*31))<32
    const side=target.x>w/2?-1:1
    const lateral=target.x+side*(width/2+19)
    const shift=clash&&lateral-width/2>2&&lateral+width/2<w-2
    const x=shift?lateral:cx,y=shift?target.z:target.z+dy*31
    // Keep the five crowded Zhongshan Road entrances individually legible.
    // Reserve the marker symbols, toolbars and selected label first, then
    // choose the side of each pin which has enough room for the whole name.
    const occupied:Point[]=[]
    const boxes:{x:number,z:number,w:number,h:number}[]=[]
    const reserve=(p:Point,rx:number,rz:number)=>{
      occupied.push(p);boxes.push({...p,w:rx,h:rz})
    }
    const empty=(p:Point,rx:number,rz:number)=>
      p.x>=rx&&p.z>=rz&&p.x+rx<w&&p.z+rz<h&&
      !boxes.some(b=>Math.abs(b.x-p.x)<rx+b.w&&Math.abs(b.z-p.z)<rz+b.h)
    reserve(here,13,14);reserve(target,10,10)
    if(target.x>=0&&target.x<=w&&target.z>=0&&target.z<=h)reserve({x,z:y},width/2+4,17)
    reserve({x:116,z:24},w<360?103:136,28);reserve({x:w-31,z:64},24,66)
    reserve({x:43,z:h-31},46,21);reserve({x:w-125,z:h-8},126,9)
    this.pins=[]
    for(const i of pinOrder){
      if(i>=firstView&&this.factor<5)continue
      const it=dictionary[i],v=screen(it.point)
      if(v.x<0||v.x>w||v.z<0||v.z>h||i>=12&&this.factor<2)continue
      if(this.pins.some(pt=>distance(pt,v)<16))continue
      this.pins.push({x:v.x,z:v.z,index:i})
      reserve(v,8,8)
      dot(c,v.x,v.z,6.8,'#3c5554','#fff',2.2)
      dot(c,v.x,v.z,1.9,'#fff')
    }
    if(this.factor>2.71)for(const v of this.pins){
      const {name}=dictionary[v.index]
      if(name===title||distance(v,target)<15||distance(v,here)<10)continue
      const rx=name.length*5.7+4
      for(const [dx,dz] of [[0,-19],[rx+10,0],[-rx-10,0],[0,19]]){
        const p={x:v.x+dx,z:v.z+dz}
        if(!empty(p,rx,9))continue
        reserve(p,rx,9);label(c,p.x,p.z,name,11.4,'#28403f')
        break
      }
    }
    for(const [i,[name,u,v,angle]] of labels.entries()){
      if(name===title||i>=10&&s<.135||i>=15&&s<.51||i<7&&s>1.4)continue
      if(this.factor>2.71&&this.pins.some(p=>dictionary[p.index].name===name))continue
      const pt=screen({x:u,z:v}),size=i<7?14:11.8
      const rx=Math.abs(Math.cos(angle))*name.length*size*.5+9
      const rz=Math.abs(Math.sin(angle))*name.length*size*.5+9
      if(!empty(pt,rx,rz))continue
      reserve(pt,rx,rz)
      label(c,pt.x,pt.z,name,size,i<3?'#2c6d87':i<7?'#475950':'#4a514f',false,angle)
    }
    if(s>.327)roadLabels(c,screen,s,w,h,occupied)
    const end=screen(this.choice.point)
    if(distance(target,end)>13){
      c.save();c.setLineDash([3,3]);c.strokeStyle='#864e22';c.lineWidth=1.9
      c.beginPath();c.moveTo(target.x,target.z);c.lineTo(end.x,end.z);c.stroke();c.restore()
      dot(c,end.x,end.z,5,'#377166','#fff',2)
    }
    marker(c,here.x,here.z,this.state.transport==='foot'?this.state.yaw:Math.PI-this.state.heading,false)
    dot(c,target.x,target.z,10,'#d1722a','#fff',2.8);dot(c,target.x,target.z,3.5,'#fff')
    if(target.x>=0&&target.x<=w&&target.z>=0&&target.z<=h){
      c.fillStyle='#1d2e33';c.beginPath();c.roundRect(x-width/2,y-14,width,28,6);c.fill()
      c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle';c.fillText(title,x,y+.4)
    }
    const m=[10,20,50,100,200,500,1000].find(v=>v*s>46)??1000
    c.strokeStyle='#25383c';c.lineWidth=1.6;c.beginPath()
    c.moveTo(14,h-32);c.lineTo(14,h-28);c.lineTo(14+m*s,h-28);c.lineTo(14+m*s,h-32);c.stroke()
    label(c,14+m*s/2,h-40,m+' m',10,'#26363a')
  }
}
