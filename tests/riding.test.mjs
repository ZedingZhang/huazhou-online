import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fresh } from '../src/game/progress.ts'
import { Motion } from '../src/game/motion.ts'
import { Rider, tyreRadius } from '../src/game/riding.ts'
import { clearance, overlap } from '../src/game/contact.ts'
import { isClear, roomFor, wall } from '../src/game/physics.ts'

function fixture(fps,ride=true){
  const state=fresh()
  state.heading=Math.PI;state.yaw=0
  const p=state.position={x:2000,z:-1200}
  const actor=new Motion(state)
  if(ride)actor.toggleRide()
  let now=0
  const move=(seconds,steer=0,up=0,fast=false,brake=false)=>{
    let event
    for(let i=0;i<Math.round(seconds*fps);i++){
      now+=1/fps
      event=actor.move(1/fps,now,steer,up,fast,brake)??event
    }
    return event
  }
  return {actor,p,state,move}
}

test('scooter steering, lean and travel are consistent across frame rates',()=>{
  const samples=[12,30,60,144,360].map(fps=>{
    const {actor,p,state,move}=fixture(fps)
    move(2,0,1,true)
    assert.ok(actor.speed>9.8)
    move(1,1,1,true)
    assert.ok(p.x>2001&&state.heading<Math.PI)
    assert.ok(actor.rider.steer<0&&actor.rider.lean>0)
    assert.ok(Math.abs(actor.rider.spin*tyreRadius-state.totalMeters)<1e-7)
    return p
  })
  for(const p of samples)assert.ok(Math.hypot(p.x-samples[0].x,p.z-samples[0].z)<.13)
})

test('braking overrides throttle and guidance, S pauses before engaging reverse',()=>{
  for(const fps of [12,60,240]){
    const {actor,p,move}=fixture(fps)
    move(4,0,1,true)
    const start=p.z,v=actor.speed
    assert.ok(Math.abs(v*3.6-60)<.01)
    move(2,0,1,true,true)
    assert.equal(actor.speed,0)
    assert.ok(Math.abs(start-p.z-v**2/(2*8.76))<.1)
    move(1,0,1)
    move(actor.speed/8.76+.1,0,-1)
    assert.equal(actor.speed,0)
    move(1,0,-1)
    assert.ok(actor.rider.velocity< -1)
    assert.ok(actor.guide({x:p.x,z:p.z-20}))
    move(.5)
    assert.ok(actor.guiding)
    actor.brake()
    assert.equal(actor.guiding,false)
    move(1,0,0,false,true)
    assert.equal(actor.speed,0)
  }
})

test('bicycle speed and acceleration are independent of the sprint key',()=>{
  for(const shift of [false,true]){
    const {actor,move}=fixture(60,false)
    assert.ok(actor.toggleRide('bicycle'))
    move(1,0,1,shift)
    assert.ok(Math.abs(actor.speed-3.21)<.01)
    move(3,0,1,shift)
    assert.ok(Math.abs(actor.speed*3.6-30)<.1)
    move(1,0,1,!shift)
    assert.ok(Math.abs(actor.speed*3.6-30)<.1)
  }
})

test('grade affects acceleration, the turning radius tightens at low speed',()=>{
  const slow=new Rider(),flat=new Rider(),downhill=new Rider()
  for(let n=0;n<90;n++){
    slow.drive(1/90,0,1,false,.18)
    flat.drive(1/90,0,1,false,0)
    downhill.drive(1/90,0,1,false,-.18)
  }
  assert.ok(downhill.velocity>flat.velocity&&slow.velocity<flat.velocity)
  for(const r of [slow,downhill])r.drive(.03,1,1,false,0)
  assert.ok(Math.abs(slow.steer)>Math.abs(downhill.steer))
})

test('jump apex and landing stay stable at coarse and fine simulation rates',()=>{
  for(const fps of [12,60,240]){
    const {actor,move}=fixture(fps,false)
    assert.ok(actor.jump())
    move(1/3)
    assert.ok(actor.y>.919&&actor.y<.921)
    assert.equal(actor.jump(),false)
    assert.equal(actor.toggleRide(),false)
    assert.equal(move(.5),'land')
    assert.equal(actor.y,0)
  }
})

test('oriented contact respects rounded corners and resolves inside points',()=>{
  const car={center:{x:0,z:0},heading:Math.PI/2,width:2,long:5}
  assert.equal(overlap({x:2.8,z:1.3},.35,car),false)
  for(const p of [{x:0,z:0},{x:2.6,z:1.1},{x:-2.47,z:.1},{x:1.8,z:-1.1}]){
    assert.ok(overlap(p,.35,car,true))
    assert.equal(overlap(p,.349,car),false)
  }
})

test('fast and slow actors cannot cut through vehicles and can follow a detour',()=>{
  for(const ride of [true,false])for(const fps of [12,100]){
    const {actor,p,move}=fixture(fps,ride)
    actor.traffic=[{center:{x:2000,z:-1212},heading:Math.PI/2,width:2,long:5}]
    move(4,0,1,true)
    assert.ok(p.z> -1211+.34&&p.z< -1210)
    assert.ok(actor.speed<.01)
    if(ride){
      assert.ok(actor.reaction?.ejected&&actor.reaction.forward)
      assert.ok(actor.body.center.z> -1211+.924)
      assert.ok(clearance(actor.body,actor.traffic[0])>=0)
      assert.ok(!overlap(p,.341,actor.body))
      move(2)
      assert.equal(actor.byVehicle,'scooter')
    }
    move(1,0,-1)
    assert.ok(p.z> -1210)
    assert.ok(actor.guide({x:2000,z:-1226}))
    assert.equal(move(10),'arrived')
  }
})

test('a thin wall catches the front tyre even at top speed on a slow device',()=>{
  wall(2000,-1230,12,.09,2)
  const {actor,p,move}=fixture(12)
  let contact
  actor.onKnock=()=>{contact={...p}}
  move(5,0,1,true)
  assert.ok(contact.z>-1229.04&&contact.z< -1228.9)
  assert.ok(actor.recovering&&actor.parked?.fallen)
  assert.ok(isClear(p,.341)&&roomFor(actor.body))
  assert.equal(actor.speed,0)
  assert.equal(actor.toggleRide(),false)
  move(2)
  assert.equal(actor.recovering,false)
  move(1,0,-1)
  assert.ok(p.z> -1228.5)
})
