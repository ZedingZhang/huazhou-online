import { inside, local, nearestRoad, parks, schoolLot, schoolSquare, marketLot } from '../geo/city.ts'
import { floorIndex, floorName, inBasement, rampAt } from './mallLevels.ts'
import { atMaohe, inMaohe } from './maohe.ts'
import { atPlaza } from './plazas.ts'
import { atWanda } from './wanda.ts'
import { inPrecinct } from './huacheng.ts'
import { minzhu } from './minzhu.ts'
import { courtyardLevel, pondZ, pools } from './academy.ts'
import { roadHeight } from './underpass.ts'
import { arena, arenaGround, nearArena, southStair } from './kangjing.ts'
import { forecourt, parkGround, platformHeight, stationHeight, street, onStreet, market } from './sites.ts'
import { distance, type Point } from './math.ts'
export { bounds } from '../geo/city.ts'
export { cameraClearance, constrain, isClear, obstacles, overhang, prop, resetTown, wall } from './physics.ts'
export { route, buildGrid } from './navigation.ts'

export { street, onStreet, market }
export const drum={x:-485.05,z:-290.15,a:.268}
// The drum tower island has two planted segments flanking a clear through path.
export const drumIsland={radius:13.42,passage:1.94,spring:2.43,depth:5.7,wall:8.15,parapet:4.81}
export const temple={x:-581,z:340,a:-.193}
export const academyPools=pools.map(({corner,arc})=>[corner,...arc].flatMap(p=>{
  const q=local(temple,temple.a,p.x,pondZ+p.z)
  return [q.x,q.z]
}))
export const pagoda={x:1205.64,z:1353.5}
export const pavilion={x:1229,z:1261}
export const promenade={x:93,z:-375}
export const hotel={x:-121,z:-694}
export const civicSquare={x:339.4,z:-1494.5,a:.009}
export const orchard={x:-2040,z:510}
export const jetty={x:98,z:-492}
export const home=onStreet(.53,7.5)
export const trees:Point[]=Array.from({length:9},(_,i)=>({x:orchard.x-12+(i%3)*8,z:orchard.z-8+Math.floor(i/3)*8}))
export const places = {
  dessert: {name:'兰姨糖水铺', ...onStreet(-6.32,-9.75), icon:'bowl', desc:'中山路西侧的小铺，清补凉和红豆沙是兰姨的拿手活。'},
  arch: {name:'民主路步行街', ...local(minzhu,minzhu.a,0,8.53), icon:'gate', desc:'陵园路口往北，檐下挂着“民主街”金字匾。穿过牌楼，沿民主路向北走到鼓楼路。'},
  drum: {name:'化州鼓楼', ...local(drum,drum.a,0,9.6), icon:'tower', desc:'中山路北端的环岛，红墙绿瓦，重檐翘角。'},
  school: {name:'化州学宫', ...local(temple,temple.a,0,8.49), icon:'gate', desc:'大成殿前的集章点。想从南面进学宫，可在地图搜「棂星门」。'},
  grove: {name:'化橘红体验园', x:orchard.x+16, z:orchard.z, icon:'fruit', desc:'金沙路附近的体验果园。到树下摘青果，芳姐会收购多出的果子。'},
  cakes: {name:'老街饼家', ...onStreet(6.32,3.25), icon:'cake', desc:'中山路东侧，陈叔把椰丝和果仁揉进拖罗饼里。'},
  market: {name:'三官塘市场', ...local(market,market.a,0,2.8), icon:'basket', desc:'河西老城的集市，来阿杰的档口换身衣服。'},
  pier: {name:'鉴江钓台', x:93, z:-492, icon:'fish', desc:'鉴江东堤，隔江就是两江交汇处。找梁叔借鱼竿，或开小艇看江景。'},
  tower: {name:'文光塔', x:1215.5, z:1377.5, icon:'tower', desc:'鉴江东岸的八角九层石塔，登高可见江水南流。'},
  park: {name:'文光公园', x:1229, z:1263.1, icon:'leaf', desc:'凉亭往南，沿江走过糖水摊，就能看到文光塔。'},
  show: {name:'鉴江水秀观景点', ...promenade,icon:'camera',desc:'站在东堤望向两江交汇处。可等候灯光水秀，或乘「鉴江一号」画舫夜游北京桥。'},
  hotel: {name:'星河国际假日酒店',x:-121,z:-600,icon:'tower',desc:'北岸尖沙咀的弧形高楼，楼下的广场可以看到罗江流入鉴江。'},
  square: {name:'市府广场',x:339.4,z:-1414,icon:'gate',desc:'走过府前路就是市府广场。向南沿广场南路走，能回到北京桥。'},
  station: {name:'化州站', ...forecourt, icon:'train', desc:'站前路南面是河茂线上的化州站。屋顶有站名和菱形架。看火车可按 E，也可以搜「化州站老站牌」。'},
  baosh: {name:'宝山公园', x:-500,z:183.53,icon:'leaf',desc:'从中山路往西，沿石阶登到纪念碑广场，也可以转入环山小径。'},
  dongsh: {name:'东山公园',x:928,z:-417,icon:'leaf',desc:'橘城中路东侧的儿童主题公园。沿树荫下的小径步行，经过活动场和休息区。'},
  home: {name:'中山路住处', ...onStreet(-6.32,16.25), icon:'house', desc:'沿糖水铺往南走，在文仙路口前回家休息。'},
  noodles: {name:'巷口小食', ...onStreet(6.32,-16.25), icon:'bowl', desc:'韭菜油拌簸箕炊，趁热来一碟。'},
} as const
export type Place=keyof typeof places
export const allPlaces=Object.keys(places) as Place[]
export const cats:Point[]=[onStreet(6,13.68),local(market,market.a,8.7,5),{x:1210,z:1275}]
export const stamps:Place[]=['dessert','arch','drum','school','grove','pier','tower','park']
export const bearings:Record<Place,number>={
  square:-.009,hotel:0,show:-.789,
  station:Math.PI-.1274,baosh:-Math.PI/2,dongsh:-.513,
  dessert:-1.86,home:-1.86,cakes:1.268,noodles:1.268,arch:-minzhu.a,school:.193,drum:-.268,grove:-1.57,
  pier:-1.54,tower:-.39,park:0,market:-.38,
}
export const groundHeight=(p:Point)=>{
  if(nearArena(p))return arenaGround(p)
  if(p.x< -483&&p.x> -673&&p.z>26&&p.z<219)return parkGround(p.x,p.z)
  if(p.x>1510&&p.x<1713&&p.z< -108&&p.z> -238)return stationHeight(p.x,p.z)
  if(distance(p,orchard)<30)return -.028
  if(distance(p,drum)<13.6)return .027
  if(Math.abs(p.x-jetty.x)<9&&Math.abs(p.z-jetty.z)<6.5)return .04
  if(distance(p,street)<29){const d=Math.abs((p.x-street.x)*Math.cos(street.a)-(p.z-street.z)*Math.sin(street.a));if(d>4.72&&d<13.82)return .036}
  if(Math.abs(p.x-temple.x)<60&&Math.abs(p.z-temple.z)<70){
    const dx=p.x-temple.x,dz=p.z-temple.z
    const x=dx*Math.cos(temple.a)-dz*Math.sin(temple.a)
    const z=dx*Math.sin(temple.a)+dz*Math.cos(temple.a)
    return courtyardLevel(x,z)
  }
  return roadHeight(p)
}
export const approach=(k:Place,meters=1.96):Point=>{
  const p=places[k],a=bearings[k]
  const lateral=['dessert','cakes','grove','noodles','market'].includes(k)?1.19:0
  return {x:p.x-Math.sin(a)*meters+Math.cos(a)*lateral,z:p.z+Math.cos(a)*meters+Math.sin(a)*lateral}
}
const parkNames=['宝山公园','东山公园','文光公园','化橘红体验园']
export function streetName(p:Point){
  if(atMaohe(p)&&rampAt(p))return '茂和 · 车库坡道'
  if(atMaohe(p))return inMaohe(p)?'茂和购物中心 · '+floorName(floorIndex(p)):'茂和购物中心'
  if(inBasement(p))return rampAt(p)?'万达 · 车库坡道':'万达车库 · '+floorName(floorIndex(p))
  if(floorIndex(p)>0)return '化州万达 · '+floorName(floorIndex(p))
  const mall=atWanda(p)??atPlaza(p)
  if(mall)return mall
  if(distance(p,arena)<58||Math.abs(p.x-arena.x)<32&&p.z>=southStair.start&&p.z< -1398)return '康景体育馆'
  if(platformHeight(p.x,p.z)>.001)return '化州站站台'
  if(Math.hypot(p.x-1596,p.z+200)<36)return '化州站'
  if(Math.abs(p.x-civicSquare.x)<83&&p.z< -1398&&p.z> -1526)return '市府广场'
  if(distance(p,promenade)<8.65)return '鉴江水秀观景点'
  if(distance(p,places.hotel)<35)return '尖沙咀'
  if(distance(p,drum)<12.5)return '化州鼓楼'
  if(distance(p,jetty)<11.4)return '鉴江钓台'
  if(distance(p,pagoda)<33)return '文光塔'
  if(inside(p.x,p.z,schoolLot))return '化州学宫'
  if(inside(p.x,p.z,schoolSquare))return '孔子文化广场'
  if(inside(p.x,p.z,marketLot))return '三官塘市场'
  for(let i=0;i<parks.length;i++)if(inside(p.x,p.z,parks[i]))return parkNames[i]
  const {lane,distance:d}=nearestRoad(p,true)
  if(lane&&d<11)return lane.name
  if(inPrecinct(p))return '绿景国际花城'
  if(lane&&d<29)return lane.name
  return p.x<0&&p.z< -524?'北岸':p.x>Math.max(0,p.z-.1)?'东山':p.z>545?'下郭':'河西老城'
}
