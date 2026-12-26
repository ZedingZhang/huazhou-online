import type * as T from 'three'
import type { Point } from '../game/math.ts'
import { layout } from '../game/layout.ts'
import { baoshan, dongshan } from './parks.ts'
import { publicSquare, riverHotel } from './landmarks.ts'
import { passengerStation } from './station.ts'
import { Drainage } from './drainage.ts'
import { Districts } from './districts.ts'
import { World } from './builder.ts'
import { Plants } from './plants.ts'
import { ground, riverfront, streetFurniture } from './roads.ts'
import { ShopActivity } from './shopActivity.ts'
import { zhongshan } from './street.ts'
import { academy, gatehouse, wenguang } from './heritage.ts'

export async function buildTown(scene:T.Scene,renderer:T.WebGLRenderer,stage:(label:string,percent:number)=>Promise<void>){
  layout()
  await stage('铺设道路',53)
  const world=new World(scene)
  ground(world)
  const drains=new Drainage(scene)
  await stage('构建滨江街道',59)
  riverfront(world)
  streetFurniture(world)
  await stage('开设中山路店铺',64)
  zhongshan(world)
  const business=new ShopActivity(world)
  gatehouse(world)
  await stage('搭建学宫与文光塔',68)
  academy(world)
  wenguang(world)
  await stage('布置车站与公园',73)
  passengerStation(world)
  publicSquare(world)
  riverHotel(world)
  baoshan(world)
  dongshan(world)
  const districts=new Districts(world)
  await stage('种植行道树',77)
  const plants=new Plants(world,renderer)
  world.lamps.finish(scene)
  return {
    world,
    update(p:Point,night:number,q:number,picked:number[],high:boolean,t:number,minutes:number){
      business.update(p,t,minutes)
      districts.update(p,high,q)
      drains.update(p,high)
      world.update(p,night,q,high)
      plants.update(p,night,picked,high,q)
    }
  }
}
