import { test } from 'node:test'
import assert from 'node:assert/strict'
import { available, book, filmFor, finishFilm, hallPlan, halls, movies, recordFilm, returnTicket } from '../src/game/cinema.ts'
import { bites, cancelOrder, courses, drinks, orderMeal, price, restaurant, seating, tables, taste } from '../src/game/dining.ts'
import { fresh, readState } from '../src/game/progress.ts'
import { eateries, shops } from '../src/game/shops.ts'
import { bayAt, parkingRows, zoneAt } from '../src/game/garage.ts'
import { floorIndex, liftDoor, availableLift as liftAt, mallPosition } from '../src/game/mallLevels.ts'
import { retailSpot } from '../src/game/retail.ts'
import { linkedStop, placeMatch } from '../src/game/viewpoints.ts'
import { menuUV, menuBase, printHeight } from '../src/world/menuPrint.ts'

const save=s=>readState(JSON.stringify(s))
const choice={place:'buffet',table:1,main:0,drink:1}
const seats=h=>Array.from({length:h.rows*h.cols},(_,i)=>({hall:halls.indexOf(h)+1,row:1+Math.floor(i/h.cols),seat:1+i%h.cols}))
const spot=seats(halls[0]).find(available)

test('the fourth floor has 17 dining rooms and dedicated search and share links',()=>{
  assert.equal(retailSpot(linkedStop('cinema').point).shop.id,'cinema')
  assert.equal(retailSpot(linkedStop('dining').point).shop.id,'buffet')
  assert.equal(floorIndex(linkedStop('cinema').point),3)
  assert.equal(retailSpot(linkedStop('banquet').point).shop.id,'banquet')
  assert.ok(placeMatch(linkedStop('banquet').name,'白切鸡'))
  for(const q of ['选座','看电影','电影院'])assert.ok(placeMatch(linkedStop('cinema').name,q))
  for(const q of ['点餐','餐厅','吃饭'])assert.ok(placeMatch(linkedStop('dining').name,q))
  assert.equal(shops.filter(r=>r.floor===3&&eateries.includes(r.id)).length,17)
})
test('lift 3 goes from B2 K to the food and cinema level',()=>{
  const p=linkedStop('lift3').point
  assert.deepEqual(p,liftDoor(-49,-2))
  assert.equal(liftAt(p),-49)
  assert.equal(liftAt(liftDoor(-49,3)),-49)
  assert.equal(zoneAt(-49,-2),'K')
  const bay=parkingRows.find(r=>r.floor===-2).slots.find(b=>b.zone==='K'&&!b.parked)
  assert.equal(bayAt(mallPosition(bay.x,bay.z,-2)).code,bay.code)
})
test('a chart, booking and reload agree on every occupied and free seat in all halls',()=>{
  assert.equal(halls.length,8)
  for(const [i,m] of movies.entries()){
    assert.ok(m.length>=45)
    assert.ok(halls.filter(h=>h.movie===i).length>=2)
  }
  for(const h of halls){
    const chart=seats(h)
    assert.ok(chart.some(p=>!available(p))&&chart.some(available))
    for(const pick of chart){
      const s=fresh(),before=s.coins
      assert.equal(book(s,pick),available(pick))
      if(!available(pick)){assert.equal(s.coins,before);continue}
      assert.equal(s.coins,before-h.price)
      assert.equal(book(s,pick),false)
      assert.deepEqual(save(s).outing,s.outing)
      assert.ok(returnTicket(s))
      assert.equal(returnTicket(s),false)
      assert.equal(s.coins,before)
    }
  }
})
test('a checked ticket survives an intermission and only a complete film earns its stamp',()=>{
  const s=fresh()
  assert.ok(book(s,spot))
  Object.assign(s.outing.ticket,{started:true,elapsed:15.25})
  const resumed=save(s)
  assert.deepEqual(resumed.outing,s.outing)
  assert.equal(returnTicket(resumed),false)
  assert.ok(finishFilm(resumed))
  assert.deepEqual(resumed.outing.seen,[])
  s.outing.ticket.elapsed=filmFor(spot.hall).length
  assert.ok(finishFilm(s))
  assert.equal(finishFilm(s),false)
  assert.deepEqual(save(s).outing.seen,[0])
})
test('starting a replay and leaving midway preserves one stamp and costs nothing',()=>{
  const s=fresh()
  book(s,spot)
  const balance=s.coins
  Object.assign(s.outing.ticket,{started:true,elapsed:filmFor(spot.hall).length})
  recordFilm(s)
  recordFilm(s)
  s.outing.ticket.elapsed=2
  const replay=save(s)
  assert.deepEqual(replay.outing.seen,[0])
  assert.equal(replay.outing.ticket.elapsed,2)
  assert.ok(finishFilm(replay))
  assert.deepEqual(replay.outing.seen,[0])
  assert.equal(replay.coins,balance)
})
test('every fourth floor table has a dish, a seat inside the shop, and an order that can be finished once',()=>{
  for(const r of shops.filter(r=>r.floor===3&&r.id!=='cinema')){
    assert.equal(restaurant(r.id),r)
    assert.ok(tables(r).length>=2)
    assert.ok(courses(r.id).length>=2)
    for(const [table,f] of tables(r).entries()){
      const {seat,single,side,top}=seating(f)
      assert.ok(Math.abs(seat)<f.w/2&&Math.sign(seat)===Math.sign(f.u))
      const edge=single?.49:.639
      assert.ok(Math.abs(seat-side*.753-top)+.29<edge)
      assert.ok(Math.abs(f.u)+f.w/2<r.w/2&&f.t+f.d/2<r.d)
      for(const [main] of courses(r.id).entries())for(const [drink] of drinks.entries()){
        const pick={place:r.id,table,main,drink},s=fresh(),before=s.coins
        s.energy=0
        assert.ok(orderMeal(s,pick))
        const order=s.outing.order
        assert.equal(orderMeal(s,pick),false)
        assert.equal(s.coins,before-price(pick))
        assert.ok(taste(s,order))
        assert.equal(s.energy,25)
        assert.equal(cancelOrder(s),false)
        const restored=save(s),pending=restored.outing.order
        assert.deepEqual(pending,order)
        assert.equal(taste(restored,order),false)
        for(let n=1;n<bites;n++)assert.ok(taste(restored,pending))
        assert.equal(taste(restored,pending),false)
        assert.equal(restored.energy,100)
        assert.equal(restored.boost,95)
        assert.equal(restored.outing.meals,1)
        assert.equal(save(restored).outing.order,undefined)
      }
    }
  }
})
test('every dish on 4F has its own light-box print, below the cinema artwork',()=>{
  const positions=new Set()
  for(const r of shops.filter(r=>r.floor===3&&r.id!=='cinema')){
    for(const [index] of courses(r.id).entries()){
      const [u,v,w,h]=menuUV(r.id,index)
      const [x,y,icon]=menuUV(r.id,index,true)
      assert.ok(u>=0&&v>=0&&u+w<=1&&v+h<=1-menuBase/printHeight)
      assert.ok(u===x&&v===y&&icon<w)
      const tile=u+','+v
      assert.ok(!positions.has(tile))
      positions.add(tile)
    }
  }
  assert.deepEqual(courses('banquet').map(d=>d.name),['香油白切鸡','山姜头乳鸽','柠檬猪手'])
  assert.equal(positions.size,37)
})
test('movie and dinner can coexist and refunds cannot be repeated',()=>{
  const s=fresh(),before=s.coins
  assert.ok(book(s,spot)&&orderMeal(s,choice))
  const loaded=save(s)
  assert.ok(cancelOrder(loaded))
  assert.equal(cancelOrder(loaded),false)
  assert.ok(returnTicket(loaded))
  assert.equal(loaded.coins,before)
})
test('insufficient funds, impossible seats and altered orders cannot spend coins',()=>{
  const s=fresh()
  for(const pick of [{row:0},{seat:2.5},{hall:9},{seat:99},{hall:1.1}])assert.equal(book(s,{...spot,...pick}),false)
  for(const pick of [{drink:10},{main:-1},{place:'cinema'},{table:15},{table:.1},{place:'__proto__'}])
    assert.equal(orderMeal(s,{...choice,...pick}),false)
  assert.equal(s.coins,26)
  s.coins=2
  assert.equal(orderMeal(s,choice),false)
  assert.equal(book(s,spot),false)
  assert.equal(s.coins,2)
})
test('old and damaged outings preserve the rest of the save',()=>{
  const s=fresh()
  s.coins=117
  delete s.outing
  assert.deepEqual(save(s).outing,fresh().outing)
  s.outing={ticket:{...spot,seat:-1},order:{...choice,eaten:bites},meals:'bad',seen:[-1,0,0,88]}
  const clean=save(s)
  assert.deepEqual(clean.outing,{seen:[0],meals:0})
  assert.equal(clean.coins,117)
})

test('screening rooms share the chart and allow walking down either aisle, never through the sofas',()=>{
  for(const [i,h] of halls.entries()){
    const p=hallPlan(i+1)
    const locations=new Set()
    for(const {row,seat} of seats(h)){
      const {x,y,z}=p.seatPosition(row,seat)
      assert.ok(x>=-p.bank&&x<=p.bank&&z<p.back)
      assert.ok(!p.canStand(x,z))
      assert.equal(y,p.level(row))
      assert.ok(!locations.has(x+','+z))
      locations.add(x+','+z)
      if(row>1){
        const earlier=p.seatPosition(row-1,seat)
        assert.ok(z>earlier.z&&y>earlier.y)
      }
    }
    for(const s of [-1,1]){
      for(let z=2;z<p.back-1;z+=.11)assert.ok(p.canStand(s*p.aisle,z))
      for(let x=-p.aisle;x<p.aisle;x+=.12)assert.ok(p.canStand(x,s<0?3:p.back-1))
      assert.ok(!p.canStand(s*p.half,p.back-2))
    }
  }
})
test('a damaged or old ticket cannot be used to duplicate coins or overwrite other stats',()=>{
  const s=fresh()
  s.coins=83
  s.outing.ticket={...spot,elapsed:12.5,day:1,started:false}
  s.outing.order={...choice,place:'<invalid>',eaten:1}
  const clean=save(s)
  assert.equal(clean.outing.order,undefined)
  assert.equal(clean.outing.ticket.started,true)
  assert.equal(returnTicket(clean),false)
  assert.equal(clean.coins,83)
})
