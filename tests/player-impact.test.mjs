import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { local } from '../src/geo/city.ts'
import { clearance, overlap } from '../src/game/contact.ts'
import { Motorist, tipLimit } from '../src/game/driving.ts'
import { distance, randomGenerator } from '../src/game/math.ts'
import { Motion } from '../src/game/motion.ts'
import { pedestrian, reactionPose } from '../src/game/pedestrian.ts'
import { isClear, roomFor, wall } from '../src/game/physics.ts'
import { fresh, readState } from '../src/game/progress.ts'
import { StreetImpacts } from '../src/game/streetImpacts.ts'
import { strikePlayer, yieldToPlayer } from '../src/game/trafficContact.ts'

const pi=Math.PI,rates=[12,60,144],rides=['bicycle','scooter']
const at=(x,z)=>({x:2000-x,z:-1200-z})
function traffic(x,z,speed=12,kind='car',heading=pi){
  const [mass,width,long]=kind==='bus'?[11400,2.55,12]:kind==='scooter'?[184,.72,1.859]:[1530,1.84,4.85]
  return {center:at(x,z),width,long,heading,motion:{mass,speed,motor:new Motorist(mass),stopLight:0}}
}

// A straight lane with the same contact order as the game. Keep the
// approaching driver in lane until an impulse takes over from the path.
function fixture(kind,others=[],fps=60,speed=0,wet=0,heading=pi){
  const s=fresh(),dt=1/fps
  s.position=at(0,0);s.transport=kind;s.heading=heading;s.yaw=pi-heading
  const p=new Motion(s),street=new StreetImpacts(others),hits=[],events=[]
  p.rider.wetness=wet;p.rider.velocity=speed
  p.traffic=p.streetUsers=others
  p.afterStep=(dt,body,parked)=>street.step(dt,wet,body,parked)
  p.onKnock=hit=>hits.push(hit)
  let t=0
  function tick(car,throttle=0){
    const event=p.move(dt,t+=dt,0,throttle,false)
    if(event)events.push(event)
    street.finish(dt,wet,s.position,p.body,p.ride,p.exposed)
    const hero=p.exposed
    if(hero&&car&&!car.motion.motor.detached){
      const v=car.motion.speed
      car.motion.speed=yieldToPlayer(car,hero,v,dt,wet)
      const next={...car,center:local(car.center,car.heading,0,(v+car.motion.speed)*.5*dt)}
      if(!strikePlayer(car,next,hero,dt,wet,v)){
        if(clearance(next,hero)>=0)car.center=next.center
        else car.motion.speed=0
      }
    }
    p.resolveImpact()
  }
  return {s,p,tick,hits,events}
}

test('traffic brakes for visible walkers and riders, including on wet roads',()=>{
  for(const kind of ['foot',...rides])for(const fps of rates)for(const wet of [0,1]){
    const car=traffic(0,-22)
    const {p,hits,tick}=fixture(kind,[car],fps,0,wet)
    for(let i=0;i<fps*5;i++)tick(car)
    assert.equal(hits.length,0)
    assert.equal(p.transport,kind)
    assert.ok(clearance(car,p.exposed)>.75&&car.motion.speed<.07)
  }
  const {p}=fixture('car')
  assert.equal(p.exposed,undefined)
  assert.equal(p.body.kind,'car')
})

test('a light bumper touch causes one evasive step, not a launch or a fall',()=>{
  const car=traffic(0,-3,3)
  const {s,p,hits,events,tick}=fixture('foot',[car])
  for(let i=0;i<120;i++)tick(car)
  assert.equal(hits.length,1)
  assert.equal(hits[0].fall,false)
  assert.equal(hits[0].lift,0)
  assert.ok(!events.includes('land')&&!p.recovering&&Math.abs(s.position.x-2000)>1)
})

test('a late crossing knocks the player down once, with more sliding on a wet road',()=>{
  for(const fps of rates){
    let dry=0
    for(const wet of [0,1]){
      const car=traffic(0,-5)
      const {s,p,hits,events,tick}=fixture('foot',[car],fps,0,wet)
      let peak=0,down=0,rise=0
      for(let i=0;i<fps*5;i++){
        tick(car)
        assert.ok(clearance(car,p.exposed)>=-1e-6)
        if(!p.reaction)continue
        const pose=reactionPose(p.reaction)
        peak=Math.max(peak,p.reaction.lift)
        down=Math.max(down,pose.down)
        rise=Math.max(rise,pose.rise)
        assert.equal(p.jump(),false)
        assert.equal(p.toggleRide(),false)
        assert.equal(p.guide(at(0,30)),false)
      }
      const length=distance(at(0,0),s.position)
      if(!wet){
        dry=length
        assert.ok(dry>4.9&&dry<5.6)
      }else assert.ok(length>dry+1)
      assert.ok(car.motion.motor.detached&&car.motion.motor.speed<.05)
      assert.ok(peak>.015&&peak<.25&&down===1&&rise>.96)
      assert.equal(hits.length,1)
      assert.deepEqual(events,['land'])
      assert.ok(!p.recovering&&p.jump())
    }
  }
})

test('a pedestrian braces in the impact direction without a half-turn on a rear strike',()=>{
  for(const heading of [0,pi]){
    const car=traffic(0,-5)
    const {p,tick,s}=fixture('foot',[car],60,0,0,heading)
    for(let i=0;i<18;i++)tick(car)
    assert.ok(p.reaction?.fall)
    assert.equal(p.reaction.forward,heading===pi)
    assert.ok(Math.cos(s.heading-heading)>.98)
    // Legs can swivel clear of the bumper without reversing the fall.
    for(let i=0;i<40;i++){
      tick(car)
      assert.ok(Math.cos(s.heading-heading)>0)
    }
  }
})

test('a stationary rider loses balance more readily in a surprise rear impact',()=>{
  for(const [kind,dv] of [['scooter',3.85],['bicycle',3.05]]){
    const {p}=fixture(kind)
    p.rider.velocity=dv
    p.rider.receive(0,-dv,0)
    assert.equal(p.rider.unseat,undefined)
    p.rider.receive(0,dv,0)
    p.resolveImpact()
    assert.ok(p.reaction?.ejected&&!p.reaction.forward)
    assert.equal(p.transport,'foot')
  }
})

test('an off-lane impact interrupts walking directions, sprint and jumping',()=>{
  const car=traffic(0,-3.4,13)
  const {p,tick,s,hits}=fixture('foot',[car])
  car.motion.motor.dislodge(13,0,0,1)
  assert.ok(p.guide(at(0,14)))
  assert.ok(p.jump())
  for(let i=0;i<15&&!p.recovering;i++)tick()
  assert.ok(p.reaction?.fall&&p.reaction.lift>0)
  assert.ok(!p.guiding&&!p.running&&p.speed===0)
  for(let i=0;i<300;i++)tick()
  assert.equal(hits.length,1)
  assert.ok(!p.recovering&&isClear(s.position,.341))
})

test('both types of rider can be rear-ended, sideswiped or hit head-on at low and high fps',()=>{
  for(const kind of rides)for(const yaw of [0,-pi/2,pi]){
    let rest,frame
    for(const fps of rates){
      const car=traffic(0,-5)
      const {s,p,hits,events,tick}=fixture(kind,[car],fps,0,0,pi+yaw)
      let peak=0,tilted=false,separate=false
      for(let i=0;i<fps*6;i++){
        tick(car)
        if(!p.loose)continue
        const b=p.loose
        assert.equal(p.transport,'foot')
        assert.notEqual(s.position,b.body.center)
        assert.ok(clearance(car,b.body)>=-1e-5&&clearance(car,p.exposed)>=-1e-5)
        if(p.reaction){
          peak=Math.max(peak,p.reaction.lift)
          tilted||=Math.abs(b.motor.fallAngle)>.08&&Math.abs(b.motor.fallAngle)<1.38
          separate||=b.motor.speed>.5&&distance(s.position,b.body.center)>.9
          assert.ok(!p.byVehicle&&!p.toggleRide(kind))
        }
      }
      assert.equal(hits.length,1)
      assert.deepEqual(events,['land'])
      assert.ok(hits[0].ejected&&p.parked.fallen)
      if(yaw===0)assert.equal(hits[0].forward,false)
      if(yaw===pi)assert.equal(hits[0].forward,true)
      assert.ok(peak>.12&&peak<.5&&tilted&&separate)
      assert.ok(!p.recovering&&!p.loose.moving)
      assert.equal(Math.abs(p.loose.motor.fallAngle),tipLimit(kind==='bicycle'))
      assert.ok(!overlap(s.position,.341,p.body))
      if(rest){
        assert.ok(distance(s.position,rest)<.16)
        assert.ok(distance(p.body.center,frame)<.16)
      }else{rest={...s.position};frame={...p.body.center}}
    }
  }
})

test('a hard front-wheel stop ejects the rider and transfers momentum to a parked car',()=>{
  const distances=[]
  for(const [kind,speed] of [['scooter',16],['bicycle',8.32]]){
    const car=traffic(0,5,0)
    car.motion.parked=true
    const {p,s,tick,hits}=fixture(kind,[car],60,speed)
    for(let i=0;i<300;i++)tick()
    assert.ok(hits[0].forward)
    distances.push(distance(car.center,at(0,5)))
    assert.ok(car.motion.motor.detached&&distances.at(-1)>.01)
    assert.ok(!p.recovering&&!p.loose.moving&&Math.abs(p.loose.spin)>1)
    assert.ok(clearance(car,p.body)>=0&&clearance(car,p.exposed)>=0&&!overlap(s.position,.341,p.body))
    assert.ok(!JSON.stringify(s).includes('"motor"'))
    const state=readState(JSON.stringify(s)),loaded=new Motion(state)
    assert.equal(loaded.transport,'foot')
    assert.equal(loaded.parked.fallen,p.parked.fallen)
    assert.deepEqual(loaded.body.center,p.body.center)
    assert.equal(loaded.body.heading,p.body.heading)
    assert.equal(loaded.loose.motor.fallAngle,p.loose.motor.fallAngle)
    assert.ok(!loaded.recovering&&!loaded.loose.moving&&!overlap(state.position,.341,loaded.body))
    // Approach the frame, lift it and set off without the previous skid.
    state.position=local(loaded.body.center,loaded.body.heading,1.52,0)
    assert.equal(loaded.byVehicle,kind)
    assert.ok(loaded.toggleRide(kind))
    assert.ok(loaded.ride&&!loaded.parked&&!loaded.loose)
    assert.equal(loaded.rider.speed,0)
    loaded.move(.05,6,0,1,false)
    assert.ok(loaded.speed>0&&!loaded.recovering)
  }
  assert.ok(distances[0]>distances[1]*3)
})

test('grip and closing impulse distinguish a bump from a fall on a wet surface',()=>{
  const barrier={center:at(0,1.195),heading:pi,width:12,long:.06}
  for(const [kind,v] of [['bicycle',3.25],['scooter',4.1]])for(const wet of [0,1]){
    const {p,tick}=fixture(kind,[barrier],60,v,wet)
    for(let i=0;i<60;i++)tick()
    assert.equal(p.recovering,!!wet)
    assert.equal(p.ride,!wet)
    if(wet)assert.ok(p.reaction.ejected&&p.reaction.forward)
    else assert.ok(p.speed<.01&&!p.loose)
  }
})

test('a direct bike–pedestrian impact can take both people off their feet',()=>{
  for(const kind of rides){
    const w=pedestrian(at(0,1.57))
    const {p,tick}=fixture(kind,[w],60,kind==='bicycle'?8.32:16.67)
    for(let i=0;i<18;i++)tick()
    assert.ok(p.reaction?.ejected&&w.reaction?.fall)
    for(let i=0;i<360;i++)tick()
    assert.ok(!w.reaction&&!p.recovering&&p.parked?.fallen)
    assert.ok(!overlap(w.center,w.width*.5,p.body))
  }
})

test('a turning bus sweeps its front corner without turning a lane bend into an excessive impulse',()=>{
  const bus=traffic(0,0,3,'bus'),w=pedestrian(at(1.92,5.8))
  const next={...bus,center:at(0,.31),heading:pi+.26}
  assert.ok(clearance(bus,w)>0&&clearance(next,w)<0)
  assert.ok(strikePlayer(bus,next,w,.11,0))
  const gap=clearance(bus,w)
  assert.ok(gap>=0&&gap<.001)
  assert.ok(bus.heading>pi&&bus.heading<next.heading)
  assert.ok(w.reaction&&!w.reaction.fall&&Math.hypot(w.vx,w.vz)<3)
})

test('oblique impacts leave the player and frame clear of long vehicles and each other',()=>{
  const random=randomGenerator(23117)
  let thrown=0
  for(let n=0;n<96;n++){
    const kind=rides[n%2],fps=rates[n%3]
    const front=n%4<2
    const car=traffic(random(-1.8,1.8),front?8.5:-8.7,front?0:random(6,15),'bus',front?random(1.9,4.4):pi)
    car.motion.parked=front
    const {p,s,hits,tick}=fixture(kind,[car],fps,front?(kind==='bicycle'?8.3:16):random(0,3),random(),front?pi:random(0,2*pi))
    for(let i=0;i<fps*6;i++)tick(front?undefined:car,front&&!hits.length?1:0)
    if(!hits.some(hit=>hit.ejected))continue
    thrown++
    assert.ok(p.loose&&p.parked?.fallen)
    assert.ok(!p.recovering&&!p.loose.moving&&isClear(s.position,.34))
    assert.ok(clearance(car,p.body)>=-1e-5&&clearance(car,p.exposed)>=-1e-5)
    assert.ok(clearance(p.body,p.exposed)>=-1e-5)
    assert.ok(Number.isFinite(s.heading+p.body.heading))
  }
  assert.ok(thrown>58)
})

test('an oblique bus impact leaves room for the rider to clear the frame',()=>{
  for(const [kind,x,z,heading,speed,approach,wet] of [
    ['bicycle',-.9,-7.442,5.705,.678,7.354,.538],
    ['scooter',-.338,-8.584,5.679,1.225,10.045,.52]
  ])for(const rate of rates){
    const bus=traffic(x,z,approach,'bus')
    const {p,tick,events}=fixture(kind,[bus],rate,speed,wet,heading)
    p.walker.capture=seated(kind,heading)
    for(let i=0;i<rate*5;i++){
      tick(bus)
      if(!p.loose)continue
      assert.ok(clearance(bus,p.exposed)>=-.001&&clearance(bus,p.body)>=-.001)
      if(p.reaction&&p.reaction.age<=.76)continue
      assert.ok(clearance(p.body,p.exposed)>=-.001)
      for(const j of p.reaction?.ragdoll.joints??[])assert.ok(!overlap(j.p,j.radius*.5,bus))
    }
    assert.deepEqual(events,['land'])
    assert.ok(p.loose.solid&&!p.loose.moving&&!p.recovering)
  }
})

test('a front wheel stopping at a bumper releases the rider without snapping the neck or hips',()=>{
  for(const kind of rides)for(const fps of [60,120,144]){
    const car=traffic(0,5,0)
    car.motion.parked=true
    const {p,tick,s,hits}=fixture(kind,[car],fps,kind==='bicycle'?8.3:16)
    p.walker.capture=seated(kind,pi)
    let previous,frames=0
    for(let i=0;i<fps;i++){
      tick()
      const r=p.reaction,f=r?.ragdoll
      if(!f)continue
      if(r.age>.18)break
      const root=new Vector3(s.position.x,0,s.position.z)
      const head=f.skull.p.clone().sub(root),hip=f.pelvis.p.clone().sub(root)
      if(previous){
        assert.ok(head.distanceTo(previous.head)*fps<13)
        assert.ok(hip.distanceTo(previous.hip)*fps<13)
        assert.ok(f.up.angleTo(previous.up)*fps<20)
      }
      assert.ok(f.up.y>.45)
      previous={head,hip,up:f.up.clone()}
      frames++
    }
    assert.ok(frames>fps*.12&&hits.length===1&&hits[0].ejected)
  }
})

test('landing alongside a thin wall keeps both head and boots on the near side',()=>{
  wall(2000,-1203,24,.09,1.3)
  for(const kind of rides)for(const fps of rates){
    const {p,s,tick}=fixture(kind,[],fps,kind==='bicycle'?8.32:16)
    for(let i=0;i<fps;i++)tick()
    assert.ok(p.reaction?.ejected&&p.reaction.forward&&p.parked?.fallen)
    assert.ok(roomFor(p.body)&&isClear(s.position,.34))
    for(const z of [-.66,0,.72]){
      const end=local(s.position,s.heading,0,z)
      assert.ok(isClear(end,.225)&&end.z>-1203)
    }
    p.resetTransport()
    assert.ok(!p.loose&&!p.parked&&!p.recovering)
  }
})

// Approximate the measured contact pose in metres. These input points
// deliberately retain the offset from the centre of the wheelbase.
function seated(kind,heading){
  return center=>{
    const bicycle=kind==='bicycle'
    const side=s=>{
      const p=(x,y,z)=>{
        const q=local(center,heading,x*s,z)
        return new Vector3(q.x,y,q.z)
      }
      return bicycle?{
        arm:[p(.195,1.43,-.167),p(.305,1.203,-.138),p(.245,1.098,.095),p(.214,1.045,.213)],
        leg:[p(.094,.979,-.302),p(.163,.698,-.052),p(.139,.456,-.326),p(.15,.376,-.197)]
      }:{
        arm:[p(.196,1.484,-.156),p(.326,1.267,-.128),p(.274,1.12,.082),p(.248,1.045,.189)],
        leg:[p(.094,.994,-.17),p(.214,.783,.125),p(.19,.417,.11),p(.201,.337,.239)]
      }
    }
    return {left:side(1),right:side(-1),scale:1,head:new Vector3(center.x,bicycle?1.635:1.725,center.z)}
  }
}

test('a falling rider clears the handlebars and rolls off a loaded shoulder before standing',()=>{
  for(const [kind,v] of [['bicycle',8.3],['scooter',16]])for(const rate of rates){
    const car=traffic(0,kind==='bicycle'?5:6,0)
    car.motion.parked=true
    const {s,p,events,tick}=fixture(kind,[car],rate,v)
    p.walker.capture=seated(kind,pi)
    let inverted=0,peak=0,low=Infinity,high=0,legs=0
    for(let i=0;i<rate*6;i++){
      tick()
      const f=p.reaction?.ragdoll
      if(!f)continue
      if(f.up.y<-.5)inverted+=1/rate
      peak=Math.max(peak,f.pelvis.p.y)
      low=Math.min(low,f.pelvis.p.y)
      if(f.landed)high=Math.max(high,f.up.y)
      if(p.reaction.age>.76){
        for(const j of f.joints){
          assert.ok(!overlap(j.p,j.radius*.5,car))
          assert.ok(j.p.y>=j.floor-1e-5)
        }
        legs=Math.max(legs,f.sides[0].leg.tip.p.distanceTo(f.sides[1].leg.tip.p))
      }
    }
    assert.ok(peak>.9&&peak<1.85&&low<.36&&high>.93)
    assert.ok(inverted<.56&&legs>.2)
    assert.deepEqual(events,['land'])
    assert.ok(!p.recovering&&p.loose.solid&&!overlap(s.position,.341,p.body))
  }
})
