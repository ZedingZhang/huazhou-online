import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Launch, mooring, obstruction, cameraReach, bridgeRoom } from '../src/game/boating.ts'
import { Cruise, cruiseHull, cruiseMinutes } from '../src/game/cruise.ts'
import { conversation } from '../src/game/encounters.ts'
import { profiles } from '../src/game/bridges.ts'
import { distance } from '../src/game/math.ts'
import { fresh } from '../src/game/progress.ts'
import { local, inside, water, fountainLot, islands, bounds } from '../src/geo/city.ts'

function drive(boat,seconds,turn=0,thrust=1,brake=false,hz=60){
  for(let i=0;i<seconds*hz;i++)boat.advance(1/hz,turn,thrust,brake,.49)
}
function under(b,lateral=10){
  const boat=new Launch()
  boat.heading=b.angle+Math.PI*.5
  Object.assign(boat.position,local(b.centre,b.angle,-b.width*.5-13,lateral))
  boat.center()
  return boat
}

test('a boat trip leaves the angler, story and the dry return location intact',()=>{
  const s=fresh()
  const place={kind:'place',key:'pier'}
  for(let stage=0;stage<=7;stage++){
    s.stage=stage
    const choice=conversation(s,place).choices
    assert.equal(choice[0][1],stage===1?'give-bowl':'fish')
    assert.ok(choice.some(([,key])=>key==='boat'))
    assert.equal(s.stage,stage)
  }
  const boat=new Launch()
  assert.ok(inside(mooring.x,mooring.z,water[0]))
  assert.equal(obstruction(mooring,boat.heading),undefined)
  drive(boat,3)
  assert.ok(boat.metres>8)
  boat.reset()
  assert.deepEqual(boat.position,mooring)
  assert.equal(boat.speed,0)
  assert.equal(boat.notice,'')
  assert.equal(boat.metres,0)
})

test('rudder, drag, lean and braking remain stable across simulation rates',()=>{
  const end=[]
  for(const hz of [10,23,60,144]){
    const b=new Launch(),heading=b.heading
    drive(b,3,0,1,false,hz)
    drive(b,1,1,1,false,hz)
    assert.ok(b.heading<heading-.25)
    assert.ok(b.roll>.015&&b.roll<.232)
    const at={...b.position},v=b.speed
    assert.ok(v>5)
    drive(b,1,0,0,false,hz)
    assert.ok(b.speed>2&&b.speed<v)
    assert.ok(distance(at,b.position)>3)
    drive(b,3,0,0,true,hz)
    assert.ok(Math.abs(b.speed)<.08)
    end.push(b.position)
  }
  for(const p of end)assert.ok(distance(p,end[0])<.25)
})

test('all road bridges have navigable gaps, pier strikes and the low rail bridge stop the hull',()=>{
  for(const b of profiles){
    const boat=under(b)
    const along=()=>((boat.position.x-b.centre.x)*b.dz-(boat.position.z-b.centre.z)*b.dx)
    drive(boat,10)
    if(!b.amplitude){
      assert.ok(along()<-b.width*.5-2)
      assert.equal(boat.notice,'桥下净空不足')
      drive(boat,4,0,-1)
      assert.ok(along()<-b.width*.5-7)
      continue
    }
    assert.ok(along()>b.width*.5+3,b.name)
    assert.equal(boat.notice,'',b.name)
    assert.ok(bridgeRoom(b.centre)>1.76,b.name)
    // The centre of Beijing Bridge is now a clear arch opening.
    const pier=b.piers.reduce((nearest,z)=>Math.abs(z)<Math.abs(nearest)?z:nearest)
    const hit=under(b,pier)
    drive(hit,6)
    assert.equal(hit.notice,'桥墩',b.name)
    assert.ok(Math.abs(hit.speed)<.5,b.name)
  }
})

test('the three arches leave a central channel between the two inner piers',()=>{
  const b=profiles.find(b=>b.name==='北京桥')
  assert.equal(b.piers.length,4)
  assert.ok(b.piers[1]<-20&&b.piers[2]>20)
  const boat=under(b,0)
  drive(boat,10)
  assert.equal(boat.notice,'')
  assert.ok(boat.position.z<b.centre.z-b.width/2-3)
})

test('night cruise stops face the river and the full circuit clears the banks, piers and fountain',()=>{
  const s=fresh()
  assert.ok(conversation(s,{kind:'place',key:'show'}).choices.some(([,key])=>key==='cruise'))
  const c=new Cruise()
  c.advance(.1,1139.99)
  assert.equal(c.active,false)
  c.advance(.1,1140)
  assert.equal(c.active,true)
  c.board()
  assert.equal(c.view,'bow')
  for(const view of ['follow','cabin','bow']){
    c.cycleView()
    assert.equal(c.view,view)
    const {yaw,pitch}=c
    c.look(.48,-.31)
    assert.notEqual(c.yaw,yaw)
    c.center()
    assert.deepEqual([c.yaw,c.pitch],[yaw,pitch])
  }
  const start={...c.position},places=new Set()
  for(let i=0;i<4;i++){
    places.add(c.location)
    if(c.location==='两江汇流'||c.location==='鉴江水秀'){
      const {x,z}=c.position
      assert.ok(Math.cos(c.heading-c.yaw-Math.atan2(-47-x,-496-z))>.98)
      if(c.location==='两江汇流')assert.ok(Math.cos(c.heading-c.yaw-Math.atan2(-121-x,-694-z))>.98)
    }
    c.next()
  }
  assert.ok(places.has('北京桥')&&places.has('鉴江水秀')&&places.has('两江汇流'))
  assert.ok(distance(c.position,start)<.01)
  const {halfWidth:w,halfLength:l,height:h}=cruiseHull
  let north=0,south=0,returned=false
  for(let i=0;i<5000;i++){
    const last=c.position.z
    c.advance(.1,cruiseMinutes)
    if(i%5===0){
      const dx=-Math.sin(c.heading+.47)*26,dz=-Math.cos(c.heading+.47)*26
      const reach=cameraReach(c.position,dx,dz)
      assert.ok(reach*26>l+2)
      assert.ok(bridgeRoom({x:c.position.x+dx*reach,z:c.position.z+dz*reach})>1.8)
    }
    if(last>=-1052&&c.position.z< -1052)north++
    if(last< -1052&&c.position.z>=-1052)south++
    for(const x of [-w,w])for(const z of [-l,0,l]){
      const p=local(c.position,c.heading,x,z)
      assert.ok(inside(p.x,p.z,water[0])&&!islands.some(a=>inside(p.x,p.z,a)))
      assert.ok(!inside(p.x,p.z,fountainLot))
      assert.equal(obstruction(p,c.heading),undefined)
      assert.ok(distance(p,mooring)>15)
      assert.ok(bridgeRoom(p)>h+.2)
    }
    if(i>100&&distance(c.position,start)<.5){returned=true;break}
  }
  assert.ok(returned)
  assert.deepEqual([north,south],[1,1])
  c.advance(.1,1320)
  assert.equal(c.active,false)
  assert.equal(c.blocks(c.position.x,c.position.z,1),false)
})

test('the painted boat yields to a launch, blocks the chase camera and resumes after the launch backs away',()=>{
  const b=new Launch(),c=b.cruise
  c.board()
  Object.assign(b.position,local(c.position,c.heading,0,29))
  b.heading=c.heading+Math.PI
  for(let i=0;i<170;i++){
    c.advance(.08,cruiseMinutes,b.position)
    assert.equal(obstruction(b.position,b.heading,c),undefined)
  }
  assert.equal(c.speed,0)
  const dx=c.position.x-b.position.x,dz=c.position.z-b.position.z
  assert.ok(cameraReach(b.position,dx,dz,c)<.7)
  drive(b,4)
  assert.equal(b.notice,'画舫')
  assert.equal(obstruction(b.position,b.heading,c),undefined)
  drive(b,6,0,-1)
  assert.equal(b.notice,'')
  c.advance(.08,cruiseMinutes,b.position)
  assert.ok(c.speed>0)
})

test('the quay, banks and fountain cannot be crossed at speed, including on a slow frame',()=>{
  for(const [heading,label] of [[-Math.PI/2,'水秀设备'],[2.025,'钓台'],[-.98,'岸边']]){
    const boat=new Launch()
    boat.heading=heading
    for(let i=0;i<440&&!boat.notice;i++){
      boat.advance(.115,0,1,false,.69)
      const p=boat.position
      assert.ok(inside(p.x,p.z,water[0]))
      assert.ok(!inside(p.x,p.z,fountainLot))
      assert.ok(!islands.some(a=>inside(p.x,p.z,a)))
      assert.ok(p.x>bounds.west&&p.x<bounds.east&&p.z>bounds.north&&p.z<bounds.south)
      assert.equal(obstruction(p,boat.heading),undefined)
    }
    assert.equal(boat.notice,label)
    const impact={...boat.position}
    drive(boat,5,0,-1)
    assert.ok(distance(impact,boat.position)>6,label)
    assert.equal(boat.notice,'')
  }
  assert.ok(cameraReach({x:83,z:-492},11,0)<.6)
  assert.equal(cameraReach(mooring,-11,0),1)
})
