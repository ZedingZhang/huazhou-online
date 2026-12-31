import assert from 'node:assert/strict'
import { test } from 'node:test'
import { bites, cancelOrder, courses, drinks, orderMeal, price, restaurant, tableLabel, tables, taste } from '../src/game/dining.ts'
import { floorIndex } from '../src/game/mallLevels.ts'
import { fresh, outfitPrices, readState, story } from '../src/game/progress.ts'
import { retailSpot } from '../src/game/retail.ts'
import { apparel, fixtures, footwear, isBoutique, room, shops, tenants } from '../src/game/shops.ts'
import { equip, outfits, ownedStyles, shoes, stockFor, wardrobe } from '../src/game/wardrobe.ts'
import { linkedStop, placeMatch, shopStops } from '../src/game/viewpoints.ts'
import { menuUV, printHeight } from '../src/world/menuPrint.ts'

const reload=s=>readState(JSON.stringify(s))
const slots=['outfit','shoes']

test('old outfits and the banquet reward migrate without granting a paid shoe or changing the wallet',()=>{
  assert.deepEqual(outfitPrices.slice(0,4),[0,32,48,0])
  for(const outfit of [0,1,2,3]){
    const legacy=fresh()
    Object.assign(legacy,{coins:86,owned:[0,1,2,3],outfit,stage:outfit===3?story.length:0})
    delete legacy.shoes
    delete legacy.ownedShoes
    const s=reload(legacy)
    assert.equal(s.coins,86)
    assert.deepEqual(s.owned,outfit===3?[0,1,2,3]:[0,1,2])
    assert.equal(s.outfit,outfit)
    assert.deepEqual(s.ownedShoes,[0])
    assert.equal(s.shoes,0)
  }
  assert.ok(reload({...fresh(),stage:story.length}).owned.includes(3))
  assert.ok(!equip(fresh(),'outfit',3,true))
})

test('bad indices, foreign slots and invalid lists do not crash the fitting room or spend coins',()=>{
  const s=reload({...fresh(),day:17,owned:[3,6,6,-1,'5',0.5,900],outfit:3,shoes:8,ownedShoes:[1,1,'8',null,2.5,700]})
  assert.deepEqual(s.owned,[0,6])
  assert.deepEqual(s.ownedShoes,[0,1])
  assert.equal(s.day,17)
  assert.deepEqual([s.outfit,s.shoes],[0,0])
  for(const slot of slots)for(const i of [null,'1',1.2,-1,NaN,Infinity,wardrobe[slot].length]){
    assert.equal(equip(s,slot,i,true),false)
  }
  assert.equal(equip(s,'coins',1,true),false)
  assert.equal(s.coins,fresh().coins)
  const repaired=reload({...s,ownedShoes:null,owned:1,outfit:6,shoes:1})
  assert.deepEqual([repaired.outfit,repaired.shoes,repaired.owned,repaired.ownedShoes],[0,0,[0],[0]])
})

test('every style can be acquired at a real game counter and every shop has the right interaction',()=>{
  const stocked={outfit:new Set(),shoes:new Set()}
  const stops=new Map(shopStops.map(stop=>[retailSpot(stop.point).shop,stop]))
  for(const r of shops){
    if(!isBoutique(r.id))continue
    const clothes=apparel.includes(r.id),pairs=footwear.includes(r.id)
    const label=retailSpot(stops.get(r).point).title
    assert.ok(label.includes(tenants[r.id]))
    assert.match(label,clothes?(pairs?/试穿鞋服/:/试穿衣服/):/试鞋换鞋/)
    for(const slot of slots){
      const ids=stockFor(r.id,slot)
      assert.equal(new Set(ids).size,ids.length,r.id)
      assert.equal(!!ids.length,slot==='outfit'?clothes:pairs)
      for(const i of ids){
        assert.ok(Number.isInteger(i)&&wardrobe[slot][i]?.price>0)
        stocked[slot].add(i)
      }
    }
  }
  for(const slot of slots){
    const list=wardrobe[slot]
    assert.equal(new Set(list.map(a=>a.name)).size,list.length)
    for(const [i,item] of list.entries()){
      assert.equal(stocked[slot].has(i),!!item.price,item.name)
    }
  }
  assert.ok(Math.min(...stockFor('dusto','shoes').map(i=>shoes[i].price))+
    Math.min(...stockFor('yishion','outfit').map(i=>outfits[i].price))<=fresh().coins)
})

test('clothing and shoes are independent, persist together, and only cost coins the first time',()=>{
  for(const slot of slots)for(const [index,item] of wardrobe[slot].entries()){
    if(!item.price)continue
    const s=fresh()
    s.coins=item.price-1
    assert.equal(equip(s,slot,index,true),false)
    assert.equal(s.coins,item.price-1)
    s.coins++
    assert.equal(equip(s,slot,index),false)
    assert.ok(equip(s,slot,index,true))
    assert.equal(s.coins,0)
    assert.ok(equip(s,slot,0))
    assert.ok(equip(s,slot,index,true))
    assert.deepEqual(ownedStyles(s,slot),[0,index])
    assert.equal(s.coins,0)
    assert.equal(reload(s)[slot],index)
  }
  const initial=fresh()
  assert.ok(equip(initial,'outfit',4,true))
  assert.ok(equip(initial,'shoes',1,true))
  const s=reload(initial)
  assert.deepEqual([s.outfit,s.shoes,s.coins],[4,1,12])
  assert.ok(equip(s,'outfit',0))
  assert.deepEqual([s.outfit,s.shoes,s.coins],[0,1,12])
  assert.ok(equip(s,'outfit',4))
  assert.ok(equip(s,'shoes',0))
  assert.deepEqual([s.outfit,s.shoes,s.coins],[4,0,12])
})

test('the named shopping and hotpot links point inside the advertised store on the correct floor',()=>{
  for(const [key,id,level,aliases] of [
    ['anta','anta',0,['ANTA','安踏']],['sports','adidas',0,['ADIDAS','运动鞋']],
    ['fashion','yishion',1,['以纯','Yishion','试穿','换装']],['shoes','dusto',1,['DUSTO','买鞋','换鞋']],
    ['haidilao','haidilao',1,['海底捞','海底捞火锅','海底捞优选店','二楼火锅']],
  ]){
    const stop=linkedStop(key)
    assert.equal(floorIndex(stop.point),level)
    assert.equal(retailSpot(stop.point).shop,room(id,level))
    for(const name of aliases)assert.ok(placeMatch(stop.name,name),name)
  }
  assert.equal(room('yishion',0),undefined)
  for(const id of ['erke','lining','warrior','degrees','qiaodan','nike','huawei','vivo','xiaomi','honor','oppo','apple'])assert.ok(room(id,0))
  for(const id of ['goldlion','hla','ajug','danny','knight'])assert.ok(room(id,1))
})

test('sales desks, racks, seating and service areas all fit, leaving a continuous entry aisle',()=>{
  for(const r of shops.filter(r=>r.floor<=1)){
    const list=fixtures(r)
    for(const [i,a] of list.entries()){
      assert.ok(a.w>0&&a.d>0)
      assert.ok(Math.abs(a.u)+a.w/2<=r.w/2&&a.t-a.d/2>=0&&a.t+a.d/2<=r.d,r.id)
      // Rear changing booths and cash wraps occupy the last four metres.
      if(isBoutique(r.id)&&a.t-a.d/2<r.d-4)assert.ok(Math.abs(a.u)-a.w/2>.68,r.id)
      for(const b of list.slice(i+1)){
        assert.ok(Math.abs(a.u-b.u)>=(a.w+b.w)/2||Math.abs(a.t-b.t)>=(a.d+b.d)/2,r.id+' '+a.kind+' × '+b.kind)
      }
    }
    if(apparel.includes(r.id))assert.ok(list.some(a=>a.kind==='clothingRack'))
    if(footwear.includes(r.id))assert.ok(list.some(a=>a.kind==='shoeRack')&&list.some(a=>a.kind==='ottoman'))
  }
})

test('all 2F hotpot combinations can be ordered, saved, resumed and finished exactly once',()=>{
  const place='haidilao',r=restaurant(place)
  assert.equal(r,room(place,1))
  assert.equal(tables(r).length,8)
  assert.equal(new Set(tables(r).map((_,i)=>tableLabel(r,i))).size,8)
  assert.equal(courses(place).length,3)
  assert.ok(printHeight<=2048)
  for(const kind of ['welcome','sauce','queue','drinks','nails','produce'])assert.ok(fixtures(r).some(f=>f.kind===kind))
  for(const [main,dish] of courses(place).entries()){
    for(const small of [true,false]){
      const [u,v,w,h]=menuUV(place,main,small)
      assert.ok([u,v,w,h].every(n=>n>0)&&u+w<=1&&v+h<=1,dish.name)
    }
    for(const drink of drinks.keys())for(const table of tables(r).keys()){
      const s=fresh(),pick={main,drink,table,place}
      s.energy=0
      const cost=price(pick),before=s.coins
      assert.equal(cost,dish.price+drinks[drink].price)
      assert.ok(orderMeal(s,pick))
      assert.equal(s.coins,before-cost)
      assert.equal(orderMeal(s,pick),false)
      assert.ok(cancelOrder(s))
      assert.equal(s.coins,before)
      assert.ok(orderMeal(s,pick))
      assert.ok(taste(s,s.outing.order))
      assert.equal(cancelOrder(s),false)
      const resumed=reload(s),order=resumed.outing.order
      assert.deepEqual(order,{...pick,eaten:1})
      for(let k=1;k<bites;k++)assert.ok(taste(resumed,order))
      assert.ok(!taste(resumed,order))
      assert.equal(resumed.outing.order,undefined)
      assert.equal(resumed.outing.meals,1)
      assert.equal(resumed.energy,100)
      assert.equal(resumed.coins,before-cost)
    }
  }
})
