import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { buildings, inside, local, segments, streets } from '../src/geo/city.ts'
import { cuts, depth, edge, inner, outer, outline, profile, rampExit, settle, soffit, sunkHeight, tunnels } from '../src/game/underpass.ts'
import { groundHeight } from '../src/game/town.ts'
import { layout } from '../src/game/layout.ts'
import { cameraClearance, constrain, isClear, roomFor, sheltered } from '../src/game/physics.ts'
import { clearance, overlap } from '../src/game/contact.ts'
import { advance, pose, startDrive, startsAround } from '../src/game/traffic.ts'
import { alongRail, railLocation, RailTrip } from '../src/game/rail.ts'
import { Motion } from '../src/game/motion.ts'
import { fresh } from '../src/game/progress.ts'
import { route } from '../src/game/navigation.ts'
import { distance, randomGenerator } from '../src/game/math.ts'

layout()
const middle=t=>t.at((t.open+t.close)/2)
const low=p=>({x:p.x,z:p.z,y:-depth})
const gapTo=(p,line)=>{
  let best=Infinity
  segments(line,(x,z,u,v,l)=>{
    const t=Math.max(0,Math.min(1,((p.x-x)*(u-x)+(p.z-z)*(v-z))/(l*l)))
    best=Math.min(best,Math.hypot(p.x-x-t*(u-x),p.z-z-t*(v-z)))
  })
  return best
}

test('the deck carries the railway and the street, with drivable ramps on both sides',()=>{
  const rail=streets.find(r=>r[0]===393505980)[6],road=streets.find(r=>r[0]===236360340)
  assert.ok(soffit+depth>=4.5)
  for(const t of tunnels){
    assert.ok(Math.abs(t.close-t.open-160)<1e-6)
    for(let s=t.from;s<t.to;s+=.5)assert.ok(Math.abs(profile(t,s+.5)-profile(t,s))/.5<.066)
    for(const s of [t.open,t.close])for(const off of [-outer,0,outer]){
      const p=edge(t.at(s),off)
      assert.ok(gapTo(p,rail)>3.2,`rail ${gapTo(p,rail)}`)
      assert.ok(gapTo(p,road[6])>road[3]+1.4,`street ${gapTo(p,road[6])-road[3]}`)
    }
    // The open ramps never cut into another road.
    for(const p of t.stations)if(p.s<t.open||p.s>t.close)for(const off of [-outer,outer]){
      const q=edge(p,off)
      for(const [id,,rank,r,,,line] of streets)if(!t.ways.includes(id)&&rank)
        assert.ok(gapTo(q,line)>r+.5,`${id} at ${p.s-t.open}`)
    }
  }
})

test('the lots leave a pavement beside the retaining walls',()=>{
  for(const t of tunnels)for(const p of t.stations)for(const off of p.s>t.open&&p.s<t.close?[-outer,0,outer]:[-10,-8,-outer,0,outer]){
    const q=edge(p,off)
    assert.ok(!buildings.some(b=>q.x>b.x1&&q.x<b.x2&&q.z>b.z1&&q.z<b.z2&&inside(q.x,q.z,b.p)),`${p.s} ${off}`)
  }
})

test('the same map position has a street above and a carriageway below',()=>{
  for(const t of tunnels){
    const p=middle(t),deep=low(p)
    assert.ok(Math.abs(groundHeight({x:p.x,z:p.z}))<.01)
    assert.ok(Math.abs(groundHeight(deep)+depth)<1e-6)
    // The lining stops only the people inside it.
    const wall=edge(p,inner)
    assert.ok(isClear({x:wall.x,z:wall.z},.35))
    assert.ok(!isClear(low(wall),.35))
    assert.ok(sheltered(deep)&&!sheltered({x:p.x,z:p.z}))
    const car={center:deep,heading:p.a,width:1.9,long:4.9},above={...car,center:{x:p.x,z:p.z}}
    assert.ok(roomFor(car))
    assert.ok(roomFor({...car,width:2.5,long:11,height:3.42}))
    assert.ok(!roomFor({...car,heading:p.a+1.5,long:11.6}))
    assert.equal(clearance(car,above),Infinity)
    assert.ok(!overlap(deep,.4,above)&&overlap(deep,.4,car))
    // The follow camera stays below the deck and the street one above it.
    assert.ok(cameraClearance(deep,-depth+1.7,0,6,0)<.6)
    assert.equal(cameraClearance(p,1.7,0,6,0),1)
  }
})

test('parapets keep people on the street out of the cuts',()=>{
  for(const t of tunnels)for(let s=t.from+6;s<t.to-6;s+=3.7){
    if(s>t.open-1&&s<t.close+1)continue
    for(const side of [-1,1]){
      const at=t.at(s),p=edge(at,side*(outer+1))
      const step=local({x:0,z:0},at.a,-side*.1,0)
      for(let i=0;i<40;i++){p.x+=step.x;p.z+=step.z;constrain(p,.34)}
      assert.ok(Math.abs(groundHeight(p))<.2,`fell in at ${s}`)
    }
  }
  for(const t of tunnels)for(const s of [t.open,t.close]){
    const a=t.at(s),p=t.at(s+(s===t.open?3:-3)),q={x:p.x,z:p.z}
    const step=local({x:0,z:0},a.a,0,s===t.open?-.1:.1)
    for(let i=0;i<50;i++){q.x+=step.x;q.z+=step.z;constrain(q,.34);settle(q)}
    assert.ok(groundHeight(q)>-.1)
  }
})

test('a car and a pedestrian travel the length of both tubes and come up again',()=>{
  for(const t of tunnels)for(const transport of ['car','foot']){
    const start=t.at(t.from-12),state=fresh()
    Object.assign(state,{position:{x:start.x,z:start.z},heading:start.a,yaw:Math.PI-start.a,transport})
    const m=new Motion(state)
    let deepest=0,last=0
    for(let i=0;i<12000;i++){
      // Aim at a point farther along the centre line.
      const p=state.position
      let s=t.from,best=Infinity
      for(const q of t.stations)if(distance(p,q)<best){best=distance(p,q);s=q.s}
      if(s>=t.to-1)break
      const aim=t.at(Math.min(t.to+6,s+12)),want=Math.atan2(aim.x-p.x,aim.z-p.z)
      if(transport==='car'){
        const e=Math.atan2(Math.sin(want-state.heading),Math.cos(want-state.heading))
        m.move(1/60,i/60,Math.max(-1,Math.min(1,-e*4)),m.speed<11?1:0,false)
      }else{state.yaw=Math.PI-want;m.move(1/60,i/60,0,1,true)}
      const h=groundHeight(p)
      assert.ok(Math.abs(h-last)<.06,`${transport} jumped from ${last} to ${h}`)
      last=h;deepest=Math.min(deepest,h)
    }
    assert.ok(deepest<-depth+.01,`${transport} reached ${deepest}`)
    assert.ok(Math.abs(last)<.05,`${transport} ended at ${last}`)
  }
})

test('lane traffic follows the ramps while the street above stays level',()=>{
  const rnd=randomGenerator(5)
  for(const t of tunnels){
    const entry=startsAround(t.at(t.from-20),true).filter(e=>e.lane.id===t.ways[0]).sort((a,b)=>distance(a,t.at(t.from-20))-distance(b,t.at(t.from-20)))[0]
    for(const slot of [.1,.5,.9]){
      const d={...startDrive(entry,false,()=>slot)}
      let before=pose(d),deepest=0
      for(let i=0;i<1200;i++){
        if(!advance(d,.4,rnd)||!t.ways.includes(d.lane.id))break
        const p=pose(d)
        assert.ok(Math.abs((p.y??0)-(before.y??0))<.06)
        assert.ok(isClear(p,1.25),`bus hits the lining at ${p.x},${p.z}`)
        deepest=Math.min(deepest,p.y??0);before=p
      }
      assert.ok(deepest<-depth+.01)
    }
    const above=startsAround(middle(t),true).find(e=>e.lane.id===236360340)
    if(above)assert.ok(!pose(startDrive(above,false,rnd)).y)
  }
})

test('the train only brakes for somebody on the track itself',()=>{
  for(const t of tunnels){
    // Where the tube passes directly below the rails.
    let p=t.at(t.open)
    for(let s=t.open;s<t.close;s+=.25)if(railLocation(t.at(s)).distance<railLocation(p).distance)p=t.at(s)
    assert.ok(railLocation(p).distance<.3)
    const run=q=>{
      const trip=new RailTrip()
      trip.at=railLocation(p).at-30;trip.velocity=10
      for(let i=0;i<30;i++)trip.update(q,1/30)
      return trip
    }
    const street={x:p.x,z:p.z},below=low(p)
    assert.ok(run(street).velocity<run(below).velocity-2)
    const trip=new RailTrip();trip.at=railLocation(p).at+20
    trip.keepClear(below);assert.deepEqual(below,low(p))
    trip.keepClear(street);assert.ok(distance(street,p)>1)
    assert.ok(alongRail(trip.at))
  }
})

test('walking routes go round the cuts and lead out of them',()=>{
  const crosses=path=>{
    for(let i=1;i<path.length;i++){
      const n=Math.ceil(distance(path[i-1],path[i])/.5)
      for(let j=0;j<=n;j++){
        const x=path[i-1].x+(path[i].x-path[i-1].x)*j/n,z=path[i-1].z+(path[i].z-path[i-1].z)*j/n
        if(cuts.some(c=>inside(x,z,c)))return true
      }
    }
    return false
  }
  for(const t of tunnels){
    // From one outer pavement to the other, across both carriageways.
    const other=tunnels.find(o=>o!==t),s=t.close+40,a=edge(t.at(s),-(outer+1.6))
    const facing=other.stations.reduce((p,q)=>distance(q,a)<distance(p,a)?q:p)
    const b=edge(facing,-(outer+1.6))
    const path=route(a,b)
    assert.ok(path.length>1&&!crosses(path))
    const down=t.at(t.open-40),out=route({...down,y:profile(t,t.open-40)},a)
    assert.ok(out.length>2)
    assert.ok(rampExit(low(middle(t))).length>4)
    assert.equal(rampExit({x:middle(t).x,z:middle(t).z}),undefined)
  }
})

test('a rider who hits the lining stays on the lower level',()=>{
  for(const t of tunnels){
    const p=middle(t),state=fresh(),heading=p.a+1.15
    Object.assign(state,{position:low(p),heading,yaw:Math.PI-heading,transport:'scooter'})
    const m=new Motion(state)
    m.rider.velocity=11
    m.walker.capture=center=>{
      const at=(x,y,z)=>{const q=local(center,heading,x,z);return new Vector3(q.x,groundHeight(center)+y,q.z)}
      const side=s=>({
        arm:[at(.196*s,1.484,-.156),at(.326*s,1.267,-.128),at(.274*s,1.12,.082),at(.248*s,1.045,.189)],
        leg:[at(.094*s,.994,-.17),at(.214*s,.783,.125),at(.19*s,.417,.11),at(.201*s,.337,.239)],
      })
      return {left:side(1),right:side(-1),scale:1,head:at(0,1.725,0)}
    }
    let fell=false
    for(let i=0;i<600;i++){
      m.move(1/60,i/60,0,i<20?1:0,false)
      assert.ok(Math.abs(groundHeight(state.position)+depth)<.01)
      const fall=m.reaction?.ragdoll
      if(fall){
        fell=true
        for(const j of fall.joints)assert.ok(j.p.y>-depth-.1&&j.p.y<-depth+2.6,`joint at ${j.p.y}`)
      }
    }
    assert.ok(fell)
    assert.ok(sunkHeight(state.position)<-5)
  }
})
