import test from 'node:test'
import assert from 'node:assert/strict'
import { book, finishFilm, hallName, hallPlan, returnTicket } from '../src/game/cinema.ts'
import { carFits, doorSpace, vehicleBody } from '../src/game/driving.ts'
import { greenery } from '../src/game/greenery.ts'
import { layout } from '../src/game/layout.ts'
import { deck, floorIndex, garageCameraLimit, inBasement, mallSurface, rampAt } from '../src/game/mallLevels.ts'
import { inMaohe, mhDoor, mhPoint, mhPosition } from '../src/game/maohe.ts'
import { distance } from '../src/game/math.ts'
import { inMhGarage, mhBayAt, mhEntrance, mhEntryLane, mhExitLane, mhGrade, mhParked, mhRamp, mhSpaces, mhToe, onMhRamp,
  parkingMinutes, passLeft, redeemCinemaParking, validateCinemaParking } from '../src/game/mhGarage.ts'
import { Motion } from '../src/game/motion.ts'
import { fresh, passTime, readState } from '../src/game/progress.ts'
import { parkingArea, retailSpot } from '../src/game/retail.ts'
import { buildGrid, groundHeight, isClear, route, streetName } from '../src/game/town.ts'
import { linkedStop, mhParkingStops, photoStop, placeMatch } from '../src/game/viewpoints.ts'

layout()
greenery(()=>{})
buildGrid()
const stop=id=>linkedStop(id).point
const copy=s=>readState(JSON.stringify(s))
const seat={hall:5,row:3,seat:3}
const right=Math.PI/2
function driver(point,heading){
  const state=fresh()
  state.position={...point}
  state.transport='car'
  state.heading=heading
  state.yaw=Math.PI-heading
  const m=new Motion(state)
  assert.ok(m.driving)
  return m
}
function walk(m,to){
  assert.ok(m.guide(to))
  let event
  for(let i=0;i<2500&&m.guiding;i++)event=m.move(.06,i*.06,0,0,false)
  assert.equal(event,'arrived')
  assert.ok(distance(m.state.position,to)<1.02)
  assert.equal(floorIndex(m.state.position),floorIndex(to))
}

test('the Jinghe entrance and both B1 stops are distinct, searchable and outside the shop triggers',()=>{
  for(const [key,query,floor] of [['mh-parking','茂和停车场入口',0],['mh-b1','茂和B1',-1],['mh-b1-lift','茂和车库电梯',-1]]){
    const {point,name}=linkedStop(key)
    assert.ok(placeMatch(name,query))
    assert.equal(floorIndex(point),floor)
    assert.equal(retailSpot(point),undefined)
  }
  assert.deepEqual(stop('mh-parking'),mhEntrance)
  assert.ok(!inMaohe(mhEntrance))
  assert.deepEqual(stop('mh-b1-lift'),mhDoor(-1))
  for(const id of ['mh-parking','mh-b1','mh-b1-lift']){
    const s=fresh()
    s.position={...stop(id)}
    const m=new Motion(s)
    assert.ok(m.toggleRide('car'))
    assert.equal(s.heading,id==='mh-parking'?right:-right)
    assert.equal(mhPoint(s.position).z,id==='mh-parking'?mhEntryLane:mhExitLane)
  }
  for(const [from,to] of [['mh-b1','parking'],['mh-b1-lift','market'],['mh-b1','kart']]){
    const path=route(stop(from),stop(to))
    const floors=path.map(floorIndex).filter((n,i,a)=>i===0||n!==a[i-1])
    assert.deepEqual(floors,[-1,0,...(floorIndex(stop(to))?[floorIndex(stop(to))]:[])])
  }
})

test('both lanes are continuous under the jewellery shop, including a mid-slope save, rain and the chase camera',()=>{
  for(const fps of [12,30,60])for(const wet of [0,1])for(const dir of [1,-1]){
    let m=driver(dir>0?mhEntrance:stop('mh-b1'),dir*right)
    m.rider.wetness=wet
    let previous=m.state.position.y??0,resumed=0
    for(let i=0;i<fps*16;i++){
      m.move(1/fps,i/fps,0,1,false)
      const p=m.state.position,q=mhPoint(p),h=groundHeight(p)
      assert.ok((h-previous)*dir<=1e-6&&Math.abs(h-previous)<.11)
      assert.ok(Math.abs(mhGrade(q.x)-h)<1e-5)
      previous=h
      if(rampAt(p)){
        assert.match(streetName(p),/茂和.*坡道/)
        assert.equal(retailSpot(p),undefined)
        for(const boom of [-5,0,5]){
          const x=q.x+boom
          const camera=mhPosition(x,q.z)
          const limit=garageCameraLimit(camera,p)
          const cap=x<=mhRamp.roof?3.98-4.34*x/mhRamp.roof:-.36
          assert.ok(limit<cap&&limit>mhGrade(x)+1.8)
        }
        const saveHere=dir>0?(!resumed?h<-.2:h< -3.4):(!resumed?h> -5:h> -2.1)
        if(resumed<2&&saveHere){
          m=new Motion(copy(m.state))
          assert.ok(m.driving&&Math.abs(groundHeight(m.state.position)-h)<1e-6)
          m.rider.wetness=wet
          resumed++
        }
      }
      if(dir>0?q.x>48:q.x< -2.1)break
    }
    assert.equal(resumed,2)
    assert.equal(previous,dir>0?-deck:0)
    assert.equal(inBasement(m.state.position),dir>0)
    assert.ok(!m.motor.dents)
  }
  const upper=mhPosition(31.5,-36)
  assert.equal(rampAt(upper),undefined)
  assert.equal(mallSurface(upper),0)
  assert.match(retailSpot(upper).area,/六福/)
  const lower={...upper,y:mhGrade(31.5)}
  assert.equal(rampAt(lower),mhRamp)
  assert.ok(inMhGarage(lower)&&!retailSpot(lower))
  assert.ok(isClear(lower,.61))
  assert.ok(carFits(vehicleBody('car',lower,right),[]))
  assert.ok(!isClear(mhPosition(mhToe-5,-33.32,-1)))
})

test('the chase camera stays under the gate until the camera itself has cleared the roof',()=>{
  for(const lane of [mhEntryLane,mhExitLane])for(const boom of [4.45,7.37,9.31,12.67]){
    let last=-Infinity
    for(let x=3;x>=-18;x-=.25){
      const eye=x+boom,limit=garageCameraLimit(mhPosition(eye,lane),mhPosition(x,lane))
      if(eye>=-.65){
        assert.ok(limit<Math.min(3.29,3.98-4.34*eye/mhRamp.roof)-.25)
        assert.ok(limit>mhGrade(eye)+1.85)
      }
      assert.ok(limit>=last)
      last=limit
    }
    assert.equal(last,Infinity)
  }
  assert.equal(garageCameraLimit(mhPosition(5,-20),mhPosition(0,-20)),Infinity)
  assert.equal(garageCameraLimit(mhPosition(6,-36,1),mhPosition(1,-36,1)),Infinity)
})

test('steer into B03, leave the car, take the lift, validate a cinema ticket and reverse out before driving back to the street',()=>{
  const dt=1/60
  let m=driver(mhEntrance,right)
  const here=()=>mhPoint(m.state.position)
  function drive(until,h,f,brake=false){
    for(let k=0;k<1200&&!until();k++)m.move(dt,k*dt,h,f,false,brake)
    assert.ok(until())
    assert.ok(!m.motor.dents)
  }
  drive(()=>here().x>=62,0,1)
  drive(()=>m.state.heading<.2,1,1)
  drive(()=>m.speed===0,0,0,true)
  const car={...m.state.position}
  assert.equal(mhBayAt(car)?.code,'B03')
  assert.match(parkingArea(car),/B03/)
  assert.ok(m.toggleRide('car'))
  walk(m,mhDoor(-1))
  assert.ok(m.takeLift(2))
  walk(m,stop('mh-cinema'))
  m=new Motion(copy(m.state))
  const s=m.state
  assert.deepEqual(mhParked(s).center,car)
  assert.ok(book(s,seat,'zhongyu')&&validateCinemaParking(s))
  s.outing.ticket.started=true
  passTime(s,12)
  assert.ok(!validateCinemaParking(s)&&finishFilm(s))
  assert.equal(passLeft(s),parkingMinutes-12)
  const before=s.coins
  walk(m,doorSpace(s.parked,[]))
  assert.equal(m.byVehicle,'car')
  assert.ok(m.toggleRide('car'))
  assert.deepEqual(s.position,car)
  drive(()=>here().z<=-35.46,0,-1)
  drive(()=>s.heading< -1.488,-1,-1)
  drive(()=>m.speed===0,0,0,true)
  assert.ok(Math.abs(here().z-mhExitLane)<1)
  assert.ok(!redeemCinemaParking(s,m.motor.velocity))
  drive(()=>here().x<1.5,0,1)
  assert.ok(redeemCinemaParking(s,m.motor.velocity)&&!redeemCinemaParking(s,m.motor.velocity))
  drive(()=>here().x< -3,0,1)
  assert.ok(!inMaohe(s.position)&&!inBasement(s.position))
  assert.equal(s.coins,before)
})

test('a short code locates the correct Maohe aisle even if a Wanda bay starts with those letters',()=>{
  assert.equal(mhParkingStops.length,62)
  assert.ok(placeMatch('茂和 B03 · B1 车位','B03')>placeMatch('B031 · B1 车位','B03'))
  for(const {name,code,point,yaw} of mhParkingStops){
    const {x,z,dir}=mhSpaces.find(b=>b.code===code)
    assert.equal(mhParkingStops.filter(b=>placeMatch(b.name,code)).length,1)
    for(const query of [code.toLowerCase(),'茂和'+code,'茂和 '+code,'茂和车位'+code,'茂和 B1 '+code])
      assert.ok(placeMatch(name,query),query)
    assert.ok(!placeMatch(name,'茂和B1'))
    assert.ok(isClear(point,.42)&&inMhGarage(point)&&!mhBayAt(point)&&!onMhRamp(point))
    const local=mhPoint(point)
    assert.ok(Math.abs(local.x-x)<1.4)
    assert.ok((local.z-z)*dir>3.6&&Math.cos(yaw)*dir>0)
    assert.equal(photoStop(point)?.name,name)
    const s=fresh()
    s.position=mhDoor(-1)
    walk(new Motion(s),point)
    assert.equal(photoStop(s.position)?.name,name)
  }
})

test('each marked car has a collision hull, every vacant bay has two orientations with a walkable route back to its doors',()=>{
  assert.equal(mhSpaces.length,62)
  assert.equal(new Set(mhSpaces.map(b=>b.code)).size,mhSpaces.length)
  assert.equal(mhSpaces.filter(b=>!b.parked).length,35)
  for(const b of mhSpaces){
    const point=mhPosition(b.x,b.z,-1)
    assert.equal(mhBayAt(point),b)
    assert.equal(isClear(point,.41),!b.parked)
    assert.equal(carFits(vehicleBody('car',point,0),[]),!b.parked)
    if(b.parked)continue
    for(const heading of [0,Math.PI]){
      const m=driver(point,heading)
      assert.ok(m.toggleRide('car'))
      const car=m.parked
      assert.equal(mhBayAt(car.center),b)
      const door=doorSpace(car,[])
      walk(m,mhDoor(-1))
      walk(m,stop('mh-cinema'))
      walk(m,door)
      assert.equal(m.byVehicle,'car',b.code)
      assert.ok(m.toggleRide('car'))
      assert.deepEqual(m.state.position,point)
      assert.equal(m.state.heading,heading)
    }
  }
})

test('cinema parking survives midnight, expires after four hours and is not issued for refunds, other venues or unparked cars',()=>{
  const s=fresh()
  s.position=stop('mh-cinema')
  s.minutes=1375
  assert.ok(book(s,seat,'zhongyu'))
  assert.ok(!validateCinemaParking(s)&&returnTicket(s))
  s.parked=vehicleBody('car',mhPosition(66,-30,-1),0)
  for(const venue of [undefined,'wenguang']){
    assert.ok(book(s,seat,venue))
    assert.ok(!validateCinemaParking(s)&&returnTicket(s))
  }
  assert.ok(book(s,seat,'zhongyu')&&returnTicket(s))
  assert.equal(passLeft(s),0)
  assert.ok(book(s,seat,'zhongyu')&&validateCinemaParking(s))
  s.outing.ticket.started=true
  assert.ok(!validateCinemaParking(s))
  passTime(s,136)
  const loaded=copy(s)
  assert.equal(loaded.day,2)
  assert.equal(passLeft(loaded),104)
  passTime(loaded,104)
  assert.equal(passLeft(loaded),0)
  for(const invalid of [99999999,-1,'3000',null]){s.outing.parkingUntil=invalid;assert.equal(passLeft(copy(s)),0)}
})

test('only leaving the garage redeems the pass, including when reversing out',()=>{
  const m=driver(mhPosition(.8,mhEntryLane),right),s=m.state
  s.outing.parkingUntil=s.day*1440+s.minutes+60
  assert.ok(!redeemCinemaParking(s,0))
  assert.ok(!redeemCinemaParking(s,4))
  assert.equal(passLeft(s),60)
  assert.ok(redeemCinemaParking(s,-3))
  assert.equal(passLeft(s),0)
})

test('the side entrance, third-floor claw machine and internal fixtures preserve floor-specific interaction targets',()=>{
  const {point}=linkedStop('mh-3f-claw')
  assert.equal(retailSpot(point).kind,'claw')
  assert.equal(retailSpot({...point,y:0}).kind,'maohe')
  assert.match(hallName(5,'zhongyu'),/激光巨幕/)
  assert.match(hallName(6,'zhongyu'),/超宽银幕/)
  assert.ok(hallPlan(5,'zhongyu').width>hallPlan(5).width)
  assert.equal(retailSpot(stop('mh-kfc')).meal,'肯德基')
  const s=fresh()
  s.position=mhPosition(16.5,-6);s.yaw=right;s.heading=right
  const m=new Motion(s)
  for(let i=0;i<42;i++)m.move(.037,i*.037,0,1,false)
  assert.equal(retailSpot(s.position).meal,'肯德基')
})

test('a car can turn in from the northbound surface road and turn out of the other lane without hitting a wall or pole',()=>{
  for(const entering of [true,false]){
    const p=entering?mhPosition(-6.62,-21):{...mhPosition(11,mhExitLane),y:mhGrade(11)}
    const m=driver(p,entering?Math.PI:-right)
    const here=()=>mhPoint(m.state.position)
    const run=(until,turn,pedal)=>{
      for(let i=0;i<800&&!until();i++)m.move(1/60,i/60,turn,pedal,false)
      assert.ok(until()&&!m.motor.dents)
    }
    run(()=>entering?here().z< -32.5:here().x< -3,0,entering?.14:1)
    run(()=>m.state.heading<(entering?right:-Math.PI)+.095,1,entering?.14:.144)
    run(()=>entering?here().x>54:here().z< -60,0,entering?1:.14)
    assert.equal(inMhGarage(m.state.position),entering)
  }
})
