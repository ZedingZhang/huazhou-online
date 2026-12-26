import { test } from 'node:test'
import assert from 'node:assert/strict'
import { crowds, crossingLimit, overlap } from '../src/game/contact.ts'
import { damp } from '../src/game/math.ts'
import { local } from '../src/geo/city.ts'

const vehicle=(a=0)=>({center:{x:0,z:0},heading:a,long:4.85,width:1.84})
const walker=(x,z,vx=0,vz=0)=>({center:{x,z},vx,vz,width:.493,long:.458,heading:0})

test('traffic anticipates a crossing without braking for people staying on the pavement',()=>{
  for(const a of [0,.497,-1.05,Math.PI,Math.PI*.5]){
    const car=vehicle(a)
    const get=(vx,wet=0)=>{
      const actor=walker(0,0),v=local(car.center,a,vx,0)
      actor.center=local(car.center,a,2.01,9.6)
      actor.vx=v.x;actor.vz=v.z
      return crossingLimit(car,9.8,actor,wet)
    }
    assert.ok(get(-1.39)<9)
    assert.ok(get(-1.39,1)<get(-1.39))
    assert.equal(get(0),Infinity)
    assert.equal(get(1.49),Infinity)
  }
})

test('a turning bus detects a corner sweeping into someone even when its centre moves away',()=>{
  const bus={...vehicle(),long:12,width:2.55}
  const p={x:1.89,z:5.42}
  const after={...bus,heading:.13,center:{x:0,z:-.087}}
  assert.ok(!overlap(p,.316,bus))
  assert.ok(crowds(p,.316,bus,after))
  assert.ok(!crowds(p,.316,after,bus))
  assert.ok(!crowds(p,.316,after,after))
})

test('cars yield to pedestrians at several frame rates and resume once clear',()=>{
  for(const fps of [12,30,60,165])for(const wet of [0,1]){
    const car=vehicle(),w=walker(0,14)
    let speed=10
    for(let i=0;i<fps*10;i++){
      if(i>=fps*4){w.vx=1.3;w.center.x+=w.vx/fps}
      const limit=Math.min(10,crossingLimit(car,speed,w,wet))
      speed=damp(speed,limit,limit<speed?8.5:1.43,1/fps)
      car.center.z+=speed/fps
      assert.ok(!overlap(w.center,.316,car))
      if(i===fps*4-1)assert.ok(speed<.38&&car.center.z<11)
    }
    assert.ok(car.center.z>35&&speed>8)
  }
})
