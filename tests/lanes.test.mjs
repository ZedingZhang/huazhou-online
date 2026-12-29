import { test } from 'node:test'
import assert from 'node:assert/strict'
import { AreaIndex, bounds, buildings, inside, local, segments, streets } from '../src/geo/city.ts'
import { carriageway, edgeLine, laneLayout, medianLine } from '../src/game/lanes.ts'
import { approachDividers, approachLanes, arms, bridgeHead } from '../src/game/jucheng.ts'
import { advance, pose, startDrive, startsAround } from '../src/game/traffic.ts'
import { angleDiff, randomGenerator } from '../src/game/math.ts'

const roads=streets.filter(r=>r[2]===2||r[2]===3)
const ring=1396734522
const car=1.84/2,bus=2.55/2

test('lanes fill the carriageway evenly between the median and the edge line',()=>{
  for(const road of roads){
    const [id,name,rank,,one]=road,{centres,dividers,radius}=laneLayout(road)
    assert.equal(radius,carriageway(road))
    assert.equal(dividers.length,centres.length-1)
    const inner=one?edgeLine-radius:rank===3?medianLine:0
    const edges=[inner,...dividers,radius-edgeLine]
    centres.forEach((c,i)=>{
      const width=edges[i+1]-edges[i]
      assert.ok(width>2.85&&width<4.3,`${id} ${name} ${width}`)
      assert.ok(Math.abs(c-(edges[i]+edges[i+1])/2)<1e-9)
    })
  }
})

test('lane counts match the class of road and its divided or undivided layout',()=>{
  const count=name=>[...new Set(roads.filter(r=>r[1]===name).map(r=>laneLayout(r).centres.length))]
  for(const name of ['中山路','民主路','民主桥'])assert.deepEqual(count(name),[1],name)
  for(const name of ['橘城南路','梅石中路','下郭大桥','北岸大桥','橘城中路','北京西路','鼓楼环岛'])assert.deepEqual(count(name),[2],name)
  for(const name of ['化州大桥','北京桥','机场大道'])assert.deepEqual(count(name),[3],name)
})

test('Jichang Avenue is six lanes throughout, underpass included, and clear of buildings',()=>{
  const tubes=[868342846,1227066809]
  const avenue=roads.filter(r=>r[1]==='机场大道'||tubes.includes(r[0]))
  assert.equal(avenue.length,6)
  const index=new AreaIndex(32)
  for(const b of buildings)index.add(b,b.x1,b.z1,b.x2,b.z2)
  for(const road of avenue){
    const {centres,radius}=laneLayout(road)
    assert.equal(centres.length,3)
    // Both the carriageway and a usable footpath must stay unobstructed.
    segments(road[6],(x,z,u,v,l)=>{
      const a=Math.atan2(u-x,v-z)
      for(let d=0;d<l;d+=2)for(const side of [-radius-1.2,-radius,0,radius]){
        const p=local({x,z},a,side,d)
        for(const b of index.at(p.x,p.z))assert.ok(!inside(p.x,p.z,b.p),`building ${b.id} on ${road[0]}`)
      }
    })
  }
})

test('the bridgehead lanes line up with the three signal heads and the lane board',()=>{
  const {heads}=arms.find(a=>a.bikeBox)
  assert.equal(approachLanes.length,heads.length)
  approachLanes.forEach((x,i)=>assert.ok(Math.abs(x-heads[i])<.15))
  // Paint and traffic must share one position for each lane at the line.
  const starts=startsAround(bridgeHead,true).filter(e=>e.lane.id===arms[0].id)
  for(const [i,x] of approachLanes.entries()){
    const {lane}=starts[0],drive={lane,at:lane.len/2,bike:false,slot:(i+.5)/3}
    const p=pose(drive),a=bridgeHead.a
    assert.ok(Math.abs((p.x-bridgeHead.x)*Math.cos(a)-(p.z-bridgeHead.z)*Math.sin(a)-x)<.1)
  }
  assert.ok(approachDividers.every((x,i)=>x<approachLanes[i]&&x>approachLanes[i+1]))
})

test('cars and buses stay between the lines, and turn from the matching lane',()=>{
  const rnd=randomGenerator(5521),layouts=new Map(roads.map(r=>[r[0],laneLayout(r)]))
  const seen=new Set(),used=new Set()
  let turns=0
  for(let x=bounds.west;x<bounds.east;x+=155)for(let z=bounds.north;z<bounds.south;z+=151){
    for(const entry of startsAround({x,z},true)){
      if(seen.has(entry))continue
      seen.add(entry)
      const {lane}=entry,{centres,dividers,radius}=layouts.get(lane.id)
      const drive=startDrive(entry,false,rnd)
      const index=Math.min(centres.length-1,Math.floor(drive.slot*centres.length))
      // Halfway along a straight stretch the corner blends have finished.
      const p=pose({...drive,prev:undefined,next:undefined})
      const right=-((p.x-lane.start.x)*Math.cos(lane.a)-(p.z-lane.start.z)*Math.sin(lane.a))
      assert.ok(Math.abs(right-centres[index])<1e-6)
      const half=lane.rank===3?bus:car
      for(const d of dividers)assert.ok(Math.abs(right-d)>half,`${lane.id} straddles a lane line`)
      assert.ok(right+half<radius)
      if(!lane.one)assert.ok(right-half>0)
      used.add(centres.length+':'+index)
      if(centres.length<2||lane.id===ring||!drive.next)continue
      const angle=angleDiff(lane.a,drive.next.a)
      if(Math.abs(angle)<=.64)continue
      const fits=next=>{
        const t=angleDiff(lane.a,next.a)
        return !(t>.64&&index>0||t<-.64&&index<centres.length-1)
      }
      const others=lane.end.out.filter(n=>n.end!==lane.start)
      if(others.some(fits)){assert.ok(fits(drive.next));turns++}
    }
  }
  assert.deepEqual([...used].sort(),['1:0','2:0','2:1','3:0','3:1','3:2'])
  assert.ok(turns>20)
})

test('a driver keeps the same lane through a run of one-way road segments',()=>{
  const entry=startsAround(local(bridgeHead,bridgeHead.a,0,-200),true).find(e=>e.lane.id===arms[0].id)
  for(const slot of [.1,.5,.9]){
    const drive={...startDrive(entry,false,()=>slot),at:0}
    for(let i=0;i<400;i++){
      const before=pose(drive)
      if(!advance(drive,.3,()=>.5))break
      const p=pose(drive)
      assert.ok(Math.hypot(p.x-before.x,p.z-before.z)<.45)
      assert.equal(drive.slot,slot)
    }
  }
})
