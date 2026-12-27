import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { BufferGeometry, Float32BufferAttribute, Group, Matrix4, Mesh, Quaternion, Vector3 } from 'three'
import { local } from '../src/geo/city.ts'
import { clearance, crowdsLimbs, crossingLimit, overlap } from '../src/game/contact.ts'
import { carFits, Motorist, vehicleBody } from '../src/game/driving.ts'
import { FallContacts } from '../src/game/fallContacts.ts'
import { pedestrian, knock, advancePedestrian, startFall, walkBack } from '../src/game/pedestrian.ts'
import { isClear, wall } from '../src/game/physics.ts'
import { riseProgress } from '../src/game/ragdoll.ts'
import { spillTrafficRider } from '../src/game/spill.ts'
import { StreetImpacts } from '../src/game/streetImpacts.ts'
import { Motion } from '../src/game/motion.ts'
import { fresh } from '../src/game/progress.ts'
import { strikePlayer } from '../src/game/trafficContact.ts'
import { groundHeight, street } from '../src/game/town.ts'
import { captureFall, clearStanding, skinFall, standingFeet } from '../src/world/fallPose.ts'
import { Footing, orient } from '../src/world/limbs.ts'
import { prepareSkinContacts, registerSkin, skinContacts } from '../src/world/skinContacts.ts'
import { bodyTriangles, sockets } from '../src/world/tailor.ts'
import { headMesh } from '../src/world/headMesh.ts'
import { parse } from './glb.mjs'

const origin={x:2000,z:-1200}
const at=(x=0,z=0)=>local(origin,0,x,z)
const point=(x,y,z)=>new Vector3(origin.x+x,y,origin.z+z)
const push={x:1,z:0}

// Use the shipped skeletons, including shortened neck sockets and fitted
// portraits. CPU skinning lets us test the visible mesh, not just joints.
async function actor(id='man',heading=0,idle=false){
  const {gltf,parts}=await parse(readFileSync(new URL('../src/assets/city/'+id+'.glb',import.meta.url)))
  const body=gltf.scene,root=new Group(),rig={},rest=[]
  root.add(body)
  for(const m of parts)if(m.isSkinnedMesh){
    const g=m.geometry
    g.setIndex(bodyTriangles(id,g.attributes.position,g.index))
  }
  body.traverse(o=>{
    rig[o.name]=o
    if(o.isBone)rest.push([o,o.quaternion.clone()])
  })
  const [,y,z,scale,style]=sockets[id],head=headMesh(style)
  const geometry=new BufferGeometry().setAttribute('position',new Float32BufferAttribute(head.pos,3))
  const face=new Mesh(geometry.setIndex([...head.idx]))
  face.scale.setScalar(scale)
  face.position.set(0,(y+(id==='man'?13:id==='chef-woman'?5:15))*.001,z*.001)
  body.add(face);rig.Head.attach(face)
  if(idle){
    // Match the lowered arms in Person before sampling a walking fall.
    for(const sign of [-1,1]){
      const key=sign===1?'Left':'Right'
      const arm=rig[key+'Arm'],fore=rig[key+'ForeArm']
      orient(arm,fore,arm.getWorldPosition(new Vector3()).add(new Vector3(sign*.169,-1,-.056)))
      orient(fore,rig[key+'Hand'],fore.getWorldPosition(new Vector3()).add(new Vector3(-sign*.063,-1,.35)))
    }
    for(const [bone,q] of rest)q.copy(bone.quaternion)
  }
  root.rotation.y=heading
  root.position.set(origin.x,.008,origin.z)
  const stance=standingFeet(root,rig,1)
  const w=pedestrian(root.position,heading,(p,lift)=>captureFall(root,rig,1,p,lift,id,stance))
  function render(){
    for(const [bone,q] of rest)bone.quaternion.copy(q)
    root.rotation.y=w.heading
    root.position.y=.008+w.reaction.lift
    skinFall(body,rig,w.reaction.ragdoll)
    root.updateMatrixWorld(true)
  }
  function measure(observer){
    const v=new Vector3()
    for(const m of [...parts,face]){
      const g=m.geometry,seen=new Set(g.index.array)
      for(const i of seen)observer(m.getVertexPosition(i,v).applyMatrix4(m.matrixWorld))
    }
  }
  return {w,render,measure,rig,body,root}
}

test('equal oncoming sedans stop without firing one backwards through the pinned player',async()=>{
  const {w}=await actor('man',Math.PI/2,true)
  for(const fps of [12,30,60,120])for(const order of [1,-1]){
    const state={...fresh(),position:at(),heading:Math.PI/2}
    const player=new Motion(state)
    player.exposed.capture=w.capture
    const cars=[order,-order].map(sign=>{
      const motor=new Motorist(1530)
      motor.detached=true
      motor.velocity=12
      return {center:at(0,sign*3.55),heading:sign>0?Math.PI:0,width:1.84,long:4.85,
        motion:{motor,mass:1530,speed:12,stopLight:0}}
    })
    player.traffic=player.streetUsers=cars
    const street=new StreetImpacts(cars)
    player.afterStep=(dt,w)=>street.step(dt,0,w)
    let hit=false,reverse=0
    for(let i=0;i<fps*1.5;i++){
      player.move(1/fps,i/fps,0,0,false)
      street.finish(1/fps,0,state.position,undefined,false,player.exposed)
      player.resolveImpact()
      hit||=!!player.reaction?.ragdoll
      for(const car of cars){
        reverse=Math.max(reverse,-car.motion.motor.velocity)
        assert.ok(clearance(car,player.exposed)>-.001)
      }
    }
    assert.ok(hit&&reverse<.35&&cars.every(c=>c.motion.motor.speed<.1),fps+' fps, reverse '+reverse)
  }
})

test('a blocked pedestrian waits by the wall and resumes walking when the car leaves',()=>{
  const car=vehicleBody('car',at(.1,-1.98),.091),home=at()
  for(const fps of [12,30,60]){
    const w=pedestrian(at(3.1,.15))
    const wall=(p,r)=>p.z+Math.min(r,.35)<origin.z+.55
    const free=(p,r)=>wall(p,r)&&!overlap(p,r,car)
    const d=()=>Math.hypot(w.center.x-home.x,w.center.z-home.z)
    const start=d()
    for(let i=0;i<fps*6;i++){
      const before=d()
      assert.ok(walkBack(w,home,1/fps,free))
      assert.ok(d()<=before&&free(w.center,w.width*.5))
      if(i>fps*3)assert.equal(Math.hypot(w.vx,w.vz),0)
    }
    assert.ok(d()<start-.1&&d()>1)
    for(let i=0;i<fps*3;i++)walkBack(w,home,1/fps,wall)
    assert.ok(d()<.045)
  }
})

test('a standing sleeve clears the player car even when the hip footprint fits',async()=>{
  const {w,rig,measure,body,root}=await actor('fisherman',0,true)
  const car=vehicleBody('car',at(),0)
  car.center.x+=car.width*.509+.28
  const protrusion=()=>{
    root.updateMatrixWorld(true)
    let depth=-Infinity
    measure(p=>{if(p.y>0&&p.y<1.02)depth=Math.max(depth,p.x-origin.x-.28)})
    return depth
  }
  const before=protrusion()
  assert.ok(!overlap(w.center,w.width*.5,car)&&before>.02,'initial depth '+before)
  clearStanding(body,rig,[],car)
  const after=protrusion()
  assert.ok(after<=.001,'remaining depth '+after)
  assert.equal(w.center.x,origin.x)
})

test('the last return stride clears the ground after the car has left contact range',async()=>{
  const {body,root,rig,measure}=await actor('fisherman',0,true)
  body.position.y=-.035
  const lowest=()=>{
    root.updateMatrixWorld(true)
    let y=Infinity
    measure(p=>{y=Math.min(y,p.y-groundHeight(p))})
    return y
  }
  assert.ok(lowest()<-.015)
  clearStanding(body,rig,[],undefined,true)
  assert.ok(lowest()>=0)
})

test('the final stride before a fast impact receives ground support ahead of the bumper',async()=>{
  const {body,root,rig,measure}=await actor('man',0,true)
  const car=vehicleBody('car',at(0,-4.1),0)
  body.position.y=-.035
  clearStanding(body,rig,[car])
  assert.equal(body.position.y,-.035)
  car.motion={speed:11}
  clearStanding(body,rig,[car])
  root.updateMatrixWorld(true)
  let lowest=Infinity
  measure(p=>{lowest=Math.min(lowest,p.y)})
  assert.ok(lowest>=0)
})

test('a support sample on the road accounts for the kerb between vertices',()=>{
  const edge=local(street,street.a,4.7,0),top=local(street,street.a,4.74,0)
  assert.ok(groundHeight(top)>groundHeight(edge))
  const mesh=new Mesh(new BufferGeometry().setAttribute('position',
    new Float32BufferAttribute([0,0,0,.002,0,0,0,0,.002],3)))
  mesh.position.set(edge.x,.013,edge.z)
  const contacts=new FallContacts()
  contacts.prepare(edge,[])
  const offset=skinContacts(mesh,contacts)[0]
  assert.ok(mesh.position.y+offset.y>=groundHeight(top))
})

test('the chin clears the pavement at the oblique corner landing, including the distant portrait',()=>{
  const contacts=new FallContacts()
  const [,,,scale,style]=sockets['hoodie-teen']
  const head=new Group()
  head.name='Head'
  // Local up direction and head height from the 60 fps street corner
  // impact. At this angle the chin falls between the support directions.
  const up=new Vector3(-.027413,.354139,-.912407).normalize()
  head.quaternion.setFromUnitVectors(up,new Vector3(0,1,0))
  head.position.set(-462.86583,.121172,-238.73254)
  contacts.prepare(head.position,[])
  for(const distant of [true,false]){
    const {pos,idx}=headMesh(style,distant)
    const g=new BufferGeometry().setAttribute('position',new Float32BufferAttribute(pos,3))
    const face=new Mesh(g.setIndex([...idx]))
    face.scale.setScalar(scale*.991)
    head.add(face)
    for(const rigid of [false,true]){
      const correction=skinContacts(head,contacts,rigid)[0]
      const p=new Vector3()
      let low=Infinity
      for(const i of new Set(idx)){
        face.getVertexPosition(i,p).applyMatrix4(face.matrixWorld).add(correction)
        low=Math.min(low,p.y-groundHeight(p))
      }
      assert.ok(low>=0&&low<.025,'head clearance '+low)
    }
    head.remove(face)
  }
})

test('both ankles stay over their final footholds as the crouch blends into standing',async()=>{
  for(const id of Object.keys(sockets)){
    const {w,rig,render}=await actor(id,-1.2,true)
    const feet=[rig.LeftFoot,rig.RightFoot]
    const local=bone=>bone.getWorldPosition(new Vector3()).sub(w.center)
      .applyAxisAngle(new Vector3(0,1,0),-w.heading)
    const stance=feet.map(local)
    knock(w,0,32,{x:-1,z:0})
    let error=0,samples=0
    for(let i=0;i<800&&w.reaction;i++){
      advancePedestrian(w,1/120,0,[])
      if(!w.reaction||riseProgress(w.reaction)<.78)continue
      render()
      for(const [j,foot] of feet.entries()){
        const p=local(foot),at=stance[j]
        error=Math.max(error,Math.hypot(p.x-at.x,p.z-at.z))
      }
      samples++
    }
    assert.ok(samples>=30&&error<.016,id+' ankle drift '+error+' over '+samples+' frames')
  }
})

test('a pedestrian steps around a planted foot when turning back after standing',async()=>{
  for(const fps of [12,30,60])for(const sign of [-1,1]){
    const {root,rig,body}=await actor('business-woman',0,true)
    const footing=new Footing(rig)
    const foot=side=>rig[side+'Foot'].getWorldPosition(new Vector3())
    const support=sign>0?'Right':'Left',lead=sign>0?'Left':'Right'
    const planted=foot(support),height=foot(lead).y
    const rest=Object.values(rig).filter(b=>b.isBone).map(b=>[b,b.quaternion.clone()])
    footing.rememberStance(root)
    let lift=0
    for(let i=1;i<=fps/6;i++){
      for(const [b,q] of rest)b.quaternion.copy(q)
      root.rotation.y=sign*i*4.2/fps
      body.position.y=0
      footing.update(root,body,1/fps,0,true)
      const pos=foot(support)
      assert.ok(Math.hypot(pos.x-planted.x,pos.z-planted.z)<.01)
      lift=Math.max(lift,foot(lead).y-height)
    }
    assert.ok(lift>.022,'the leading foot clears the ground during the turn')
  }
})

test('getting up after a tumble does not pivot the torso through a half turn on sliding feet',async()=>{
  const {w,rig,render}=await actor('fisherman',-1.2,true)
  knock(w,0,32,{x:-1,z:0})
  let prev,turn=0,slip=0,steps=0
  for(let i=0;i<800&&w.reaction;i++){
    advancePedestrian(w,1/120,0,[])
    if(!w.reaction)break
    const t=riseProgress(w.reaction)
    if(t===0||i%5)continue
    render()
    const pos=key=>rig[key].getWorldPosition(new Vector3())
    const across=pos('LeftArm').sub(pos('RightArm'))
    const angle=Math.atan2(-across.z,across.x)
    const feet=['Left','Right'].map(key=>({p:pos(key+'Foot'),toe:pos(key+'ToeBase')}))
    if(prev){
      turn+=Math.abs(Math.atan2(Math.sin(angle-prev.angle),Math.cos(angle-prev.angle)))
      for(const [side,{p,toe}] of feet.entries()){
        const old=prev.feet[side]
        if(toe.y<.066&&old.toe.y<.066&&p.y<.195&&old.p.y<.195){
          slip=Math.max(slip,Math.hypot(old.p.x-p.x,old.p.z-p.z))
          steps++
        }
      }
    }
    prev={feet,angle}
  }
  assert.ok(steps>=6&&slip<.055&&turn<1.4,'grounded samples '+steps+', slide '+slip+', turn '+turn)
})

test('glances do not create a ragdoll and secondary blows preserve the moving pose',async()=>{
  const {w,rig}=await actor()
  const read=w.capture
  let calls=0
  w.capture=(...args)=>{calls++;return read(...args)}
  knock(w,0,1.15,push)
  advancePedestrian(w,1/120,0,[])
  assert.equal(calls,0)
  rig.LeftArm.rotateX(.65)
  const hand=rig.LeftHand.getWorldPosition(new Vector3())
  knock(w,0,9,push)
  startFall(w,[])
  const f=w.reaction.ragdoll
  assert.equal(f.joints.length,19)
  assert.ok(f.sides[0].arm.end.p.distanceTo(hand)<1e-5)
  for(let i=0;i<65;i++)advancePedestrian(w,1/120,0,[])
  const previous=f.skull.p.clone(),velocity=f.skull.v.clone()
  knock(w,-9,0,{x:0,z:1})
  assert.equal(w.reaction.ragdoll,f)
  assert.equal(f.skull.p.distanceTo(previous),0)
  assert.ok(f.skull.v.distanceTo(velocity)>.01)
  for(let i=0;i<600;i++)advancePedestrian(w,1/120,0,[])
  assert.equal(calls,1)
  assert.ok(f.landed&&!w.reaction)
})

test('fall direction, gravity, contact damping and limb lengths follow the impact',async()=>{
  for(const sign of [-1,1]){
    const {w}=await actor()
    knock(w,0,sign*9,push)
    startFall(w,[])
    const f=w.reaction.ragdoll
    const down=f.skull.v.y
    advancePedestrian(w,1/120,0,[])
    assert.ok(f.skull.v.y<down)
    assert.ok(sign*(f.skull.v.z-f.pelvis.v.z)>0)
    let lowest=10,highest=0
    for(let i=0;i<560&&w.reaction;i++){
      advancePedestrian(w,1/120,0,[])
      lowest=Math.min(lowest,f.pelvis.p.y)
      highest=Math.max(highest,f.pelvis.p.y)
      for(const j of f.joints)assert.ok(Number.isFinite(j.p.lengthSq())&&j.p.y>=j.floor-1e-5)
      for(const {leg,arm} of f.sides)for(const chain of [leg,arm]){
        assert.ok(Math.abs(chain.base.p.distanceTo(chain.hinge.p)-chain.upper)<.076)
        assert.ok(Math.abs(chain.hinge.p.distanceTo(chain.end.p)-chain.lower)<.076)
      }
    }
    assert.ok(f.landed&&lowest<.21&&highest<1.2)
    assert.ok(!w.reaction&&f.pelvis.p.y>.78&&f.up.y>.94)
  }
})

test('a forward fall braces on a hand and a hard landing carries the shoulder through a roll',async()=>{
  for(const speed of [10,21]){
    const {w}=await actor('man',0,true)
    knock(w,0,speed,push)
    let first,high=0,side=false,back=false
    for(let i=0;i<300;i++){
      advancePedestrian(w,1/120,0,[])
      const r=w.reaction,f=r.ragdoll
      if(riseProgress(r))break
      high=Math.max(high,f.pelvis.p.y)
      const touched=j=>j.p.y<j.floor+.02
      if(!first&&touched(f.skull))first='head'
      if(!first&&f.sides.some(({arm})=>touched(arm.end)||touched(arm.tip)))first='hand'
      if(!f.landed)continue
      side||=Math.abs(f.left.y)>.77
      back||=side&&f.front.y>.75
    }
    assert.equal(first,'hand')
    assert.equal(back,speed===21)
    if(speed===21)assert.ok(high>1.05&&high<1.55)
  }
})

test('recovery braces on the ground, plants a foot before extending and blends into the idle rig',async()=>{
  for(const sign of [-1,1]){
    const {w,rig,render}=await actor('man',0,true)
    const pos=name=>rig[name].getWorldPosition(new Vector3())
    // A roll can change the final heading. Check support, toe placement
    // and the complete idle pose in the recovered character's frame.
    const localPose=p=>p.sub(w.center).applyAxisAngle(new Vector3(0,1,0),-w.heading)
    const idle=['LeftHand','RightFoot','Head'].map(name=>[name,localPose(pos(name))])
    knock(w,0,sign*10,push)
    let braced=false,planted=false,standing=false
    for(let i=0;i<620&&w.reaction;i++){
      advancePedestrian(w,1/120,0,[])
      if(!w.reaction)break
      const t=riseProgress(w.reaction)
      if(t<.22||t<.99&&i%5)continue
      render()
      if(t<.32){
        const hand=['LeftHand','RightHand'].map(pos).sort((a,b)=>a.y-b.y)[0]
        braced||=hand.y<.135&&sign*localPose(hand).z>.1&&pos('Head').y>.35
      }else if(t>.46&&t<.6){
        const toes=['LeftToeBase','RightToeBase'].map(pos)
        planted||=toes.some(p=>p.y<.08&&localPose(p).z>0)&&pos('Hips').y<.56
      }else if(t>.99){
        for(const [name,rest] of idle)assert.ok(localPose(pos(name)).distanceTo(rest)<.035,name)
        standing=true
      }
    }
    assert.ok(braced&&planted&&standing&&!w.reaction)
  }
})

test('a second strike interrupts the push to standing without resampling or snapping upright',async()=>{
  const {w}=await actor('man',0,true)
  knock(w,0,-10,push)
  for(let i=0;i<600&&riseProgress(w.reaction)<.78;i++)advancePedestrian(w,1/120,0,[])
  const f=w.reaction.ragdoll,head=f.skull.p.clone()
  assert.ok(f.pelvis.p.y>.55)
  knock(w,4.5,0,{x:0,z:1})
  assert.equal(w.reaction.ragdoll,f)
  assert.equal(riseProgress(w.reaction),0)
  advancePedestrian(w,1/120,0,[])
  assert.ok(f.skull.p.distanceTo(head)<.11)
  let low=Infinity
  for(let i=0;i<620&&w.reaction;i++){
    advancePedestrian(w,1/120,0,[])
    low=Math.min(low,f.pelvis.p.y)
  }
  assert.ok(low<.28&&!w.reaction&&f.up.y>.94)
})

test('all seven fitted rigs land, keep their proportions and stand without moving the walk anchor',async()=>{
  for(const id of Object.keys(sockets)){
    const {w,render,measure,rig}=await actor(id,.31)
    const arm=rig.LeftArm,elbow=rig.LeftForeArm
    const length=()=>arm.getWorldPosition(new Vector3()).distanceTo(elbow.getWorldPosition(new Vector3()))
    const boneLength=length()
    knock(w,0,-9,push)
    let low=Infinity,land=false
    for(let i=0;i<550&&w.reaction;i++){
      advancePedestrian(w,1/120,.36,[])
      if(!w.reaction||i%28)continue
      const before=w.center.clone()
      render()
      assert.equal(w.center.x,before.x)
      assert.equal(w.center.z,before.z)
      assert.ok(Math.abs(length()-boneLength)<1e-5,id)
      if(w.reaction.ragdoll.landed&&w.reaction.groundTime<.7){
        measure(vertex=>{low=Math.min(low,vertex.y)})
        land=true
      }
    }
    assert.ok(!w.reaction&&land,id)
    assert.ok(low>-.027&&low<.056,id+' mesh clearance '+low)
  }
})

test('a backpack supports the upper body without holding the arms and legs off the ground',async()=>{
  const {w,rig,render,measure}=await actor('hoodie-teen')
  const neck=rig.Head.quaternion.clone()
  knock(w,0,-10,push)
  for(let i=0;i<450&&w.reaction.groundTime<.82;i++)advancePedestrian(w,1/120,0,[])
  const f=w.reaction.ragdoll
  render()
  const y=name=>rig[name].getWorldPosition(new Vector3()).y
  let low=Infinity
  measure(p=>{low=Math.min(low,p.y)})
  assert.ok(f.landed&&f.front.y>.55&&f.chest.p.y>f.pelvis.p.y+.12)
  assert.ok(y('LeftHand')<.145&&y('RightHand')<.145)
  assert.ok(Math.min(y('LeftFoot'),y('RightFoot'))<.19)
  assert.ok(low>-.012&&low<.021)
  assert.ok(neck.angleTo(rig.Head.quaternion)<.636)
  for(let i=0;i<290;i++)advancePedestrian(w,1/120,0,[])
  assert.ok(!w.reaction&&f.up.y>.94)
})

test('the visible body and boots stay out of the adjacent car on landing and during recovery',async()=>{
  const {w,render,measure}=await actor()
  // Narrow gap. The shoulder starts beside a door and the legs must fold.
  const car=vehicleBody('car',at(1.32,-1.1),0)
  const users=[w,car],street=new StreetImpacts(users)
  const hero=vehicleBody('car',at(-10),0)
  knock(w,.94,-5.1,push)
  let deepest=0,steps=0
  for(let i=0;i<275;i++){
    street.step(1/60,0,hero)
    if(!w.reaction)break
    if(i%6)continue
    render()
    measure(p=>{
      if(Math.abs(p.z-car.center.z)<car.long*.5-.01&&p.y<1.2)
        deepest=Math.max(deepest,car.width*.5-Math.abs(p.x-car.center.x))
    })
    steps++
  }
  assert.ok(steps>15&&!w.reaction)
  assert.ok(deepest<.008,'penetration '+deepest)
})

test('capsules keep a shin spanning a steering column together and clear a tipped bike',()=>{
  const contacts=new FallContacts(),bike=vehicleBody('bicycle',at(),0)
  contacts.prepare(origin,[bike])
  const mid=point(0,.88,.245),half=new Vector3(.22,0,0)
  for(let i=0;i<12;i++)contacts.segment(mid,half,.064)
  assert.ok(Math.abs(mid.x-origin.x)<.001&&mid.z<origin.z+.155)
  const high=point(0,1.39,.25)
  contacts.project(high,.128)
  assert.equal(high.y,1.39)
  bike.motion={motor:{fallAngle:1.438},parked:true}
  contacts.refresh()
  const p=point(0,.82,.25),q=p.clone()
  contacts.project(p,.088)
  assert.ok(p.distanceTo(q)<.001)
})

test('mirrors and the overhanging rear bumper stop a hand without widening the entire vehicle',()=>{
  const contacts=new FallContacts()
  for(const [width,long,x,y,z] of [[1.84,4.85,1.05,1.06,.75],[2.04,5.95,1.22,1.43,1.85],[2.55,12,1.39,2.13,6.33]]){
    contacts.prepare(origin,[{center:origin,heading:0,width,long}])
    for(const sign of [-1,1]){
      const hand=point(x*sign,y,z),below=point(x*sign,.7,z)
      contacts.project(hand,.035)
      contacts.project(below,.035)
      assert.ok(sign*(hand.x-origin.x)>x+.03)
      assert.ok(below.distanceTo(point(x*sign,.7,z))<.0001)
    }
    const middle=point(0,y,z)
    if(long===12){
      contacts.project(middle,.035)
      assert.ok(middle.distanceTo(point(0,y,z))<.0001)
    }
  }
  contacts.prepare(origin,[{center:origin,heading:0,width:1.84,long:4.85}])
  const rear=point(0,.63,-2.475)
  contacts.project(rear,.035)
  assert.ok(rear.z<origin.z-2.52)
})

test('a closing wedge releases an ankle towards the hips regardless of vehicle order',()=>{
  const contacts=new FallContacts()
  const car=vehicleBody('car',at(-.214,-2.417),.05)
  const side={center:at(-2.18),heading:0,long:12,width:1.88}
  for(const cars of [[car,side],[side,car]]){
    contacts.prepare(at(0,.53),cars)
    const ankle=point(-1.117,.24,.091)
    contacts.project(ankle,.112)
    for(const v of cars)assert.ok(!overlap(ankle,.103,v))
    assert.ok(ankle.z>origin.z+.14&&ankle.z<origin.z+.27)
  }
})

test('a coat and shoulders clear opposing mirrors before standing up in a narrow gap',async()=>{
  const {w,render,measure}=await actor('fisherman',1.28,true)
  const cars=[-1,1].map(s=>vehicleBody('car',at(s*1.208,0),0))
  knock(w,2.7,15.6,push)
  let furthest=0,penetration=0,fall
  for(let i=0;i<620&&w.reaction;i++){
    advancePedestrian(w,1/120,.69,cars)
    if(!w.reaction)break
    fall=w.reaction.ragdoll
    furthest=Math.max(furthest,w.center.z-origin.z)
    if(i>=12&&i%10)continue
    render()
    measure(p=>{
      const x=Math.abs(p.x-origin.x),z=p.z-origin.z
      const mirror=Math.min(x-(1.208-1.05),p.y-.99,1.13-p.y,z-.698,.797-z)
      penetration=Math.max(penetration,mirror,Math.min(x-.273,1-p.y))
    })
  }
  assert.ok(furthest>.3&&furthest<.6&&w.center.z<origin.z+.28)
  assert.ok(fall?.landed&&fall.up.y>.94&&!w.reaction)
  assert.ok(penetration<.008,'coat penetration '+penetration)
})

test('a turning driver leaves space for an outstretched arm outside the hip footprint',()=>{
  const w=pedestrian(at(1.85,4))
  const from=vehicleBody('car',at(),0),to=vehicleBody('car',at(0,1.4),.08)
  assert.equal(crossingLimit(from,9,w,0),Infinity)
  assert.ok(!crowdsLimbs(w,from,to))
  w.reaction={ragdoll:{joints:[{p:point(.9,.13,3.45),radius:.072}]}}
  assert.ok(crossingLimit(from,9,w,0)<2)
  assert.ok(crowdsLimbs(w,from,to))
  assert.ok(!crowdsLimbs(w,to,from))
})

test('a moving bumper stops at the hand before it reaches the walking footprint and can back away',async()=>{
  const {w}=await actor()
  knock(w,0,6,push)
  startFall(w,[])
  w.vx=w.vz=0
  const hand=w.reaction.ragdoll.sides[0].arm.tip
  // Sweep across the outstretched hand while the hips stay outside the lane.
  const car=vehicleBody('car',at(1.4,-3.1),0)
  const next={...car,center:at(1.4,-2.55)}
  const hit={}
  assert.ok(clearance(next,w)>0)
  assert.equal(carFits(next,[w],0,car,hit),false)
  assert.equal(hit.other,w)
  assert.ok(hit.nz<-.9&&Math.abs(hit.arm)>.5)
  assert.ok(carFits(car,[w],0,next))
  car.motion={mass:1530,speed:14,motor:new Motorist(1530),stopLight:0}
  assert.ok(strikePlayer(car,{...next,center:at(1.4,-1.93)},w,1/12,0))
  assert.ok(!overlap(hand.p,hand.radius,car)&&clearance(car,w)>0)
  assert.ok(w.vz>0)
})

test('a backpack, shoes and head fit between two bus sides throughout a fall and recovery',async()=>{
  const heading=-1.02,halfGap=.28
  const {w,render,measure}=await actor('hoodie-teen',heading+.16,true)
  const buses=[-1,1].map(s=>({center:local(origin,heading,s*(1.275+halfGap),0),heading,width:2.55,long:12}))
  const dir=heading+1.95
  knock(w,7.65*Math.sin(dir),7.65*Math.cos(dir),{x:-Math.cos(heading),z:Math.sin(heading)})
  let worst=0,stood=false,down=false
  for(let i=0;i<660&&w.reaction;i++){
    advancePedestrian(w,1/120,.53,buses)
    const r=w.reaction
    if(!r)break
    for(const b of buses)assert.ok(clearance(b,w)>-.0002)
    if(i%9)continue
    render()
    measure(p=>{
      const x=(p.x-origin.x)*Math.cos(heading)-(p.z-origin.z)*Math.sin(heading)
      worst=Math.max(worst,Math.abs(x)-halfGap)
    })
    down||=r.ragdoll.landed&&riseProgress(r)===0
    stood||=riseProgress(r)>.91
  }
  assert.ok(down&&stood&&!w.reaction)
  assert.ok(worst<.008,'bus side penetration '+worst)
})

test('two oncoming buses pinning a pedestrian cannot launch them again',async()=>{
  for(const fps of [12,120]){
    const {w,render,measure}=await actor('man',.01,true)
    const motor=new Motorist(11400)
    const bus={center:at(0,-6.39),heading:0,width:2.55,long:12,
      motion:{motor,mass:11400,speed:22.5,stopLight:0}}
    motor.dislodge(22.5,0,0,1)
    const oncoming=new Motorist(11400)
    oncoming.dislodge(8.7,0,0,1)
    const front={center:at(0,7),heading:Math.PI,width:2.55,long:12,
      motion:{motor:oncoming,mass:11400,speed:8.7,stopLight:0}}
    const side={center:at(-2.57,0),heading:0,width:2.55,long:12}
    const cars=[side,front,bus],street=new StreetImpacts([...cars,w])
    const hero=vehicleBody('car',at(-15),0)
    let hit,peak=0,penetration=0,checked=0
    for(let i=0;i<fps*6;i++){
      street.finish(1/fps,.29,hero.center,hero)
      const f=w.reaction?.ragdoll
      if(!f){if(hit)break;continue}
      hit??=f
      assert.equal(f,hit)
      peak=Math.max(peak,f.pelvis.p.y)
      for(const body of cars){
        assert.ok(clearance(body,w)>=-.0002)
        for(const j of f.joints)assert.ok(!overlap(j.p,j.radius-.002,body))
      }
      if(i%Math.ceil(fps/10))continue
      render()
      const faces=cars.map(b=>({p:b.center,s:Math.sin(b.heading),c:Math.cos(b.heading)}))
      measure(p=>{
        for(const {p:centre,s,c} of faces){
          const x=p.x-centre.x,z=p.z-centre.z
          penetration=Math.max(penetration,Math.min(1.275-Math.abs(x*c-z*s),6-Math.abs(x*s+z*c)))
        }
      })
      checked++
    }
    assert.ok(front.center.z<origin.z+6.99&&checked>15&&hit?.landed&&hit.up.y>.94&&!w.reaction)
    assert.ok(peak<1.6&&penetration<.008,'height '+peak+' penetration '+penetration)
  }
})

test('at a near half-turn the torso follows a single recovery arc',async()=>{
  for(const sign of [-1,1])for(const offset of [-.06,.06]){
    const {w}=await actor()
    knock(w,0,sign*9,push)
    startFall(w,[])
    const f=w.reaction.ragdoll
    for(let i=0;i<360&&w.reaction.groundTime<1.15;i++)advancePedestrian(w,1/120,0,[])
    assert.ok(f.landed)
    // Place the target heading to either side of a 180 degree rotation
    // relative to the settled torso. Leaning into a crouch must not flip it.
    const q=new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(f.left,f.up,f.front))
    w.reaction.heading=w.heading=2*Math.atan2(q.y,q.w)+Math.PI+offset
    const prev=f.skull.p.clone()
    for(let i=0;i<240&&w.reaction;i++){
      advancePedestrian(w,1/120,0,[])
      assert.ok(prev.distanceTo(f.skull.p)<.105)
      prev.copy(f.skull.p)
    }
    assert.ok(!w.reaction&&f.up.y>.94)
  }
})

test('a traffic rider still falls when a side impact cancels horizontal motion',async()=>{
  for(const sign of [-1,1]){
    const {w}=await actor()
    const frame=vehicleBody('scooter',at(),0),motor=new Motorist(184)
    frame.motion={mass:184,speed:0,motor,stopLight:0}
    motor.dislodge(0,-sign*1.83/.62,0,1,4)
    const car=vehicleBody('car',at(-sign*1.42,.1),0),hero=vehicleBody('car',at(-10),0)
    const street=new StreetImpacts([frame,car,w])
    spillTrafficRider(w,frame,motor,[frame,car])
    const f=w.reaction.ragdoll
    assert.ok(w.reaction.ejected&&w.separating===frame&&Math.hypot(w.vx,w.vz)<.001)
    for(let i=0;i<300;i++){
      street.finish(1/60,0,hero.center,hero)
      assert.ok(clearance(car,w)>=-.001)
      if(!w.reaction||w.reaction.age>.76)assert.ok(clearance(frame,w)>=-.001)
    }
    assert.ok(f.landed&&!w.reaction&&!w.separating)
  }
})

test('a rider shifts away before standing when the helmet is caught under a tipped frame',async()=>{
  const {w}=await actor()
  knock(w,0,8,push)
  w.reaction.ejected=true
  startFall(w,[])
  const f=w.reaction.ragdoll
  for(let i=0;i<340&&w.reaction.groundTime<.44;i++)advancePedestrian(w,1/120,0,[])
  assert.ok(f.landed)
  const {x,z}=w.center
  const head=f.skull.p,heading=Math.atan2(head.x-x,head.z-z)
  const bike=vehicleBody('scooter',local(head,heading,0,.86),heading)
  const motor=new Motorist(109)
  motor.fallAngle=-1.42
  bike.motion={mass:109,speed:0,motor,stopLight:0,parked:true}
  for(let i=0;i<360&&w.reaction;i++){
    advancePedestrian(w,1/120,0,[bike])
    assert.ok(clearance(bike,w)>0)
  }
  const shift=(x-w.center.x)*Math.sin(heading)+(z-w.center.z)*Math.cos(heading)
  assert.ok(shift>.04&&shift<.53)
  assert.ok(!w.reaction&&f.up.y>.94)
})

test('background mesh preparation drains after a detail swap and restarts for a new actor',()=>{
  const queue=[],old=globalThis.requestIdleCallback
  globalThis.requestIdleCallback=fn=>queue.push(fn)
  try{
    const mesh=new Mesh(new BufferGeometry().setAttribute('position',new Float32BufferAttribute([0,0,0],3)))
    const first=mesh.geometry
    registerSkin(mesh)
    assert.equal(queue.length,0)
    prepareSkinContacts()
    mesh.geometry=first.clone()
    queue.shift()()
    assert.equal(queue.length,0)
    registerSkin(mesh)
    registerSkin(mesh)
    assert.equal(queue.length,1)
    queue.shift()()
    registerSkin(mesh)
    mesh.geometry=first
    registerSkin(mesh)
    assert.equal(queue.length,0)
  }finally{
    if(old)globalThis.requestIdleCallback=old
    else delete globalThis.requestIdleCallback
  }
})

test('at a thin wall the head and both arms remain on the same side as the hips',async()=>{
  const {w}=await actor()
  const edge=at(0,.91)
  wall(edge.x,edge.z,16,.086,2.3)
  knock(w,0,6.9,{x:0,z:0})
  let reached=false
  for(let i=0;i<550&&w.reaction;i++){
    advancePedestrian(w,1/120,0,[])
    const f=w.reaction?.ragdoll
    if(!f)break
    for(const j of f.joints){
      assert.ok(isClear(j.p,j.radius-.001))
      assert.ok(j.p.z<edge.z)
      if(j.p.z>edge.z-.27)reached=true
    }
  }
  assert.ok(reached&&!w.reaction)
})

test('holding the accelerator against a thin wall cannot squeeze limbs through either surface',async()=>{
  const edge=at(-54,.48)
  wall(edge.x,edge.z,20,.06,2.3)
  for(const fps of [12,120]){
    const {w}=await actor('man',-.28,true)
    Object.assign(w.center,at(-54,0))
    const car=vehicleBody('car',at(-54.54,-2.89),-.06)
    const motor=new Motorist(1530),street=new StreetImpacts([w])
    motor.velocity=30
    let fall,peak=0,blocked=false
    for(let tick=0;tick<fps*7;tick++){
      motor.advance(car,1/fps,.28,tick<fps*4?1:0,false,.16,[w],(dt,body)=>street.step(dt,.16,body))
      street.finish(1/fps,.16,car.center,car)
      const f=w.reaction?.ragdoll
      if(!f)continue
      fall??=f
      assert.equal(f,fall)
      assert.ok(clearance(car,w)>-.001)
      peak=Math.max(peak,f.pelvis.p.y)
      for(const j of f.joints){
        assert.ok(j.p.z+j.radius<=edge.z-.029)
        if(j.p.y<1)assert.ok(!overlap(j.p,j.radius-.002,car))
        blocked||=j.p.z+j.radius>edge.z-.06
      }
    }
    assert.ok(blocked&&fall?.landed&&peak<2.1&&!w.reaction)
  }
})
