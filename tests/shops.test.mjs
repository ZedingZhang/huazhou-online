import { test } from 'node:test'
import assert from 'node:assert/strict'
import { segments } from '../src/geo/city.ts'
import { staffing, visits } from '../src/game/shopLife.ts'
import { layout } from '../src/game/layout.ts'
import { greenery } from '../src/game/greenery.ts'
import { buildGrid, isClear } from '../src/game/town.ts'
import { mallPoint } from '../src/game/wanda.ts'
import { floorIndex, heightOf, inGallery, liftDoor, mallPosition } from '../src/game/mallLevels.ts'
import { bayAt, crossings, parkingRows, parkingStops, shelves, tills, zoneAt } from '../src/game/garage.ts'
import { displays, inRoom, shopAt, shops } from '../src/game/shops.ts'
import { retailSpot } from '../src/game/retail.ts'
import { linkedStop, mallStops, photoStop, placeMatch, shopStops } from '../src/game/viewpoints.ts'
import { fresh, readState } from '../src/game/progress.ts'
import { distance } from '../src/game/math.ts'
import { Motion } from '../src/game/motion.ts'

layout()
greenery(()=>{})
buildGrid()
function walk(a,b){
  const state=fresh()
  state.position={...a}
  const motion=new Motion(state)
  assert.ok(motion.guide(b))
  let event
  for(let i=0;i<5100&&motion.guiding;i++)event=motion.move(.06,i*.06,0,0,false)
  assert.equal(event,'arrived',JSON.stringify({from:mallPoint(a),to:mallPoint(b),at:mallPoint(state.position),floor:floorIndex(a)}))
  assert.ok(distance(state.position,b)<1.01)
  assert.equal(floorIndex(state.position),floorIndex(b))
  return state
}
const target=name=>mallStops.find(s=>s.name===name).point

test('all four storeys have open doors, solid partitions and functional shop search results',()=>{
  assert.equal(shopStops.length+2,shops.length)
  for(const r of shops){
    for(const t of [-1,-.25,0,.45,1.02]){
      const {x,z}=inRoom(r,0,t)
      assert.ok(isClear(mallPosition(x,z,r.floor),.62),JSON.stringify({r,t}))
    }
    for(const u of [-r.w/2,r.w/2]){
      const {x,z}=inRoom(r,u,1.5)
      assert.ok(!isClear(mallPosition(x,z,r.floor),.2))
    }
  }
  for(const {x,z,floor} of displays)assert.ok(!isClear(mallPosition(x,z,floor),.1))
  for(const stop of shopStops){
    assert.ok(placeMatch(stop.name,stop.name))
    assert.equal(photoStop(stop.point)?.name,stop.name)
    assert.ok(inGallery(stop.point)&&isClear(stop.point,.57),stop.name)
    const {point}=stop,level=floorIndex(point)
    const shop=shopAt(mallPoint(point),level)
    assert.equal(retailSpot(point)?.shop,shop)
    const door=liftDoor(shop.x<0?-49:64,level)
    const s=walk(door,point),restored=readState(JSON.stringify(s))
    new Motion(restored)
    assert.equal(retailSpot(restored.position)?.shop,shop)
    walk(restored.position,door)
  }
})
test('guided transfers arrive inside both games and at a till, with no prompts through the floor',()=>{
  let p=target('万达地下停车场 B2')
  for(const [name,kind] of [['万达卡丁车','kart'],['万达抓娃娃','claw'],['万达超市','market'],['万达超市收银台','market']]){
    p=walk(p,target(name)).position
    const info=retailSpot(p)
    assert.equal(info?.kind,kind)
    if(name.endsWith('收银台'))assert.ok(info.register)
    assert.notEqual(retailSpot({...p,y:0})?.kind,kind)
  }
})
test('shelf and till colliders leave cross aisles and both entrance paths clear',()=>{
  for(const {x,z} of [...shelves,...tills])assert.ok(!isClear(mallPosition(x,z,-1),.1))
  for(const x of [-79,-37])for(let z=6;z<=15;z+=.25)assert.ok(isClear(mallPosition(x,z,-1),.51))
  for(let x=-93;x<=-56;x+=.25)assert.ok(isClear(mallPosition(x,22,-1),.55))
  const groups=new Set()
  for(const {x,z} of shelves){
    const sample=retailSpot(mallPosition(x+2,z,-1))
    assert.equal(sample?.kind,'market')
    groups.add(sample.section)
  }
  assert.equal(groups.size,6)
})
test('individual bay numbers stay unique, E060 is a charger, marked crossings never lead into a parked car',()=>{
  const codes=new Set()
  for(const {floor,slots} of parkingRows){
    for(const {code,x,z,charge,parked,access} of slots){
      assert.equal(bayAt(mallPosition(x,z,floor))?.code,code)
      assert.equal(code.length,4)
      assert.equal(code[0],zoneAt(x,floor))
      assert.ok(!codes.has(code))
      codes.add(code)
      if(charge||access)assert.ok(!parked&&isClear(mallPosition(x,z,floor)))
      if(code==='E060')assert.ok(charge&&floor===-1&&x===72)
    }
    for(const x of crossings(floor))for(let z=-25;z<=7.22;z+=.4){
      assert.ok(isClear(mallPosition(x,z,floor),.55),JSON.stringify({floor,x,z}))
    }
  }
  assert.ok(codes.has('E060'))
})

test('bay numbers navigate to walkable aisles and vehicles stay outside supermarket gates',()=>{
  for(const {point,code,floor} of parkingStops){
    assert.ok(isClear(point,.5),code)
    assert.equal(floorIndex(point),floor)
  }
  const s=fresh()
  s.position={...target('万达超市')}
  const m=new Motion(s)
  for(const kind of ['car','scooter','bicycle'])assert.equal(m.toggleRide(kind),false)
  for(const code of ['E060','B007','F003','J011']){
    const bay=parkingStops.find(p=>p.code===code)
    walk(s.position,bay.point)
  }
})

test('shop floor labels and basement names survive the album filter without accepting HTML',()=>{
  const s=fresh()
  const valid=['万达 4F · 万达影城','万达地下停车场 B1','万达三楼 · 游乐','B1 · 惠顺多超市']
  s.photos=valid.concat('<img onerror=alert(1)>').map(place=>({place,day:1,time:'17:15',data:'data:image/jpeg;base64,MTIz'}))
  assert.deepEqual(readState(JSON.stringify(s)).photos.map(p=>p.place),valid)
})

test('vendors and shopping routes stay out of displays and other floors',()=>{
  for(const people of staffing)for(const q of people)assert.ok(isClear(q,.417),JSON.stringify(mallPoint(q)))
  for(const {floor,line} of visits){
    let length=0
    segments(line,(x,z,u,v,len)=>{
      length+=len
      const count=Math.ceil(len*4)
      for(let i=0;i<=count;i++){
        const p={x:x+(u-x)*i/count,z:z+(v-z)*i/count,y:heightOf(floor)}
        assert.ok(isClear(p,.68),JSON.stringify({floor,at:mallPoint(p)}))
      }
    })
    assert.ok(length>25)
  }
})

test('shared links select only known stops and preserve floor, orientation and interaction',()=>{
  for(const key of ['kart','claw','market']){
    const stop=linkedStop(key)
    assert.equal(retailSpot(stop.point)?.kind,key)
    assert.ok(isClear(stop.point,.42))
    assert.ok(Number.isFinite(stop.yaw))
  }
  assert.equal(linkedStop('parking').name,'万达车库入口')
  for(const invalid of [null,'','bad','<img>','toString'])assert.equal(linkedStop(invalid),undefined)
})

test('a previous B1 save inside new stock resolves into an aisle without losing progress',()=>{
  for(const {x,z} of [...shelves,...tills]){
    const prior=fresh()
    delete prior.mall
    prior.coins=55
    prior.position=mallPosition(x,z,-1)
    const state=readState(JSON.stringify(prior)),motion=new Motion(state)
    for(let i=0;i<8;i++)motion.move(1/60,i/60,0,0,false)
    assert.ok(isClear(state.position,.34))
    assert.equal(retailSpot(state.position)?.kind,'market')
    assert.equal(state.coins,55)
    assert.ok(state.mall.cart.every(n=>n===0))
  }
})
