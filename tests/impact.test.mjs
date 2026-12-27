import { test } from 'node:test'
import assert from 'node:assert/strict'
import { local, roadLanes } from '../src/geo/city.ts'
import { clearance } from '../src/game/contact.ts'
import { sedan, vehicleBody } from '../src/game/driving.ts'
import { RoadMotion } from '../src/game/impact.ts'
import { distance, randomGenerator } from '../src/game/math.ts'
import { Motion } from '../src/game/motion.ts'
import { roomFor, wall } from '../src/game/physics.ts'
import { fresh } from '../src/game/progress.ts'

// Separate stretches of Beijing West Road, with just the test barriers
// registered so a second building cannot masquerade as friction.
const road=roadLanes.find(l=>l.road[0]===587694057&&l.q<1e-6)
const heading=Math.atan2(road.dx,road.dz)
const at=metres=>local(road,heading,0,metres)
const rates=[12,60,144]
const top=130/3.6
function barrier(start,metres,angle=0){
  const p=local(start,heading,0,metres)
  wall(p.x,p.z,60,.04,2,'wall',heading+angle*Math.PI/180)
}
function driver(start,fps,speed=top,kind='car'){
  const s=fresh()
  s.position={...start};s.heading=heading;s.yaw=Math.PI-heading;s.transport=kind
  const player=new Motion(s),r=player.driveState
  assert.equal(player.transport,kind)
  r.velocity=speed
  let t=0
  function run(seconds,gas=1,turn=0){
    let min=Infinity,peak=0,hits=0,side=0,dip=0,rub=0,slowdown=0
    for(let i=0;i<Math.round(seconds*fps);i++){
      const before=s.totalMeters
      t+=1/fps
      player.move(1/fps,t,turn,gas,true)
      if(player.body)assert.ok(roomFor(player.body),'hull penetrated a barrier')
      if(r.impact)hits++
      min=Math.min(min,player.speed)
      peak=Math.max(peak,r.impact)
      side=Math.max(side,Math.abs(r.lateral))
      dip=Math.max(dip,Math.abs(r.dip))
      rub=Math.max(rub,r.scrape)
      slowdown=Math.max(slowdown,player.speed-(s.totalMeters-before)*fps)
    }
    return {min,peak,hits,side,dip,rub,slowdown}
  }
  return {s,player,r,run}
}

test('a 15° glancing blow preserves travel and turns cars and two-wheelers along the rail',()=>{
  for(const [kind,speed,offset,metres] of [['car',top,100,18],['scooter',60/3.6,200,10],['bicycle',8.32,300,5]]){
    const start=at(offset)
    barrier(start,metres,75)
    let reference
    for(const fps of rates){
      const {run,s}=driver(start,fps,speed,kind)
      const {min,peak,rub,slowdown}=run(1)
      assert.ok(min>speed*.78&&min<speed*.98,kind+' at '+fps)
      assert.ok(peak>0&&rub>.1&&s.heading<heading-.13)
      assert.ok(s.totalMeters>speed*.9)
      // The actual displacement must keep up with the speedometer even
      // when the rear corner catches the rail a fraction of a second later.
      assert.ok(slowdown<.5)
      reference??=s.position
      assert.ok(distance(reference,s.position)<.12)
    }
  }
})

test('a square hit has a short rebound, then a held throttle stays quiet and reverse releases',()=>{
  const start=at(400)
  barrier(start,12)
  for(const fps of rates){
    const {player,run,s,r}=driver(start,fps,15)
    const {peak,dip,side}=run(1.5)
    assert.ok(peak>.8&&dip>.02&&side<.001)
    assert.ok(s.totalMeters>distance(s.position,start)+.015)
    assert.ok(Math.abs(s.heading-heading)<1e-5)
    const rest={...s.position}
    assert.equal(run(2).hits,0)
    assert.equal(player.speed,0)
    assert.ok(distance(rest,s.position)<.001)
    assert.equal(r.dip,0)
    run(1,-1)
    assert.ok(r.reversing&&r.velocity< -2&&distance(rest,s.position)>1)
  }
})

test('a wet oblique collision slides farther, and stopping clears all transient motion',()=>{
  const start=at(500)
  barrier(start,18,30)
  for(const fps of rates){
    const traces=[0,1].map(wet=>{
      const {player,run,s,r}=driver(start,fps)
      player.rider.wetness=wet
      const {side}=run(1,0)
      assert.ok(side>3&&r.speed>2)
      player.stop()
      for(const v of [r.speed,r.yawRate,r.dip,r.sway,r.impact,r.scrape])assert.equal(v,0)
      return s.totalMeters
    })
    assert.ok(traces[1]>traces[0]+.6)
  }
})

test('a second wall stops the slide at a corner without trapping the reverse gear',()=>{
  const start=at(600)
  barrier(start,18,75);barrier(start,25)
  for(const fps of rates){
    const {player,run,s,r}=driver(start,fps)
    run(2)
    assert.equal(player.speed,0)
    assert.ok(s.totalMeters>22&&s.totalMeters<24)
    const corner={...s.position}
    run(1.5,-1)
    assert.ok(distance(corner,s.position)>2.9&&r.reversing)
  }
})

test('driving alongside a barrier leaves steering and throttle available',()=>{
  const start=at(700),p=local(start,heading,-sedan.width*.5-.0201,0)
  wall(p.x,p.z,60,.04,2,'wall',heading+Math.PI/2)
  for(const fps of rates){
    const {s,run,player}=driver(start,fps)
    assert.equal(run(.5).hits,0)
    assert.ok(Math.abs(player.speed-top)<.001)
    run(.5,1,-1)
    assert.ok(s.heading>heading+.05&&player.speed>top*.98)
  }
})

test('rear impacts transfer momentum by closing speed and mass, without pushing through the lead car',()=>{
  const start=at(800)
  function bump(mass,speed){
    const {player,r,run}=driver(start,120,18)
    const car=vehicleBody('car',local(start,heading,0,sedan.long+.04),heading)
    car.motion={speed,mass,stopLight:0}
    player.traffic=[car]
    const {peak}=run(1/120,0)
    assert.ok(clearance(player.body,car)>=0)
    assert.ok(car.motion.stopLight>0&&car.motion.bump)
    const before=1530*18+mass*speed
    const after=1530*r.velocity+mass*car.motion.speed
    assert.ok(Math.abs(before-after)<60)
    assert.ok(car.motion.speed>speed&&r.velocity<car.motion.speed)
    return {peak,speed:r.velocity}
  }
  const car=bump(1530,6),bus=bump(11400,6),faster=bump(1530,13)
  assert.ok(car.peak<bus.peak&&car.speed>bus.speed)
  assert.ok(faster.peak<car.peak&&faster.speed>car.speed)
})

test('the contact point on each end of the bumper gives equal and opposite yaw',()=>{
  const start=at(900)
  const turns=[-1,0,1].map(sign=>{
    const {player,r,run}=driver(start,120,13)
    const post={center:local(start,heading,sign*.72,sedan.long*.5+.14),width:.2,long:.2,heading}
    player.traffic=[post]
    run(1/120)
    assert.ok(clearance(player.body,post)>=0)
    return r.yawRate
  })
  assert.ok(turns[0]<-.2&&Math.abs(turns[1])<.001&&turns[2]>.2)
  assert.ok(Math.abs(turns[0]+turns[2])<.001)
})

test('rolling back from a frontal impact never selects reverse or lights the reversing lamps',()=>{
  for(const [kind,offset,speed,metres] of [['car',1200,top,7],['scooter',1300,60/3.6,7],['scooter',1400,3.8,1.11]]){
    const start=at(offset)
    barrier(start,metres)
    const {run,r,player}=driver(start,60,speed,kind)
    let rebound=false
    for(let i=0;i<90;i++){
      run(1/60,0)
      const vehicle=player.loose?.motor??r
      if(vehicle.velocity>=0)continue
      assert.ok(vehicle.braking&&!vehicle.reversing)
      rebound=true
    }
    assert.ok(rebound)
    assert.equal(r.speed,0)
    if(kind==='scooter'&&speed>10){
      assert.ok(player.recovering&&player.loose)
      assert.equal(player.loose.motor.speed,0)
      run(1,-1)
      assert.equal(r.velocity,0)
    }else{
      assert.equal(player.transport,kind)
      run(1,-1)
      assert.ok(r.velocity< -1&&!r.braking)
    }
  }
})

test('the rear bumper stops on a low-speed reversing contact and can drive away',()=>{
  const start=at(1000)
  barrier(start,-3.2)
  for(const fps of rates){
    const {r,s,run}=driver(start,fps,0)
    const {peak,hits}=run(2,-1)
    assert.ok(peak>0&&peak<.2&&hits===1)
    assert.equal(r.speed,0)
    assert.ok(Math.abs(distance(start,s.position)-.725)<.002)
    run(1)
    assert.ok(r.velocity>3)
  }
})

test('switching a scooter to guided riding releases slide, sound and suspension',()=>{
  const start=at(1100)
  barrier(start,10,75)
  const {r,run}=driver(start,60,60/3.6,'scooter')
  run(.55)
  assert.ok(r.scrape>0&&Math.abs(r.sway)>.001)
  for(let i=0;i<70;i++){
    r.beginFrame()
    r.follow(4,0,1/60)
  }
  assert.equal(r.speed,4)
  for(const v of [r.lateral,r.yawRate,r.sway,r.dip,r.scrape,r.impact])assert.equal(Math.abs(v),0)
})

test('passive impulses separate the contact without adding kinetic energy even at the spin and lane limits',()=>{
  const rnd=randomGenerator(711),r=new RoadMotion()
  for(let i=0;i<4096;i++){
    const mass=i%2?1530:184,inertia=i%2?2.3:.34,scale=i%3?1:.04
    const angle=rnd(-3,3),a=rnd(-3,3),arm=rnd(-2.45,2.45)
    const nx=Math.sin(angle),nz=Math.cos(angle)
    const motion={mass:[184,1530,2870,11400][i>>1&3],speed:rnd(0,20)*scale,stopLight:0}
    const hit={nx,nz,arm,other:{heading:a,motion}}
    r.resetMotion()
    r.velocity=rnd(-4,36)*scale;r.lateral=rnd(-12,12)*scale;r.yawRate=rnd(-1.75,1.75)*scale
    const energy=()=>mass*(r.speed**2+inertia*r.yawRate**2)+motion.mass*motion.speed**2
    const before=energy()
    if(!r.collide(hit,0,0,0,mass,inertia,1))continue
    const separating=r.velocity*nz+r.lateral*nx+r.yawRate*arm-motion.speed*Math.cos(angle-a)
    assert.ok(separating>=-1e-8&&energy()<=before+1e-6,'sample '+i)
    assert.ok(motion.speed>=0&&motion.speed<=21)
  }
})
