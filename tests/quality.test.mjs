import { test } from 'node:test'
import assert from 'node:assert/strict'
import { TextureBudget, smallAtlases } from '../src/world/textureBudget.ts'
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

test('only limited devices start auto with compact atlases, high and low remain selectable',()=>{
  assert.equal(smallAtlases('auto',true),true)
  assert.equal(smallAtlases('auto',false),false)
  assert.equal(smallAtlases('high',true),false)
  assert.equal(smallAtlases('low',false),true)
})

const bitmap=side=>({width:side,height:side,closed:false,close(){this.closed=true}})
const texture=image=>({image,disposed:0,dispose(){this.disposed++}})
test('only one atlas changes per frame and inactive full-size images are released',async()=>{
  const budget=new TextureBudget()
  const source=bitmap(2048),a=texture(source)
  const canvas={width:2048,height:1024},b=texture(canvas)
  budget.track(a,small=>bitmap(small?1024:2048))
  budget.track(b,small=>({width:small?1024:2048,height:small?512:1024}))
  const full=budget.pixels
  await budget.step(false)
  assert.equal(budget.pixels,full)
  assert.equal(a.disposed,0)
  await budget.step(true)
  assert.equal(a.disposed,1)
  assert.equal(a.image.width,1024)
  assert.equal(a.needsUpdate,true)
  assert.equal(source.closed,true)
  assert.equal(b.disposed,0)
  assert.equal(canvas.width,2048)
  await budget.step(true)
  assert.equal(canvas.width,1)
  assert.equal(budget.pixels,full/4)
  await budget.step(false)
  await budget.step(false)
  assert.equal(budget.pixels,full)
  assert.equal(a.disposed,2)
  assert.equal(b.disposed,2)
})

test('a late decode cannot overwrite the current preset or close its live image',async()=>{
  const budget=new TextureBudget(),source=bitmap(1536),stale=bitmap(768),atlas=texture(source)
  let resolve
  budget.track(atlas,()=>new Promise(done=>{resolve=done}))
  const pending=budget.step(true)
  budget.step(false)
  resolve(stale)
  await pending
  assert.equal(stale.closed,true)
  assert.equal(atlas.disposed,0)
  assert.equal(atlas.image,source)
  assert.equal(source.closed,false)
})

test('middle-tier edge smoothing yields to sustained load without reallocating buffers',()=>{
  const g=new Graphics('low')
  assert.equal(g.softenEdges,true)
  assert.equal(run(g,40,30,'low'),0)
  assert.equal(g.softenEdges,false)
  assert.equal(run(g,25,48,'low'),0)
  assert.equal(g.softenEdges,false)
  assert.equal(run(g,20,60,'low'),0)
  assert.equal(g.softenEdges,true)
  g.frame('high',16,true)
  assert.equal(g.softenEdges,false)
  g.frame('auto',16,true)
  run(g,80,30)
  assert.equal(g.softenEdges,false)
})

test('a preview stays usable until its own full sheet arrives and respects changes to low quality',async()=>{
  const budget=new TextureBudget()
  const first=texture(bitmap(704)),second=texture(bitmap(512))
  budget.track(first);budget.track(second)
  await budget.step(false)
  assert.equal(first.disposed+second.disposed,0)
  budget.refine(second,small=>bitmap(small?512:2048))
  budget.refine(first,small=>bitmap(small?704:1024))
  await budget.step(true)
  assert.equal(first.disposed+second.disposed,0)
  await budget.step(false)
  assert.equal(first.image.width,1024)
  assert.equal(second.image.width,512)
  await budget.step(false)
  assert.equal(second.image.width,2048)
  assert.equal(first.disposed+second.disposed,2)
  await budget.step(true)
  assert.equal(first.image.width,704)
})
