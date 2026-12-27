import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { BufferGeometry, Float32BufferAttribute, Group, Matrix4, Mesh, Quaternion, Vector3 } from 'three'
import { local } from '../src/geo/city.ts'
import { clearance, crowdsLimbs, crossingLimit } from '../src/game/contact.ts'
import { Motorist, vehicleBody } from '../src/game/driving.ts'
import { FallContacts } from '../src/game/fallContacts.ts'
import { pedestrian, knock, advancePedestrian, startFall } from '../src/game/pedestrian.ts'
import { isClear, wall } from '../src/game/physics.ts'
import { spillTrafficRider } from '../src/game/spill.ts'
import { StreetImpacts } from '../src/game/streetImpacts.ts'
import { captureFall, skinFall } from '../src/world/fallPose.ts'
import { prepareSkinContacts, registerSkin } from '../src/world/skinContacts.ts'
import { bodyTriangles, sockets } from '../src/world/tailor.ts'
import { headMesh } from '../src/world/headMesh.ts'
import { parse } from './glb.mjs'

const origin={x:2000,z:-1200}
const at=(x=0,z=0)=>local(origin,0,x,z)
const point=(x,y,z)=>new Vector3(origin.x+x,y,origin.z+z)
const push={x:1,z:0}

// Use the shipped skeletons, including shortened neck sockets and fitted
// portraits. CPU skinning lets us test the visible mesh, not just joints.
async function actor(id='man',heading=0){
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
  root.rotation.y=heading
  root.position.set(origin.x,.008,origin.z)
  const w=pedestrian(root.position,heading,(p,lift)=>captureFall(root,rig,1,p,lift,id))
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
  return {w,render,measure,rig}
}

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
