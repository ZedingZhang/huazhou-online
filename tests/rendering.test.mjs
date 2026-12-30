import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { SkidMarks } from '../src/world/skidMarks.ts'
import { Motorist, sedan, vehicleBody } from '../src/game/driving.ts'
import { clipAbove } from '../src/world/clip.ts'
import { drainage } from '../src/game/drainage.ts'
import { nearestRoad } from '../src/geo/city.ts'
import { avenueFacade, facadeOf, facadeSeed } from '../src/world/facade.ts'
import { blockGeometry } from '../src/world/blocks.ts'
import { area2,blocks,buildings } from '../src/geo/city.ts'
import { Headlights, projectors } from '../src/world/headlights.ts'
import { FootShadows } from '../src/world/footShadows.ts'
import { stairStart, stairRun, stairZ, stepHeight, treadAt } from '../src/game/sites.ts'
import { SurfaceRange } from '../src/world/surfaceRange.ts'

test('only sliding tyres lay down tracks, which follow the axle positions, skip wet roads and fade',()=>{
  const scene=new T.Scene(),marks=new SkidMarks(scene)
  const mesh=scene.getObjectByName('skid-marks'),p={x:0,z:0},body=vehicleBody('car',p,0)
  const r=new Motorist()
  r.velocity=12;r.steer=.24
  marks.update(0,body,r,0)
  p.z=1;marks.update(.1,body,r,0)
  assert.ok(!mesh.visible)
  r.lateral=5
  marks.update(.2,body,r,0)
  p.z=2;marks.update(.3,body,r,0)
  assert.ok(mesh.visible)
  const g=mesh.geometry
  assert.equal(g.instanceCount,4)
  const {startPatch,endPatch}=g.attributes
  for(let i=0;i<4;i++){
    const axle=i<2?sedan.front:sedan.rear
    assert.ok(Math.abs(Math.abs(startPatch.getX(i))-sedan.track/2)<.0001)
    assert.ok(Math.abs(startPatch.getZ(i)-1-axle)<.0001)
    assert.ok(Math.abs(endPatch.getZ(i)-2-axle)<.0001)
  }
  p.z=3;marks.update(.4,body,r,1)
  p.z=33;marks.update(.5,body,r,0)
  assert.equal(g.instanceCount,4)
  marks.update(8.4,undefined,r,0)
  assert.equal(mesh.visible,false)
})

test('distant roofs preserve the winding, height and area of every footprint',()=>{
  const tiles=new Map()
  for(const b of buildings){
    const key=blocks(b.x,b.z,105)
    if(!tiles.has(key))tiles.set(key,[])
    tiles.get(key).push(b)
  }
  for(const group of tiles.values()){
    const g=blockGeometry(group)
    const {position:p,normal,building,uv}=g.attributes
    assert.equal(building.count,p.count)
    assert.equal(uv.count,p.count)
    let at=0
    for(const b of group){
      const seed=facadeSeed(b.look)
      assert.ok(Number.isInteger(seed)&&seed>=0&&seed<=65535)
      const corners=b.p.length/2,end=at+corners*5
      for(let j=at;j<end;j++)assert.equal(building.getX(j),facadeOf(b))
      assert.equal(facadeOf(b)-seed,avenueFacade(b)*65536)
      assert.ok(Math.abs(uv.getY(end-1)-(b.floors*.25-.003))<.00001)
      at=end
    }
    assert.equal(at,building.count)
    const ix=g.index.array,areas=new Array(group.length).fill(0)
    let current=0,next=group[0].p.length/2*5
    for(let i=0;i<ix.length;i+=3){
      const a=ix[i],b=ix[i+1],c=ix[i+2]
      if(!normal.getY(a))continue
      while(a>=next)next+=group[++current].p.length/2*5
      assert.ok(Math.abs(p.getY(a)-group[current].height)<.001)
      const area=(p.getZ(b)-p.getZ(a))*(p.getX(c)-p.getX(a))-(p.getX(b)-p.getX(a))*(p.getZ(c)-p.getZ(a))
      assert.ok(area>=-.002,'reversed roof on building '+group[current].id)
      areas[current]+=area
    }
    for(const [i,b] of group.entries()){
      const area=Math.abs(area2(b.p))
      assert.ok(Math.abs(areas[i]-area)<Math.max(.02,area*.0003),'roof area of '+b.id)
    }
    g.dispose()
  }
})

test('street fittings follow the kerb and avoid paths, railways and bridge decks',()=>{
  let covers=0,grates=0
  drainage(f=>{
    const {lane,distance}=nearestRoad(f,false,1,3)
    assert.ok(lane&&!lane.road[5])
    assert.ok(Number.isFinite(f.a)&&distance<-.48)
    if(f.grate){
      assert.ok(lane.rank>1&&distance>-.906)
      grates++
    }else covers++
  })
  assert.ok(covers>3000&&grates>4000)
})

test('mirrors clip below each surface at shallow and overhead viewing angles',()=>{
  for(const height of [-2.666,.052])for(const pitch of [.025,.43,1.31]){
    const c=new T.PerspectiveCamera(61,1.8,.1,1000)
    c.position.set(341,height-3,-811)
    c.rotation.set(pitch,.35,0,'YXZ')
    c.updateMatrixWorld()
    assert.ok(clipAbove(c,height))
    const dir=c.getWorldDirection(new T.Vector3())
    for(const delta of [-.24,0,.24]){
      const point=c.position.clone().addScaledVector(dir,(3+delta)/dir.y)
      const projected=point.clone().project(c)
      if(!delta)assert.ok(Math.abs(projected.z+1)<1e-8)
      else assert.equal(projected.z<-1,delta<0)
      assert.ok(projected.unproject(c).distanceTo(point)<1e-7)
    }
  }
})

test('surface selection keeps long road spans and restores the index after travel',()=>{
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute([
    -900,0,0, 900,0,0, 900,0,4,
    20,0,20, 22,0,20, 22,0,21,
    1520,0,-6, 1521,0,1, 1510,0,3,
  ],3))
  g.setIndex([0,1,2,3,4,5,6,7,8])
  const surface=new SurfaceRange(g)
  const visible=x=>{
    surface.update({x,z:0},100)
    return Array.from(g.index.array.subarray(0,g.drawRange.count))
  }
  assert.deepEqual(visible(0),[0,1,2,3,4,5])
  assert.deepEqual(visible(470),[0,1,2])
  assert.deepEqual(visible(3000),[])
  assert.deepEqual(visible(1529),[6,7,8])
  assert.deepEqual(visible(0),[0,1,2,3,4,5])
})

test('contact shadows follow separate stair treads, disappear in air and batch at a distance',()=>{
  const root=new T.Group(),camera=new T.PerspectiveCamera()
  const x=stairStart-stairRun
  root.position.set(x,treadAt({x,z:stairZ})+.008,stairZ)
  const feet=[-.5,.5].map(side=>{
    const ankle=new T.Object3D(),toe=new T.Object3D()
    root.add(ankle);ankle.add(toe)
    ankle.position.set(side*stairRun,.084+(side>0?-stepHeight:0),0)
    toe.position.set(0,-.037,.18)
    return {ankle,toe}
  })
  const actor={root,feet,lift:0},player={actor,camera,view:'walk'}
  const shadows=new FootShadows([]),{mesh}=shadows
  camera.position.copy(root.position).z+=5
  shadows.update(player,1)
  assert.equal(mesh.count,3)
  const y=i=>mesh.instanceMatrix.array[i*16+13]
  assert.ok(Math.abs(y(1)-y(2)-stepHeight)<1e-6)
  feet[0].ankle.position.y+=.45
  shadows.update(player,1)
  assert.equal(mesh.count,2)
  actor.lift=.45;root.position.y+=.45
  shadows.update(player,1)
  assert.equal(mesh.count,1)
  camera.position.z+=10
  actor.lift=0;root.position.y-=.45
  shadows.update(player,.6)
  assert.equal(mesh.count,1)
  player.ride=true
  root.rotation.x=-.14
  shadows.update(player,1)
  assert.equal(mesh.count,3)
  assert.ok(y(1)>y(2))
  player.view='boat'
  shadows.update(player,1)
  assert.equal(mesh.count,0)
  assert.equal(mesh.visible,false)
  player.view='photo';root.visible=false
  shadows.update(player,1)
  assert.equal(mesh.count,0)
})

test('vehicle light projectors respect grades, crossings, concealed actors and quality',()=>{
  function vehicle(x,z){
    const car=new T.Group()
    car.position.set(x,0,z)
    return {car,center:car.position,width:1.8,long:4.4,headlamp:new T.Vector3(.65,.74,2.16),
      heading:0,motion:{motor:{rollover:{tipped:false}}},beam:{visible:true,material:{opacity:0}}}
  }
  const headlights=new Headlights(),eye=new T.Vector3(0,1,0),hero=new T.Group()
  hero.position.set(0,0,5)
  const front=vehicle(0,0),next=vehicle(0,11),third=vehicle(15,6),cars=[next,third,front]
  front.car.rotation.x=-Math.atan(.1)
  const pedestrian={person:{root:new T.Group()},body:{center:{x:.1,z:4},width:.5}}
  const update=(dark=1,enabled=true)=>headlights.update(eye,cars,[pedestrian],hero,dark,enabled)
  const {trafficLights,trafficSource,trafficAxis,trafficStop}=projectors
  update()
  assert.equal(trafficLights.value,2)
  assert.equal(front.beam.visible,false)
  assert.equal(next.beam.visible,false)
  assert.equal(third.beam.visible,true)
  assert.ok(Math.abs(trafficSource.value[0].y-.956)<1e-6)
  assert.ok(Math.abs(trafficAxis.value[0].z-.1)<1e-6)
  const blockedAt=()=>trafficStop.value[0].x+trafficSource.value[0].z
  assert.equal(blockedAt(),4)
  pedestrian.person.root.visible=false
  update()
  assert.equal(blockedAt(),5)
  hero.visible=false
  update()
  assert.ok(Math.abs(blockedAt()-8.8)<1e-6)
  update(1,false)
  assert.equal(trafficLights.value,0)
  assert.ok(cars.every(c=>c.beam.visible&&c.beam.material.opacity>0))
  front.motion.motor.rollover.tipped=true
  update()
  assert.equal(front.beam.visible,false)
  assert.equal(trafficLights.value,2)
  assert.ok(trafficSource.value.every(source=>source.z>6))
  update(1,false)
  assert.equal(front.beam.visible,false)
  assert.ok(next.beam.visible&&third.beam.visible)
  update(0)
  assert.equal(trafficLights.value,0)
  assert.ok(cars.every(c=>!c.beam.visible))
})
