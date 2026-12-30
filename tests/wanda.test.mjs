import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildings, coords, inside, nearestRoad, readLocation, segments, streets } from '../src/geo/city.ts'
import { Aerial } from '../src/game/aerial.ts'
import { furnishings } from '../src/game/furnishings.ts'
import { greenery } from '../src/game/greenery.ts'
import { courtPlot, neighbours, oldPlots, terraces } from '../src/game/huacheng.ts'
import { jinshaLights } from '../src/game/jinsha.ts'
import { layout } from '../src/game/layout.ts'
import { inspectPoint, landing, withinMap } from '../src/game/mapPoint.ts'
import { distance } from '../src/game/math.ts'
import { Motion } from '../src/game/motion.ts'
import { sheltered } from '../src/game/physics.ts'
import { fresh } from '../src/game/progress.ts'
import { buildGrid, isClear, streetName } from '../src/game/town.ts'
import { safeSpeed, signalColor, startDrive, startsAround } from '../src/game/traffic.ts'
import { photoStop, placeMatch, viewpoints } from '../src/game/viewpoints.ts'
import { atGate, atria, foodPlots, galleryBridges, galleryEscalators, garage, gates, hallPlots,
  inMallYard, kiosks, mallPoint, plazaPoint, roofPlot, threshold, walks, wanda } from '../src/game/wanda.ts'
import { onLandmark } from '../src/ui/cartography.ts'

layout()
greenery(()=>{})
buildGrid()

const stop=name=>viewpoints.find(v=>v.name===name)
const world=({x,z})=>plazaPoint(x,z)

test('both gates, the atrium and the two shopping streets can be found by name and coordinates',()=>{
  for(const [query,name] of [
    ['绿景万达','化州万达广场'],['万达二号门','化州万达广场'],['万达1号门','万达广场1号门'],
    ['万达广场中庭','万达中庭'],['罗州新圩','罗州新墟'],['绿景佐邻','绿景佐阾购物中心'],
  ]){
    const v=stop(name)
    assert.ok(v&&placeMatch(v.name,query),query)
    const {lat,lon}=coords(v.point)
    const p=readLocation(lon.toFixed(6)+'，'+lat.toFixed(6))
    assert.ok(p&&withinMap(p)&&distance(p,v.point)<.1)
    assert.equal(photoStop(p)?.name,name)
    assert.equal(landing(p),p)
    assert.ok(nearestRoad(p).distance>3,name)
  }
  assert.equal(streetName(wanda),'化州万达广场')
  assert.equal(streetName(stop('罗州新墟').point),'罗州新墟')
})

test('the raw footprint survives reference mode without blocking the reconstructed ground floor',()=>{
  const ref=buildings.find(b=>b.id===846)
  assert.ok(inside(wanda.x,wanda.z,ref.p))
  assert.ok(oldPlots.includes(ref.p)&&!neighbours.includes(ref))
  assert.ok(isClear(wanda,1.8))
  const wall=plazaPoint(0,31)
  assert.ok(onLandmark(wall)&&!isClear(wall))
  assert.match(inspectPoint(wall,landing(wall),onLandmark(wall)),/单独建模的地标/)
  assert.match(inspectPoint(wall,landing(wall),false,true),/公开数据参考轮廓/)
  for(const poly of [courtPlot,...terraces.map(t=>t.p),...hallPlots,...foodPlots]){
    segments(poly,(x,z,u,v,len)=>{
      for(let j=0;j<len;j+=2.5){
        const p={x:x+(u-x)*j/len,z:z+(v-z)*j/len}
        assert.ok(nearestRoad(p).distance>1,JSON.stringify(p))
      }
    },true)
  }
})

test('the gallery and food street have overhead cover only where there is a roof',()=>{
  for(const {x} of atria)assert.ok(sheltered(plazaPoint(x,0)))
  for(const g of gates){
    assert.ok(sheltered(world(atGate(g,0,threshold+5))))
    assert.ok(!sheltered(world(atGate(g,0,threshold+18))))
  }
  for(const x of galleryBridges)assert.ok(sheltered(plazaPoint(x,-29)))
  assert.ok(!sheltered(plazaPoint(44,-29)))
  for(const p of [...galleryEscalators,...kiosks,garage])assert.ok(!isClear(world(p)))
})

test('parked scooters, kiosks, dining tables and trees leave the pedestrian paths clear',()=>{
  const bikes=furnishings.filter(v=>v.name==='motor-scooter'&&inMallYard(v))
  assert.ok(bikes.length>=45)
  for(const path of walks)segments(path,(x,z,u,v,len)=>{
    for(let j=0;j<len;j+=.4){
      const p={x:x+(u-x)*j/len,z:z+(v-z)*j/len}
      assert.ok(isClear(p,.78),JSON.stringify(mallPoint(p)))
    }
  })
})

test('a guided player can walk through each door, cross the gallery and reach both streets',()=>{
  const hall=stop('万达中庭').point,gate1=stop('万达广场1号门').point,gate2=stop('化州万达广场').point
  const state=fresh()
  state.position={...gate2}
  const actor=new Motion(state)
  for(const target of [hall,gate1,stop('罗州新墟').point,gate2,stop('绿景佐阾购物中心').point]){
    assert.ok(actor.guide(target))
    let event
    for(let i=0;i<5000&&actor.guiding;i++)event=actor.move(.06,i*.06,0,0,false)
    assert.equal(event,'arrived',JSON.stringify({target,at:state.position}))
    assert.ok(distance(state.position,target)<1)
  }
})

test('resetting a Wanda flight frames the atrium in both aspect ratios without moving the walker',()=>{
  for(const portrait of [true,false]){
    const name='化州万达广场',p={...stop(name).point},cam=new Aerial()
    cam.enter(p,name,0,portrait)
    const initial=cam.pose()
    assert.ok(inside(cam.target.x,cam.target.z,roofPlot))
    assert.ok(initial.y>Math.max(...terraces.map(t=>t.height??t.h)))
    cam.turn(1,.5)
    cam.pan(1,1,-1,true)
    cam.zoom(1)
    cam.reset()
    assert.deepEqual(cam.pose(),initial)
    assert.deepEqual(p,stop(name).point)
    assert.equal(cam.title,name)
  }
})

test('opposing approaches stop together at the Jinsha and Hujing crossing, even on bends',()=>{
  assert.equal(jinshaLights.length,4)
  const lanes=new Set()
  const arms={金沙路:0,湖景路:0}
  for(const entry of startsAround({x:-2683,z:45},true)){
    const {lane}=entry
    if(lane.signalPhase===undefined||lanes.has(lane))continue
    lanes.add(lane)
    const name=streets.find(s=>s[0]===lane.id)[1]
    arms[name]++
    const light=jinshaLights.find(l=>l.id===lane.id&&Math.cos(l.a-lane.a)>.99)
    const drive=startDrive(entry,false,()=>.25)
    drive.at=lane.signalAt-2.3
    for(const time of [0,15]){
      const green=(name==='金沙路')===(time===0)
      assert.equal(signalColor(time,light.phase,0)==='green',green)
      const speed=safeSpeed(drive,time,10,4.6)
      assert.ok(green?speed>5:speed<.01,name+' '+time)
    }
  }
  assert.deepEqual(arms,{金沙路:2,湖景路:2})
})
