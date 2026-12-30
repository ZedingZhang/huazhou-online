import { test } from 'node:test'
import assert from 'node:assert/strict'
import { layout } from '../src/game/layout.ts'
import { greenery, lanternTrees } from '../src/game/greenery.ts'
import { isClear } from '../src/game/physics.ts'
import { laneLayout } from '../src/game/lanes.ts'
import { Chain, crossedBy, laneArrows, outside, surveyRoads } from '../src/game/junctions.ts'
import { buildings, nearestRoad, towerFloors } from '../src/geo/city.ts'
import { avenueFacade } from '../src/world/facade.ts'

layout()
greenery(()=>{})
const {layouts,corners}=surveyRoads()

test('a chain samples by distance and offsets to the left of travel',()=>{
  const chain=new Chain([0,0,10,0,10,20])
  assert.equal(chain.length,30)
  const a=chain.at(4,2),b=chain.at(15,-1)
  assert.deepEqual([a.x,a.z],[4,-2])
  assert.deepEqual([b.x,b.z],[9,5])
  assert.deepEqual(outside(0,10,[[2,3],[5,12]]),[[0,2],[3,5]])
})

test('junctions are in order, apart, and approached from outside',()=>{
  let approaches=0
  for(const {length,junctions,approaches:list,road} of layouts){
    let last=-Infinity
    for(const [from,to] of junctions){
      assert.ok(from>=0&&to<=length+1e-6&&to>from&&from>last,String(road[0]))
      last=to
    }
    for(const {at,dir,room} of list){
      approaches++
      assert.ok(room>16)
      assert.ok(junctions.some(span=>span[dir>0?0:1]===at))
      assert.ok(dir>0||!road[4],'one-way roads are approached from behind only')
    }
  }
  assert.ok(layouts.length>200&&approaches>400)
})

test('kerbs leave crossing carriageways open',()=>{
  // Allow a graze shorter than the survey step.
  let blocked=0
  for(const {road,radius,kerbs} of layouts){
    const chain=new Chain(road[6])
    for(const [i,k] of [[0,1],[1,-1]])for(const [a,b] of kerbs[i])
      for(let s=a+.2;s<b-.2;s+=.5)if(crossedBy(chain.at(s,k*(radius+.12)),road[0],()=>true))blocked+=.5
  }
  assert.ok(blocked<=2,blocked+' m of kerb lies across a road')
})

test('rounded corners keep to their radius and avoid fixed objects',()=>{
  assert.ok(corners.length>1000)
  for(const {arc,radius,reach,x,z} of corners){
    for(const p of arc)assert.ok(isClear(p,.34))
    for(const p of [arc[0],arc.at(-1)])assert.ok(Math.abs(Math.hypot(p.x-x,p.z-z)-reach)<1e-6)
    assert.ok(radius>=1.4&&radius<=5)
  }
})

test('arrows only show turns that the junction offers, and cover all of them',()=>{
  for(let count=1;count<=4;count++)for(let bits=0;bits<8;bits++){
    const turns={left:!!(bits&1),straight:!!(bits&2),right:!!(bits&4)}
    const lanes=laneArrows(count,turns)
    assert.equal(lanes.length,bits?count:0)
    for(const key of ['left','straight','right'])
      assert.equal(lanes.some(lane=>lane[key]),turns[key],count+' lanes, '+key)
  }
  for(const {road} of layouts)assert.ok(laneLayout(road).centres.length>0)
})

test('avenue facades stay on mid-rise blocks beside main roads, lanterns on decorated streets',()=>{
  const count=[0,0,0]
  for(const b of buildings){
    const kind=avenueFacade(b)
    count[kind]++
    if(kind)assert.ok(b.floors>=4&&b.floors<towerFloors)
  }
  assert.ok(count[1]>200&&count[2]>200)
  assert.ok(lanternTrees.length>50)
  for(const p of lanternTrees)assert.ok(nearestRoad(p,false,2,3).distance<4)
})
