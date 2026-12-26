import { test } from 'node:test'
import assert from 'node:assert/strict'
import { layout } from '../src/game/layout.ts'
import { fresh, readState } from '../src/game/progress.ts'
import { Motion } from '../src/game/motion.ts'
import { stickThrottle } from '../src/game/controls.ts'
import { distance } from '../src/game/math.ts'
import { carFits, doorSpace, pickup, sedan, vehicleBody } from '../src/game/driving.ts'
import { cycle } from '../src/game/riding.ts'
import { clearance, overlap } from '../src/game/contact.ts'
import { roomFor, isClear, wall } from '../src/game/physics.ts'
import { local, nearestRoad, roadLanes, streets } from '../src/geo/city.ts'
import { approach, home, places } from '../src/game/town.ts'
import { viewpoints } from '../src/game/viewpoints.ts'
import { previewDrive, Directions } from '../src/game/roadRoute.ts'
import { alongRail, RailTrip } from '../src/game/rail.ts'

layout()
const roadRoute=(p,heading,goal)=>previewDrive(p,heading,goal,Infinity)
function start(kind='car',fps=60,s=fresh()){
  const player=new Motion(s)
  assert.ok(player.toggleRide(kind))
  let t=0
  function go(seconds,turn=0,gas=1,fast=false,brake=false){
    for(let i=0;i<Math.round(seconds*fps);i++){
      t+=1/fps
      player.move(1/fps,t,turn,gas,fast,brake)
    }
  }
  return {s,player,go}
}

// Use the long straight on Beijing West Road so a measured reduction
// in speed cannot be attributed to a bend, hitting a wall or leaving town.
function straight(kind,fps){
  const lane=roadLanes.find(l=>l.road[0]===587694057&&l.q<1e-6)
  const s=fresh()
  s.heading=Math.atan2(lane.dx,lane.dz)
  s.yaw=Math.PI-s.heading
  s.position=local(lane,s.heading,0,35)
  return start(kind,fps,s)
}

test('vehicles reach the same road speed with or without Shift and retain speed through a lane change',()=>{
  for(const [kind,top] of [['scooter',60],['car',130]]){
    for(const fps of [12,60,144])for(const fast of [false,true]){
      const {player,s,go}=straight(kind,fps)
      go(12,0,1,fast)
      assert.ok(Math.abs(player.speed*3.6-top)<.01)
      const origin={...s.position},heading=s.heading
      go(1,0,1,fast)
      assert.ok(Math.abs(distance(origin,s.position)*3.6-top)<.01)
      for(const turn of [1,-1]){
        go(.5,turn,1,fast)
        assert.ok(player.driveState.steer*turn<0)
        if(turn>0)assert.ok(s.heading<heading-.04)
        assert.ok(Math.abs(player.speed*3.6-top)<.01)
        assert.equal(player.driveState.braking,false)
      }
      assert.ok(nearestRoad(s.position,false,1,3).distance<0)
    }
  }
})

test('a diagonal thumbstick maintains throttle and releasing the throttle coasts without brake lights',()=>{
  assert.equal(stickThrottle(0,0),0)
  assert.equal(stickThrottle(1,0),0)
  assert.equal(stickThrottle(0,.41),.41)
  assert.ok(Math.abs(stickThrottle(-.3,.4)-.5)<1e-6)
  assert.ok(Math.abs(stickThrottle(.6,-.8)+1)<1e-6)
  const axis=Math.SQRT1_2,gas=stickThrottle(axis,axis)
  assert.ok(Math.abs(gas-1)<1e-6)
  for(const kind of ['car','scooter']){
    const {player,go}=straight(kind,60)
    go(12,0,1,true)
    const top=player.speed
    go(.5,axis,gas,true)
    assert.ok(Math.abs(player.speed-top)<.001)
    assert.equal(player.driveState.braking,false)
    go(.25,-axis,gas,false)
    assert.ok(Math.abs(player.speed-top)<.001)
    go(.25,0,0,false)
    assert.ok(player.speed<top&&player.speed>top-1.3)
    assert.equal(player.driveState.braking,false)
    go(.25,0,1,false,true)
    assert.equal(player.driveState.braking,true)
    assert.ok(player.speed<top-2)
  }
})

test('top-speed braking stays consistent at low frame rates in the dry and on wet pavement',()=>{
  for(const kind of ['scooter','car'])for(const fps of [12,60,144]){
    const distances=[0,1].map(wet=>{
      const {player,s,go}=straight(kind,fps)
      go(12,0,1,true)
      const start=s.totalMeters,speed=player.speed
      player.rider.wetness=wet
      go(6,0,1,true,true)
      assert.equal(player.speed,0)
      const d=s.totalMeters-start
      const decel=kind==='car'?9.28*(1-wet*.255):8.76*(1-wet*.186)
      assert.ok(Math.abs(d-speed**2/(2*decel))<.1)
      return d
    })
    assert.ok(distances[1]>distances[0]*1.2)
  }
})

test('a personal vehicle can be parked, walked around, saved and boarded again',()=>{
  for(const kind of ['car','scooter','bicycle']){
    const {s,player,go}=start(kind)
    assert.equal(player.jump(),false)
    go(1.5)
    const pos={...s.position},angle=s.heading
    const saved=readState(JSON.stringify(s)),resumed=new Motion(saved)
    assert.equal(resumed.transport,kind)
    assert.equal(resumed.speed,0)
    assert.deepEqual(saved.position,pos)
    assert.ok(player.toggleRide(kind))
    assert.equal(player.byVehicle,kind)
    assert.equal(player.mounted,false)
    assert.equal(player.speed,0)
    assert.ok(isClear(s.position,.34))
    assert.ok(!overlap(s.position,.34,player.body))
    assert.deepEqual(player.body.center,pos)
    // Walk back into the outside of the driver's door.
    s.yaw=Math.atan2(pos.x-s.position.x,s.position.z-pos.z)
    go(.8)
    assert.ok(!overlap(s.position,.33,player.body))
    const copy=readState(JSON.stringify(s)),other=new Motion(copy)
    assert.equal(other.byVehicle,kind)
    assert.ok(other.toggleRide(kind))
    assert.equal(other.parked,undefined)
    assert.equal(other.transport,kind)
    assert.deepEqual(copy.position,pos)
    assert.equal(copy.heading,angle)
    other.resetTransport()
    assert.equal(other.body,undefined)
    assert.equal(copy.transport,'foot')
  }
})

test('legacy saves stay on foot and parking never restores corrupt geometry',()=>{
  const s=fresh()
  delete s.transport
  for(const transport of [undefined,'train',false,null]){
    assert.equal(readState(JSON.stringify({...s,transport})).transport,'foot')
  }
  const spot=pickup(home,s.heading,[])
  const restore=parked=>readState(JSON.stringify({...s,parked}))
  assert.equal(restore({...spot,width:1000}).parked.width,sedan.width)
  assert.equal(restore({...spot,center:null}).parked,undefined)
  assert.equal(restore({...spot,center:places.pier}).parked,undefined)
  assert.equal(restore({...spot,kind:'truck'}).parked,undefined)
  assert.equal(restore({...spot,heading:'N'}).parked,undefined)
})

test('bicycle pedalling is geared to the rear wheel and freewheels off throttle',()=>{
  const {s,player,go}=start('bicycle')
  go(3,0,1,true)
  const r=player.rider
  assert.ok(player.speed>8&&player.speed<8.5)
  assert.ok(Math.abs(r.spin*cycle.radius-s.totalMeters)<.001)
  assert.ok(Math.abs(r.spin-2.52*r.crank)<.001)
  const {spin,crank}=r
  go(.45,0,0)
  assert.ok(r.spin>spin)
  assert.equal(r.crank,crank)
  go(2,0,1,false,true)
  assert.equal(player.speed,0)
  go(1,0,-1)
  assert.ok(r.velocity<0)
  assert.equal(r.crank,crank)
  assert.ok(player.toggleRide('scooter'))
  assert.equal(player.rider.bicycle,false)
  assert.equal(player.speed,0)
  go(3,0,1,true)
  assert.ok(player.speed>12)
})

test('sedan steering, speed, distance and wheel rotation are frame-rate independent',()=>{
  let reference
  for(const fps of [12,24,30,60,144,240]){
    const {s,player,go}=start('car',fps)
    const before=s.heading
    go(2,0,1,true)
    assert.ok(player.speed>8.8)
    assert.ok(Math.abs(s.totalMeters-sedan.radius*player.motor.spin)<.0001)
    go(.5,-.27)
    assert.ok(s.heading>before&&player.motor.steer>0&&player.motor.roll>0)
    assert.ok(Math.abs(player.body.heading-s.heading)<.00001)
    reference??=s.position
    assert.ok(distance(s.position,reference)<.04)
  }
  const {player,s,go}=start()
  const before=s.heading
  go(1.5)
  go(.35,1)
  assert.ok(s.heading<before&&player.motor.steer<0)
})

test('S brakes before reverse, a held brake overrides gas, wet surfaces increase stopping distance',()=>{
  const stops=[0,1].map(wet=>{
    const {player,s,go}=start()
    go(2)
    const d=s.totalMeters
    player.rider.wetness=wet
    go(2,0,1,false,true)
    assert.equal(player.speed,0)
    assert.ok(player.motor.braking)
    return s.totalMeters-d
  })
  assert.ok(stops[1]>stops[0]*1.2)
  const {player,go}=start()
  go(1)
  go(player.speed/9.28+.1,0,-1)
  assert.equal(player.speed,0)
  assert.ok(!player.motor.reversing)
  go(.8,0,-1)
  assert.ok(player.motor.reversing&&player.motor.velocity< -1)
  go(1,0,0,false,true)
  assert.equal(player.motor.velocity,0)
  assert.equal(player.motor.reversing,false)
})

test('rotated bumpers stop short of traffic even on coarse frames and can reverse out',()=>{
  const {s,player,go}=start('car',12)
  const block=vehicleBody('car',local(s.position,s.heading,0,14),s.heading+Math.PI/2)
  player.traffic=[block]
  const expected=14-(sedan.long+sedan.width)/2
  assert.ok(Math.abs(clearance(player.body,block)-expected)<1e-5)
  go(4,0,1,true)
  assert.equal(player.speed,0)
  assert.ok(player.motor.braking)
  const gap=clearance(player.body,block)
  assert.ok(gap>=0&&gap<.1)
  assert.ok(Math.abs(s.totalMeters-expected)<.1)
  go(1.5,0,-1)
  assert.ok(clearance(player.body,block)>2.8)
  const clone={...player.body,center:{...s.position}}
  player.traffic=[clone]
  go(2,0,-1)
  assert.ok(clearance(player.body,clone)>0)
})

test('parking tries the passenger side when the driver side is obstructed',()=>{
  const {player}=start()
  const car=player.body,first=doorSpace(car,[])
  const block={center:first,width:.8,long:3.5,heading:car.heading}
  const second=doorSpace(car,[block])
  assert.ok(distance(first,second)>sedan.width)
  assert.ok(!overlap(second,.38,block))
  assert.ok(isClear(second,.38))
  const alternate=pickup(car.center,car.heading,[car])
  assert.ok(clearance(alternate,car)>=.51)
})

test('changing destinations mid-search discards the old trip and reuses a completed preview',()=>{
  const {s,player}=start()
  assert.equal(previewDrive(s.position,s.heading,places.park,0),undefined)
  assert.equal(previewDrive(s.position,s.heading,places.grove,0),undefined)
  const route=roadRoute(s.position,s.heading,places.grove)
  assert.ok(route&&route.walk<100)
  assert.ok(player.guide(places.grove))
  assert.ok(!player.directions.planning)
  const end=route.line.at(-1)
  assert.deepEqual(player.path.at(-1),end)
  const n=route.line.length
  player.directions.step(route.line[1],s.heading,1)
  assert.equal(roadRoute(s.position,s.heading,places.grove).line.length,n)
  player.cancel()
  assert.equal(player.guiding,false)
  assert.equal(previewDrive(s.position,s.heading,{x:100000,z:100000},Infinity),null)
})

test('Gulou roundabout is navigated in the mapped direction even for a short trip',()=>{
  const path=streets.find(r=>r[0]===1396734522)[6]
  const a={x:path[0],z:path[1]},b={x:path[10],z:path[11]}
  const forward=roadRoute(a,0,b),back=roadRoute(b,0,a)
  assert.ok(forward.metres<20&&back.metres>90)
  assert.ok(forward.walk<.1&&back.walk<.1)
})

test('all landmark and viewpoint arrivals provide cars with an exit and a road home',()=>{
  for(const p of [home,...Object.keys(places).map(approach),...viewpoints.map(v=>v.point)]){
    for(let i=0;i<8;i++){
      const car=pickup(p,i*Math.PI/4,[])
      assert.ok(car&&carFits(car,[]))
      assert.ok(distance(p,car.center)<145)
      assert.ok(doorSpace(car,[]))
      const {lane}=nearestRoad(car.center,false,1,3)
      assert.ok(lane)
      assert.ok(roadRoute(car.center,car.heading,home))
    }
  }
})

test('driving directions connect simplified T-junctions, both banks and market approaches',()=>{
  const {s}=start()
  for(const [key,goal] of Object.entries(places)){
    const r=roadRoute(s.position,s.heading,goal)
    assert.ok(r&&r.walk<100,key)
    assert.ok(Math.abs(distance(r.line.at(-1),goal)-r.walk)<.001)
    // A route drawn across the river or through the market stalls would
    // be short, but would not admit this vehicle.
    for(let i=1;i<r.line.length;i++){
      const a=r.line[i-1],b=r.line[i]
      const angle=Math.atan2(b.x-a.x,b.z-a.z),d=distance(a,b)
      for(let t=0;t<d;t+=3){
        const p=local(a,angle,0,t)
        assert.ok(roomFor(vehicleBody('car',p,angle)),key+' at '+p.x+','+p.z)
      }
    }
  }
  for(const p of Object.values(places)){
    const car=pickup(p,s.heading,[])
    for(const q of Object.values(places))assert.ok(roadRoute(car.center,car.heading,q),p.name+' to '+q.name)
  }
})

test('a car uses manual road guidance, keeps it through braking, and reroutes after a detour',()=>{
  const {s,player,go}=start()
  assert.ok(player.guide(places.market))
  for(let i=0;i<300&&player.directions.planning;i++)go(1/60,0,0)
  assert.ok(player.guiding&&player.path.length>5)
  assert.match(player.directions.instruction,/右转/)
  const origin={...s.position}
  go(1,0,0)
  assert.deepEqual(s.position,origin)
  go(1)
  player.brake()
  go(.75,0,0,false,true)
  assert.ok(player.guiding&&distance(s.position,origin)>1)
  assert.equal(player.speed,0)
  const dir=new Directions()
  assert.ok(dir.start(s.position,s.heading,places.grove))
  const away=pickup(places.station,0,[])
  for(let i=0;i<300&&dir.planning;i++)dir.step(s.position,s.heading,.01)
  dir.step(away.center,away.heading,1)
  for(let i=0;i<300&&dir.planning;i++)dir.step(away.center,away.heading,1.2)
  assert.ok(dir.active&&distance(dir.path[0],away.center)<250)
  dir.step(dir.path.at(-1),away.heading,2)
  assert.match(dir.instruction,/下车步行/)
  player.toggleRide('car')
  assert.ok(!player.guiding&&!player.path.length)
})

test('a train gives the full width of a parked crossing vehicle clearance',()=>{
  const trip=new RailTrip()
  trip.call()
  const before=trip.at
  const track=alongRail(before+24)
  const car=vehicleBody('car',local(track,track.a,3.5,0),track.a+Math.PI/2)
  const outside=local(track,track.a,10,0)
  for(let i=0;i<200;i++)trip.update(outside,.05,car)
  assert.ok(trip.at<before+12)
  for(let i=0;i<200;i++)trip.update(outside,.05)
  assert.ok(trip.at>before+40)
})

test('a thin wall stops a moving car at the bumper, not at the player origin',()=>{
  const {player,s,go}=start('car',12)
  const barrier=local(s.position,s.heading,0,17)
  wall(barrier.x,barrier.z,6,.04,2,'wall',s.heading)
  go(5,0,1,true)
  assert.equal(player.speed,0)
  assert.ok(roomFor(player.body))
  assert.ok(Math.abs(s.totalMeters-(17-.02-sedan.long*.5))<.12)
  go(1,0,-1)
  assert.ok(player.motor.velocity<0&&s.totalMeters>15)
})

test('a sedan at 130 km/h cannot skip a thin obstacle on a 12 fps frame',()=>{
  const {player,s,go}=straight('car',12)
  go(12,0,1,true)
  assert.ok(Math.abs(player.speed*3.6-130)<.01)
  const origin={...s.position},barrier=local(origin,s.heading,0,18)
  wall(barrier.x,barrier.z,6,.04,2,'wall',s.heading)
  go(1,0,1,true)
  assert.equal(player.speed,0)
  assert.ok(roomFor(player.body))
  const gap=18-distance(origin,s.position)-sedan.long*.5-.02
  assert.ok(gap>=0&&gap<.2)
})
