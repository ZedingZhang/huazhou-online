import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { local, roadLanes } from '../src/geo/city.ts'
import { addDent, crush } from '../src/game/damage.ts'
import { vehicleBody, sedan } from '../src/game/driving.ts'
import { Motion } from '../src/game/motion.ts'
import { fresh, readState } from '../src/game/progress.ts'
import { Bodywork } from '../src/world/bodywork.ts'
import { MeshBuffer } from '../src/world/meshBuffer.ts'

const lane=roadLanes.find(l=>l.road[0]===587694057&&l.q<1e-6)
const heading=Math.atan2(lane.dx,lane.dz)
const hit=(speed,arm=0,span=.93)=>crush(undefined,sedan.width,sedan.long,0,-1,arm,span,speed)

function impact(offset=0,mass=1530,speed=4){
  const s=fresh()
  s.position=local(lane,heading,0,150);s.heading=heading;s.transport='car'
  const p=new Motion(s)
  const other=vehicleBody('car',local(s.position,heading,offset,sedan.long+.04),heading)
  other.motion={speed,stopLight:0,mass}
  p.traffic=[other];p.motor.velocity=18
  p.move(1/120,0,0,0,false)
  return {p,s,other}
}

test('offset rear-end collision dents opposite corners according to mass and closing speed',()=>{
  const {p,other}=impact(1.2)
  const front=p.motor.dents[0],back=other.motion.dents[0]
  assert.ok(front.z>2&&front.dz<0&&back.z< -2&&back.dz>0)
  assert.ok(Math.abs(front.x-.6)<.001&&Math.abs(back.x+.6)<.001)
  assert.ok(front.span>.33&&front.span<.34)
  const bus=impact(0,11400),car=impact(),slow=impact(0,1530,13)
  assert.ok(bus.p.motor.dents[0].dz<car.p.motor.dents[0].dz)
  assert.ok(car.p.motor.dents[0].dz<slow.p.motor.dents[0].dz)
  assert.equal(impact(0,1530,17).p.motor.dents,undefined)
  assert.equal(hit(1),undefined)
})

test('damage persists while parked and through save/load, repair requires coming to rest',()=>{
  const {p,s}=impact()
  assert.equal(p.repair(),false)
  p.stop();p.traffic=[]
  const old=p.motor.dents
  assert.ok(p.toggleRide('car'))
  assert.equal(s.parked.kind,'car')
  const copy=readState(JSON.stringify(s)),loaded=new Motion(copy)
  assert.deepEqual(loaded.motor.dents,old)
  assert.ok(loaded.toggleRide('car'))
  assert.deepEqual(loaded.motor.dents,old)
  assert.equal(loaded.repair(),true)
  assert.equal(copy.carDents,undefined)
  assert.equal(loaded.motor.dents,undefined)
})

test('repeated knocks merge, maximum damage and malformed save data stay bounded',()=>{
  let dents=hit(8)
  const original=dents[0].dz
  for(let i=0;i<100;i++)dents=addDent(dents,hit(9)[0])
  assert.equal(dents.length,1)
  assert.ok(dents[0].dz<original&&dents[0].dz>=-.76)
  for(let i=0;i<50;i++)dents=addDent(dents,{x:i%16<8?.9:-.9,y:.64,z:-2.3+.59*(i%8),dx:.1,dy:0,dz:0,span:0})
  assert.equal(dents.length,10)
  const entry=hit(12)[0]
  const saved={...fresh(),transport:'car',carDents:[null,{},'x',{...entry,dx:9},{...entry,z:'2.5'},entry],carRest:42}
  const clean=readState(JSON.stringify(saved))
  assert.deepEqual(clean.carDents,[entry])
  assert.equal(clean.carRest,undefined)
  saved.carDents=Array(100).fill(entry)
  assert.equal(readState(JSON.stringify(saved)).carDents.length,10)
})

// Same packed attributes as the baked city models. Include a wheel well
// and a rear vertex to check that only the right part of the shell moved.
function sample(){
  const b=new MeshBuffer(true),white=new T.Color(1,1,1)
  b.reserve(6,6)
  for(const [x,y,z] of [[.71,.5,2.39],[0,.55,2.4],[-.71,.43,2.38],[0,.7,-2.39],[.85,.4,1.85],[0,1.44,-.3]]){
    b.vertex(x,y,z,0,0,1,white,.4,.6)
  }
  b.triangle(0,1,2);b.triangle(3,4,5)
  return b.finish()
}

test('deformation detaches shared buffers once, follows the impact and restores pristine geometry',()=>{
  const base=sample(),group=new T.Group()
  const car=new T.Mesh(base),plate=new T.Mesh(base),axle=new T.Mesh(base),copy=car.clone()
  axle.name='axle'
  group.add(car,plate,axle)
  const work=new Bodywork(),packed=base.attributes.position.data.array.slice()
  const dent=hit(25,.71,.08)
  work.update(group,dent)
  const shape=car.geometry,{position:p,color,normal,uv}=shape.attributes
  assert.notEqual(shape,base)
  assert.equal(copy.geometry,base)
  assert.equal(axle.geometry,base)
  assert.deepEqual(base.attributes.position.data.array,packed)
  assert.ok(p.getZ(0)<2.05&&p.getZ(2)>2.36)
  assert.ok(color.getX(0)<1&&color.getX(3)===1)
  assert.equal(p.getZ(3),base.attributes.position.getZ(3))
  assert.ok(p.getZ(4)>sedan.front+sedan.radius)
  assert.equal(p.getZ(0),plate.geometry.attributes.position.getZ(0))
  assert.ok(normal.data.array.every(Number.isFinite))
  assert.equal(uv.getX(1),base.attributes.uv.getX(1))
  const changed=p.data.array.slice(),version=p.data.version
  work.update(group,dent)
  assert.equal(p.data.version,version)
  work.update(group,dent.slice())
  assert.deepEqual(p.data.array,changed)
  const roof=addDent(dent,{x:.4,y:1.44,z:-.31,dx:0,dy:-.15,dz:0,span:.45})
  work.update(group,roof)
  assert.ok(p.getY(5)<1.34)
  let freed=false
  shape.addEventListener('dispose',()=>{freed=true})
  work.update(group,undefined)
  assert.equal(freed,true)
  assert.equal(car.geometry,base)
  assert.equal(plate.geometry,base)
  assert.deepEqual(base.attributes.position.data.array,packed)
})
