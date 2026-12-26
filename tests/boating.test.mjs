import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Launch, mooring, obstruction, cameraReach, bridgeRoom } from '../src/game/boating.ts'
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
    const hit=under(b,0)
    drive(hit,6)
    assert.equal(hit.notice,'桥墩',b.name)
    assert.ok(Math.abs(hit.speed)<.5,b.name)
  }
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
