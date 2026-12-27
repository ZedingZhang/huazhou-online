import { test } from 'node:test'
import assert from 'node:assert/strict'
import { local, roadLanes } from '../src/geo/city.ts'
import { angleDiff, distance } from '../src/game/math.ts'
import { clearance, overlap } from '../src/game/contact.ts'
import { Motorist, vehicleBody } from '../src/game/driving.ts'
import { Motion } from '../src/game/motion.ts'
import { advancePedestrian, knock, pedestrian, reactionPose, riderLanding } from '../src/game/pedestrian.ts'
import { isClear, prop, propAt, roomFor, wall } from '../src/game/physics.ts'
import { fresh } from '../src/game/progress.ts'
import { StreetImpacts } from '../src/game/streetImpacts.ts'
import { advance, pose, rejoin, startDrive, startsAround } from '../src/game/traffic.ts'

const road=roadLanes.find(l=>l.road[0]===587694057&&l.q<1e-6)
const a=Math.atan2(road.dx,road.dz),origin=local(road,a,0,780)
const at=(x,z)=>local(origin,a,x,z)
const rates=[12,60,144]
function traffic(x,z,mass=1530,heading=a,parked=false){
  const [width,long]=mass>5000?[2.55,12]:mass>1800?[2.04,5.95]:mass<300?[.72,1.859]:[1.84,4.85]
  return {center:at(x,z),heading,width,long,
    motion:{speed:0,mass,motor:new Motorist(mass),parked,stopLight:0}}
}
function drive(users,speed,kind='car',wet=0){
  const state=fresh()
  state.position=at(0,0);state.transport=kind;state.heading=a;state.yaw=Math.PI-a
  const player=new Motion(state),impacts=new StreetImpacts(users)
  player.traffic=users;player.rider.wetness=wet
  player.driveState.velocity=speed
  player.afterStep=(dt,b,parked)=>impacts.step(dt,wet,b,parked)
  let time=0
  function tick(fps,gas=0,brake=false){
    const dt=1/fps
    time+=dt
    player.move(dt,time,0,gas,false,brake)
    impacts.finish(dt,wet,state.position,player.body,player.ride,player.exposed)
    player.resolveImpact()
    if(player.body)for(const other of users)assert.ok(clearance(player.body,other)>=-1e-6)
  }
  return {state,player,tick}
}

test('a moving shoulder gets a rounded contact with an off-centre moment arm',()=>{
  const car=vehicleBody('car',at(0,0),a)
  const p=pedestrian(at(1.08,2.6),a)
  const hit={}
  const gap=clearance(car,p,hit)
  assert.ok(gap<0&&Math.abs(hit.arm)>.3)
  p.heading+=Math.PI*.5
  assert.equal(clearance(car,p),gap)
  assert.ok(Math.abs(Math.hypot(hit.nx,hit.nz)-1)<1e-6)
  assert.equal(hit.other,p)
  const q=at(1.08,2.6)
  assert.ok(overlap(q,.28,p,true))
  assert.ok(distance(q,p.center)>=.547)
})

test('a light bump makes a person step out of the path, including in reverse',()=>{
  for(const kind of ['car','bicycle','scooter'])for(const dir of [1,-1])for(const fps of rates){
    const w=pedestrian(at(.18,dir*(kind==='car'?2.82:1.27)),a)
    const from={...w.center},sim=drive([w],2*dir,kind)
    let brace=0,braked=false
    for(let i=0;i<fps*4;i++){
      sim.tick(fps,dir)
      braked||=sim.player.driveState.braking
      if(!w.reaction)continue
      assert.ok(!w.reaction.fall)
      brace=Math.max(brace,reactionPose(w.reaction).brace)
    }
    assert.ok(brace>.21&&braked)
    assert.ok(distance(from,w.center)>1.2&&distance(from,w.center)<3.4)
    assert.equal(w.reaction,undefined)
    assert.ok(!sim.player.motor.dents)
  }
})

test('a heavy impact carries a walker forward, lands, slides and gets up without sticking to the car',()=>{
  let last
  for(const fps of rates){
    const w=pedestrian(at(.18,2.82),a)
    const from={...w.center},sim=drive([w],15)
    let down=0,air=0,up=0,contacts=0
    for(let i=0;i<fps*6;i++){
      sim.tick(fps,1)
      if(sim.player.motor.impact)contacts++
      if(!w.reaction)continue
      const target=reactionPose(w.reaction)
      down=Math.max(down,target.down);up=Math.max(up,target.rise)
      air=Math.max(air,w.reaction.lift)
    }
    assert.ok(air>.05&&down>.98&&up>.95)
    assert.ok(contacts>=1&&contacts<=2)
    assert.equal(w.reaction,undefined)
    assert.ok(distance(from,w.center)>5&&distance(from,w.center)<15)
    assert.ok(distance(w.center,sim.state.position)>10)
    assert.ok(Math.hypot(w.vx,w.vz)<.01)
    if(last)assert.ok(distance(last,w.center)<.2)
    last=w.center
  }
})

test('a glancing scooter strike does not repeatedly carry the pedestrian along the front wheel',()=>{
  const w=pedestrian(at(-.48,1.29),a)
  const start={...w.center},sim=drive([w],6.28,'scooter',.87)
  let hits=0
  for(let j=0;j<300;j++){
    sim.tick(30,1)
    if(sim.player.rider.impact)hits++
  }
  assert.ok(hits>0&&hits<4)
  assert.ok(distance(start,w.center)<8)
  assert.equal(w.reaction,undefined)
})

test('dry pavement stops a sliding person sooner, and small repeated contacts do not restart a fall',()=>{
  const travel=wet=>{
    const w=pedestrian(at(0,0),a),side={x:Math.cos(a),z:-Math.sin(a)}
    knock(w,Math.sin(a)*8,Math.cos(a)*8,side)
    const reaction=w.reaction
    for(let i=0;i<120*6;i++){
      if(i===15){knock(w,.012,.008,side);assert.equal(w.reaction,reaction)}
      advancePedestrian(w,1/120,wet,[])
    }
    assert.equal(w.reaction,undefined)
    return distance(origin,w.center)
  }
  assert.ok(travel(1)>travel(0)+.3)
})

test('sedans, vans and buses take different amounts of the same rear impact',()=>{
  for(const fps of rates){
    const travel=[1530,2870,11400].map(mass=>{
      const car=traffic(.29,0,mass)
      const start=at(.29,2.53+car.long/2)
      Object.assign(car.center,start)
      const sim=drive([car],17)
      for(let i=0;i<fps*5;i++)sim.tick(fps,0,i>fps*.2)
      assert.ok(car.motion.motor.detached)
      assert.ok(car.motion.dents?.length)
      assert.equal(car.motion.motor.speed,0)
      return distance(start,car.center)
    })
    assert.ok(travel[0]>travel[1]&&travel[1]>travel[2]&&travel[2]>.35)
  }
})

test('an offset impact pushes the lead car sideways and rotates it away from the struck corner',()=>{
  for(const sign of [-1,1])for(const fps of rates){
    const other=traffic(sign*.67,5),sim=drive([other],16)
    for(let i=0;i<fps*4;i++)sim.tick(fps,0,true)
    assert.ok(angleDiff(a,other.heading)*sign>.16)
    assert.ok(other.motion.dents[0].x*sign<0)
    assert.ok(distance(at(sign*.67,5),other.center)>4)
  }
})

test('a 3-car queue transmits the impact through both gaps without overlap',()=>{
  for(const wet of [0,1])for(const fps of rates){
    const line=[5,10.91,16.82].map(z=>traffic(.1,z))
    const sim=drive(line,22,'car',wet)
    for(let i=0;i<fps*5;i++){
      sim.tick(fps,0,i>fps*.3)
      for(let j=1;j<line.length;j++)assert.ok(clearance(line[j-1],line[j])>=-1e-6)
    }
    const [front,middle,end]=line.map(v=>v.motion.motor.severity)
    assert.ok(front>middle&&middle>end&&end>1.8)
    assert.ok(distance(at(.1,16.82),line[2].center)>1)
    assert.ok(line.every(v=>v.motion.motor.detached&&v.motion.dents.length&&v.motion.motor.speed===0))
  }
})

test('a displaced car can hit a pedestrian even when the player never comes close',()=>{
  for(const fps of rates)for(const parked of [true,false]){
    const w=pedestrian(at(.19,8.6),a),start={...w.center}
    const car=traffic(.08,5,1530,a,parked),sim=drive([w,car],19)
    let fell=false
    for(let i=0;i<fps*6;i++){
      sim.tick(fps,0,true)
      assert.ok(clearance(car,w)>=-1e-6)
      assert.ok(clearance(sim.player.body,w)>4)
      if(w.reaction?.fall)fell=true
    }
    assert.ok(fell&&distance(w.center,start)>4)
    assert.equal(w.reaction,undefined)
  }
})

test('a falling rider uses the free side between traffic and parked cars or waits for clearance',()=>{
  const bike=traffic(0,270,184)
  for(const side of [-1,1]){
    const parked=traffic(1.63*side,270,1530,a,true)
    const open=riderLanding(bike,side,[bike,parked])
    assert.equal(open.side,-side)
    assert.ok(!overlap(open.p,.27,bike)&&!overlap(open.p,.27,parked))
    const others=[parked,traffic(-1.63*side,270),traffic(0,273.43),traffic(0,266.57)]
    assert.equal(riderLanding(bike,side,others),undefined)
    others.pop()
    const back=riderLanding(bike,side,others)
    assert.ok(back&&others.every(v=>!overlap(back.p,.27,v)))
  }
})

test('two-wheelers transfer momentum to a car instead of rebounding off an immovable box',()=>{
  for(const kind of ['bicycle','scooter']){
    const car=traffic(.18,3.445)
    const sim=drive([car],kind==='scooter'?13:8,kind)
    for(let j=0;j<240;j++)sim.tick(60,0,j>15)
    assert.ok(car.motion.motor.detached&&car.motion.motor.severity>.35)
    assert.ok(distance(at(.18,3.445),car.center)>.05)
    assert.ok(Math.abs(angleDiff(a,car.heading))>.002)
  }
})

test('struck scooters tip consistently on both sides, widen and stop on the ground',()=>{
  for(const kind of ['car','scooter'])for(const side of [-1,1]){
    let angle
    for(const fps of rates){
      const z=(kind==='car'?2.53:1.02)+.93
      const bike=traffic(side*.18,z,184),sim=drive([bike],13,kind)
      for(let i=0;i<fps*5;i++)sim.tick(fps,0,i>fps*.25)
      const m=bike.motion.motor
      assert.ok(m.fallen&&Math.abs(m.fallAngle)>1.3&&bike.width>1&&bike.height<1)
      assert.ok(distance(at(side*.18,z),bike.center)>2&&m.speed===0)
      angle??=m.fallAngle
      assert.equal(m.fallAngle,angle)
    }
  }
})

test('handoff to a traffic lane preserves the impact offset until the car actually drives',()=>{
  const entry=startsAround(origin,true).find(e=>e.at>12&&e.lane.len-e.at>36)
  const drive=startDrive(entry,false,()=>.46)
  const p=pose(drive),car=vehicleBody('car',local(p,p.a,1,3.2),p.a-.18)
  assert.ok(rejoin(drive,car))
  for(let j=0;j<60;j++)advance(drive,0,()=>.46)
  assert.ok(distance(car.center,pose(drive))<.001)
  assert.ok(Math.abs(angleDiff(car.heading,pose(drive).a))<.001)
  for(let j=0;j<100;j++){
    const before=pose(drive)
    advance(drive,.1,()=>.46)
    assert.ok(distance(before,pose(drive))<.125)
  }
  assert.equal(drive.merge,undefined)
  assert.ok(!rejoin(drive,vehicleBody('car',local(p,p.a,3,0),p.a)))
})

test('an activated parking space has no second static body and regains it on streaming out',()=>{
  const spot=at(0,180),car=traffic(0,180,1530,a,true)
  prop(spot.x,spot.z,1.87,4.91,1.55,a)
  const fixed=propAt(spot)
  assert.ok(fixed&&!roomFor(car))
  fixed.dynamic=true
  assert.ok(roomFor(car))
  const sim=drive([car],13)
  Object.assign(sim.state.position,at(0,175))
  for(let i=0;i<180;i++)sim.tick(60,0,true)
  assert.ok(distance(car.center,spot)>1&&car.motion.dents.length)
  fixed.dynamic=false
  assert.ok(!roomFor(vehicleBody('car',spot,a)))
})

test('a wall arrests the slide without repeatedly launching the pedestrian or trapping reverse',()=>{
  const edge=at(0,4.2)
  wall(edge.x,edge.z,12,.17,2,'wall',a)
  for(const fps of rates){
    const w=pedestrian(at(0,3.1),a),sim=drive([w],16)
    let highest=0
    for(let i=0;i<fps*7;i++){
      sim.tick(fps,i>fps*4?-1:1)
      assert.ok(isClear(w.center,.267))
      highest=Math.max(highest,w.reaction?.lift??0)
    }
    assert.ok(highest<.65&&distance(w.center,sim.state.position)>5)
    assert.equal(w.reaction,undefined)
  }
})
