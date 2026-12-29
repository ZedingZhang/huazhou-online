import { test } from 'node:test'
import assert from 'node:assert/strict'
import { layout } from '../src/game/layout.ts'
import { greenery } from '../src/game/greenery.ts'
import { arms, avenueAxis, bridgeHead, signalPhase } from '../src/game/jucheng.ts'
import { advance, startsAround, startDrive, pose, safeSpeed, signalColor } from '../src/game/traffic.ts'
import { groundHeight, streetName, drum, home, isClear } from '../src/game/town.ts'
import { profiles, bridgeHeight } from '../src/game/bridges.ts'
import { cameraClearance, roomFor, sheltered } from '../src/game/physics.ts'
import { laneLayout } from '../src/game/lanes.ts'
import { alongRail, railLocation, stopAt, RailTrip } from '../src/game/rail.ts'
import { platformView, platform } from '../src/game/sites.ts'
import { along, readLocation, coords, ponds, islands, local, bounds, segments, streets } from '../src/geo/city.ts'
import { coverAt, classification, cover } from '../src/geo/land.ts'
import { randomGenerator, distance } from '../src/game/math.ts'

layout()
greenery(()=>{})

test('WGS 84 search accepts both orders and rejects invalid or out-of-bounds input',()=>{
  const {lon,lat}=coords(home)
  assert.ok(distance(readLocation(lon+'，'+lat),home)<.001)
  assert.ok(distance(readLocation(lat+' '+lon),home)<.001)
  assert.deepEqual(readLocation('110.632, 21.654'),{x:0,z:0})
  assert.equal(readLocation('110.567,21.654'),null)
  assert.equal(readLocation('民生路'),null)
})

test('all seven river crossings have level ends, a gentle rise and a free footway viewpoint',()=>{
  const roads=profiles.filter(p=>p.amplitude>0)
  assert.equal(roads.length,7)
  for(const b of roads){
    assert.equal(streetName(b.viewpoint),b.name)
    assert.ok(isClear(b.viewpoint,.442),b.name)
    assert.equal(b.height(b.span/2),0)
    assert.equal(groundHeight(b.centre),b.amplitude)
    let prev=0
    for(let d=-b.span/2;d<=b.span/2;d+=.5){
      const p=local(b.centre,b.angle,0,d)
      const y=bridgeHeight(p)
      assert.ok(Math.abs(y-prev)<.03,b.name)
      assert.ok(Math.abs(y-b.height(d))<.00001)
      prev=y
    }
    assert.equal(bridgeHeight(local(b.centre,b.angle,b.width/2+1,0)),0)
  }
})

test('the divided east approach joins Jucheng Road without a false raised median',()=>{
  const b=profiles.find(b=>b.name==='化州大桥')
  assert.ok(b.median>0&&!isClear(b.centre))
  assert.ok(isClear(bridgeHead,.84))
  along(avenueAxis,1,0,(x,z)=>assert.ok(isClear({x,z},.69)))
  assert.ok(arms.every(arm=>!isClear(arm.mast,.16)))
})

test('Beijing Bridge separates both walks, clears six traffic lanes and supports each arch at a pier',()=>{
  const b=profiles.find(b=>b.name==='北京桥'),a=b.arches
  assert.equal(a.bays.length,3)
  for(const [i,{mid,posts}] of a.bays.entries()){
    assert.ok(Math.abs(mid-a.half-b.piers[i])<1e-6&&Math.abs(mid+a.half-b.piers[i+1])<1e-6)
    for(const z of [mid,mid+a.half/10]){
      const eye=local(b.centre,b.angle,a.walk,z),view=local(b.centre,b.angle,a.walk-4,z)
      const clear=cameraClearance(eye,b.height(z)+1.61,view.x-eye.x,0,view.z-eye.z)
      assert.ok(z===mid?clear<.4:clear===1)
    }
    for(const {z,top,base,tie} of posts){
      for(const x of a.ribs)assert.ok(!isClear(local(b.centre,b.angle,x,z),.3))
      if(tie){
        assert.ok(top-base>6)
        assert.ok(sheltered(local(b.centre,b.angle,7,z),base+4.5))
      }
    }
  }
  for(const s of [-1,1])for(let z=-b.span/2-3;z<=b.span/2+3;z+=.25){
    assert.ok(isClear(local(b.centre,b.angle,s*a.walk,z),.58),'footway '+s+' at '+z)
    for(const d of [-.29,.29])assert.ok(isClear(local(b.centre,b.angle,s*a.walk+d,z),.38))
  }
  const roads=streets.filter(r=>r[1]===b.name)
  assert.equal(roads.length,2)
  for(const road of roads){
    const {radius,centres}=laneLayout(road)
    assert.equal(centres.length,3)
    along(road[6],1,41,(x,z,heading,at)=>{
      if(at>b.length-41)return
      for(const offset of centres){
        const center=local({x,z},heading,-offset,0)
        assert.ok(roomFor({center,heading,width:2.55,long:11.8,height:4.3}),JSON.stringify(center))
      }
      const center=local({x,z},heading,1.1-radius,0)
      assert.ok(roomFor({center,heading,width:.86,long:2.2}),JSON.stringify(center))
    })
  }
})

test('four bridgehead approaches obey opposing lights, the waiting box and advance braking',()=>{
  const starts=startsAround(bridgeHead,true)
  let boxes=0,short=0
  for(const arm of arms){
    const entry=starts.find(e=>e.lane.id===arm.id&&e.lane.signalAt!==undefined)
    assert.ok(entry,arm.id)
    const {lane}=entry
    const red=[0,15].find(t=>signalColor(t,signalPhase,lane.a)==='red')
    const green=(red+15)%30
    assert.equal(signalColor(green,signalPhase,arm.a),'green')
    const box=arm.bikeBox?4.51:0
    const drive={lane,at:lane.signalAt-2.1-box,bike:false}
    assert.ok(safeSpeed(drive,red,12,4.2)<.001)
    assert.equal(safeSpeed(drive,green,12,4.2),12)
    if(box){
      boxes++
      drive.bike=true
      assert.ok(safeSpeed(drive,red,12,1.9)>6)
      drive.at=lane.signalAt-.95
      assert.ok(safeSpeed(drive,red,12,1.9)<.001)
    }
    if(lane.signalAt<7){
      short++
      const prev=lane.start.incoming.find(from=>from.id===arm.id)
      const bus={lane:prev,next:lane,at:prev.len-2.5,bike:false}
      assert.ok(safeSpeed(bus,red,12,12)<6)
      assert.equal(safeSpeed(bus,green,12,12),12)
    }
  }
  assert.equal(short,1)
  assert.equal(boxes,1)
})

test('traffic leaves Zhongshan Road through the actual Gulou roundabout',()=>{
  const entry=startsAround(home,true).find(e=>e.lane.id===934685649&&e.lane.a<0&&e.z< -240)
  assert.ok(entry)
  const rnd=randomGenerator(3217)
  const drive=startDrive(entry,true,rnd),ids=new Set()
  let last=pose(drive)
  for(let j=0;j<450;j++){
    if(!advance(drive,.37,rnd))break
    const p=pose(drive)
    assert.ok(distance(p,last)<.568)
    assert.ok(distance(p,drum)>14&&isClear(p,.35))
    ids.add(drive.lane.id)
    last=p
  }
  assert.ok(ids.has(1396734522)&&ids.size>=3)
  assert.equal(signalColor(0,0,0),'green')
  assert.equal(signalColor(12.1,0,0),'amber')
  assert.equal(signalColor(0,0,Math.PI/2),'red')
})

test('vehicle positions follow road arcs and stay clear of the built city',()=>{
  const rnd=randomGenerator(1807),seen=new Set()
  let positions=0
  for(let x=bounds.west;x<bounds.east;x+=155)for(let z=bounds.north;z<bounds.south;z+=151){
    for(const entry of startsAround({x,z},true)){
      if(seen.has(entry.lane))continue
      seen.add(entry.lane)
      for(const bike of [false,true]){
        let d=startDrive(entry,bike,rnd),last=pose(d)
        for(let j=0;j<190;j++){
          if(!advance(d,.86,rnd))break
          const p=pose(d)
          if(p.x>bounds.east-8||p.x<bounds.west+8||p.z<bounds.north+8||p.z>bounds.south-8)break
          assert.ok(distance(p,last)<1.4)
          if(!isClear(p,bike?.35:.75))assert.fail(JSON.stringify([d.lane.id,p]))
          last=p;positions++
        }
      }
    }
  }
  assert.ok(positions>1000000)
})

test('Huazhou station track, both ramps, approach, layover, departure and player separation',()=>{
  const {distance:offset}=railLocation(platform)
  assert.ok(offset<.2)
  assert.equal(groundHeight(platformView),.801)
  assert.ok(isClear(platformView,.54))
  for(const side of [-1,1])for(const end of [-1,1]){
    let prev=.801
    for(let j=86;j<92;j+=.15){
      const h=groundHeight(local(platform,platform.a,j*end,side*7))
      assert.ok(Math.abs(h-prev)<.041)
      prev=h
    }
    assert.equal(prev,0)
  }
  const train=new RailTrip()
  train.call()
  const before=train.at
  const onTrack=alongRail(before+20)
  for(let i=0;i<180;i++)train.update(onTrack,.05)
  assert.ok(train.at<before+10)
  for(let i=0;i<600;i++)train.update(platformView,.05)
  assert.ok(Math.abs(train.at-stopAt)<.014)
  assert.equal(train.velocity,0)
  const point=alongRail(train.at-12)
  train.keepClear(point)
  assert.ok(railLocation(point).distance>2)
  for(let i=0;i<600;i++)train.update(platformView,.05)
  assert.ok(train.velocity>0&&train.at>stopAt+25)
  for(const r of streets.filter(r=>r[1]==='河茂线'))segments(r[6],(x,z)=>{
    assert.ok(railLocation({x,z}).distance<.01)
  })
})

test('small waters, the island and the compressed landcover are included',()=>{
  assert.equal(ponds.length,97)
  assert.equal(islands.length,1)
  assert.equal(cover.length,classification.size**2)
  assert.equal(coverAt(home.x,home.z),50)
  assert.ok(cover.includes(10)&&cover.includes(40)&&cover.includes(80))
})
