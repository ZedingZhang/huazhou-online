import type * as T from 'three'
import type { Point } from '../game/math.ts'
import { layout } from '../game/layout.ts'
import { greenery } from '../game/greenery.ts'
import { prepareGrid } from '../game/navigation.ts'
import GridWorker from '../game/raster.worker.ts?worker&inline'
import { baoshan, dongshan } from './parks.ts'
import { publicSquare, riverHotel } from './landmarks.ts'
import { maoheGarage } from './mhGarage.ts'
import { maoheCentre } from './maohe.ts'
import { plazas } from './plazas.ts'
import { plazaTime } from './plazaArt.ts'
import { huacheng } from './huacheng.ts'
import { buildStock } from './shopInteriors.ts'
import { buildGarage } from './garage.ts'
import { movingParts } from './escalators.ts'
import { shoppingPlaza } from './wanda.ts'
import { kangjing } from './kangjing.ts'
import { passengerStation } from './station.ts'
import { Drainage } from './drainage.ts'
import { Districts } from './districts.ts'
import { World } from './builder.ts'
import { bakeHeights } from './skyline.ts'
import { Props } from './assets.ts'
import { Plants } from './plants.ts'
import { ground, riverfront, streetFurniture } from './roads.ts'
import { buildUnderpass } from './underpass.ts'
import { ShopActivity } from './shopActivity.ts'
import { zhongshan } from './street.ts'
import { academy, gatehouse, wenguang } from './heritage.ts'

// Only the last part of construction uses model geometry. Build the street
// meshes, trees' collision footprints and routing data while art downloads.
export async function buildTown(scene:T.Scene,renderer:T.WebGLRenderer,ink:Promise<unknown>,stage:(label:string,percent:number)=>Promise<void>){
  await stage('整理道路与建筑轮廓',1)
  layout()
  await stage('种植行道树',4)
  const props=new Props(scene)
  greenery((...args)=>props.add(...args))
  const routes=prepareGrid(()=>new GridWorker())
  await stage('绘制城区光影',7)
  renderer.initTexture(bakeHeights())
  await stage('铺设道路',9)
  await Promise.race([ink,new Promise(resolve=>setTimeout(resolve,800))])
  const world=new World(scene,props)
  renderer.initTexture(world.m.signs.map!)
  ground(world)
  const drains=new Drainage(scene)
  await stage('构建滨江街道',12)
  riverfront(world)
  buildUnderpass(world)
  streetFurniture(world)
  await stage('开设中山路店铺',19)
  zhongshan(world)
  const business=new ShopActivity(world)
  gatehouse(world)
  await stage('搭建学宫与文光塔',22)
  academy(world)
  wenguang(world)
  await stage('布置车站与公园',26)
  passengerStation(world)
  publicSquare(world)
  kangjing(world)
  shoppingPlaza(world)
  huacheng(world)
  plazas(world)
  const maohe=maoheCentre(world)
  riverHotel(world)
  baoshan(world)
  dongshan(world)
  const districts=new Districts(world)
  await stage('连接城区步行与骑行路线',31)
  await routes
  return ()=>finishTown(world,renderer,business,districts,drains,maohe)
}

function finishTown(world:World,renderer:T.WebGLRenderer,business:ShopActivity,districts:Districts,drains:Drainage,maohe:ReturnType<typeof maoheCentre>){
  const mallMotion=movingParts(world)
  const garage=buildGarage(world),mhDeck=maoheGarage(world)
  const stock=buildStock(world)
  const scene=world.scene
  const plants=new Plants(world,renderer)
  world.lamps.finish(scene)
  return {
    world,
    update(p:Point,night:number,q:number,picked:number[],high:boolean,t:number,minutes:number){
      plazaTime.value=t
      mallMotion(p,t)
      business.update(p,t,minutes)
      districts.update(p,high,q)
      drains.update(p,high)
      world.update(p,night,q,high)
      maohe(p)
      garage(p);mhDeck(p)
      stock(p,t)
      plants.update(p,night,picked,high,q)
    }
  }
}
