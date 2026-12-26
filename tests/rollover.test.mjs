import { test } from 'node:test'
import assert from 'node:assert/strict'
import { local, roadLanes } from '../src/geo/city.ts'
import { clearance } from '../src/game/contact.ts'
import { randomGenerator } from '../src/game/math.ts'
import { carFits, Motorist, sedan, vehicleBody } from '../src/game/driving.ts'
import { Motion } from '../src/game/motion.ts'
import { wall, overhang } from '../src/game/physics.ts'
import { fresh, readState } from '../src/game/progress.ts'
import { Rollover } from '../src/game/rollover.ts'

const road=roadLanes.find(l=>l.road[0]===587694057&&l.q<1e-6)
const heading=Math.atan2(road.dx,road.dz)
const rates=[12,60,144]
function barrier(offset,angle,height){
  const start=local(road,heading,0,offset),p=local(start,heading,0,13)
  wall(p.x,p.z,60,.04,height,'wall',heading+angle*Math.PI/180)
  return start
}

function crash(start,kmh=130,fps=60){
  const s=fresh()
  s.position={...start};s.heading=heading;s.transport='car'
  const player=new Motion(s),motor=player.motor,roll=motor.rollover
  assert.ok(player.driving)
  motor.velocity=kmh/3.6
  let max=0,high=0,first=0,flight=0,hits=0,wide=0,slide=0
  for(let i=0;i<fps*7;i++){
    player.move(1/fps,(i+1)/fps,0,0,false)
    assert.ok(carFits(player.body,[]),'no penetration while rolling')
    assert.ok(Math.abs(roll.width-player.body.width)<1e-6)
    if(motor.impact)hits++
    if(roll.active){
      first||=Math.sign(roll.omega)
      if(!roll.grounded)flight++
      assert.equal(player.canRepair,false)
      assert.equal(player.toggleRide('car'),false)
      assert.ok(Number.isFinite(roll.y)&&roll.y>.54)
    }
    if(roll.rest&&motor.scrape)slide++
    max=Math.max(max,Math.abs(roll.angle))
    high=Math.max(high,roll.y)
    wide=Math.max(wide,player.body.width)
  }
  assert.equal(roll.active,false)
  return {player,s,motor,roll,max,high,first,flight,hits,wide,slide}
}

test('a square hit crushes the nose, a grazing or slow impact cannot flip a sedan',()=>{
  const square=barrier(100,0,2),shallow=barrier(200,75,.55),angled=barrier(300,45,.55)
  for(const fps of rates){
    const head=crash(square,130,fps)
    assert.equal(head.max,0)
    assert.ok(head.motor.dents[0].dz<-.52&&head.motor.dents[0].span>.9)
    assert.equal(crash(shallow,130,fps).max,0)
    assert.equal(crash(angled,50,fps).max,0)
    const lift=crash(angled,85,fps)
    assert.ok(lift.max>.15&&lift.max<1)
    assert.equal(lift.roll.tipped,false)
    assert.equal(lift.roll.y,sedan.cg)
  }
})

test('low barriers trip the wheel, launch the chassis and damage the roof on landing',()=>{
  const low=barrier(400,40,.55),high=barrier(500,40,2)
  for(const fps of rates){
    const roof=crash(low,130,fps)
    assert.ok(roof.flight>0&&roof.high>1.08&&roof.wide>2)
    assert.ok(roof.max>=Math.PI-.01&&roof.hits>=2&&roof.slide>0)
    assert.ok(roof.motor.dents.some(d=>d.y>1.3&&d.dy<0))
    assert.equal(roof.roll.rest,2)
    assert.equal(roof.player.speed,0)
    assert.equal(roof.roll.vy,0)
    assert.equal(roof.roll.omega,0)
    const wall=crash(high,130,fps)
    assert.ok(wall.max<1)
    assert.equal(wall.roll.rest,undefined)
  }
})

test('mirrored impacts roll in opposite directions and settle on opposite doors',()=>{
  for(const sign of [-1,1]){
    const start=barrier(sign<0?600:700,sign*45,2)
    for(const fps of rates){
      const {first,roll,motor,player,s}=crash(start,130,fps)
      assert.equal(first,-sign)
      assert.equal(roll.rest,-sign)
      assert.equal(roll.angle,-sign*Math.PI/2)
      const location={...s.position}
      for(let i=0;i<fps;i++)player.move(1/fps,i/fps,1,1,true)
      assert.deepEqual(s.position,location)
      assert.equal(motor.speed,0)
      assert.equal(motor.steer,0)
      assert.equal(player.toggleRide('scooter'),false)
    }
  }
})

test('overturned cars survive a pause and save, then recover clear of traffic and drive away',()=>{
  const {player,s}=crash(barrier(800,40,.55))
  player.stop()
  assert.equal(player.motor.rollover.rest,2)
  const copy=readState(JSON.stringify(s)),loaded=new Motion(copy)
  assert.equal(loaded.motor.rollover.rest,2)
  assert.deepEqual(loaded.motor.dents,player.motor.dents)
  assert.ok(loaded.canRepair)
  const blocker=vehicleBody('car',{...copy.position},copy.heading)
  loaded.streetUsers=[blocker]
  assert.ok(loaded.repair())
  assert.ok(carFits(loaded.body,[blocker],.5))
  assert.equal(loaded.motor.rollover.tipped,false)
  assert.equal(loaded.body.width,sedan.width)
  assert.equal(loaded.canRepair,false)
  assert.equal(copy.carRest,undefined)
  assert.equal(copy.carDents,undefined)
  for(let i=0;i<60;i++)loaded.move(1/60,i/60,0,1,false)
  assert.ok(loaded.speed>4)
})

test('nearly square impacts load the width of a wall, oblique impacts only a corner',()=>{
  const near=crash(barrier(1000,2,2)).motor.dents[0]
  const oblique=crash(barrier(1100,35,2)).motor.dents[0]
  assert.ok(near.span>.82&&Math.abs(near.x)<.12)
  assert.ok(oblique.span<.1&&Math.abs(oblique.x)>.84)
})

test('a low overhead structure limits wheel lift without forcing an overlap',()=>{
  const start=barrier(900,45,.55),p=local(start,heading,0,10)
  overhang(p.x,p.z,80,80,1.74,3)
  const {high,roll,max}=crash(start)
  assert.ok(max>0&&max<.48&&high<1)
  assert.ok(!roll.tipped)
})

test('a heavy side impact releases a traffic sedan to skid, roll and settle without penetrating the other car',()=>{
  for(const fps of rates)for(const kmh of [45,70,110,130]){
    const driver=new Motorist(),struck=new Motorist()
    const car=vehicleBody('car',local(road,heading,0,1220),heading)
    const other=vehicleBody('car',local(car.center,heading,0,3.4),heading+Math.PI*.5)
    const origin={...other.center}
    other.motion={mass:1530,speed:0,stopLight:0,motor:struck}
    driver.velocity=kmh/3.6
    let max=0
    for(let i=0;i<fps*10;i++){
      driver.advance(car,1/fps,0,0,true,0,[other])
      if(struck.detached){
        struck.advance(other,1/fps,0,0,true,0,[car])
        max=Math.max(max,Math.abs(struck.rollover.angle))
      }
      assert.ok(clearance(car,other)>=0)
    }
    assert.ok(struck.detached)
    assert.ok(Math.hypot(other.center.x-origin.x,other.center.z-origin.z)>1)
    assert.ok(other.motion.dents[0].dx<0)
    assert.equal(struck.speed,0)
    assert.equal(struck.rollover.active,false)
    if(kmh<=70)assert.ok(max<Math.PI/2)
    if(kmh===110)assert.equal(struck.rollover.rest,2)
    if(kmh===130)assert.ok(max>Math.PI&&max<Math.PI*2.2)
  }
})

test('two free sedans separate without gaining kinetic energy through lateral or angular impulses',()=>{
  const rnd=randomGenerator(455),inertia=(sedan.width**2+sedan.long**2)/12
  for(let i=0;i<1024;i++){
    const a=new Motorist(),b=new Motorist()
    const yaw=rnd(-3,3),angle=rnd(-3,3),arm=rnd(-2.4,2.4),otherArm=rnd(-2.4,2.4)
    const nx=Math.sin(angle),nz=Math.cos(angle)
    const other=vehicleBody('car',{x:0,z:0},yaw)
    other.motion={mass:1530,speed:0,stopLight:0,motor:b}
    b.detached=true
    for(const m of [a,b]){
      m.velocity=rnd(-4,36);m.lateral=rnd(-15,15);m.yawRate=rnd(-1.75,1.75)
    }
    const energy=()=>[a,b].reduce((t,m)=>t+m.speed**2+inertia*m.yawRate**2+
      m.rollover.vy**2+.465*m.rollover.omega**2,0)
    const before=energy()
    if(!a.collide({nx,nz,arm,otherArm,other},0,0,0,1530,inertia,1))continue
    const separation=a.velocity*nz+a.lateral*nx+a.yawRate*arm+b.yawRate*otherArm-
      b.velocity*Math.cos(angle-yaw)-b.lateral*Math.sin(angle-yaw)
    assert.ok(separation>=-1e-6&&energy()<=before+.001)
  }
})

test('a free cross section loses energy to ground contacts and comes to rest',()=>{
  for(const side of [-14,-11,9,13,16]){
    const roll=new Rollover(),v={velocity:14,lateral:side,yawRate:1}
    roll.trip(side,.6,1)
    const energy=()=>.5*(v.velocity**2+v.lateral**2+roll.vy**2+.465*roll.omega**2)+9.81*roll.y
    const before=energy()
    for(let i=0;i<240*10&&roll.active;i++){
      roll.advance(1/240,v,1,()=>{})
      assert.ok(energy()<before+.1)
    }
    assert.ok(!roll.active)
    assert.ok(energy()<before*.9)
  }
})
