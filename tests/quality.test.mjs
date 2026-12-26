import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Graphics } from '../src/game/quality.ts'

function run(g,ms,frames,mode='auto',active=true){
  let changes=0
  for(let i=0;i<frames;i++)changes+=Number(g.frame(mode,ms,active))
  return changes
}

test('auto responds to sustained pressure and recovers one level at a time',()=>{
  const g=new Graphics('auto')
  const ratio=()=>g.pixelRatio(1920,1080,2)
  const full=ratio()
  assert.equal(run(g,40,30),0)
  assert.equal(run(g,40,30),1)
  const medium=ratio()
  assert.ok(medium<full&&g.detail<1)
  assert.equal(run(g,40,60),0)
  assert.equal(run(g,80,15),1)
  assert.ok(ratio()<medium)
  assert.equal(run(g,15,80*6),0)
  assert.equal(run(g,15,80),1)
  assert.equal(ratio(),medium)
  assert.equal(run(g,15,80*7),1)
  assert.equal(ratio(),full)
  assert.equal(g.detail,1)
})

test('isolated stalls, menus and teleportation do not lower detail, repeated stalls do',()=>{
  const g=new Graphics('auto')
  for(let i=0;i<10;i++){
    assert.equal(run(g,410,1),0)
    assert.equal(run(g,16,84),0)
    assert.equal(run(g,125,90,'auto',false),0)
    assert.equal(run(g,1800,1,'auto',false),0)
    assert.equal(g.detail,1)
  }
  assert.equal(run(g,390,5),1)
  assert.ok(g.detail<1)
})

test('manual presets take effect immediately under menus and respect pixel budgets',()=>{
  const g=new Graphics('high')
  assert.equal(run(g,128,300,'high'),0)
  assert.equal(g.detail,1)
  const pixels=()=>g.pixelRatio(3840,2160,2)**2*3840*2160
  assert.ok(Math.abs(pixels()-3600000)<.1)
  assert.ok(g.frame('low',130,false))
  assert.ok(g.detail<1)
  assert.ok(Math.abs(pixels()-1050000)<.1)
  assert.equal(run(g,10,6000,'low'),0)
  assert.ok(g.frame('auto',130,false))
  assert.equal(g.detail,1)
  assert.ok(Math.abs(pixels()-2360000)<.1)
  assert.equal(g.pixelRatio(800,600,1),1)
})
