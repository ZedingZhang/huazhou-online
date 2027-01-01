import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fresh, load, nearby, readState, slot } from '../src/game/progress.ts'
import { allPlaces, approach, buildGrid, cameraClearance, cats, drum, groundHeight, home, isClear, onStreet, pagoda, places, route, streetName, trees } from '../src/game/town.ts'
import { prepareGrid, previewRoute } from '../src/game/navigation.ts'
import { rasterize } from '../src/game/raster.ts'
import { layout, streetBoards } from '../src/game/layout.ts'
import { greenery } from '../src/game/greenery.ts'
import { Motion } from '../src/game/motion.ts'
import { distance } from '../src/game/math.ts'
import { hillTop, stairStart, stairEnd, stairZ, station } from '../src/game/sites.ts'
import { bounds, buildings, coords, decks, streets, water, inside, local } from '../src/geo/city.ts'

// Exercise the same metre grid, physical obstructions and motion controller as
// WebGL. No mock renderer, DOM, test-only map, or teleport between path nodes.
layout()
greenery(()=>{})
buildGrid()

test('street sign posts block the bumper but only the elevated panels intercept the chase camera',()=>{
  for(const {x,z,y} of streetBoards){
    assert.equal(isClear(onStreet(x,z),.05),false)
    const from=onStreet(x+.52,z-1),to=onStreet(x+.52,z+1)
    const sightline=h=>cameraClearance(from,h,to.x-from.x,0,to.z-from.z)
    assert.equal(sightline(1.71),1)
    assert.ok(sightline(y)<.5)
  }
})

test('real city projection, extent and named transport network',()=>{
  assert.equal(bounds.east-bounds.west,5420)
  assert.equal(bounds.south-bounds.north,4920)
  assert.ok(Math.abs(coords(pagoda).lon-110.643649)<.00002)
  assert.ok(Math.abs(coords(pagoda).lat-21.641777)<.00002)
  assert.ok(station.x>pagoda.x&&station.z<0)
  assert.equal(streetName(home),'中山路')
  assert.equal(streetName(drum),'化州鼓楼')
  assert.equal(streetName(station),'化州站')
  for(const name of ['中山路','民主路','站前路','橘城中路'])assert.ok(streets.some(row=>row[1]===name),name)
})

test('published footprint totals distinguish both estimated layers from source polygons',()=>{
  const total=[0,0,0],playable=[0,0,0]
  for(const {inferred:k,x,z} of buildings){
    assert.ok(k===0||k===1||k===2)
    total[k]++
    if(x>=bounds.west&&x<=bounds.east&&z>=bounds.north&&z<=bounds.south)playable[k]++
  }
  assert.deepEqual(total,[20783,2455,16592])
  assert.deepEqual(playable,[18741,2301,15178])
})

test('transferred and local grids produce the same walk and a blocked worker falls back',async()=>{
  const path=route(home,places.pier)
  assert.ok(path.length>2)
  let delivered=false,closed=false,detached=false
  await prepareGrid(()=>({
    postMessage(plan,transfer){
      const job=structuredClone(plan,{transfer})
      detached=plan.lines.byteLength===0
      const costs=rasterize(job)
      this.onmessage({data:structuredClone(costs,{transfer:[costs.buffer]})})
      delivered=costs.byteLength===0
    },
    terminate(){closed=true},
  }))
  assert.ok(delivered&&closed&&detached)
  assert.deepEqual(route(home,places.pier),path)
  await prepareGrid(()=>{throw new Error('worker blocked')})
  assert.deepEqual(route(home,places.pier),path)
})

test('map previews yield, switch destinations and reuse only matching routes',()=>{
  const start={...home},to={...places.grove}
  const expected=route(start,to)
  assert.ok(expected.length>2)
  route(start,places.dessert)
  assert.equal(previewRoute(start,to,0),undefined)
  let result
  for(let i=0;i<2000&&!result;i++)result=previewRoute(start,to,0)
  assert.deepEqual(result,expected)
  result[0].x+=10
  assert.deepEqual(previewRoute({...start},{...to},0),expected)

  start.x+=.5
  assert.equal(previewRoute(start,to,0),undefined)
  Object.assign(to,places.pier)
  assert.equal(previewRoute(start,to,0),undefined)
  const resumed=route(start,to)
  assert.deepEqual(resumed[0],start)
  assert.ok(distance(resumed.at(-1),to)<2)
  assert.deepEqual(route(start,{x:bounds.west-20,z:0}),[])
  assert.deepEqual(route(home,places.grove),expected)
})

test('a long guidance request yields to manual input and can reuse a completed preview',()=>{
  const s=fresh(),actor=new Motion(s)
  route(s.position,places.drum)
  const start={...s.position}
  assert.ok(actor.guide(places.grove))
  assert.ok(actor.planning)
  assert.deepEqual(s.position,start)
  actor.move(.03,.03,1,0,false)
  assert.ok(!actor.guiding&&!actor.planning)
  const preview=route(s.position,places.grove)
  assert.ok(actor.guide(places.grove))
  assert.ok(!actor.planning)
  assert.deepEqual(actor.path,preview.slice(1))
  actor.cancel()
  actor.toggleRide()
  assert.ok(actor.guide(places.tower))
  assert.ok(actor.planning)
  actor.brake()
  assert.ok(!actor.guiding)
  assert.ok(!actor.guide({x:bounds.west-100,z:0}))
})

test('only road decks allow crossing the two rivers',()=>{
  assert.deepEqual(decks.map(d=>d[5]).sort(),['民主桥','化州大桥','下郭大桥','北京桥','北岸大桥','河茂铁路桥','鉴江大桥','罗江大桥'].sort())
  for(const [x,z,u,v,w,name] of decks){
    const a=Math.atan2(u-x,v-z),l=Math.hypot(u-x,v-z)
    const mid=local({x,z},a,0,l/2)
    assert.ok(water.some(line=>inside(mid.x,mid.z,line)),name)
    for(let i=.22;i<=.77;i+=.02){
      const p=local({x,z},a,0,l*i)
      const divided=name==='化州大桥'||name==='北京桥'
      assert.equal(isClear(p,.55),name!=='河茂铁路桥'&&!divided,name)
      if(divided)for(const side of [-1,1]){
        for(const offset of [4,8,12])assert.ok(isClear(local(p,a,side*offset,0),.55),name)
      }
    }
    for(const side of [-1,1])assert.equal(isClear(local(mid,a,side*(w/2+8),0)),false,name)
  }
  const order=route(home,places.pier)
  assert.ok(order.length>2)
  let crossing=0
  for(let i=1;i<order.length;i++){
    const a=order[i-1],b=order[i],n=Math.ceil(distance(a,b)/.25)
    for(let j=0;j<n;j++){
      const x=a.x+(b.x-a.x)*j/n,z=a.z+(b.z-a.z)*j/n
      if(!water.some(line=>inside(x,z,line)))continue
      assert.ok(isClear({x,z},.34),'delivery crosses open water')
      crossing++
    }
  }
  assert.ok(crossing>300)
})

test('landmark arrivals and sightseeing cameras stay outside walls and below lintels',()=>{
  const s=fresh()
  for(const k of allPlaces){
    s.position=approach(k)
    assert.ok(isClear(s.position,.54),k)
    assert.equal(nearby(s)?.key,k)
  }
  // The dessert shop now opens into a dining room. Test the camera
  // against the adjacent, still enclosed frontage and through the door.
  const start=onStreet(-6.31,-5.81),end=onStreet(-10.31,-5.81)
  const door=onStreet(-6.31,-9.75),inside=onStreet(-10.31,-9.75)
  assert.equal(cameraClearance(door,1.66,inside.x-door.x,0,inside.z-door.z),1)
  const wall=cameraClearance(start,1.66,end.x-start.x,0,end.z-start.z)
  assert.ok(wall>0&&wall<.6)
  const shade=cameraClearance(start,1.68,end.x-start.x,2.15,end.z-start.z)
  assert.ok(shade>0&&shade<wall)
  assert.equal(cameraClearance(home,1.82,0,.52,4.55),1)
  assert.ok(isClear(drum,.54))
  assert.ok(!isClear(local(drum,drum.a,5,0)))
})

test('park stairway has continuous footing from road to summit',()=>{
  let last=groundHeight({x:stairStart,z:stairZ})
  assert.equal(last,0)
  for(let x=stairStart;x>=stairEnd;x-=.25){
    const p={x,z:stairZ},h=groundHeight(p)
    assert.ok(isClear(p,.54))
    assert.ok(h>=last&&h-last<.08)
    last=h
  }
  assert.ok(Math.abs(last-hillTop)<.01)
})

test('migrates old progress, discards old-world positions and keeps new map waypoints',()=>{
  const v1={...fresh(),stage:5,position:{x:41,z:50},coins:73,visited:['school'],pin:'drum'}
  const previous=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  try{
    Object.defineProperty(globalThis,'localStorage',{value:{getItem:key=>key===slot?null:JSON.stringify(v1)},configurable:true})
    const s=load()
    assert.deepEqual(s.position,home)
    assert.equal(s.stage,5);assert.deepEqual(s.visited,['school']);assert.equal(s.coins,73)
    assert.equal(s.pin,null)
    s.waypoint={x:230,z:-681}
    assert.deepEqual(readState(JSON.stringify(s)).waypoint,s.waypoint)
    s.waypoint.z=1e5
    assert.equal(readState(JSON.stringify(s)).waypoint,null)
  }finally{
    if(previous)Object.defineProperty(globalThis,'localStorage',previous)
    else delete globalThis.localStorage
  }
})

test('manual steering cancels guidance, riding suppresses jumping',()=>{
  const actor=new Motion(fresh())
  assert.ok(actor.guide(places.drum))
  actor.move(.03,.04,1,0,false)
  assert.ok(!actor.guiding)
  assert.ok(actor.toggleRide())
  assert.ok(!actor.jump())
  assert.ok(actor.toggleRide())
  assert.ok(actor.jump())
  actor.move(.03,.1,0,0,false)
  assert.equal(actor.toggleRide(),false)
})

test('all pairs of landmark routes, trees, cats and summit can be reached on foot and by scooter',()=>{
  const errors=[]
  const starts=[['spawn',home],...allPlaces.map(id=>[id,approach(id)])]
  const stops=Object.entries(places)
  const other=[...trees.map((p,i)=>['tree'+i,p]),...cats.map((p,i)=>['cat'+i,p]),['summit',{x:-561,z:stairZ}]]
  for(const [from,a] of starts){
    const points=from==='spawn'?[...stops,...other]:stops
    for(const [to,b] of points){
      for(const ride of [false,true]){
        const s=fresh()
        s.position={x:a.x,z:a.z}
        const actor=new Motion(s)
        if(ride)actor.toggleRide()
        actor.guide(b)
        const dt=ride?.077:.065
        let event=''
        for(let j=0;j<25000&&actor.guiding;j++)event=actor.move(dt,j*dt,0,0,false)
        const d=distance(s.position,b)
        if(d>2.55||actor.guiding||event==='stuck'||!isClear(s.position,.31))
          errors.push({ride,from,to,d,event,x:s.position.x,z:s.position.z})
      }
    }
  }
  assert.equal(errors.length,0,JSON.stringify(errors.slice(0,15)))
})
