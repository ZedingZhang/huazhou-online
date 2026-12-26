import test from 'node:test'
import assert from 'node:assert/strict'
import { local } from '../src/geo/city.ts'
import { layout, shopPeople } from '../src/game/layout.ts'
import { shops, inShop, currentShop } from '../src/game/interiors.ts'
import { isClear, cameraClearance, places, home } from '../src/game/town.ts'
import { Motion } from '../src/game/motion.ts'
import { fresh, nearby } from '../src/game/progress.ts'

layout()
for(const shop of Object.values(shops))test(shop.key+' has an accessible counter and an open, covered pedestrian aisle',()=>{
  const at=(x,z)=>local(shop,shop.a,x,z)
  const s=fresh(),actor=new Motion(s)
  s.position=at(.43,1.33)
  s.yaw=-shop.a
  assert.equal(nearby(s)?.key,shop.key)
  assert.equal(inShop(places[shop.key],shop),false)
  assert.equal(currentShop(shopPeople[shop.key])?.key,shop.key)
  for(const f of [shop.counter,shop.rack,shop.seat])assert.equal(isClear(at(f.x,f.z)),false)
  for(let i=0;i<54;i++)actor.move(.05,i*.05,0,1,false)
  assert.equal(currentShop(s.position)?.key,shop.key)
  assert.equal(nearby(s)?.key,shop.key)
  assert.ok(Math.hypot(s.position.x-shop.x,s.position.z-shop.z)>3.5)
  assert.ok(isClear(s.position,.336))
  assert.ok(cameraClearance(s.position,1.6,0,2.5,0)<.6)
  for(let i=0;i<69;i++)actor.move(.05,3+i*.05,0,-1,false)
  assert.ok(!inShop(s.position,shop))
  assert.equal(nearby(s)?.key,shop.key)
})

test('automatic routes enter the narrow aisle and return to the street',()=>{
  for(const shop of Object.values(shops)){
    const s=fresh(),actor=new Motion(s)
    for(const dest of [local(shop,shop.a,.48,-3.389),home]){
      assert.ok(actor.guide(dest),shop.key)
      let event
      for(let j=0;j<2048&&actor.guiding;j++)event=actor.move(.065,j*.065,0,0,false)
      assert.equal(event,'arrived',shop.key)
      assert.ok(Math.hypot(dest.x-s.position.x,dest.z-s.position.z)<.95)
    }
  }
})
