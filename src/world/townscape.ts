import type * as T from 'three'
import type { Point } from '../game/math.ts'
import { layout } from '../game/layout.ts'
import { buildGrid } from '../game/navigation.ts'
import { baoshan, dongshan } from './parks.ts'
import { publicSquare, riverHotel } from './landmarks.ts'
import { passengerStation } from './station.ts'
import { Districts } from './districts.ts'
import { World } from './builder.ts'
import { Plants } from './plants.ts'
import { ground, riverfront, streetFurniture } from './roads.ts'
import { ShopActivity } from './shopActivity.ts'
import { zhongshan } from './street.ts'
import { academy, gatehouse, wenguang } from './heritage.ts'

export function buildTown(scene:T.Scene,renderer:T.WebGLRenderer){
  layout()
  const world=new World(scene)
  ground(world)
  riverfront(world)
  streetFurniture(world)
  zhongshan(world)
  const business=new ShopActivity(world)
  gatehouse(world)
  academy(world)
  wenguang(world)
  passengerStation(world)
  publicSquare(world)
  riverHotel(world)
  baoshan(world)
  dongshan(world)
  const districts=new Districts(world)
  const plants=new Plants(world,renderer)
  world.lamps.finish(scene)
  buildGrid()
  return {
    world,
    update(p:Point,night:number,q:number,picked:number[],high:boolean,t:number,minutes:number){
      business.update(p,t,minutes)
      districts.update(p,high,q)
      world.update(p,night,q,high)
      plants.update(p,night,picked,high)
    }
  }
}
