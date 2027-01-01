import test from 'node:test'
import assert from 'node:assert/strict'
import { buildings, inside, nearestRoad, segments } from '../src/geo/city.ts'
import { Aerial } from '../src/game/aerial.ts'
import { book, cinemaName, readTicket, returnTicket } from '../src/game/cinema.ts'
import { vehicleBody } from '../src/game/driving.ts'
import { greenery } from '../src/game/greenery.ts'
import { neighbours } from '../src/game/huacheng.ts'
import { shopStaff } from '../src/game/shopLife.ts'
import { layout } from '../src/game/layout.ts'
import { distance } from '../src/game/math.ts'
import { Motion } from '../src/game/motion.ts'
import { isClear, roomFor, sheltered } from '../src/game/physics.ts'
import { atCounter, forecourtWalks, furniture, guideAt, interiors, jiayan, longxing,
  onPlaza, plazaCoords, plazaShells, plazaVendors, shelves, shopperWalks, skyline, superseded, tills, vendors } from '../src/game/plazas.ts'
import { eat, fresh, readState } from '../src/game/progress.ts'
import { retailSpot } from '../src/game/retail.ts'
import { changeCart, checkout } from '../src/game/shopping.ts'
import { buildGrid, places, route } from '../src/game/town.ts'
import { linkedStop, photoStop, placeMatch } from '../src/game/viewpoints.ts'

layout()
greenery(()=>{})
buildGrid()

const stop=id=>linkedStop(id).point
const ji=['jiayan','wg-hall','wg-cinema','wg-fair']
const lx=['longxing','lx-market','lx-till','lx-fair']

test('both commercial sites have unambiguous map searches, share links, photo labels and resettable aerial views',()=>{
  assert.equal(linkedStop('wenguang'),linkedStop('jiayan'))
  assert.equal(linkedStop('zhongxin'),linkedStop('longxing'))
  for(const [ids,queries,site] of [
    [ji,['嘉燕悦江府','嘉燕中庭','文光影城','嘉燕小吃'],jiayan],
    [lx,['忠信百货','龙兴超市','龙兴收银台','龙兴夜市'],longxing],
  ]){
    for(const [i,key] of ids.entries()){
      const v=linkedStop(key)
      assert.ok(placeMatch(v.name,queries[i]))
      assert.ok(isClear(v.point,.59))
      assert.equal(photoStop(v.point),v)
      assert.equal(guideAt(v.point),site)
      const {x,z}=plazaCoords(site,v.point)
      assert.ok(distance(v.point,onPlaza(site,x,z))<1e-7)
    }
    for(const portrait of [false,true]){
      const view=new Aerial(),v=linkedStop(ids[0])
      view.enter(v.point,v.name,v.yaw,portrait)
      const origin=view.pose()
      assert.equal(view.title,site.name)
      assert.ok(plazaCoords(site,origin).z>50)
      assert.ok(origin.y>110)
      view.pan(.6,1,0,true);view.zoom(.73);view.turn(.34,.123);view.reset()
      assert.deepEqual(view.pose(),origin)
    }
  }
})

test('updated silhouettes respect the roads, the mall podium and retained buildings',()=>{
  assert.ok(superseded(8823))
  for(const b of buildings)if(!b.inferred&&b.id!==8823)assert.ok(!superseded(b.id))
  for(const [i,p] of [...plazaShells,...skyline.map(t=>t.p)].entries()){
    for(let k=0;k<p.length;k+=2){
      const x=p[k],z=p[k+1]
      assert.ok(nearestRoad({x,z}).distance>=0)
      if(i>1&&skyline[i-2].start)assert.ok(inside(x,z,plazaShells[0]))
      for(const b of buildings){
        if(superseded(b.id)||x<b.x1||x>b.x2||z<b.z1||z>b.z2)continue
        assert.ok(!inside(x,z,b.p),'overlap with '+b.id)
      }
    }
  }
  for(const f of furniture){
    const p=onPlaza(f.site,f.u,f.v)
    assert.ok(nearestRoad(p).distance>=Math.max(f.w,f.d)/2)
    assert.ok(!isClear(p,.1),f.kind)
  }
})

test('both doors shelter pedestrians under the canopy and physically exclude cars',()=>{
  for(const r of interiors){
    const at=(u,v)=>onPlaza(r.site,r.door+u,v)
    for(const v of [-3,-.25,0,.97,1.5,3.2])assert.ok(isClear(at(0,v),.63))
    assert.ok(sheltered(at(0,-8)))
    assert.ok(sheltered(at(0,2)))
    assert.ok(!sheltered(at(0,6)))
    for(const side of [-1,1])assert.ok(!isClear(at(side*5,-.14),.1))
    for(let i=-40;i<=40;i++)assert.ok(!roomFor(vehicleBody('car',at(i/10,.97),r.site.a)))
    assert.ok(roomFor(vehicleBody('car',at(0,6),r.site.a)))
  }
  for(const line of new Set([...forecourtWalks,...shopperWalks]))segments(line,(x,z,u,v,len)=>{
    const n=Math.ceil(len*4)
    for(let i=0;i<=n;i++)assert.ok(isClear({x:x+(u-x)*i/n,z:z+(v-z)*i/n},.38))
  })
})

test('a slight sidestep near an entry post slides past its round shoulder on foot',()=>{
  for(const r of interiors)for(const across of [-1,1])for(const run of [false,true]){
    // Walking straight after a pedestrian moves us a little off centre
    // should not catch on the flat face of a square collision box.
    for(const offset of [-1.11,-.92,.92,1.11]){
      const state=fresh()
      state.position=onPlaza(r.site,r.door+offset,.97+across*3)
      state.yaw=-r.site.a+(across===1?0:Math.PI)
      const walker=new Motion(state)
      for(let tick=0;tick<(run?96:240);tick++)walker.move(1/60,tick/60,0,1,run)
      const end=plazaCoords(r.site,state.position)
      assert.ok((end.z-.97)*across< -2,JSON.stringify({plaza:r.site.name,across,offset,run,end}))
    }
  }
})

function walk(from,to){
  const state=fresh()
  state.position={...from}
  const motion=new Motion(state)
  assert.ok(motion.guide(to))
  let event
  for(let i=0;i<1900&&motion.guiding;i++)event=motion.move(.06,i*.06,0,0,false)
  assert.equal(event,'arrived',JSON.stringify({from,to,at:state.position}))
  assert.ok(distance(state.position,to)<1.02)
  return state.position
}

test('guidance works from both nearby parks, between kiosks and inside the two buildings',()=>{
  for(const [ids,start] of [[ji,places.park],[lx,places.square]]){
    for(const id of ids){
      const path=route(start,stop(id))
      assert.ok(path.length&&distance(path.at(-1),stop(id))<.23)
    }
    for(const a of ids)for(const b of ids)if(a!==b){
      const p=walk(stop(a),stop(b))
      if(b==='wg-cinema')assert.equal(retailSpot(p).kind,'cinema')
      if(b==='lx-market'||b==='lx-till'){
        assert.equal(retailSpot(p).branch,'longxing')
        assert.equal(retailSpot(p).register,b==='lx-till')
      }
      if(b.endsWith('-fair'))assert.equal(atCounter(p)?.label,b==='wg-fair'?'牛腩粉':'烤鱿鱼')
    }
  }
})

test('the street views are connected to their plazas and the original bridge footprints survive in the reference map',()=>{
  for(const [id,entry] of [['lx-bridge','longxing'],['lx-street','longxing'],['wg-street','jiayan']]){
    const point=stop(id)
    assert.ok(nearestRoad(point).distance>0)
    assert.equal(photoStop(point),linkedStop(id))
    walk(point,stop(entry))
    walk(stop(entry),point)
  }
  for(const id of [8822,8827]){
    const original=buildings.find(b=>b.id===id)
    const rendered=neighbours.find(b=>b.id===id)
    assert.equal(original.p,rendered.p)
    assert.ok(original.floors>rendered.floors)
  }
  for(const name of ['wg-cinema','lx-market'])for(const p of shopStaff(stop(name))){
    assert.ok(isClear(p,.41))
    assert.ok(retailSpot(p))
  }
})

test('the six street counters pick the closest vendor, have stock and cannot overspend',()=>{
  const state=fresh()
  state.coins=24
  for(const stall of vendors){
    const {site,u,v,a,label}=stall
    const p=onPlaza(site,u+2.4*Math.sin(a),v+2.4*Math.cos(a))
    assert.ok(isClear(p,.48))
    assert.equal(atCounter(p).label,label)
    assert.equal(plazaVendors(p).length,3)
    assert.equal(retailSpot(p),undefined)
    assert.ok(eat(state,4))
    assert.equal(state.boost,95)
  }
  assert.equal(state.coins,0)
  assert.ok(!eat(state,4))
  assert.equal(atCounter(onPlaza(longxing,30.93,20.46))?.label,'烤鱿鱼')
})

test('all six sections and three Longxing registers work with the saved shopping basket',()=>{
  assert.equal(retailSpot(stop('market')).branch,'wanda')
  for(const [section,x] of shelves.entries()){
    for(const z of [-14.4,-24.42]){
      const p=onPlaza(longxing,x+2.16,z)
      assert.ok(isClear(p,.46))
      const spot=retailSpot(p)
      assert.equal(spot.branch,'longxing')
      assert.equal(spot.section,section)
      assert.equal(spot.register,false)
    }
  }
  for(const x of tills){
    const p=onPlaza(longxing,x+1.74,-4.2)
    assert.ok(isClear(p,.53))
    assert.ok(retailSpot(p).register)
  }
  const s=fresh()
  s.position=stop('lx-market')
  for(const i of [1,7])assert.ok(changeCart(s.mall,i,1))
  const next=readState(JSON.stringify(s))
  next.position=walk(next.position,stop('lx-till'))
  assert.equal(retailSpot(next.position).register,true)
  assert.equal(checkout(next).total,10)
  assert.equal(next.coins,s.coins-10)
  assert.equal(next.mall.bag[1]+next.mall.bag[7],2)
  assert.equal(checkout(next),undefined)
})

test('a suspended screening retains its venue, old Wanda tickets and unstarted refunds still work',()=>{
  const s=fresh(),pick={hall:5,row:3,seat:3},balance=s.coins
  assert.ok(book(s,pick,true))
  assert.equal(cinemaName(s.outing.ticket),'文光 LED 影城')
  assert.ok(!book(s,pick))
  assert.ok(returnTicket(s))
  assert.equal(s.coins,balance)
  assert.ok(book(s,pick,true))
  s.outing.ticket.elapsed=17.638
  const resumed=readState(JSON.stringify(s))
  assert.equal(resumed.outing.ticket.venue,'wenguang')
  assert.ok(resumed.outing.ticket.started)
  assert.equal(resumed.outing.ticket.elapsed,17.638)
  assert.ok(!returnTicket(resumed))
  const legacy=readTicket({...pick,day:3,elapsed:8,started:true})
  assert.equal(legacy.venue,undefined)
  assert.match(cinemaName(legacy),/万达/)
  assert.equal(retailSpot(stop('cinema')).shop.id,'cinema')
  assert.equal(retailSpot(stop('wg-cinema')).kind,'cinema')
})
