import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fresh } from '../src/game/progress.ts'
import { buildGrid, home, isClear, cameraClearance } from '../src/game/town.ts'
import { layout } from '../src/game/layout.ts'
import { furnishings, parkedSize } from '../src/game/furnishings.ts'
import { propAt, roomFor } from '../src/game/physics.ts'
import { greenery } from '../src/game/greenery.ts'
import { Motion } from '../src/game/motion.ts'
import { distance } from '../src/game/math.ts'
import { Aerial } from '../src/game/aerial.ts'
import { profiles } from '../src/game/bridges.ts'
import { landing, inspectPoint, withinMap } from '../src/game/mapPoint.ts'
import { bounds, nearestRoad, readLocation } from '../src/geo/city.ts'
import { streetTargets } from '../src/game/roadside.ts'

layout()
greenery(()=>{})
buildGrid()
const stops=streetTargets()

test('street parking leaves room for the full vehicle between signs, lamps and adjacent vehicles',()=>{
  const vehicles=furnishings.filter(v=>['motor-scooter','city-bicycle','family-sedan'].includes(v.name))
  assert.ok(vehicles.length>5000)
  for(const v of vehicles){
    const fixed=propAt(v)
    assert.ok(fixed)
    fixed.dynamic=true
    try{
      assert.ok(roomFor({center:v,heading:v.a,...parkedSize(v.name,v.k)}),v.name+' at '+v.x+', '+v.z)
    }finally{fixed.dynamic=false}
  }
})

test('all named street search results have walkable arrivals outside main traffic lanes',()=>{
  assert.equal(stops.size,309)
  assert.ok(stops.has('府前路')&&stops.has('解放路')&&stops.has('橘城中路')&&stops.has('罗江南路12横巷'))
  for(const [name,{point:p,yaw}] of stops){
    assert.ok(isClear(p,.59),name)
    assert.ok(nearestRoad(p,false,2,3).distance>=.348,name)
    assert.ok(Number.isFinite(yaw),name)
    const boom=cameraClearance(p,1.735,-Math.sin(yaw)*4.45,.315,Math.cos(yaw)*4.45)
    assert.ok(boom>.78,name+' camera '+boom)
  }
})

test('all named street search results can be reached from Zhongshan Road on foot and by scooter',()=>{
  const errors=[]
  for(const [name,{point}] of stops)for(const ride of [false,true]){
    const s=fresh()
    s.position={...home}
    const actor=new Motion(s)
    if(ride)actor.toggleRide()
    actor.guide(point)
    const dt=ride?.077:.065
    let event
    for(let i=0;i<25000&&actor.guiding;i++)event=actor.move(dt,i*dt,0,0,false)
    const d=distance(s.position,point)
    if(d>2.1||actor.guiding||event==='stuck'||!isClear(s.position,.31))
      errors.push({name,ride,d,event,x:s.position.x,z:s.position.z})
  }
  assert.equal(errors.length,0,JSON.stringify(errors.slice(0,16)))
})

test('aerial exploration leaves the player in place and resets to the selected point',()=>{
  const cam=new Aerial(),player=fresh()
  const initial=structuredClone(player)
  cam.enter(player.position,'中山路',0)
  const view=cam.pose()
  assert.equal(cam.title,'中山路')
  assert.match(cam.readout,/^138 m  ·  21\.\d{5}° N   110\.\d{5}° E$/)
  cam.pan(.7,1,1,false)
  assert.ok(cam.target.x>initial.position.x&&cam.target.z<initial.position.z)
  cam.zoom(9);cam.turn(.5,6)
  assert.equal(cam.height,295);assert.equal(cam.pitch,1.563)
  assert.ok(distance(cam.pose(),cam.target)<3)
  cam.zoom(-9);cam.turn(-.5,-6)
  assert.equal(cam.height,111);assert.equal(cam.pitch,.478)
  cam.pan(500,1,-1,true)
  assert.deepEqual(cam.target,{x:bounds.east,z:bounds.south})
  cam.pan(500,-1,1,true)
  assert.deepEqual(cam.target,{x:bounds.west,z:bounds.north})
  assert.deepEqual(player,initial)
  cam.reset()
  assert.deepEqual(cam.target,initial.position)
  assert.deepEqual(cam.pose(),view)
})

test('aerial bridge choices use span centres and preserve the walkable viewpoints',()=>{
  const cam=new Aerial()
  for(const b of profiles.filter(b=>b.amplitude)){
    const approach={...b.viewpoint},centre={...b.centre}
    cam.enter(b.viewpoint,b.name)
    assert.equal(cam.title,b.name)
    assert.deepEqual(cam.target,centre)
    assert.equal(cam.height,179)
    cam.pan(2,1,0,true)
    assert.ok(distance(cam.target,centre)>42)
    assert.deepEqual(b.centre,centre)
    assert.deepEqual(b.viewpoint,approach)
    cam.reset()
    assert.deepEqual(cam.target,centre)
  }
})

test('coordinate tools show the footprint class without snapping aerial targets to the road',()=>{
  for(const [input,kind] of [
    ['110.6282472,21.6551275','公开数据参考轮廓'],
    ['110.6275535,21.6555348','临街补建轮廓'],
    ['110.6282317,21.6558062','街区补建轮廓'],
    ['110.632,21.654','水域范围'],
  ]){
    const p=readLocation(input),at=landing(p)
    assert.ok(withinMap(p)&&at&&isClear(at,1.1))
    assert.ok(distance(p,at)>1)
    assert.ok(inspectPoint(p,at).startsWith(kind))
    const cam=new Aerial()
    cam.enter(p,'坐标选点')
    assert.deepEqual(cam.target,readLocation(input))
  }
  const river=readLocation('110.632,21.655')
  assert.equal(landing(river),null)
  assert.match(inspectPoint(river,null),/水域范围.*航拍/)
  assert.equal(withinMap({x:bounds.east+1,z:0}),false)
  const cam=new Aerial()
  const bridge=profiles.find(b=>b.name==='化州大桥')
  const bank={x:bridge.viewpoint.x+6,z:bridge.viewpoint.z}
  cam.enter(bank,bridge.name)
  assert.deepEqual(cam.target,bank)
})
