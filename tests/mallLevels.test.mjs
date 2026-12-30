import { test } from 'node:test'
import assert from 'node:assert/strict'
import { segments } from '../src/geo/city.ts'
import { clearance } from '../src/game/contact.ts'
import { carFits, doorSpace, vehicleBody } from '../src/game/driving.ts'
import { bypass, bypassZ, chargers } from '../src/game/garage.ts'
import { greenery } from '../src/game/greenery.ts'
import { layout } from '../src/game/layout.ts'
import { balconyRadius, banks, carEntrance, deck, entryLane, exitLane, floorIndex, garageCameraLimit, groceryRoute,
  heightOf, landing, layers, liftBanks, liftDoor, mallPosition, mallYaw, rideTime, shopperRoutes } from '../src/game/mallLevels.ts'
import { apart, distance } from '../src/game/math.ts'
import { Motion } from '../src/game/motion.ts'
import { fresh, readState } from '../src/game/progress.ts'
import { sheltered } from '../src/game/physics.ts'
import { buildGrid, groundHeight, isClear, route } from '../src/game/town.ts'
import { mallStops, photoStop, placeMatch, viewpoints } from '../src/game/viewpoints.ts'
import { atria, mallPoint, wanda } from '../src/game/wanda.ts'

layout()
greenery(()=>{})
buildGrid()

function start(p,yaw=0){
  const s=fresh()
  s.position={...p}
  s.yaw=yaw
  s.heading=Math.PI-yaw
  return {s,m:new Motion(s)}
}
const resume=s=>{
  const next=readState(JSON.stringify(s))
  return {s:next,m:new Motion(next)}
}
function walk(s,m,to){
  assert.ok(m.guide(to))
  let event
  for(let i=0;i<6600&&m.guiding;i++)event=m.move(.06,i*.06,0,0,false)
  assert.equal(event,'arrived',JSON.stringify({at:s.position,to}))
  assert.ok(distance(s.position,to)<1.01&&!apart(s.position,to))
  assert.equal(floorIndex(s.position),floorIndex(to))
}
test('all eleven pairs have solid landings and a continuous ride in both directions',()=>{
  let count=0
  for(const b of banks)for(let i=b.from;i<b.to;i++){
    count++
    const {s,m}=start(landing(b,1,i))
    for(const dir of [1,-1]){
      const y=s.position.y,target=heightOf(dir>0?i+1:i)
      assert.ok(isClear(s.position,.46))
      assert.equal(m.boarding.dir,dir)
      assert.equal(m.board(),true)
      assert.equal(m.toggleRide('car'),false)
      assert.equal(m.jump(),false)
      let prev=y
      for(let j=0;j<120;j++){
        m.move(rideTime/120,j,0,0,false)
        const h=groundHeight(s.position)
        assert.ok((h-prev)*dir>=-1e-5&&Math.abs(h-prev)<.09)
        if(j===55){
          const loaded=resume(s)
          assert.ok(isClear(loaded.s.position,.35))
          assert.ok(loaded.m.boarding)
        }
        prev=h
      }
      m.move(.02,6,0,0,false)
      assert.equal(m.escalator,undefined)
      assert.equal(groundHeight(s.position),target)
      assert.ok(distance(s.position,landing(b,-dir,dir>0?i+1:i))<1.71)
      assert.ok(isClear(s.position,.38))
    }
  }
  assert.equal(count,11)
})

test('walking onto a green lane boards it, while a sideways approach leaves the player in control',()=>{
  for(const dir of [1,-1]){
    const b=banks[1],a=mallYaw(dir*Math.PI/2)
    for(const forward of [false,true]){
      const {s,m}=start(landing(b,dir,1),a)
      for(let i=0;i<8;i++)m.move(.02,i/50,forward?0:1,forward?1:0,false)
      assert.equal(!!m.escalator,forward)
      assert.equal(floorIndex(s.position),1)
    }
  }
})

test('the glass perimeter blocks the upper voids and leaves the ground-floor atria open',()=>{
  for(const {x,rz} of atria){
    assert.ok(isClear(mallPosition(x,0),.7))
    for(const floor of [1,2,3]){
      assert.ok(!isClear(mallPosition(x,0,floor)))
      const p=mallPosition(x,14.46,floor)
      assert.ok(isClear(p,.61)&&sheltered(p))
      const {s,m}=start(p,mallYaw(Math.PI))
      for(let i=0;i<100;i++)m.move(.04,i/25,0,1,true)
      const edge=rz-(x?balconyRadius:0)
      assert.ok(isClear(s.position,.338)&&Math.abs(mallPoint(s.position).z-edge-.341)<.06)
      assert.equal(m.toggleRide('car'),false)
      assert.equal(m.toggleRide('bicycle'),false)
    }
  }
  for(const floor of [-1,1,2,3])for(const line of (floor>0?shopperRoutes:[groceryRoute])){
    segments(line,(x,z,u,v,len)=>{
      for(let i=0;i<len;i+=.36){
        const p={x:x+(u-x)*i/len,z:z+(v-z)*i/len,y:heightOf(floor)}
        assert.ok(isClear(p,.41),JSON.stringify({floor,at:mallPoint(p)}))
      }
    })
  }
})

test('the map, photo names and automatic walking routes distinguish overlapping floors',()=>{
  const stops=[viewpoints.find(v=>v.name==='化州万达广场'),...mallStops]
  for(const query of ['万达电梯','万达二楼','万达3楼','万达影城','万达停车场','万达B1','万达B2']){
    assert.ok(mallStops.some(v=>placeMatch(v.name,query)))
  }
  for(const a of stops){
    assert.ok(isClear(a.point,.42),a.name)
    assert.equal(photoStop(a.point).name,a.name)
    for(const b of stops){
      if(a===b)continue
      const {s,m}=start(a.point)
      assert.ok(route(s.position,b.point).length,a.name+' → '+b.name)
      walk(s,m,b.point)
    }
  }
  for(const x of liftBanks){
    const {s,m}=start(liftDoor(x,0))
    for(const i of layers){
      if(floorIndex(s.position)!==i)assert.ok(m.takeLift(i))
      assert.equal(floorIndex(resume(s).s.position),i)
    }
  }
})

function drive(s,m,dir,until){
  let prev=s.position.y??0
  const seen=new Set()
  for(let i=0;i<1150;i++){
    m.move(.05,i*.05,0,dir,false)
    const p=s.position,y=p.y??0,x=mallPoint(p).x
    if(i>6)assert.ok(m.speed>1,'blocked at '+JSON.stringify({x,y}))
    assert.ok(Math.abs(y-prev)<.055)
    assert.ok(carFits(m.body,[]))
    if(y===0||y===-deck||y===-2*deck)seen.add(y)
    if(i%50===0){
      const loaded=resume(s)
      assert.equal(loaded.m.driving,true)
      assert.ok(Math.abs(groundHeight(loaded.s.position)-y)<1e-5)
    }
    if(until(x))return seen
    prev=y
  }
  assert.fail('car did not reach the expected deck')
}
test('a sedan can use both lanes through the northwest portal, both grades and the level section',()=>{
  const entry=start(carEntrance)
  assert.ok(entry.m.toggleRide('car'))
  assert.equal(groundHeight(entry.s.position),0)
  const down=drive(entry.s,entry.m,1,x=>x< -8)
  assert.deepEqual([...down],[0,-deck,-deck*2])
  for(let i=0;i<30;i++)entry.m.move(.05,i,0,0,false,true)
  assert.ok(entry.m.toggleRide('car'))
  const {s,m}=resume(entry.s)
  assert.equal(m.byVehicle,'car')
  assert.ok(m.toggleRide('car'))
  const up=drive(s,m,-1,x=>x>141)
  assert.deepEqual([...up],[-2*deck,-deck,0])
  const other=start(mallPosition(-14,exitLane,-2))
  assert.ok(other.m.toggleRide('car'))
  const exit=drive(other.s,other.m,1,x=>x>145)
  assert.deepEqual([...exit],[-2*deck,-deck,0])
  for(let x=0;x<146;x+=.5){
    const y=-deck*(Math.min(1,Math.max(0,(132-x)/36))+Math.min(1,Math.max(0,(48-x)/36)))
    const p={...mallPosition(x,entryLane),y}
    assert.ok(garageCameraLimit(p,p)<=y+3.01||y===0)
  }
})

test('both blind ends have a car-width bypass to the uphill lane clear of parked cars and lift shafts',()=>{
  for(const floor of [-1,-2]){
    const [start,end]=bypass(floor),dir=Math.sign(end-start)
    function fits(x,z,a){
      const body=vehicleBody('car',mallPosition(x,z,floor),wanda.a+a)
      assert.ok(carFits(body,[]),JSON.stringify({floor,x,z,a}))
    }
    for(const x of [start,end]){
      for(let z=entryLane;z<=bypassZ;z+=.5)fits(x,z,0)
      for(const z of [bypassZ,exitLane])for(let i=0;i<36;i++)fits(x,z,i*Math.PI/18)
    }
    for(let x=start;dir*(end-x)>=0;x+=dir*.5)fits(x,bypassZ,Math.PI/2)
  }
})

test('a car stays in the garage after riding to the cinema, saving and walking back to its door',()=>{
  for(const floor of [-1,-2]){
    const bay=mallPosition(72,floor===-1?exitLane:12,floor)
    const {s,m}=start(bay)
    assert.ok(m.toggleRide('car'))
    const car={...s.position}
    assert.ok(m.toggleRide('car'))
    const cinema=mallStops.find(v=>v.name.includes('四楼'))
    walk(s,m,cinema.point)
    assert.equal(m.byVehicle,undefined)
    const saved=resume(s)
    assert.deepEqual(saved.m.parked.center,car)
    const door=doorSpace(saved.m.parked,[])
    walk(saved.s,saved.m,door)
    assert.ok(saved.m.toggleRide('car'))
    assert.deepEqual(saved.s.position,car)
  }
  for(const x of chargers){
    const a=vehicleBody('car',mallPosition(x,1.154,-1),wanda.a)
    assert.ok(carFits(a,[]))
    assert.equal(clearance(a,vehicleBody('car',mallPosition(x,1.154,-2),wanda.a)),Infinity)
  }
})

test('guidance reaches the door between adjacent parked cars, even when the player parks at an angle',()=>{
  const cinema=mallStops.find(v=>v.name.includes('四楼'))
  for(const floor of [-1,-2]){
    for(const [x,z,angle] of [[-105,-33,Math.PI],[-96,-33,0],[29.9,-23.26,Math.PI+.039],[-56.856,1.89,-.087]]){
      const car=vehicleBody('car',mallPosition(x,z,floor),wanda.a+angle)
      assert.ok(carFits(car,[]))
      const door=doorSpace(car,[])
      assert.ok(door)
      const s=fresh()
      s.parked=car
      s.position={...door}
      const m=new Motion(s)
      walk(s,m,cinema.point)
      walk(s,m,door)
      assert.equal(m.byVehicle,'car')
      assert.ok(m.toggleRide('car'))
      assert.deepEqual(s.position,car.center)
    }
  }
})

test('one car can enter from Hujing Road, turn in B2 and drive back to the street in forward gear',()=>{
  for(const z of [entryLane,exitLane])for(let x=134;x<166;x+=.25){
    assert.ok(carFits(vehicleBody('car',mallPosition(x,z),wanda.a+Math.PI/2),[]))
  }
  const {s,m}=start(carEntrance)
  assert.ok(m.toggleRide('car'))
  const car=m.body,end=wanda.a+Math.PI/2
  let turning=false
  for(let i=0;i<1500;i++){
    const {x,z}=mallPoint(s.position)
    if(x< -6)turning=true
    if(turning&&x>162)break
    // Feed steering and forward throttle through the normal vehicle model.
    const desired=end+Math.atan2(z-exitLane,Math.max(6,6+x))
    const steer=turning?Math.max(-1,Math.min(1,(s.heading-desired)*1.75)):0
    m.move(.05,i*.05,steer,1,false)
    if(i>9)assert.ok(m.speed>1)
  }
  assert.equal(m.body,car)
  assert.ok(turning&&mallPoint(s.position).x>162)
  assert.equal(groundHeight(s.position),0)
})
