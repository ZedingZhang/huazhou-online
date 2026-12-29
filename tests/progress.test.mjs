import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  fresh, save, load, slot, checkpoint, readState, story, storyStep, goal, arrive, stamped, harvest, sell, tradeFruit,
  eat, cook, giveBowl, menu, deliver, deliveries, passTime, sleepUntil, clockText, fishingScore, catchFish,
  feast, changeOutfit, nearby,
} from '../src/game/progress.ts'
import { TravelCamera } from '../src/ui/photography.ts'
import { conversation } from '../src/game/encounters.ts'
import { places, trees, cats, home, stamps } from '../src/game/town.ts'

test('a complete day in Huazhou, with reloads and one-time story rewards',()=>{
  let s=fresh()
  const reach=(key,action)=>{
    assert.equal(goal(s).key,key)
    const { x,z }=places[key]
    s.position={x,z}
    arrive(s)
    const near=nearby(s)
    assert.equal(near.key,key)
    assert.equal(conversation(s,near).choices[0][1],action)
    s=readState(JSON.stringify(s))
  }
  reach('dessert','cook')
  cook(s,0)
  assert.equal(s.stage,1)
  assert.equal(feast(s),false)
  reach('pier','give-bowl')
  assert.equal(giveBowl(s),true)
  assert.equal(giveBowl(s),false)
  reach('pier','fish')
  assert.deepEqual(catchFish(s,true,.91),{name:'金色锦鲤',pay:19})
  for(let i=0;i<3;i++){
    const t=goal(s).point
    assert.ok(trees.includes(t))
    s.position={...t}
    const k=nearby(s).index
    assert.equal(harvest(s,k),true)
    assert.equal(harvest(s,k),false)
    assert.equal(sell(s),0)
  }
  reach('cakes','trade')
  assert.ok(tradeFruit(s))
  assert.equal(s.fruit,0)
  assert.equal(tradeFruit(s),false)
  reach('school','school-photo')
  storyStep(s)
  reach('park','feast')
  assert.ok(feast(s))
  assert.equal(feast(s),false)
  assert.equal(s.stage,story.length)
  assert.equal(s.coins,26+10+19+38)
  assert.equal(clockText(s.minutes),'18:38')
  assert.ok(changeOutfit(s,3))
  assert.equal(readState(JSON.stringify(s)).outfit,3)
})

test('orchard fruit is reserved during the two relevant steps and regrows at midnight',()=>{
  const s=fresh()
  for(const [i] of trees.entries())harvest(s,i)
  s.stage=3
  assert.equal(sell(s),trees.length-3)
  assert.equal(s.fruit,3)
  assert.equal(s.coins,26+(trees.length-3)*4)
  s.stage=4
  assert.equal(sell(s),0)
  assert.ok(tradeFruit(s))
  assert.equal(harvest(s,0),false)
  s.energy=3
  sleepUntil(s,510)
  assert.equal(s.day,2)
  assert.equal(s.energy,100)
  assert.equal(harvest(s,0),true)
  passTime(s,1440*2+48)
  assert.equal(s.day,4)
  assert.deepEqual(s.picked,[])
  assert.equal(clockText(s.minutes),'09:18')
})

test('pre-harvesting and exhausted trees both have a valid path forward',()=>{
  const s=fresh()
  for(const i of [1,2,3])harvest(s,i)
  s.stage=2
  catchFish(s,false,.2)
  assert.equal(s.stage,4)
  assert.ok(tradeFruit(s))
  const exhausted=fresh()
  for(const [i] of trees.entries())harvest(exhausted,i)
  sell(exhausted)
  exhausted.stage=2
  catchFish(exhausted,false,.12)
  assert.equal(goal(exhausted).key,'home')
  sleepUntil(exhausted,510)
  assert.equal(goal(exhausted).key,'grove')
})

test('repeat deliveries rotate through every customer and only pay on arrival',()=>{
  const s=fresh()
  s.stage=story.length
  const customers=new Set()
  for(let i=0;i<deliveries.length*2;i++){
    const recipe=(s.orders+1)%menu.length
    cook(s,recipe)
    const key=s.delivery
    customers.add(key)
    assert.equal(key,deliveries[i%deliveries.length])
    cook(s,(recipe+1)%menu.length)
    assert.equal(s.recipe,recipe)
    const coins=s.coins
    assert.equal(deliver(s,'dessert'),0)
    assert.equal(goal(s).key,key)
    s.position={...places[key]}
    assert.equal(conversation(s,nearby(s)).choices[0][1],'deliver')
    const pay=deliver(s,key)
    assert.ok(pay>=12)
    assert.equal(s.coins,coins+pay)
    assert.equal(deliver(s,key),0)
    assert.equal(s.orders,i+1)
  }
  assert.equal(customers.size,deliveries.length)
})

test('a full stamp book, cat locations, and manual navigation behave consistently',()=>{
  const s=fresh()
  s.stage=story.length
  for(const key of stamps){
    s.position={...places[key]}
    s.pin=key
    assert.ok(arrive(s).includes(key))
    assert.equal(s.pin,null)
    assert.deepEqual(arrive(s),[])
  }
  assert.equal(stamped(s),8)
  assert.equal(goal(s),null)
  for(const [index,p] of cats.entries()){
    s.position={...p}
    assert.deepEqual(nearby(s),{kind:'cat',index,name:'摸摸小猫'})
  }
})

test('all fishing rounds offer ordinary, perfect, and failed strikes',()=>{
  for(let i=0;i<16;i++){
    const {target}=fishingScore(0,i)
    const phase=value=>Math.acos((.5-value)/.48)
    assert.equal(fishingScore(0,i).success,false)
    assert.equal(fishingScore(phase(target),i).perfect,true)
    assert.equal(fishingScore(phase(target+.11),i).success,true)
    assert.equal(fishingScore(phase(target-.11),i).perfect,false)
  }
  const s=fresh()
  for(const r of [.1,.27,.61,.99])catchFish(s,false,r)
  assert.deepEqual(s.caught,[1,1,1,1,0])
})

test('no double charge on clothing, no purchase of the feast reward, no negative funds',()=>{
  const s=fresh()
  assert.equal(changeOutfit(s,1,true),false)
  s.coins=40
  assert.equal(changeOutfit(s,3,true),false)
  assert.equal(changeOutfit(s,1),false)
  assert.ok(changeOutfit(s,1,true))
  assert.ok(changeOutfit(s,0))
  assert.ok(changeOutfit(s,1))
  assert.equal(s.coins,8)
  s.energy=15
  assert.ok(eat(s,7))
  assert.equal(s.energy,100)
  assert.equal(s.boost,95)
  assert.equal(eat(s,5),false)
  assert.equal(eat(s,-1),false)
  assert.equal(s.coins,1)
})

test('malformed saves recover and unsafe photo or place metadata cannot enter the UI',()=>{
  for(const raw of [null,'bad','[]','{"stage":50}','{"minutes":1441}','{"position":null}'])assert.deepEqual(readState(raw),fresh())
  const s=fresh()
  s.photos=[{place:'<img src=x>',time:'12:00',day:1,data:'data:image/jpeg;base64,MTIz'}]
  s.position={x:8888,z:0};s.owned=[2,'a',2];s.cats=[-1,1,1,6];s.picked=[13,'2'];s.pin='not-a-place'
  const loaded=readState(JSON.stringify(s))
  assert.deepEqual(loaded.photos,[])
  assert.deepEqual(loaded.position,home)
  assert.deepEqual(loaded.owned,[0,2])
  assert.deepEqual(loaded.cats,[1])
  assert.deepEqual(loaded.picked,[])
  assert.equal(loaded.pin,null)
})

test('local saves work and disabled browser storage does not interrupt play',()=>{
  const s=fresh()
  s.coins=711
  const data=new Map()
  const original=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  try {
    Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
      getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v),
    }})
    assert.ok(save(s))
    assert.equal(data.size,1)
    assert.ok(data.has(slot))
    assert.deepEqual(load(),s)
    Object.defineProperty(globalThis,'localStorage',{configurable:true,get(){throw Error('unavailable')}})
    assert.equal(save(s),false)
    assert.deepEqual(load(),fresh())
  }finally{
    if(original)Object.defineProperty(globalThis,'localStorage',original)
    else delete globalThis.localStorage
  }
})

test('camera relighting is temporary and only the photograph records the chosen time',t=>{
  const s=fresh()
  s.minutes=1439.68;s.energy=19;s.stage=5;s.picked=[1]
  const before=structuredClone(s)
  const canvas={width:1280,height:720,style:{}}
  const camera=new TravelCamera(canvas,s)
  const titles=[]
  const previous=globalThis.document
  t.after(()=>{if(previous)globalThis.document=previous;else delete globalThis.document})
  globalThis.document={createElement:()=>({
    getContext:()=>({drawImage(){},fillText(text){titles.push(text)}}),
    toDataURL:()=>'data:image/jpeg;base64,MTIz'
  })}
  for(const time of ['23:59','06:48','12:00','17:54','18:35','19:50']){
    assert.equal(clockText(camera.minutes),time)
    assert.ok(camera.overlay(false,true).includes(time))
    camera.nextLight()
  }
  assert.equal(camera.minutes,s.minutes)
  camera.nextLight();camera.cycle()
  camera.clear()
  assert.equal(camera.minutes,s.minutes)
  assert.equal(canvas.style.filter,'')
  assert.deepEqual(s,before)
  for(let i=0;i<5;i++)camera.nextLight()
  assert.equal(camera.take({title:places.school.name}),false)
  assert.equal(camera.minutes,s.minutes)
  assert.match(titles[1],/夜景 +19:50/)
  assert.equal(s.photos[0].time,'19:50')
  assert.equal(s.photos[0].place,places.school.name+'航拍')
  assert.equal(camera.take(undefined,'北京桥',true),false)
  assert.equal(s.photos[0].place,'北京桥夜游')
  assert.equal(s.photos[0].time,'19:50')
  assert.equal(camera.minutes,s.minutes)
  assert.deepEqual(readState(JSON.stringify(s)).photos,s.photos)
  assert.deepEqual({...s,photos:[]},before)
})

function browserStore(t){
  const original=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  const data=new Map()
  const storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)}
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:storage})
  t.after(()=>{
    if(original)Object.defineProperty(globalThis,'localStorage',original)
    else delete globalThis.localStorage
  })
  return {storage,data}
}

test('a legacy album checkpoints progress without rewriting its photos or losing a new shot',t=>{
  const {data}=browserStore(t)
  const old=fresh()
  old.photos=[{place:'中山路',time:'09:01',day:1,data:'data:image/jpeg;base64,'+'A'.repeat(250000)}]
  data.set(slot,JSON.stringify(old))
  const s=load()
  assert.deepEqual(s,old)
  assert.ok(save(s))
  const full=data.get(slot)
  assert.ok(full.length>250000)
  s.position.x+=9;s.quality='low';s.coins=312;s.stage=2;s.weather='after'
  assert.ok(save(s))
  assert.equal(data.get(slot),full)
  const snapshot=data.get(checkpoint)
  assert.ok(snapshot.length<1000&&!snapshot.includes('jpeg'))
  assert.deepEqual(load(),s)
  s.photos.unshift({place:'鉴江',time:'19:43',day:1,data:'data:image/jpeg;base64,MTIz'})
  s.coins=96
  assert.ok(save(s))
  assert.ok(!data.has(checkpoint))
  data.set(checkpoint,snapshot)
  assert.deepEqual(load(),s)
  s.photos[0].time='19:44'
  assert.ok(save(s))
  assert.deepEqual(load(),s)
  assert.ok(save(fresh()))
  assert.deepEqual(load(),fresh())
  assert.equal(data.size,1)
})

test('quota failures and broken checkpoints keep the complete last committed game',t=>{
  const {data,storage}=browserStore(t)
  const s=fresh()
  s.coins=900;s.photos=[{place:'文光塔',time:'11:22',day:1,data:'data:image/jpeg;base64,YWJj'}]
  assert.ok(save(s))
  const {albumId}=JSON.parse(data.get(slot))
  for(const bad of ['broken',JSON.stringify({albumId}),JSON.stringify({...s,albumId,minutes:1440})]){
    data.set(checkpoint,bad)
    assert.deepEqual(load(),s)
  }
  storage.setItem=(k,v)=>{
    if(k===checkpoint)throw Error('quota')
    data.set(k,v)
  }
  storage.removeItem=()=>{throw Error('interrupted')}
  s.coins=92
  assert.ok(save(s))
  assert.deepEqual(load(),s)
  const before=structuredClone(s)
  storage.setItem=()=>{throw Error('quota')}
  s.coins=12
  assert.equal(save(s),false)
  assert.deepEqual(load(),before)
})
