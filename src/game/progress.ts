import { equip, outfits, shoes } from './wardrobe.ts'
import { validWeather, type WeatherMode } from './weather.ts'
import { readDents, type Dents } from './damage.ts'
import { validRest, type RestingSide } from './rollover.ts'
import { vehicleBody, type Transport, type VehicleBody } from './driving.ts'
import { mallSave, type MallSave } from './shopping.ts'
import { movies, readTicket, type Ticket } from './cinema.ts'
import { readOrder, type Order } from './dining.ts'
import { passLeft } from './mhGarage.ts'
import { inBasement } from './mallLevels.ts'
import { currentShop } from './interiors.ts'
import { apart, clamp, distance, type Point } from './math.ts'
import { allPlaces, bounds, cats, home, places, stamps, trees, streetName, type Place } from './town.ts'

export const story = [
  {title:'初到橘城',hint:'去糖水铺找兰姨',place:'dessert',detail:'中山路上，朝鼓楼走几步，糖水铺就在左手边。兰姨正忙着备今晚的街坊宴，去搭把手吧。'},
  {title:'江风送凉',hint:'给梁叔送清补凉',place:'pier',detail:'过化州大桥后沿东堤路往北，梁叔在鉴江东岸钓鱼。趁清补凉还冰着，给他送去。'},
  {title:'愿者上钩',hint:'在鉴江钓一条鱼',place:'pier',detail:'在梁叔身边借根竿，浮漂进到绿色区域时提竿。今晚的鱼就靠你了。'},
  {title:'满枝青果',hint:'采摘三颗化橘红',place:'grove',detail:'去河西的果园找三棵挂果的树。化橘红的鲜果是青绿色，走近树下就能采摘。'},
  {title:'一篮橘香',hint:'把青果送到老街饼家',place:'cakes',detail:'把三颗新鲜化橘红捎给饼家的陈叔，再带上刚出炉的拖罗饼。'},
  {title:'红墙留影',hint:'在化州学宫拍照',place:'school',detail:'给街坊宴拍张纪念照。在学宫大成殿前打开相机，按快门将照片放进手账。'},
  {title:'街坊小宴',hint:'带拖罗饼去文光公园',place:'park',detail:'穿过江桥，到文光公园凉亭找阿晴。人到齐就开席，别忘了带上饼！'},
] as const
export const menu = [
  {title:'清补凉',ingredients:['椰奶','莲子','西瓜']},
  {title:'红豆沙',ingredients:['红豆','莲子','椰奶']},
  {title:'芋圆凉粉',ingredients:['凉粉','芋圆','椰奶']},
  {title:'西瓜芋圆',ingredients:['西瓜','椰奶','芋圆']},
] as const
export const foods=['红豆','椰奶','凉粉','西瓜','芋圆','莲子']
export const fishTypes=['罗非鱼','鲫鱼','鲤鱼','草鱼','金色锦鲤']
export const deliveries:Place[]=['drum','market','park','school','pier','tower','grove','cakes','noodles']
export const outfitPrices=outfits.map(item=>item.price)
export const slot='hz-real-v2'

export type Photo={place:string,day:number,time:string,data:string}
export type Progress = {
  day:number
  mall:MallSave
  outing:{ticket?:Ticket,order?:Order,seen:number[],meals:number,parkingUntil?:number}
  minutes:number
  coins:number
  energy:number
  boost:number
  fruit:number
  caught:number[]
  cats:number[]
  picked:number[]
  visited:Place[]
  outfit:number
  owned:number[]
  shoes:number
  ownedShoes:number[]
  stage:number
  orders:number
  delivery:Place|null
  recipe:number
  pin:Place|null
  waypoint?:Point|null
  position:Point
  transport:Transport
  parked?:VehicleBody
  carDents?:Dents
  carRest?:RestingSide
  heading:number
  yaw:number
  music:boolean
  sound:boolean
  weather:WeatherMode
  quality:'auto'|'high'|'low'
  photos:Photo[]
  totalMeters:number
  bonus:boolean
}
export function fresh():Progress{
  return {
    day:1,minutes:510,mall:mallSave(),outing:{seen:[],meals:0},coins:26,energy:100,boost:0,fruit:0,caught:[0,0,0,0,0],
    visited:[],cats:[],picked:[],stage:0,orders:0,recipe:0,delivery:null,owned:[0],outfit:0,ownedShoes:[0],shoes:0,pin:null,waypoint:null,
    position:{...home},transport:'foot',heading:Math.PI+.303,yaw:-.303,music:true,sound:true,weather:'auto',quality:'auto',photos:[],totalMeters:0,bonus:false,
  }
}

function indices(value:unknown,count:number){
  if(!Array.isArray(value))return []
  return Array.from(new Set<number>(value.filter(k=>Number.isInteger(k)&&k>=0&&k<count)))
}
function decodeState(raw:string|null,partial=false){
  if(!raw)return undefined
  try{
    const source=JSON.parse(raw)
    if(!source||typeof source!=='object')return undefined
    const {albumId,...game}=source
    if(partial&&(!game.position||game.day===undefined||game.minutes===undefined||game.stage===undefined))return undefined
    const s:Progress={...fresh(),...game}
    s.mall=mallSave(game.mall)
    const {ticket,order,meals,seen,parkingUntil}=game.outing??{}
    s.outing={seen:indices(seen,movies.length),meals:Number.isSafeInteger(meals)&&meals>=0&&meals<=999999?meals:0}
    const booking=readTicket(ticket),dinner=readOrder(order)
    if(booking)s.outing.ticket=booking
    if(dinner)s.outing.order=dinner
    const ints=[s.day,s.stage,s.orders,s.fruit,s.coins,s.recipe]
    if(!ints.every(n=>Number.isSafeInteger(n)&&n>=0)||s.stage>story.length||s.day<1||s.recipe>=menu.length)return undefined
    const numbers=[s.minutes,s.heading,s.yaw,s.energy,s.boost,s.position.x,s.position.z,s.totalMeters]
    if(!numbers.every(Number.isFinite)||s.minutes<0||s.minutes>=1440)return undefined
    if(s.position.x<bounds.west||s.position.x>bounds.east||s.position.z<bounds.north||s.position.z>bounds.south)s.position={...home}
    if(s.position.y!==undefined&&!Number.isFinite(s.position.y))delete s.position.y
    if(!['bicycle','scooter','car'].includes(s.transport))s.transport='foot'
    const car=s.parked
    if(car&&s.transport==='foot'&&['bicycle','scooter','car'].includes(car.kind)&&
      Number.isFinite(car.heading)&&Number.isFinite(car.center?.x)&&Number.isFinite(car.center?.z)&&
      (inBasement(car.center)||distance(s.position,car.center)<=42)){
      if(car.center.y!==undefined&&!Number.isFinite(car.center.y))delete car.center.y
      s.parked=vehicleBody(car.kind,{...car.center},car.heading)
      if(car.kind!=='car'&&(car.fallen===1||car.fallen===-1))s.parked.fallen=car.fallen
    }else delete s.parked
    if(passLeft(s,parkingUntil))s.outing.parkingUntil=parkingUntil
    const dents=readDents(s.carDents)
    if(dents)s.carDents=dents
    else delete s.carDents
    if(s.transport!=='car'||!validRest(s.carRest))delete s.carRest
    if(!allPlaces.includes(s.pin as Place))s.pin=null
    const dest=s.waypoint
    if(dest&&(!Number.isFinite(dest.x)||!Number.isFinite(dest.z)||dest.y!==undefined&&!Number.isFinite(dest.y)||dest.x<bounds.west||dest.x>bounds.east||dest.z<bounds.north||dest.z>bounds.south))s.waypoint=null
    if(s.stage<story.length||!deliveries.includes(s.delivery as Place))s.delivery=null
    if(!Array.isArray(s.visited)||!s.visited.every(k=>allPlaces.includes(k)))s.visited=[]
    s.visited=Array.from(new Set(s.visited))
    if(!Array.isArray(s.caught)||s.caught.length!==fishTypes.length||s.caught.some(x=>!Number.isSafeInteger(x)||x<0))s.caught=fresh().caught
    s.energy=clamp(s.energy,0,100)
    s.boost=clamp(s.boost,0,95)
    s.music=s.music!==false
    s.sound=s.sound!==false
    s.bonus=s.bonus===true
    s.picked=indices(s.picked,trees.length)
    s.cats=indices(s.cats,cats.length)
    s.owned=indices(s.owned,outfitPrices.length)
    if(!s.owned.includes(0))s.owned.unshift(0)
    s.ownedShoes=indices(s.ownedShoes,shoes.length)
    if(!s.ownedShoes.includes(0))s.ownedShoes.unshift(0)
    if(!s.ownedShoes.includes(s.shoes))s.shoes=0
    if(s.stage<story.length)s.owned=s.owned.filter(i=>i!==3)
    if(s.stage===story.length&&!s.owned.includes(3))s.owned.push(3)
    if(s.stage===4&&s.fruit<3)s.stage=3
    if(s.stage===3&&s.fruit>=3)s.stage=4
    if(!s.owned.includes(s.outfit))s.outfit=0
    if(!Array.isArray(s.photos))s.photos=[]
    s.photos=s.photos.slice(0,6).filter(pic=>typeof pic?.data==='string'&&/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(pic.data)
      &&typeof pic.place==='string'&&/^[\u3400-\u9fffA-Za-z0-9 ·]{1,24}$/.test(pic.place)&&Number.isSafeInteger(pic.day)&&pic.day>=1
      &&typeof pic.time==='string'&&/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(pic.time))
    if(!validWeather(s.weather))s.weather='auto'
    if(!['auto','high','low'].includes(s.quality))s.quality='auto'
    return {state:s,albumId:typeof albumId==='string'?albumId:undefined}
  }catch{return undefined}
}
export function readState(raw:string|null):Progress{
  return decodeState(raw)?.state??fresh()
}

// A full save is always independently readable, including by old builds.
// While the album is unchanged, checkpoint movement, settings and quests
// without repeatedly serializing megabytes of JPEGs on the render thread.
export const checkpoint=slot+'-progress'
let album:{id:string,photos:Photo[]}|undefined
function recordAlbum(id:string,photos:Photo[]){
  return {id,photos:photos.map(pic=>({...pic}))}
}
function matches(photos:Photo[],previous:Photo[]){
  return photos.length===previous.length&&photos.every(({day,time,place,data},i)=>{
    const old=previous[i]
    return old.day===day&&old.time===time&&old.place===place&&old.data===data
  })
}
if(typeof window!=='undefined')window.addEventListener('storage',e=>{
  if(e.key===slot||e.key===null)album=undefined
})

export function load(){
  album=undefined
  try {
    const raw=localStorage.getItem(slot)
    if(!raw){
      const old=readState(localStorage.getItem('hz-walk-v1'))
      return {...old,position:{...home},transport:'foot' as const,heading:Math.PI+.303,yaw:-.303,pin:null,waypoint:null}
    }
    const base=decodeState(raw)
    if(!base)return fresh()
    const {state,albumId}=base
    if(albumId&&state.photos.length){
      album=recordAlbum(albumId,state.photos)
      try{
        const recent=decodeState(localStorage.getItem(checkpoint),true)
        if(recent?.albumId===albumId)return {...recent.state,photos:state.photos}
      }catch{ /* The last full save still has the album and progress. */ }
    }
    return state
  }catch{return fresh()}
}
export function save(s:Progress){
  const photos=s.photos
  if(album&&matches(photos,album.photos)){
    try{
      localStorage.setItem(checkpoint,JSON.stringify({...s,photos:[],albumId:album.id}))
      return true
    }catch{ /* A browser at quota may still allow replacing the full save. */ }
  }
  const id=photos.length?Date.now().toString(36)+'-'+Math.random().toString(36).slice(2):undefined
  try{
    localStorage.setItem(slot,JSON.stringify(id?{...s,albumId:id}:s))
  }catch{return false}
  // Commit the new snapshot first. A stale checkpoint from a failed
  // cleanup, another tab or an interrupted write cannot apply to this ID.
  if(album)try{localStorage.removeItem(checkpoint)}catch{ /* optional */ }
  album=id?recordAlbum(id,photos):undefined
  return true
}
export function clockText(minutes:number) {
  return [Math.floor(minutes/60)%24,Math.floor(minutes%60)].map(k=>String(k).padStart(2,'0')).join(':')
}
export function passTime(s:Progress,minutes:number) {
  s.minutes+=minutes
  if(s.outing.parkingUntil&&!passLeft(s))delete s.outing.parkingUntil
  if(s.minutes>=1440){
    s.day+=Math.floor(s.minutes/1440)
    s.minutes%=1440
    s.picked=[]
  }
}
export function sleepUntil(s:Progress,time:number) {
  passTime(s,time>s.minutes?time-s.minutes:1440+time-s.minutes)
  s.energy=100
}
export function storyStep(s:Progress) {
  s.pin=null;s.waypoint=null
  s.stage=Math.min(story.length,s.stage+1)
  if(s.stage===3&&s.fruit>=3)s.stage=4
}
export function giveBowl(s:Progress){
  if(s.stage!==1)return false
  storyStep(s)
  s.coins+=10
  return true
}
export function tradeFruit(s:Progress){
  if(s.stage!==4||s.fruit<3)return false
  s.fruit-=3
  storyStep(s)
  return true
}
export function feast(s:Progress){
  if(s.stage!==6)return false
  sleepUntil(s,1118)
  storyStep(s)
  s.coins+=38
  if(!s.owned.includes(3))s.owned.push(3)
  return true
}
export function changeOutfit(s:Progress,index:number,buy=false){
  return equip(s,'outfit',index,buy)
}
export const stamped=(s:Progress)=>stamps.filter(k=>s.visited.includes(k)).length

export function goal(s:Progress):{title:string,hint:string,key:Place|null,point:Point,manual:boolean}|null {
  if(s.waypoint)return {title:'自选地点',hint:streetName(s.waypoint),key:null,point:s.waypoint,manual:true}
  if(s.pin){
    const spot=places[s.pin]
    return {title:'地图导航',hint:spot.name,key:s.pin,point:spot,manual:true}
  }
  if(s.delivery) return {title:'糖水外送',hint:'送'+menu[s.recipe].title+'到'+places[s.delivery].name,key:s.delivery,point:places[s.delivery],manual:false}
  const step=story[s.stage]
  if(step){
    let target:Point=places[step.place],hint:string=step.hint
    if(s.stage===3) {
      const available=trees.filter((_,i)=>!s.picked.includes(i)).sort((a,b)=>distance(a,s.position)-distance(b,s.position))
      if(available.length){
        target=available[0]
        hint='采摘化橘红  '+s.fruit+' / 3'
      }else {
        target=places.home
        return {title:'果园歇息',hint:'回家睡到明早再采摘',key:'home',point:target,manual:false}
      }
    }
    return {title:step.title,hint,key:step.place,point:target,manual:false}
  }
  const k=stamps.find(key=>!s.visited.includes(key))
  if(k) return {title:'橘城印记',hint:'去'+places[k].name+'集章',key:k,point:places[k],manual:false}
  return null
}

export type Nearby = {kind:'place',key:Place,name:string}|{kind:'tree',index:number,name:string}|{kind:'cat',index:number,name:string}
export const promptNames: Record<Place,string> = {
  square:'广场漫步',hotel:'在尖沙咀留影',show:'看水秀 · 乘画舫',
  station:'在站前留影',baosh:'登宝山',dongsh:'公园漫步',
  dessert:'和兰姨聊聊',pier:'找梁叔借竿或借船',arch:'逛逛步行街',drum:'走访鼓楼',school:'学宫留影',
  tower:'登塔望江',grove:'找芳姐卖果',market:'逛花衫铺',cakes:'逛老街饼家',home:'回家休息',noodles:'来份簸箕炊',park:'到凉亭歇脚',
}
export function nearby(s:Progress):Nearby|null {
  const p=s.position
  for(const [i,t] of trees.entries())if(distance(p,t)<2.68)return {kind:'tree',index:i,name:s.picked.includes(i)?'查看果树':'采摘化橘红'}
  for(const [i,c] of cats.entries())if(distance(p,c)<2.36)return {kind:'cat',index:i,name:'摸摸小猫'}
  const interior=currentShop(p)?.key
  for(const key of allPlaces){
    const radius=key==='school'?8:key==='tower'?6.4:key==='drum'?4.8:key==='arch'?3.8:3.05
    if(interior!==key&&distance(p,places[key])>radius)continue
    let name=promptNames[key]
    if(key===s.delivery)name='交付'+menu[s.recipe].title
    if(key==='pier'&&s.stage===1)name='送上清补凉'
    if(key==='cakes'&&s.stage===4)name='交给陈叔三颗青果'
    if(key==='park'&&s.stage===6)name='参加街坊宴'
    return {kind:'place',key,name}
  }
  return null
}

export function arrive(s:Progress) {
  const newStamps:Place[]=[]
  if(s.waypoint&&!apart(s.waypoint,s.position)&&distance(s.waypoint,s.position)<2.61)s.waypoint=null
  for(const key of allPlaces){
    const radius=key==='school'||key==='tower'?8.5:4.5
    if(distance(s.position,places[key])>radius)continue
    if(s.pin===key&&distance(s.position,places[key])<2.6)s.pin=null
    if(s.visited.includes(key))continue
    s.visited.push(key)
    if(stamps.includes(key))newStamps.push(key)
  }
  return newStamps
}
export function harvest(s:Progress,index:number) {
  if(!trees[index]||s.picked.includes(index))return false
  s.picked.push(index)
  s.fruit++
  if(s.stage===3&&s.fruit>=3)storyStep(s)
  return true
}
export function sell(s:Progress) {
  const reserved=s.stage===3||s.stage===4?3:0
  const count=Math.max(0,s.fruit-reserved)
  s.fruit-=count
  s.coins+=count*4
  return count
}
export function eat(s:Progress,cost:number) {
  if(!Number.isSafeInteger(cost)||cost<=0||s.coins<cost)return false
  s.coins-=cost
  s.energy=100
  s.boost=95
  return true
}
export function deliver(s:Progress,key:Place){
  if(s.delivery!==key)return 0
  const pay=12+Math.round(distance(places.dessert,places[key])/65)
  s.delivery=null
  s.pin=null
  s.coins+=pay
  s.orders++
  return pay
}
export function cook(s:Progress,recipe:number) {
  if(!menu[recipe])return
  if(s.stage===0) storyStep(s)
  else if(s.stage>=story.length&&!s.delivery){
    s.recipe=recipe
    s.delivery=deliveries[s.orders%deliveries.length]
    s.pin=null
  }
}
export function fishingScore(phase:number,round:number) {
  const target=.32+.36*((round*7+3)%8)/7
  const pos=.5-.48*Math.cos(phase)
  return {pos,target,success:Math.abs(pos-target)<=.158,perfect:Math.abs(pos-target)<=.043}
}
export function catchFish(s:Progress,perfect:boolean,random:number) {
  const index=perfect&&random>.61?4:clamp(Math.floor(random*4),0,3)
  const pay=(index===4?16:5+index)+(perfect?3:0)
  s.coins+=pay
  s.caught[index]++
  if(s.stage===2)storyStep(s)
  return {name:fishTypes[index],pay}
}
