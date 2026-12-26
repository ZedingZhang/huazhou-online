import { test } from 'node:test'
import assert from 'node:assert/strict'
import { forecast, skyIcon, validWeather, Weather, weatherNames } from '../src/game/weather.ts'
import { fresh, readState } from '../src/game/progress.ts'
import { Rider } from '../src/game/riding.ts'
import { layout } from '../src/game/layout.ts'
import { obstaclesNear, sheltered } from '../src/game/physics.ts'
import { shops } from '../src/game/interiors.ts'
import { home } from '../src/game/town.ts'
import { local } from '../src/geo/city.ts'

test('saves accept only known weather choices and migrate older progress',()=>{
  const s=fresh()
  for(const mode of Object.keys(weatherNames)){
    assert.ok(validWeather(mode))
    assert.equal(readState(JSON.stringify({...s,weather:mode})).weather,mode)
  }
  for(const weather of [undefined,null,'constructor','toString',false,'storm',{}]){
    const copy=readState(JSON.stringify({...s,stage:3,weather}))
    assert.equal(copy.stage,3)
    assert.equal(copy.weather,'auto')
  }
})

test('the game calendar starts dry, clouds build first, rain clears before the street dries',()=>{
  const s=fresh()
  assert.equal(skyIcon(s),'sun')
  assert.equal(forecast(s).wet,0)
  s.minutes=713
  assert.equal(skyIcon(s),'cloud')
  s.minutes=758
  assert.equal(skyIcon(s),'rain')
  s.minutes=866
  assert.equal(skyIcon(s),'after')
  s.minutes=1190
  assert.equal(skyIcon(s),'moon')
  for(let day=1;day<21;day++)for(let minutes=0;minutes<1440;minutes+=7){
    const w=forecast({...s,day,minutes})
    assert.ok(Object.values(w).every(x=>x>=0&&x<=1))
    assert.ok(!w.rain||w.cloud>.8)
  }
})

test('weather transitions are continuous at both mobile and desktop frame rates',()=>{
  const run=fps=>{
    const weather=new Weather(),s=fresh()
    weather.update(s,1/fps)
    s.weather='rain'
    for(let i=0;i<fps;i++)weather.update(s,1/fps)
    assert.ok(weather.cloud>weather.rain&&weather.rain>weather.wet&&weather.wet>0)
    const result=weather.wet
    s.weather='clear'
    for(let i=0;i<fps*6;i++)weather.update(s,1/fps)
    assert.equal(weather.wet,0)
    assert.equal(weather.rain,0)
    return result
  }
  assert.ok(Math.abs(run(12)-run(144))<.0001)
})

test('wet rubber increases braking distance and reduces lateral grip',()=>{
  function stop(wet){
    const rider=new Rider()
    rider.wetness=wet
    rider.velocity=13.5
    const turn=rider.drive(1/90,1,1,true,false,0)
    let metres=0
    for(let i=0;i<200;i++){
      rider.drive(1/90,0,0,false,true,0)
      metres+=rider.velocity/90
    }
    assert.equal(rider.velocity,0)
    return {metres,turn:Math.abs(turn)}
  }
  const wet=stop(1),dry=stop(0)
  assert.ok(wet.metres>dry.metres*1.15&&wet.metres<dry.metres*1.31)
  assert.ok(wet.turn<dry.turn)
})

test('the same roofs shelter customers, keep the doorway passable and allow street rain',()=>{
  layout()
  for(const shop of Object.values(shops)){
    assert.ok(sheltered(local(shop,shop.a,.45,-2.5)))
    assert.ok(sheltered(local(shop,shop.a,.45,1.27)))
    assert.ok(!sheltered(local(shop,shop.a,.45,3.57)))
    const nearby=obstaclesNear(shop,11)
    assert.ok([...nearby].some(o=>o.base>0))
  }
  assert.equal(sheltered(home),false)
})
