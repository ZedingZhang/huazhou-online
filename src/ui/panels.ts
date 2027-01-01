import { changeCart, checkout, pieces, useItem } from '../game/shopping.ts'
import { linkedStop, mallStops, shopStops } from '../game/viewpoints.ts'
import { restaurant } from '../game/dining.ts'
import { Fitting } from './fitting.ts'
import { isBoutique, seatedDining, tenants, type Shop } from '../game/shops.ts'
import { directoryPage, marketPage, receipt, shopPage } from './shopping.ts'
import { atMaoheGuide, inMaohe, mhFloors, mhGlass, mhLevelName, mhLevels } from '../game/maohe.ts'
import { atCounter, guideAt } from '../game/plazas.ts'
import { foodBooth, maoheGuide, plazaGuide } from './plazaGuide.ts'
import { mhParked, passLeft, redeemCinemaParking } from '../game/mhGarage.ts'
import { parkingArea, retailSpot } from '../game/retail.ts'
import { filmFor, finishFilm, recordFilm } from '../game/cinema.ts'
import { Menu } from './menu.ts'
import { Dining } from './dining.ts'
import { BoxOffice } from './cinema.ts'
import { Screening } from './screening.ts'
import { Arcade } from './arcade.ts'
import { departments, floorIndex, floorName, layers } from '../game/mallLevels.ts'
import { doorSpace, vehicleNames, type VehicleKind } from '../game/driving.ts'
import { streetName } from '../game/town.ts'
import type { Point } from '../game/math.ts'
import type { Progress } from '../game/progress.ts'
import { validWeather } from '../game/weather.ts'
import { save, goal, nearby, giveBowl, tradeFruit, feast, fresh, eat, cook, deliver, fishingScore, catchFish,
  menu, foods, sell, harvest, sleepUntil, passTime, story, fishTypes } from '../game/progress.ts'
import { type Place, places, pavilion, temple } from '../game/town.ts'
import { platformView } from '../game/sites.ts'
import { conversation } from '../game/encounters.ts'
import type { Player } from '../game/player.ts'
import { Controls } from '../game/controls.ts'
import type { Soundscape } from '../game/sound.ts'
import { vendor, type Life } from '../world/life.ts'
import { castDuration, reelDuration } from '../world/fishing.ts'
import { Hud, el } from './hud.ts'
import { icon, button } from './icons.ts'
import { dialogue, kitchen, journal, settings, catchResult, fishing, helpPage } from './pages.ts'
import { sources, exportMap, fullLicenses } from './sources.ts'
import { boatPanel, cruisePanel, updatePanel } from './boating.ts'
import { cruiseMinutes } from '../game/cruise.ts'
import { TravelCamera } from './photography.ts'

const mallTargets=[...mallStops.filter(v=>['万达抓娃娃','万达卡丁车','万达超市','万达超市收银台'].includes(v.name)),...shopStops]
export class Panels {
  private section=0
  controls:Controls
  game?:Arcade|Screening|Fitting
  private office=new BoxOffice()
  private menu?:Menu
  dining?:Dining
  private hud:Hud
  private s:Progress
  private player:Player
  private sound:Soundscape
  private life:Life
  private wrap=el('overlay')
  private mode=''
  private selected:Place='dessert'
  private photo:TravelCamera
  private beforeView?:{yaw:number,heading:number}
  private ingredients:number[]=[]
  private order=0
  private lineTime=0
  private result?:{at:number,content:string}
  private round=0
  private stopping?:VehicleKind
  time=0
  started=false
  constructor(s:Progress,p:Player,hud:Hud,canvas:HTMLCanvasElement,sound:Soundscape,life:Life) {
    this.hud=hud;this.s=s;this.player=p;this.sound=sound;this.life=life
    this.photo=new TravelCamera(canvas,s)
    const c=this.controls=new Controls(canvas,el('stick'))
    c.onInput=()=>{this.started=true;sound.unlock()}
    c.onCommand=key=>this.key(key)
    c.onLook=(x,y)=>{if(!this.mode||this.canLook)p.rotate(x,y)}
    c.onZoom=delta=>{
      if(this.mode==='boat')p.boat.zoom=Math.min(15,Math.max(5.43,p.boat.zoom+delta*2.2))
      else if(this.mode==='aerial')p.aerial.zoom(delta)
      else if(!this.mode||this.mode==='photo')p.distanceChange(delta)
    }
    c.onBlur=()=>{this.game?.pause();this.dining?.stop();p.stop();if(this.started)save(s)}
    p.onKnock=hit=>{
      this.stopping=undefined
      this.setSprint(false)
      c.reset()
      sound.effect('impact',hit.strength*(hit.ejected?.85:.5))
    }
    el('ui').addEventListener('click',e=>{
      const btn=(e.target as HTMLElement).closest<HTMLButtonElement>('button[data-action]')
      if(btn&&!btn.disabled){
        btn.blur()
        this.action(btn.dataset.action!)
      }
      if(e.target===this.wrap&&!this.canLook)this.close()
    })
  }
  get sceneMinutes(){return this.mode==='cruise'?cruiseMinutes:this.photo.minutes}
  get paused(){return !!this.mode}
  get covered(){return this.paused&&!this.game&&!this.dining&&!this.canLook&&this.mode!=='dialogue'&&this.mode!=='fish'}
  get canLook(){return ['photo','tower','aerial','boat','cruise'].includes(this.mode)}
  key(key:string){
    if(key==='Escape') {
      if(this.mode)this.close()
      else if(this.stopping){this.stopping=undefined;this.hud.toast('继续驾驶',true)}
      else if(this.player.guiding)this.player.cancel()
      else this.action('menu')
      return
    }
    if(this.game){this.game.key(key);return}
    if(this.dining){this.dining.key(key);return}
    if(this.mode==='boat'||this.mode==='cruise'){
      if(key==='KeyE'||key==='Enter')this.close()
      if(key==='KeyZ')this.action('helm')
      if(key==='KeyC')this.photo.requested=true
      if(this.mode==='cruise'){
        if(key==='KeyN')this.action('next-view')
        if(key==='KeyV')this.action('follow')
        if(key==='Space')this.photo.requested=true
      }
      return
    }
    if(this.mode){
      if(key==='KeyT'&&this.canLook){this.action('lighting');return}
      const current:Record<string,string>={map:'KeyM',journal:'KeyJ',bag:'KeyB',menu:'KeyP',photo:'KeyC',aerial:'KeyC'}
      if(current[this.mode]===key){this.close();return}
      if(key==='Space'||key==='KeyE'||key==='Enter'){
        const button=this.wrap.querySelector<HTMLButtonElement>('[data-primary]')
        if(button)button.click()
      }
      return
    }
    const command:Record<string,string>={KeyE:'interact',Enter:'interact',KeyF:'car',KeyX:'bicycle',Space:'jump',KeyV:'ride',KeyM:'map',KeyJ:'journal',KeyB:'bag',KeyC:'photo',KeyP:'menu',KeyG:'guide',KeyH:'wave',KeyT:'repair',KeyZ:'center'}
    if(command[key])this.action(command[key])
  }
  close(){
    const player=this.player
    const ticket=this.s.outing.ticket
    if(this.game instanceof Screening&&ticket&&ticket.elapsed>=filmFor(ticket.hall).length)finishFilm(this.s)
    this.game?.dispose()
    this.game=undefined
    this.dining?.dispose()
    this.dining=undefined
    this.menu=undefined
    this.result=undefined
    this.hud.maps.release()
    player.fishing.hide()
    this.photo.clear()
    player.view='walk'
    if(this.beforeView){
      this.s.heading=this.beforeView.heading
      player.lookAt(this.beforeView.yaw)
      this.beforeView=undefined
    }
    player.camera.zoom=1
    player.camera.updateProjectionMatrix()
    this.mode=''
    this.wrap.hidden=true
    this.wrap.innerHTML=''
    el('hud').hidden=false
    this.controls.reset()
    player.updateBody(this.time,.016)
    this.hud.render(this.time,true)
    this.persist()
  }
  persist(){
    if(!save(this.s))this.hud.toast('本地空间不足，进度暂时保留在本页')
  }
  private open(mode:string,title:string,content:string) {
    this.mode=mode
    this.hud.dismissArrival()
    this.stopping=undefined
    this.setSprint(false)
    this.player.stop()
    if(!this.player.driving)this.player.cancel()
    this.controls.reset()
    el('hud').hidden=true
    this.wrap.hidden=false
    this.wrap.className=mode
    this.wrap.innerHTML=(this.canLook||mode==='dialogue'||mode==='fish'||mode==='arcade'||mode==='screening'||mode==='seated'||mode==='fitting')?content:`<section role="dialog" aria-label="${title}" aria-modal="true" class="panel">
      <header><h2>${title}</h2><button data-action="close" class="cross" aria-label="关闭">${icon('close',23)}</button></header>
      <div class="content">${content}</div>
    </section>`
  }
  private guide(target:Point){
    if(!this.player.guide(target))this.hud.toast(this.player.driving?'暂无驾车路线，请开到附近道路或下车步行':'暂时找不到路线，可在地图选择直接到达')
    else if(this.player.driving)this.hud.toast('跟随小地图路线自行驾驶',true)
  }
  private goToObjective(auto:boolean) {
    this.player.cancel()
    this.s.pin=null;this.s.waypoint=null
    const task=goal(this.s)
    this.selected=this.s.stage>=story.length&&!this.s.delivery?'dessert':task?.key??'dessert'
    if(auto){
      const p=this.selected===task?.key?task.point:places[this.selected]
      this.close()
      this.guide(p)
    }else this.map()
  }
  private setSprint(active:boolean){
    this.controls.touchSprint=active
    const dash=el('dash')
    dash.classList.toggle('on',active)
    dash.setAttribute('aria-pressed',String(active))
  }
  private vehicle(kind:VehicleKind){
    const p=this.player,s=this.s,label=vehicleNames[kind]
    if(!p.mounted&&retailSpot(s.position)){
      this.hud.toast('请先走出店铺，到车库或路边再用车',true)
      return
    }
    if(p.escalator||floorIndex(s.position)>0){
      this.hud.toast('请步行到首层或车库再用车',true)
      return
    }
    if(p.recovering||p.loose?.moving){
      this.stopping=undefined
      if(!p.recovering)this.hud.toast('请等车停稳',true)
      return
    }
    if(p.driving&&p.motor.rollover.tipped){
      this.stopping=undefined
      this.hud.toast('停稳后按 T 或点「扶正并修复」',true)
      return
    }
    if(p.mounted&&p.speed>=.45){
      this.stopping=kind
      p.brake()
      this.hud.toast(p.transport===kind?'正在刹车，停稳后下车':'正在刹车，停稳后换车',true)
      return
    }
    this.stopping=undefined
    const {x,z}=s.position
    if(!p.toggleRide(kind)){
      this.hud.toast(kind==='car'?'这里无法上车，请移到开阔路面':'请落地后再骑车',true)
      return
    }
    this.setSprint(false)
    const touch=document.body.classList.contains('touch')
    const far=Math.hypot(s.position.x-x,s.position.z-z)>9
    if(kind==='car')this.sound.effect('door')
    else if(p.ride)this.sound.effect('bell')
    const help=touch?'上推前进 · 下拉减速倒车':'W 前进 · S 减速倒车 · 空格刹车'
    const car=mhParked(s),pass=p.driving&&inMaohe(s.position)&&passLeft(s)
    const parked=car?parkingArea(car.center)+' · 地图或背包可找车':p.parked?'已停好'+label:'已下车，附近没有停车空间'
    const aboard=pass?'观影停车券剩 '+pass+' 分钟 · 出口自动核销':(far?'已在'+streetName(s.position)+'上车 · ':'')+help
    this.hud.toast(p.mounted?aboard:parked,true)
    this.hud.render(this.time,true)
    this.persist()
  }
  private market(basket=false){
    const spot=retailSpot(this.s.position)
    if(spot?.kind!=='market')return
    const wrap=this.wrap.querySelector('.content')
    const content=marketPage(this.s,this.section,basket,spot.register,spot.branch)
    if(this.mode==='market'&&wrap){
      const top=wrap.scrollTop
      wrap.innerHTML=content
      wrap.scrollTop=top
    }else this.open('market',spot.branch==='maohe'?'嘉荣超市 · 茂和 1F':spot.branch==='longxing'?'惠顺多超市 · 龙兴广场':'惠顺多超市 · B1',content)
  }
  private cinema(key=''){
    const s=this.s,spot=retailSpot(s.position)
    const local=spot?.kind==='cinema',zhongyu=local&&spot.venue==='zhongyu'
    const title=zhongyu?'中娱国际巨幕影城':local?'文光 LED 影城':'万达影城'
    if(!local&&(spot?.kind!=='shop'||spot.shop.id!=='cinema'))return
    if(key==='snacks'){
      if(local)this.open('shop',title,foodBooth('爆米花套餐',s.coins))
      else this.open('shop','影城卖品部',shopPage(spot.shop,s))
      return
    }
    const before=this.office.choosing
    if(!key)this.office=new BoxOffice(local?spot.venue:undefined)
    const action=this.office.action(s,key)
    if(action==='admit'&&s.outing.ticket){
      this.open('screening','放映厅','<section id="projection" aria-label="放映厅"></section>')
      this.game=new Screening(s.outing.ticket,this.controls,this.sound,()=>{recordFilm(s);this.persist()})
      return
    }
    if(action==='bought')this.sound.effect('pop')
    if(action==='bought'||key==='release')this.persist()
    const page=this.office.page(s),panel=this.wrap.querySelector('.content')
    if(this.mode==='cinema'&&before&&this.office.choosing&&panel){
      const top=panel.scrollTop
      panel.innerHTML=page
      panel.scrollTop=top
    }else{
      this.open('cinema',title+(this.office.choosing?' · 选厅选座':zhongyu?' · 茂和':local?' · 嘉燕':' · 化州店'),page)
    }
  }
  private ordering(key=''){
    const s=this.s,menu=this.menu
    if(!menu)return
    if(menu.action(s,key)==='sit'){
      this.persist()
      this.open('seated','用餐','<section id="dining" aria-label="用餐"></section>')
      this.dining=new Dining(s,this.player,this.sound,()=>this.persist())
      return
    }
    if(key==='clear-dish')this.persist()
    const panel=this.wrap.querySelector('.content')
    if(this.mode==='ordering'&&panel){
      const top=panel.scrollTop
      panel.innerHTML=menu.page(s)
      panel.scrollTop=top
    }else this.open('ordering',tenants[menu.shop.id]+' · '+floorName(menu.shop.floor),menu.page(s))
  }
  private fit(source:Shop|'bag'|'market'){
    this.open('fitting','试穿','<section id="fitting" role="dialog" aria-label="试穿与换装" aria-modal="true"></section>')
    this.game=new Fitting(this.s,source,()=>{
      this.player.actor.dress(this.s.outfit,this.s.shoes)
      this.sound.effect('pop')
      this.persist()
    })
  }
  private directory(filter='all'){
    const html=directoryPage(mallTargets,floorIndex(this.s.position),filter)
    if(this.mode==='directory'){
      const content=this.wrap.querySelector<HTMLElement>('.content')!
      content.innerHTML=html
      content.scrollTop=0
    }else this.open('directory','商场导览',html)
  }
  private interact(){
    const s=this.s,p=this.player
    if(p.escalator)return
    if(p.board()){this.hud.render(this.time,true);return}
    if(p.lift!==undefined){
      const floor=floorIndex(s.position),mh=inMaohe(s.position)
      const glass=mh&&p.lift===mhGlass.x
      this.open('lift',(glass?'茂和观光梯':mh?'茂和购物中心':'万达广场')+' · 选择楼层',(glass?mhFloors:mh?mhLevels:layers).slice().reverse().map(i=>
        `<button data-action="lift-${i}" ${i===floor?'disabled':''}><b>${floorName(i)}</b><span>${mh?mhLevelName(i):departments[i+2]}</span>${i===floor?'当前层':icon('enter',18)}</button>`
      ).join('')+(glass?'<p class="notes">去 B1 停车场请换乘 3 号梯。</p>':'')+button(mh?'plaza-guide':'mall-directory','商场导览 · 找店铺'))
      return
    }
    const store=p.mounted?undefined:retailSpot(s.position)
    if(store?.kind==='kart'||store?.kind==='claw'){
      this.open('arcade',store.title,'<section id="cabinet" aria-label="'+store.title+'"></section>')
      this.game=new Arcade(store.kind,s,this.controls,this.sound,()=>this.persist())
      return
    }
    if(store?.kind==='cinema'){this.cinema();return}
    if(store?.kind==='market'){
      this.section=store.section
      this.market(store.register&&pieces(s.mall.cart)>0)
      return
    }
    if(store?.kind==='maohe'&&store.meal){
      this.open('shop',store.meal,foodBooth(store.meal+' · 招牌套餐',s.coins))
      return
    }
    if(store?.kind==='shop'){
      if(isBoutique(store.shop.id)){this.fit(store.shop);return}
      if(store.shop.id==='cinema'){this.cinema();return}
      if(seatedDining(store.shop)){this.menu=new Menu(store.shop);this.ordering();return}
      this.open('shop',tenants[store.shop.id],shopPage(store.shop,s))
      return
    }
    const near=nearby(s)
    if(p.driving){this.vehicle('car');return}
    if(p.byVehicle&&(!near||p.loose)){this.vehicle(p.byVehicle);return}
    if(!near&&p.ride){this.vehicle(p.rider.bicycle?'bicycle':'scooter');return}
    if(!p.mounted&&atMaoheGuide(s.position)){
      this.open('shop','茂和购物中心 · 导览',maoheGuide(s))
      return
    }
    const plaza=guideAt(s.position)
    if(!near&&!p.mounted&&plaza){
      const booth=atCounter(s.position)
      if(booth)this.open('shop',plaza.name+' · 小吃摊',foodBooth(booth.label,s.coins))
      else this.open('shop',plaza.name+' · 导览',plazaGuide(plaza))
      return
    }
    if(!near){this.hud.toast('靠近街坊、店铺或地标后再互动');return}
    p.cancel()
    if(p.ride)p.toggleRide(p.rider.bicycle?'bicycle':'scooter')
    if(near.kind==='tree'&&!s.picked.includes(near.index)){
      this.action('pick-'+near.index)
      return
    }
    if(near.kind==='place'){
      const q=places[near.key]
      s.heading=Math.atan2(q.x-s.position.x,q.z-s.position.z)
    }
    const page=conversation(s,near)
    if(page.face)p.talkTo(vendor(page.face))
    this.open('dialogue',page.name,dialogue(page))
  }
  private view(tower=false,school=false){
    const p=this.player,s=this.s
    if(!this.beforeView)this.beforeView={yaw:s.yaw,heading:s.heading}
    p.view=tower?'tower':'photo'
    if(tower)p.lookAt(-2.151,.195)
    if(school){
      const dx=temple.x-20*Math.sin(temple.a)-s.position.x,dz=s.position.z-temple.z+20*Math.cos(temple.a)
      const yaw=Math.atan2(dx,dz)
      s.heading=-yaw
      p.lookAt(yaw,-.077)
      p.camera.zoom=.914
      p.camera.updateProjectionMatrix()
      p.photoHero=true
      p.wave()
    }
    this.open(p.view,'相机',this.photo.overlay(tower,p.photoHero))
  }
  afterRender() {
    if(!this.photo.requested)return
    const cruising=this.mode==='cruise',boat=this.player.boat
    const water=cruising?boat.cruise.location:this.mode==='boat'?boat.location:undefined
    const school=this.photo.take(this.mode==='aerial'?this.player.aerial:undefined,water,cruising)
    this.sound.effect('camera')
    el('flash').animate([{opacity:1},{opacity:0}],{duration:334})
    if(water){this.hud.toast('江上留影已收进手账');this.persist();return}
    this.open('preview',school?'学宫留影完成':'已收进手账',this.photo.preview())
    this.persist()
  }
  private cookPage(){
    this.open('cook','兰姨糖水铺',kitchen(this.order,this.ingredients))
  }
  private finish(label:string){
    this.close()
    this.sound.effect('pop')
    this.hud.toast(label)
  }
  private shopAction(key:string,index:number){
    const s=this.s
    switch(key){
      case 'pick':
        if(harvest(s,index)){
          this.player.wave()
          this.finish(`采到一颗化橘红 · 背包里有 ${s.fruit} 颗`)
        }else this.close()
        break
      case 'pet':
        this.life.petTime=this.time+2.31
        this.player.wave()
        if(!s.cats.includes(index)){
          s.cats.push(index);s.coins+=3
          this.finish(`小猫蹭了蹭你的手 · +3 金币   ${s.cats.length} / 3`)
        }else this.finish('呼噜呼噜……它还认得你！')
        break
      case 'meal':
        if(eat(s,index))this.finish('体力已回满 · 95 秒内奔跑不消耗体力')
        else this.hud.toast('金币不够，钓鱼、送糖水都能赚金币')
        break
      case 'pic':this.open('preview','橘城留影',this.photo.preview(index));break
      case 'add': {
        if(foods[index]!==menu[this.order].ingredients[this.ingredients.length]){
          this.hud.toast('再看看配方，下一样是'+menu[this.order].ingredients[this.ingredients.length])
          return
        }
        this.ingredients.push(index)
        this.sound.effect('pop')
        this.cookPage()
        break
      }
    }
  }
  visit(){
    const url=new URL(location.href)
    const stop=linkedStop(url.searchParams.get('visit'))
    if(!stop||this.mode)return
    this.map(false,stop)
    // Reloading later should resume normal play, even inside the mall.
    url.searchParams.delete('visit')
    history.replaceState(history.state,'',url)
  }
  private map(custom=false,initial?:typeof mallStops[number]) {
    this.open('map','化州城区',`<div class="map-wrap">${this.hud.maps.html()}</div>
      <div class="map-notes">点选建筑查看轮廓来源 · 拖动或缩放<span>深色为资料轮廓，浅色为补建 · 游戏地图</span></div>`)
    this.hud.maps.drawLarge(custom&&this.s.waypoint?this.s.waypoint:this.selected,
      ()=>this.hud.toast('请选择城区边界内的位置'),initial)
  }
  action(key:string){
    const p=this.player,s=this.s,g=goal(s)
    if(p.recovering&&['jump','wave','sprint','repair','car','ride','bicycle','guide','interact','go'].includes(key))return
    if(this.mode==='map'&&this.hud.maps.choice.airOnly&&['travel','pin','go'].includes(key))return
    if(!['jump','wave','close'].includes(key))this.sound.effect('tap')
    if(this.game instanceof Fitting&&key!=='close')this.close()
    if(key==='plaza-night'&&this.mode==='shop'&&(guideAt(s.position)||atMaoheGuide(s.position))){
      this.photo.previewNight();this.view();return
    }
    if(key==='plaza-guide'){
      const site=guideAt(s.position)
      if(atMaoheGuide(s.position))this.open('shop','茂和购物中心 · 导览',maoheGuide(s))
      else if(site)this.open('shop',site.name+' · 导览',plazaGuide(site))
      return
    }
    if(key==='mh-return'){
      const car=mhParked(s),door=car&&doorSpace(car,[])
      if(door){
        s.pin=null;s.waypoint=door;this.close()
        if(p.byVehicle)this.hud.toast('爱车就在身边，点「上车」即可继续驾驶')
        else this.guide(door)
      }
      return
    }
    if(this.mode==='shop'&&key.startsWith('via-')){
      const stop=linkedStop(key.slice(4))
      if(stop){s.pin=null;s.waypoint=stop.point;this.close();this.guide(stop.point)}
      return
    }
    if(key==='mall-directory'){this.directory();return}
    if(this.mode==='directory'&&key.startsWith('stores-')){this.directory(key.slice(7));return}
    if(key==='to-order'||key==='to-movie'){
      if(key==='to-movie'&&s.outing.ticket?.venue){
        this.close()
        const spot=retailSpot(s.position),venue=s.outing.ticket.venue
        if(spot?.kind==='cinema'&&spot.venue===venue)this.interact()
        else{s.pin=null;s.waypoint=linkedStop(venue==='zhongyu'?'mh-cinema':'wg-cinema')!.point;this.guide(s.waypoint)}
        return
      }
      const id=key==='to-movie'?'cinema':s.outing.order?.place
      const floor=key==='to-movie'?3:id&&restaurant(id)?.floor
      const target=id&&floor!==undefined&&shopStops.find(v=>v.name==='万达 '+floorName(floor)+' · '+tenants[id])
      const inside=retailSpot(s.position)
      if(target&&inside?.kind==='shop'&&inside.shop.floor===floor&&inside.shop.id===id){
        this.close();this.interact()
      }else if(target){s.pin=null;s.waypoint=target.point;this.close();this.guide(target.point)}
      return
    }
    if(this.mode==='ordering'&&key!=='photo'&&key!=='close'){this.ordering(key);return}
    if(this.mode==='cinema'&&key!=='photo'&&key!=='close'){this.cinema(key);return}
    if((this.mode==='directory'&&key.startsWith('visit-'))||(this.mode==='market'&&key==='to-register')){
      const spot=retailSpot(s.position)
      const target=key!=='to-register'?mallTargets[Number(key.slice(6))]:
        spot?.kind==='market'&&spot.branch==='maohe'?linkedStop('mh-till'):
        spot?.kind==='market'&&spot.branch==='longxing'?linkedStop('lx-till'):mallTargets.find(v=>v.name==='万达超市收银台')
      if(target){
        s.pin=null;s.waypoint=target.point
        this.close()
        this.guide(target.point)
      }
      return
    }
    if(this.mode==='market'&&key!=='close'){
      const [action,n]=key.split('-'),i=Number(n)
      if(action==='pay'){
        const spot=retailSpot(s.position)
        if(spot?.kind!=='market')return
        const order=checkout(s,spot.branch==='maohe')
        if(order){
          this.persist()
          this.sound.effect('pop')
          this.open('receipt','购物小票',receipt(order,spot.branch))
        }
      }else if(action==='put'||action==='less'){
        if(changeCart(s.mall,i,action==='put'?1:-1))this.persist()
        this.market(!!this.wrap.querySelector('[data-action="pay"]'))
      }else{
        if(action==='shelf')this.section=i
        this.market(action==='basket')
      }
      return
    }
    if(this.mode==='bag'&&key.startsWith('use-')){
      const index=Number(key.slice(4))
      if(useItem(s,index)){
        this.sound.effect('pop')
        this.persist()
        this.open('bag','橘城手账',journal(s,'bag'))
      }else this.hud.toast('体力或畅跑时间已满，稍后再用')
      return
    }
    if(this.mode==='lift'&&key.startsWith('lift-')){
      const floor=Number(key.slice(5))
      if(p.takeLift(floor)){
        this.finish(floorName(floor)+' · '+(inMaohe(s.position)?mhLevelName(floor):departments[floor+2]))
      }
      return
    }
    if(key.startsWith('weather-')){
      const mode=key.slice(8)
      if(!validWeather(mode))return
      s.weather=mode
      this.persist()
      for(const button of document.querySelectorAll<HTMLButtonElement>('.weather-options button'))
        button.setAttribute('aria-pressed',String(button.dataset.action===key))
      return
    }
    if(key.startsWith('marker-')||key.startsWith('stamp-')){
      this.selected=key.split('-')[1] as Place
      this.map()
      return
    }
    if(/^(pick|pet|meal|add|pic)-\d+$/.test(key)){
      const [verb,arg]=key.split('-')
      this.shopAction(verb,Number(arg));return
    }
    switch(key){
      case 'repair':{
        if(!p.driving||this.mode)break
        const tipped=p.motor.rollover.tipped
        if(!p.canRepair){this.hud.toast(p.speed>=.45||tipped?'请等车辆停稳':'车身完好',true);break}
        if(!p.repair()){this.hud.toast('附近车位被占用，请稍后重试',true);break}
        this.stopping=undefined
        p.lookAt(Math.PI-s.heading,.237)
        this.hud.toast(tipped?'车辆已扶正并修复':'车身已修复',true)
        this.hud.render(this.time,true)
        this.persist()
        break
      }
      case 'jump': if(p.mounted)p.brake();else p.jump();break
      case 'wave':
        if(p.mounted)this.sound.effect(p.driving?'horn':'bell')
        else p.wave()
        break
      case 'center':p.lookAt(Math.PI-s.heading,p.driving?.237:.068);break
      case 'sprint':this.setSprint(!this.controls.touchSprint);break
      case 'ride':this.vehicle('scooter');break
      case 'car':case 'bicycle':this.vehicle(key);break
      case 'close':this.close();break
      case 'map':
      case 'objective':
        if(key==='objective'){p.cancel();s.pin=null;s.waypoint=null}
        this.selected=goal(s)?.key??'home'
        this.map(true);break
      case 'unpin':p.cancel();s.pin=null;s.waypoint=null;this.close();break
      case 'travel':{
        const target=this.hud.maps.choice
        s.pin=null;s.waypoint=null
        p.travel(target.key,target.point,target.yaw,target.pitch,target.portrait)
        this.finish('已到达 · '+target.name)
        break
      }
      case 'pin':
      case 'go':{
        p.cancel()
        const selection=this.hud.maps.choice
        const cancel=key==='pin'&&this.hud.maps.isPinned
        s.pin=null;s.waypoint=null
        const storyGoal=goal(s)
        const active=key==='go'&&!!selection.key&&selection.key===storyGoal?.key
        if(!cancel&&!active){
          if(selection.key)s.pin=selection.key
          else s.waypoint=selection.point
        }
        this.close()
        if(key==='go')this.guide(active&&storyGoal?storyGoal.point:selection.point)
        break
      }
      case 'climb':{
        const top={x:-561,z:183.53}
        s.waypoint=top;s.pin=null;this.close();this.guide(top);break
      }
      case 'water-show':
        if(s.minutes<1140||s.minutes>=1320)sleepUntil(s,1140)
        this.close()
        p.travel('show')
        this.hud.toast('鉴江水秀 · 按 C 可以拍照')
        this.persist()
        break
      case 'train':
        this.close()
        p.travel(null,platformView)
        p.lookAt(-2.249,.037)
        s.heading=Math.PI+2.249
        this.life.train.trip.call()
        this.hud.toast('列车即将进站 · 请在黄线内观赏')
        this.persist()
        break
      case 'to-show':
        s.waypoint=null;s.pin='show';this.close();this.guide(places.show);break
      case 'to-pier':
        s.waypoint=null;s.pin='pier';this.close();this.guide(places.pier);break
      case 'to-drum':
        s.waypoint=null;s.pin='drum';this.close();this.guide(places.drum);break
      case 'guide':
        if(this.mode){this.goToObjective(true);break}
        if(p.guiding)p.cancel()
        else if(g)this.guide(g.point)
        break
      case 'cancelGuide':p.cancel();break
      case 'interact':this.interact();break
      case 'bag':case 'stamps':case 'album':case 'journal':
        this.open(key,'橘城手账',journal(s,key));break
      case 'task-go':this.goToObjective(true);break
      case 'task-map':this.goToObjective(false);break
      case 'wardrobe':this.fit('bag');break
      case 'market-clothes':this.fit('market');break
      case 'cook':
        this.order=s.stage===0?0:(s.orders+1)%menu.length
        this.ingredients=[]
        this.cookPage()
        break
      case 'undo':this.ingredients.pop();this.cookPage();break
      case 'made':
        if(this.ingredients.length<3)return
        cook(s,this.order)
        this.finish(menu[this.order].title+'做好了 · 已放进背包')
        break
      case 'give-bowl':
        if(giveBowl(s)){
          this.finish('送到啦 · +10 金币   再找梁叔借竿钓鱼')
        }
        break
      case 'fish':
        this.lineTime=this.time+castDuration
        this.round++
        p.view='fish'
        p.fishing.cast(this.time)
        this.open('fish','鉴江垂钓',fishing())
        break
      case 'lift':{
        if(this.mode!=='fish'||this.result||this.time<this.lineTime)return
        const f=fishingScore((this.time-this.lineTime)*2.83,this.round)
        const next=s.stage===2
        const caught=f.success?catchFish(s,f.perfect,Math.random()):null
        const index=caught?fishTypes.indexOf(caught.name):-1
        this.sound.effect('splash')
        p.fishing.lift(this.time,index)
        this.result={at:this.time+reelDuration,content:catchResult(index,caught?.pay??0,f.perfect,next&&f.success)}
        this.wrap.querySelector('.angling')!.remove()
        this.persist()
        break
      }
      case 'deliver':
        if(s.delivery)this.finish('送达 · +'+deliver(s,s.delivery)+' 金币')
        break
      case 'sell':{
        const n=sell(s)
        this.finish(`卖出 ${n} 颗化橘红 · +${n*4} 金币`)
        break
      }
      case 'trade':
        if(tradeFruit(s)){
          this.finish('收下了一盒拖罗饼 · 去学宫拍张照片')
        }
        break
      case 'sleep':
        sleepUntil(s,510);this.finish('早晨！今天是第 '+s.day+' 天');break
      case 'evening':sleepUntil(s,1092);this.finish('晚风吹过鉴江，街灯亮起来了');break
      case 'rest':passTime(s,60);s.energy=100;this.finish('在树荫下歇了一会儿 · 体力已回满');break
      case 'feast':
        if(feast(s)){
          this.life.celebrate(this.time)
          p.view='feast'
          s.position={x:pavilion.x+1.94,z:pavilion.z+.12};s.heading=-.39
          p.lookAt(-.29,.084)
          this.open('dialogue','橘城小宴',dialogue({
            face:'park',name:'阿晴 · 橘城小宴',
            message:'清补凉、鉴江鱼，还有你带来的拖罗饼，齐啦！这套「藏青」送给你。以后想跑腿赚零花钱，记得回去找兰姨。',
            choices:[['开席 · 收下 38 枚金币','celebrate']],
          }))
          this.persist()
        }
        break
      case 'celebrate':
        this.life.celebrate(this.time)
        p.wave()
        this.finish('橘城小宴圆满收席 · 已解锁藏青套装')
        break
      case 'boat':
        p.view='boat'
        this.open('boat','开船游江',boatPanel())
        break
      case 'cruise':
        p.view='cruise'
        p.boat.cruise.board()
        this.open('cruise','鉴江夜游',cruisePanel())
        break
      case 'follow':{
        const c=p.boat.cruise
        c.cycleView()
        this.wrap.querySelector('button[data-action="follow"]')!.textContent=
          c.view==='bow'?'跟船视角':c.view==='follow'?'舱内视角':'船头视角'
        break
      }
      case 'next-view':p.boat.cruise.next();break
      case 'helm':(this.mode==='cruise'?p.boat.cruise:p.boat).center();break
      case 'anchor':{
        const button=el('anchor')
        button.setAttribute('aria-pressed',String(button.getAttribute('aria-pressed')!=='true'))
        break
      }
      case 'aerial':{
        const target=this.hud.maps.choice
        this.hud.maps.release()
        p.view='aerial'
        p.aerial.enter(this.hud.maps.focus,target.name,target.key==='show'?-.379:target.yaw,innerHeight>innerWidth)
        this.open('aerial','航拍',this.photo.overlay(false,false,p.aerial))
        break
      }
      case 'air-reset':p.aerial.reset();break
      case 'photo':this.view();break
      case 'tower':this.view(true);break
      case 'school-photo':this.view(false,true);break
      case 'lighting':case 'filter':case 'model':
        if(key==='lighting')this.photo.nextLight()
        else if(key==='model')p.photoHero=!p.photoHero
        else this.photo.cycle()
        this.wrap.innerHTML=this.photo.overlay(p.view==='tower',p.photoHero,p.view==='aerial'?p.aerial:undefined)
        break
      case 'zoom-in':case 'zoom-out':
        if(this.mode==='aerial'){p.aerial.zoom(key==='zoom-in'?-.49:.49);break}
        p.camera.zoom=Math.min(2.6,Math.max(.72,p.camera.zoom+(key==='zoom-in'?.19:-.19)))
        p.camera.updateProjectionMatrix();break
      case 'shutter':this.photo.requested=true;break
      case 'menu':this.open('menu','游戏菜单',settings(s));break
      case 'help':this.open(key,'操作说明',helpPage());break
      case 'sources':this.open(key,'地图资料与版权',sources());break
      case 'licenses':
        this.open(key,'资源清单与许可','<pre id="license-text"></pre>'+button('sources','返回资料','sub',true))
        el('license-text').textContent=fullLicenses()
        break
      case 'export-map':exportMap();break
      case 'music':case 'sound':
        s[key]=!s[key];this.sound.unlock();this.sound.sync()
        this.open('menu','游戏菜单',settings(s));this.persist();break
      case 'quality':
        s.quality=s.quality==='auto'?'high':s.quality==='high'?'low':'auto'
        this.open('menu','游戏菜单',settings(s));this.persist();break
      case 'fullscreen':
        if(!document.fullscreenEnabled){this.hud.toast('当前浏览器不支持全屏');return}
        void (document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen())
          .then(()=>{if(this.mode==='menu')this.open('menu','游戏菜单',settings(s))})
          .catch(()=>this.hud.toast('当前环境无法切换全屏'))
        break
      case 'home':
        s.pin=null;s.waypoint=null;p.travel(null);s.heading=Math.PI+.303
        p.lookAt(-.303);this.finish('已回到中山路')
        break
      case 'reset':
        this.open('reset','重新开始？',`<p class="notes">将清空这一份进度，包括金币、任务、鞋服和手账中的照片。已下载的照片会保留。</p>
          <div class="controls-row">${button('menu','保留存档','primary',true)}${button('new-game','清空并重新开始')}</div>`)
        break
      case 'new-game':
        if(this.mode==='reset'){
          p.resetTransport()
          s.carDents=p.motor.dents=undefined
          Object.assign(s,fresh(),{sound:s.sound,music:s.music,quality:s.quality,weather:s.weather})
          p.actor.dress(0)
          p.lookAt(-.303)
          this.close()
          this.started=false
        }
        break
    }
  }
  tick(t:number,wind:number){
    const dt=Math.min(.085,t-this.time)
    this.time=t
    if(redeemCinemaParking(this.s,this.player.motor.velocity)){
      this.hud.toast('中娱影城 · 已核销四小时停车券，免费出场',true)
      this.persist()
    }
    if(this.stopping){
      if(this.player.speed<.45)this.vehicle(this.stopping)
      else this.player.brake()
    }
    if(this.mode==='boat'){
      const c=this.controls,boat=this.player.boat
      const button=el('anchor')
      if(c.forward)button.setAttribute('aria-pressed','false')
      const stop=c.brake||button.getAttribute('aria-pressed')==='true'
      boat.advance(dt,c.horizontal,c.forward,stop,wind)
      updatePanel(boat,t,stop)
    }
    if(this.mode==='cruise'){
      const place=this.player.boat.cruise.location
      if(el('reach').textContent!==place)el('reach').textContent=place
    }
    if(this.mode==='aerial'){
      const c=this.controls,air=this.player.aerial
      air.pan(dt,c.horizontal,c.forward,c.sprint)
      const reading=el('flight-info')
      if(reading.textContent!==air.readout){
        reading.textContent=air.readout
        el('camera-place').textContent=air.title+'航拍'
      }
    }
    if(this.mode==='fish'){
      if(this.result){
        if(t>=this.result.at){
          this.open('result','鉴江垂钓',this.result.content)
          this.result=undefined
          this.sound.effect('pop')
        }
        return
      }
      const f=fishingScore(Math.max(0,t-this.lineTime)*2.83,this.round)
      const lift=el<HTMLButtonElement>('lift')
      if(t>=this.lineTime&&lift.disabled){lift.disabled=false;this.sound.effect('splash')}
      this.player.inZone=f.success
      lift.classList.toggle('bite',f.success)
      el('hit').style.left=f.target*100+'%'
      el('float').style.left=f.pos*100+'%'
    }
  }
}
