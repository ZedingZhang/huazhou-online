import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ClawRun } from '../src/game/claw.ts'
import { KartRun, lapLength, laps, onTrack } from '../src/game/kart.ts'
import { fresh, readState } from '../src/game/progress.ts'
import { changeCart, checkout, finishRace, goods, mallSave, pieces, prizes, totalPrice, useItem, winPrize } from '../src/game/shopping.ts'

const reload=s=>readState(JSON.stringify(s))
test('shopping survives closing the basket and saving, with one atomic payment and usable stock',()=>{
  let s=fresh()
  for(let i=0;i<goods.length;i++)assert.ok(changeCart(s.mall,i,1))
  assert.ok(!changeCart(s.mall,0,10))
  assert.ok(!changeCart(s.mall,22,1))
  const before=reload(s)
  assert.ok(!checkout(s))
  assert.deepEqual(s,before)
  s=reload(s)
  const total=totalPrice(s.mall.cart)
  s.coins=total
  const paid=checkout(s)
  assert.deepEqual(paid,{items:goods.map(()=>1),total,balance:0})
  assert.equal(pieces(s.mall.cart),0)
  assert.equal(pieces(s.mall.bag),goods.length)
  assert.ok(!checkout(s))
  s=reload(s)
  assert.ok(!useItem(s,0))
  s.energy=20
  assert.ok(useItem(s,0))
  assert.ok(!useItem(s,0))
  assert.equal(s.energy,20+goods[0].energy)
  assert.ok(useItem(s,11))
  assert.equal(s.boost,goods[11].boost)
  assert.ok(!changeCart(s.mall,0,-1))
  for(let i=0;i<9;i++)assert.ok(changeCart(s.mall,0,1))
  assert.ok(!changeCart(s.mall,0,1))
  assert.ok(changeCart(s.mall,0,-1))
})
test('older and malformed saves get independent, bounded shelves and collections',()=>{
  const s=fresh()
  delete s.mall
  assert.deepEqual(reload(s).mall,mallSave())
  s.mall={cart:[-1,1,2.2,10],bag:{},plush:[-99,88888888,2],best:'3',races:-3}
  const loaded=reload(s)
  assert.equal(loaded.mall.best,0)
  assert.equal(loaded.mall.races,0)
  assert.equal(pieces(loaded.mall.cart),1)
  assert.equal(pieces(loaded.mall.plush),2)
  loaded.mall.bag[0]=1
  assert.equal(fresh().mall.bag[0],0)
})
test('two full laps give one result across desktop and mobile frame rates',()=>{
  const s=fresh(),coins=s.coins
  for(const dt of [1/144,1/60,1/24,.085]){
    const k=new KartRun()
    k.step(1,0,0)
    assert.equal(k.time,0)
    let boosted=false,seenSecond=false
    for(let i=0;i<40/dt&&!k.finished;i++){
      k.step(dt,1,0)
      boosted||=k.boost>0
      if(k.lap===2){
        assert.ok(k.distance>=lapLength)
        seenSecond=true
      }
    }
    assert.ok(boosted&&seenSecond&&k.finished)
    assert.ok(k.distance>=lapLength*laps&&k.hits===0)
    const t=k.time
    k.step(1,1,1)
    assert.equal(k.time,t)
    assert.ok(t>16000&&t<24000)
    const previous=s.mall.best
    assert.equal(finishRace(s,t),!previous||t<previous)
    assert.equal(s.mall.best,previous?Math.min(previous,t):t)
  }
  assert.equal(s.mall.races,4)
  assert.equal(s.coins,coins+12)
  assert.deepEqual(reload(s).mall,s.mall)
})
test('manual steering, braking, reverse over the start and barrier impacts are physical',()=>{
  const k=new KartRun()
  k.assist=false
  k.step(.33,1,0)
  const v=k.speed
  k.step(.32,1,0,true)
  assert.ok(v>k.speed)
  k.step(1.2,-1,0)
  assert.ok(k.distance<0&&k.lap===1&&!k.finished)
  k.step(2.5,1,1)
  assert.ok(k.hits>0)
  const q=onTrack(k.distance)
  assert.ok(Math.hypot(k.pose.x-q.x,k.pose.z-q.z)<1.85)
})
function cycle(run){
  const awards=[]
  for(let i=0;i<200;i++){
    const id=run.step(.057,1,-1)
    if(id!==undefined)awards.push(id)
  }
  assert.equal(run.phase,'result')
  return awards
}
test('the claw misses off-centre, locks during motion and awards a toy just once at the chute',()=>{
  const g=new ClawRun(),s=fresh()
  g.step(2,-1,0)
  g.step(2,0,-1)
  assert.ok(!g.aligned)
  g.grab()
  g.grab()
  assert.equal(g.attempts,1)
  g.retry()
  assert.equal(g.phase,'lower')
  assert.deepEqual(cycle(g),[])
  g.retry()
  const n=g.toys.length
  for(let i=0;i<n;i++){
    const toy=g.toys[0]
    g.point(toy)
    g.step(2,0,0)
    assert.equal(g.aligned,toy)
    g.grab()
    const ids=cycle(g)
    assert.deepEqual(ids,[toy.kind])
    winPrize(s,ids[0])
    assert.deepEqual(cycle(g),[])
    g.retry()
    assert.ok(!g.toys.includes(toy))
  }
  assert.equal(g.toys.length,n)
  assert.equal(s.mall.plush.filter(Boolean).length,prizes.length)
  assert.equal(pieces(reload(s).mall.plush),n)
})

test('quick touch selection and grab waits for the chosen plush, even if a second pointer moves',()=>{
  const g=new ClawRun(),target=g.toys[0]
  g.point(target)
  g.grab()
  g.point(g.toys[2])
  g.grab()
  assert.equal(g.centering,true)
  assert.equal(g.attempts,0)
  assert.deepEqual(cycle(g),[target.kind])
  assert.equal(g.target,target)
  assert.equal(g.attempts,1)
  g.retry()
  assert.equal(g.centering,false)
})
