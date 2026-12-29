import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Object3D, Vector3 } from 'three'
import { solveLimb,Footing } from '../src/world/limbs.ts'
import { stairCount, stairRun, stairZ, stairStart, stairSlope, stepTop, treadAt, flights, monument } from '../src/game/sites.ts'
import { arena, southStair } from '../src/game/kangjing.ts'
import { groundHeight } from '../src/game/town.ts'
import { Motion } from '../src/game/motion.ts'
import { fresh } from '../src/game/progress.ts'

function child(parent,x,y,z){
  const c=new Object3D()
  c.position.set(x,y,z)
  parent.add(c)
  return c
}
const pos=o=>o.getWorldPosition(new Vector3())

test('two-link poses preserve length and reach rotated grips without singularities',()=>{
  const root=new Object3D()
  root.position.set(-603,0,183)
  root.rotation.set(.23,2.106,-.37,'YXZ')
  const arm=child(root,.3,1.41,.2),elbow=child(arm,0,-.36,0),hand=child(elbow,0,-.32,0)
  for(const q of [new Vector3(.4,1.1,.53),new Vector3(.3,1.24,.2),new Vector3(.6,1.24,.41)]){
    const dest=root.localToWorld(q)
    solveLimb(arm,elbow,hand,dest,dest.clone().sub(pos(arm)))
    assert.ok(pos(hand).distanceTo(dest)<1e-6)
    assert.ok(Math.abs(pos(hand).distanceTo(pos(elbow))-.32)<1e-6)
  }
  for(const goal of [pos(arm),new Vector3(0,0,0)]){
    solveLimb(arm,elbow,hand,goal,new Vector3(0,0,1))
    const reach=pos(hand).distanceTo(pos(arm))
    assert.ok(reach>.04&&reach<.68)
  }
})

function legs(){
  const root=new Object3D(),body=child(root,0,0,0)
  const bones={}
  for(const s of [-1,1]){
    const side=s===1?'Left':'Right'
    const hip=bones[side+'UpLeg']=child(body,s*.11,.88,-.045)
    const knee=bones[side+'Leg']=child(hip,0,-.37,.075)
    const ankle=bones[side+'Foot']=child(knee,0,-.37,-.03)
    bones[side+'ToeBase']=child(ankle,0,-.116,.095)
  }
  const joints=Object.values(bones).map(b=>[b,b.quaternion.clone()])
  const feet=new Footing(bones)
  return (x,y,z,a,i)=>{
    root.position.set(x,y+.008,z)
    root.rotation.y=a
    body.position.y=0
    for(const [b,q] of joints)b.quaternion.copy(q)
    feet.update(root,body,.25,0)
    for(const foot of [bones.LeftToeBase,bones.RightToeBase]){
      const toe=pos(foot),gap=toe.y-treadAt(toe)
      assert.ok(gap>.019&&gap<.069,'toe gap '+gap+' at step '+i+' near '+x+','+z+' yaw '+a)
    }
  }
}

test('standing soles settle on all 117 treads independently of the camera ramp',()=>{
  const stand=legs()
  for(let i=0;i<stairCount;i++)for(const f of [.12,.53,.932])for(const a of [-Math.PI*.5,0,Math.PI*.5]){
    if(i===0&&f<.45||i===stairCount-1&&f>.58)continue
    const x=stairStart-(i+f)*stairRun
    assert.equal(treadAt({x,z:stairZ}),stepTop(i)+.004)
    stand(x,stairSlope(x),stairZ,a,i)
  }
})

test('feet follow the uphill and downhill axes of the memorial and arena stairs',()=>{
  const stand=legs()
  for(const f of [...flights,southStair])for(let i=0;i<f.count;i++){
    for(const k of [.18,.5,.85])for(const a of [0,Math.PI*.5,Math.PI,-Math.PI*.5]){
      if(i===0&&k<.3||i===f.count-1&&k>.7)continue
      const p={...(f===southStair?arena:monument),[f.axis]:f.start-(i+k)*f.run*f.sign}
      stand(p.x,groundHeight(p),p.z,a,i)
    }
  }
})

test('uphill and downhill steps adjust cadence independently of frame rate',()=>{
  const walk=(x,forward,fps)=>{
    const state=fresh()
    state.position={x,z:stairZ};state.yaw=-Math.PI*.5
    const hero=new Motion(state)
    let steps=0
    for(let i=0;i<fps*3;i++)if(hero.move(1/fps,i/fps,0,forward,false)==='step')steps++
    return {speed:hero.speed,steps}
  }
  const flat=walk(-404,1,60),up=walk(-517,1,60),down=walk(-517,-1,60)
  assert.ok(up.speed<down.speed&&down.speed<flat.speed)
  assert.ok(flat.steps>up.steps)
  assert.ok(Math.abs(up.speed-walk(-517,1,24).speed)<.01)
})
