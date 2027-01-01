import test from 'node:test'
import assert from 'node:assert/strict'
import { bounds, buildings, inside, local, nearestRoad } from '../src/geo/city.ts'
import { Aerial } from '../src/game/aerial.ts'
import { book, cinemaName, readTicket, returnTicket } from '../src/game/cinema.ts'
import { clearance } from '../src/game/contact.ts'
import { Motorist } from '../src/game/driving.ts'
import { strikePlayer, yieldToPlayer } from '../src/game/trafficContact.ts'
import { greenery } from '../src/game/greenery.ts'
import { neighbours } from '../src/game/huacheng.ts'
import { layout } from '../src/game/layout.ts'
import { floorIndex, flightYaw, heightOf, landing, rideTime } from '../src/game/mallLevels.ts'
import { atMaohe, atMaoheGuide, inMaohe, maohe, mhBanks, mhDoor, mhFloors, mhGlassDoor, mhOriginal, mhPosition, mhReplaced, mhShell,
  mhShelves, mhShops, mhWalks, mhWalls } from '../src/game/maohe.ts'
import { apart, distance } from '../src/game/math.ts'
import { Motion } from '../src/game/motion.ts'
import { cameraClearance, isClear, sheltered } from '../src/game/physics.ts'
import { fresh, readState } from '../src/game/progress.ts'
import { retailSpot } from '../src/game/retail.ts'
import { shopStaff } from '../src/game/shopLife.ts'
import { changeCart, checkout, giftCost } from '../src/game/shopping.ts'
import { buildGrid, groundHeight, route, streetName } from '../src/game/town.ts'
import { linkedStop, photoStop, placeMatch, plazaStops } from '../src/game/viewpoints.ts'

layout()
greenery(()=>{})
buildGrid()

const stop=id=>linkedStop(id).point
const stops=[linkedStop('maohe'),...plazaStops.filter(v=>atMaoheGuide(v.point))]
function start(position,yaw=0){
  const s=fresh()
  s.position={...position}
  s.yaw=yaw;s.heading=Math.PI-yaw
  return {s,m:new Motion(s)}
}

test('the whole Maohe podium fits inside the eastern boundary while original plots and towers remain identifiable',()=>{
  assert.equal(bounds.east,2560)
  for(let i=0;i<mhShell.length;i+=2)assert.ok(mhShell[i]<bounds.east-150)
  for(const id of [16737,19401]){
    const b=buildings.find(p=>p.id===id)
    assert.ok(mhOriginal.includes(b.p)&&inside(b.x,b.z,mhShell))
  }
  for(const id of [16736,16738,16739,19399,19400])assert.ok(neighbours.some(b=>b.id===id))
  assert.ok(!neighbours.some(b=>mhReplaced(b.id)||inside(b.x,b.z,mhShell)))
  assert.equal(linkedStop('maohe'),linkedStop('jiarong'))
  for(const [query,key] of [['嘉荣购物广场','maohe'],['橘洲壹号','maohe'],['H1','mh-bus'],['茂和超市','mh-market'],
    ['苏宁家电','mh-suning'],['古树益智童乐汇','mh-play'],['茂和影院','mh-cinema']]){
    assert.ok(placeMatch(linkedStop(key).name,query),query)
  }
  for(const id of ['maohe','mh-bus','mh-east','mh-street']){
    assert.ok(nearestRoad(stop(id)).distance>.75)
    assert.equal(inMaohe(stop(id)),false)
    assert.ok(atMaoheGuide(stop(id)))
  }
  assert.ok(!atMaohe(stop('mh-street')))
  assert.ok(!atMaoheGuide(mhPosition(-10,34.64)))
  for(const portrait of [true,false]){
    const cam=new Aerial()
    cam.enter(stop('maohe'),maohe.name,0,portrait)
    const pose=cam.pose()
    assert.ok(inMaohe(cam.target)&&pose.x<maohe.x&&pose.z>maohe.z&&pose.y>100)
    cam.turn(.8,-.2);cam.reset()
    assert.deepEqual(cam.pose(),pose)
  }
})

test('auto walkers wait for passing cars and long buses on Beijing East Third Road, then complete the crossing',()=>{
  // A car from the east, a bus that occupies the crossing for over a
  // second, and the reverse walk back to the viewpoint from Gate 1.
  const cases=[
    ['mh-street','maohe',-2,29,11,false],
    ['mh-street','mh-hall',-8,29,7,true],
    ['maohe','mh-street',4,22,7,false],
  ]
  for(const [from,to,x,z,speed,bus] of cases)for(const dt of [1/12,1/60])for(const wet of [0,1]){
    const [mass,width,long]=bus?[11400,2.55,12]:[1530,1.84,4.85]
    const car={center:mhPosition(x,z-.069*x),width,long,heading:-Math.PI/2+.069,
      motion:{mass,speed,motor:new Motorist(mass),stopLight:0}}
    const {s,m}=start(stop(from))
    m.streetUsers=[car]
    assert.ok(m.guide(stop(to)))
    let waited=0,event
    for(let t=0;t<16&&m.guiding;t+=dt){
      m.traffic=distance(s.position,car.center)<long/2+7?[car]:[]
      event=m.move(dt,t,0,0,false)
      if(m.waitingTraffic)waited+=dt
      const walker=m.exposed,v=car.motion.speed
      car.motion.speed=yieldToPlayer(car,walker,v,dt,wet)
      const next={...car,center:local(car.center,car.heading,0,(v+car.motion.speed)*dt/2)}
      assert.ok(!strikePlayer(car,next,walker,dt,wet,v))
      assert.ok(clearance(next,walker)>=0)
      car.center=next.center
    }
    assert.ok(waited>0)
    assert.equal(event,'arrived')
    assert.ok(!m.waitingTraffic&&distance(s.position,stop(to))<1)
  }
})

test('a guided pedestrian can take over immediately while yielding, and ignores parked or grade-separated traffic',()=>{
  const {s,m}=start(stop('mh-street'))
  const car={center:mhPosition(-2,29.138),width:1.84,long:4.85,heading:-Math.PI/2+.069,
    motion:{speed:11,mass:1530,stopLight:0}}
  m.streetUsers=[car]
  const begin=()=>{
    assert.ok(m.guide(stop('maohe')))
    m.move(.035,0,0,0,false)
  }
  begin()
  assert.ok(m.waitingTraffic)
  m.move(.03,.03,1,0,false)
  assert.ok(!m.guiding&&!m.waitingTraffic)
  assert.ok(distance(s.position,stop('mh-street'))>0)
  car.center.y=heightOf(1)
  begin()
  assert.ok(!m.waitingTraffic)
  car.center.y=0
  car.motion.parked=true
  begin()
  assert.ok(!m.waitingTraffic)
})

test('the two doors open only on 1F, with weather cover and per-storey walls and counters',()=>{
  assert.equal(mhWalls.filter(b=>b.door&&!b.curved).length,1)
  assert.equal(mhWalls.filter(b=>b.door&&b.curved).length,4)
  for(const f of mhFloors){
    for(const r of mhWalls){
      const p=mhPosition(r.x,r.z,f)
      assert.equal(isClear(p,.29),r.door&&f===0,JSON.stringify({r,f}))
    }
    for(const p of shopStaff(mhDoor(f))){
      assert.equal(floorIndex(p),f)
      assert.ok(isClear(p,.38),JSON.stringify(p))
      assert.ok(retailSpot(p))
    }
  }
  for(const [x,z,yaw] of [[4.686,-4.686,Math.PI/4],[87,-3,0]]){
    for(const dir of [1,-1])for(const fps of [20,60]){
      const {s,m}=start(mhPosition(x-dir*2.41*Math.sin(yaw),z+dir*2.41*Math.cos(yaw)),yaw+(dir<0?Math.PI:0))
      assert.equal(inMaohe(s.position),dir<0)
      for(let i=0;i<fps*1.44;i++)m.move(1/fps,i/fps,0,1,false)
      assert.equal(inMaohe(s.position),dir>0)
    }
  }
  assert.ok(sheltered(stop('mh-hall')))
  assert.ok(sheltered(mhPosition(87,12.61)))
  assert.ok(!sheltered(stop('maohe')))
  for(const [i,s] of mhShops.entries()){
    const p=stop('mh-shop-'+i),r=retailSpot(p)
    assert.equal(r.kind,'maohe')
    assert.ok(r.area.includes(s.name))
    assert.equal(!!r.meal,['food','cafe'].includes(s.style))
    assert.ok(isClear(mhPosition(s.x,s.z,s.floor),1.18),s.name)
    assert.ok(!isClear(mhPosition(s.left+1,s.z,s.floor),.31))
    assert.equal(start(p).m.toggleRide('car'),false)
  }
  for(const path of mhWalks)for(let k=2;k<path.length;k+=2){
    const x=path[k-2],z=path[k-1],dx=path[k]-x,dz=path[k+1]-z,n=Math.ceil(Math.hypot(dx,dz)*3)
    for(let i=0;i<=n;i++)assert.ok(isClear({x:x+dx*i/n,z:z+dz*i/n},.46))
  }
})

test('a rider can ascend and descend both flights, reload mid-ride, or use the two lifts with different basement access',()=>{
  for(const b of mhBanks)for(const f of [0,1])for(const dir of [1,-1]){
    const from=dir>0?f:f+1
    const {s,m}=start(landing(b,dir,from),flightYaw(b,dir*Math.PI/2))
    assert.equal(m.boarding.dir,dir)
    m.move(.01,0,0,1,false)
    assert.ok(m.escalator)
    assert.ok(!m.toggleRide()&&!m.jump())
    let y=groundHeight(s.position)
    for(let i=0;i<=100;i++){
      m.move(rideTime/100,i*.056,0,0,false)
      const h=groundHeight(s.position)
      assert.ok((h-y)*dir>=-1e-5&&Math.abs(h-y)<.099)
      y=h
      if(i===47){
        const copy=readState(JSON.stringify(s))
        const resumed=new Motion(copy)
        assert.ok(isClear(copy.position,.38)&&resumed.boarding)
      }
    }
    assert.equal(m.escalator,undefined)
    assert.ok(isClear(s.position,.38))
    assert.equal(groundHeight(s.position),heightOf(from+dir))
    assert.equal(m.boarding.dir,-dir)
    assert.ok(!isClear(mhPosition(b.x,b.z,from),.36))
  }
  const {s,m}=start(mhDoor(0))
  for(const level of [-2,0,3,1.5])assert.equal(m.takeLift(level),false)
  const glass=start(mhGlassDoor(0))
  assert.ok(!glass.m.takeLift(-1))
  assert.ok(m.takeLift(-1))
  assert.deepEqual(s.position,mhDoor(-1))
  for(const f of [1,2,0,2]){
    assert.ok(glass.m.takeLift(f))
    assert.deepEqual(glass.s.position,mhGlassDoor(f))
    assert.ok(m.takeLift(f))
    assert.deepEqual(s.position,mhDoor(f))
    assert.equal(streetName(s.position),'茂和购物中心 · '+(f+1)+'F')
  }
})

test('all Maohe destinations have clear camera booms and two-way walking guidance including floor transfers',()=>{
  assert.equal(stops.length,37)
  for(const a of stops){
    const p=a.point
    assert.equal(photoStop(p)?.name,a.name)
    assert.ok(isClear(p,.62),a.name)
    const boom=cameraClearance(p,groundHeight(p)+1.735,-Math.sin(a.yaw)*4.45,.315,Math.cos(a.yaw)*4.45)
    assert.ok(boom>.78,a.name+' '+boom)
    for(const b of stops)if(a!==b){
      const {s,m}=start(p)
      assert.ok(m.guide(b.point))
      let event
      for(let i=0;i<2100&&m.guiding;i++)event=m.move(.06,i*.06,0,0,false)
      assert.equal(event,'arrived',JSON.stringify({from:a.name,to:b.name,at:s.position}))
      assert.ok(!apart(s.position,b.point)&&distance(s.position,b.point)<1.02)
      const target=retailSpot(b.point),actual=retailSpot(s.position)
      assert.equal(actual?.kind,target?.kind)
      assert.equal(actual?.register,target?.register)
      assert.equal(actual?.area,target?.area)
    }
  }
})

test('inter-mall routes use two lifts with a street section, even for two equal upper floors',()=>{
  for(const [id,other] of [['mh-cinema','kart'],['mh-play','haidilao'],['mh-play','market']]){
    for(const [a,b] of [[id,other],[other,id]]){
      const path=route(stop(a),stop(b))
      const levels=path.map(floorIndex).filter((f,i,list)=>!i||f!==list[i-1])
      assert.deepEqual(levels,[floorIndex(stop(a)),0,floorIndex(stop(b))],a+' → '+b)
      for(let i=1;i<path.length;i++)if(apart(path[i-1],path[i])){
        assert.ok(distance(path[i-1],path[i])<.01)
        assert.notEqual(start(path[i]).m.lift,undefined)
      }
    }
  }
})

test('Jiarong has six shoppable aisles, an independent checkout and a single gift only on eligible purchases',()=>{
  assert.equal(retailSpot(stop('mh-market')).branch,'maohe')
  assert.ok(retailSpot(stop('mh-till')).register)
  for(const {x,z,section} of mhShelves){
    assert.ok(!isClear(mhPosition(x,z),.39))
    const aisle=mhPosition(x+2.02,z)
    assert.ok(isClear(aisle,.4))
    assert.equal(retailSpot(aisle).section,section)
  }
  for(const [mh,other,full] of [[true,true,false],[true,false,false],[true,true,true],[false,true,false]]){
    const s=fresh(),initial=s.coins
    if(full)s.mall.bag[1]=998
    changeCart(s.mall,1,1)
    if(other)changeCart(s.mall,7,1)
    const order=checkout(s,mh)
    assert.equal(order.total,other?giftCost:4)
    assert.equal(order.gift,mh&&other&&!full?'化州甜橙':undefined)
    assert.equal(s.mall.bag[1],full?999:order.gift?2:1)
    assert.equal(s.coins,initial-order.total)
    assert.equal(checkout(s,mh),undefined)
    assert.deepEqual(readState(JSON.stringify(s)).mall,s.mall)
  }
})

test('Zhongyu keeps its venue across saves, separately from Wenguang and Wanda',()=>{
  assert.equal(retailSpot(stop('mh-claw')).kind,'claw')
  const s=fresh(),pick={hall:5,row:3,seat:3},venue=retailSpot(stop('mh-cinema')).venue
  assert.equal(venue,'zhongyu')
  assert.ok(book(s,pick,venue))
  const ticket=s.outing.ticket
  assert.match(cinemaName(ticket),/中娱/)
  assert.ok(!book(s,pick,'wenguang'))
  assert.equal(readTicket({...ticket,venue:'unknown'}).venue,undefined)
  assert.ok(returnTicket(s))
  assert.ok(book(s,pick,venue))
  s.outing.ticket.elapsed=14
  const copy=readState(JSON.stringify(s))
  assert.equal(copy.outing.ticket.venue,venue)
  assert.equal(copy.outing.ticket.elapsed,14)
  assert.ok(!returnTicket(copy))
})
