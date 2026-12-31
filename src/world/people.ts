import * as T from 'three'
import { Footing,solveLimb } from './limbs.ts'
import type { CapturePose, Ragdoll } from '../game/ragdoll.ts'
import type { Footprint } from '../game/contact.ts'
import { captureFall, clearStanding, skinFall, standingFeet } from './fallPose.ts'
import { registerSkin } from './skinContacts.ts'
import { umbrella } from './umbrella.ts'
import { sheltered } from '../game/physics.ts'
import { conditions } from './air.ts'
import { bicycleGrip, pedalAnkle } from './bicycle.ts'
import { wrist } from './scooter.ts'
import { townLight } from './lighting.ts'
import { DetailLevel } from './detail.ts'
import { fitHead } from './portraits.ts'
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js'
import { part } from './geometry.ts'
import { model, rig } from './assets.ts'
import { clamp, damp } from '../game/math.ts'
import { reactionPose, type Reaction } from '../game/pedestrian.ts'

export const outfits=[
  {name:'岩灰',shirt:0x999b9b,trim:0x717575},
  {name:'松柏绿',shirt:0x357363,trim:0x2b504c},
  {name:'赤陶',shirt:0xa75b45,trim:0x743d32},
  {name:'藏青',shirt:0x284360,trim:0x112e4d},
]
const bodies=['man','woman-in-sweater','farmer-woman','business-woman','fisherman','hoodie-teen','chef-woman']
type Motion={speed:number,plant?:boolean,returning?:boolean,air?:number,run?:boolean,ride?:boolean,wave?:boolean,steer?:number,braking?:boolean,land?:number,umbrella?:boolean,reaction?:Reaction,helmet?:boolean}
type Pose={node:T.Object3D,q:T.Quaternion,p:T.Vector3}
const neutral=new T.Color(1,1,1)

export class Person {
  readonly root=new T.Group()
  private readonly detail=new DetailLevel()
  readonly feet:{toe:T.Object3D,ankle:T.Object3D}[]
  lift=0
  private body:T.Object3D
  private mixer:T.AnimationMixer
  private walk:T.AnimationAction
  private run:T.AnimationAction
  private movement=0
  private fast=0
  private pose:Pose[]=[]
  private seated:Pose[]=[]
  private riding=0
  fall?:Ragdoll
  private settling=0
  readonly captureFall:CapturePose
  private canopy?:T.Mesh
  private opened=0
  private close=true
  private tint={value:new T.Color()}
  private footing?:Footing
  private helmet?:T.Mesh
  private phase:number
  private head:T.Object3D
  private chest:T.Object3D
  private hips:T.Object3D
  private rigByName:Record<string,T.Object3D>={}
  private base=0
  constructor(style=0,scale=1,clothes=0,variant=0,face?:number){
    this.phase=variant+style*.85
    const id=bodies[style%bodies.length],gltf=rig(id)
    const source=this.body=clone(gltf.scene)
    this.root.add(source)
    source.scale.setScalar(scale)
    source.traverse(item=>{
      this.rigByName[item.name]=item
      if(item instanceof T.SkinnedMesh){
        item.castShadow=item.receiveShadow=true
        item.frustumCulled=true
        const m=item.material=item.material.clone() as T.MeshStandardMaterial
        m.roughness=.89
        m.side=T.DoubleSide
        if(m.map)m.map.anisotropy=6
        m.normalScale.setScalar(.6)
        if(!style){
          m.onBeforeCompile=shader=>{
            shader.uniforms.shirtTint=this.tint
            shader.vertexShader='varying float garment;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
              #include <begin_vertex>
              garment=smoothstep(-.047,-.004,position.y)*(1.-smoothstep(.688,.718,position.y));
            `)
            shader.fragmentShader='uniform vec3 shirtTint; varying float garment;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
              #include <map_fragment>
              float skinTone=smoothstep(.012,.064,diffuseColor.r-diffuseColor.b);
              diffuseColor.rgb*=mix(vec3(1.),shirtTint,garment*(1.-skinTone));
            `)
          }
          m.customProgramCacheKey=()=> 'playerTop'
        }else m.color.setHex([0xffffff,0xf6ede1,0xe4edff,0xf3e0d5,0xe0ede1][Math.abs(variant)%5])
        townLight(m,'actor')
      }
    })
    const get=(key:string)=>this.rigByName[key]!
    this.feet=['Left','Right'].map(key=>({toe:get(key+'ToeBase'),ankle:get(key+'Foot')}))
    const stance=standingFeet(this.root,this.rigByName,scale)
    this.captureFall=(at,lift)=>captureFall(this.root,this.rigByName,scale,at,lift,id,stance)
    this.hips=get('Hips');this.chest=get('Spine02');this.head=get('Head')
    fitHead(source,id,this.head,this.detail,face)
    source.updateMatrixWorld(true)
    source.traverse(node=>{
      if(!(node instanceof T.SkinnedMesh))return
      this.detail.add(node)
      // Bound all poses, including seated riders and a raised arm, in
      // the rig's local space. A rest-pose bound clips moving hands.
      node.boundingSphere=new T.Sphere(new T.Vector3(0,.94,0),1.48)
        .applyMatrix4(node.matrixWorld.clone().invert())
    })
    const capture=()=>Object.values(this.rigByName).filter(x=>x instanceof T.Bone)
      .map(node=>({node,q:node.quaternion.clone(),p:node.position.clone()}))
    const align=(node:T.Object3D,end:T.Object3D,x:number,y:number,z:number)=>{
      const dir=end.getWorldPosition(new T.Vector3()).sub(node.getWorldPosition(new T.Vector3())).normalize()
      const q=new T.Quaternion().setFromUnitVectors(dir,new T.Vector3(x,y,z).normalize())
      q.multiply(node.getWorldQuaternion(new T.Quaternion()))
      node.quaternion.copy(node.parent!.getWorldQuaternion(new T.Quaternion()).invert().multiply(q))
      node.updateMatrixWorld(true)
    }
    source.updateMatrixWorld(true)
    for(const s of [-1,1]){
      const limb=(key:string)=>get((s===1?'Left':'Right')+key)
      align(limb('Arm'),limb('ForeArm'),s*(style===1||style===2?.228:.169),-1,-.056)
      align(limb('ForeArm'),limb('Hand'),-s*.063,-1,.35)
    }
    this.pose=capture()
    this.base=this.hips.position.y
    if(style===0){
      // Sit on the saddle, feet on the floorboard, elbows slightly open.
      this.hips.position.y+=9.9
      this.hips.position.z-=12.5
      this.chest.rotateX(.105)
      for(const s of [-1,1]){
        const limb=(key:string)=>get((s===1?'Left':'Right')+key)
        align(limb('UpLeg'),limb('Leg'),s*.22,-.11,1)
        align(limb('Leg'),limb('Foot'),-s*.068,-1,.025)
        align(limb('Foot'),limb('ToeBase'),s*.085,-.62,1)
        align(limb('Arm'),limb('ForeArm'),s*.37,-.82,.86)
        align(limb('ForeArm'),limb('Hand'),s*.06,-.085,1)
      }
      // Metres measured at the two grips of the scooter model. Capture the
      // solved pose once, so blending when getting on and off stays smooth.
      for(const side of [-1,1] as const){
        this.seatFoot(side,new T.Vector3(side*.19,.409,.11),.44)
        this.reach(side,wrist(side,0),new T.Vector3(side*.89,-1,-.27))
      }
      this.seated=capture()
      for(const b of this.pose){b.node.quaternion.copy(b.q);b.node.position.copy(b.p)}
    }
    if(style===0){
      const helmet=this.helmet=part(source,0,1.684,-.021,b=>{
        const shell=0xe8e5d7
        b.loft(0,0,0,[[-.043,.098,.116],[-.02,.105,.126],[.03,.106,.123],[.073,.093,.102],
          [.101,.065,.077],[.117,.032,.037],[.12,0,0]],shell,32)
        b.loft(0,0,0,[[-.047,.099,.118],[-.04,.101,.121]],0x231f21,32)
        b.oval(0,.002,.095,.11,.006,.074,0x34312b)
        for(const s of [-1,1]){
          b.rod([s*.084,-.028,.017],[s*.047,-.168,.038],.006,0x312e2a,6)
          b.oval(s*.079,-.045,-.002,.022,.043,.057,0x232325)
          b.oval(s*.096,-.031,-.009,.005,.015,.014,0x8c8281)
        }
        b.rod([-.048,-.168,.039],[.048,-.116,.039],.008,0x332d2d)
      },new T.MeshStandardMaterial({vertexColors:true,roughness:.32,metalness:.18}))
      this.head.attach(helmet)
      helmet.visible=false
    }
    registerSkin(source)
    this.mixer=new T.AnimationMixer(source)
    const action=(name:string)=>this.mixer.clipAction(gltf.animations.find(a=>a.name===name)!).setEffectiveWeight(0).play()
    this.walk=action('walk')
    this.run=action('run')
    this.dress(clothes)
    this.animate(0,.01,{speed:0})
  }
  get carryingUmbrella(){return this.opened}
  setDetail(eye:T.Vector3,quality:number,position=this.root.position){
    const d=eye.distanceTo(position)
    this.close=d<(quality===1?20:13)
    this.detail.update(d,quality===1?13.5:9)
  }
  dress(i:number) {
    if(i===0)this.tint.value.copy(neutral)
    else this.tint.value.setHex(outfits[i]?.shirt??0xffffff).multiplyScalar(3.7)
  }
  // Analytic two-link inverse kinematics in the avatar's frame. A pole vector
  // bends each elbow outwards and down even as the body turns or leans.
  private reach(side:1|-1,wrist:T.Vector3,pole:T.Vector3){
    const name=side===1?'Left':'Right'
    const arm=this.rigByName[name+'Arm'],fore=this.rigByName[name+'ForeArm'],hand=this.rigByName[name+'Hand']
    this.root.localToWorld(wrist)
    solveLimb(arm,fore,hand,wrist,pole.transformDirection(this.root.matrixWorld))
  }
  private seatFoot(side:number,ankle:T.Vector3,spread=.17){
    const name=side===1?'Left':'Right',rig=this.rigByName
    const thigh=rig[name+'UpLeg'],shin=rig[name+'Leg'],foot=rig[name+'Foot']
    const orientation=foot.getWorldQuaternion(new T.Quaternion())
    this.root.localToWorld(ankle)
    solveLimb(thigh,shin,foot,ankle,new T.Vector3(side*spread,.03,1).transformDirection(this.root.matrixWorld))
    foot.quaternion.copy(shin.getWorldQuaternion(new T.Quaternion()).invert().multiply(orientation))
  }
  pedal(crank:number,steer:number,speed:number){
    // Match the narrower bicycle saddle and move forward at a stop.
    // The outside foot comes off a pedal for balance when stopping.
    const rest=1-clamp(speed/.94)
    this.body.position.y-=.015+.081*rest
    this.body.position.z=-.132+.123*rest
    this.chest.rotateX(.462)
    this.head.rotateX(-.516)
    for(const side of [-1,1] as const){
      this.reach(side,bicycleGrip(side,steer),new T.Vector3(side*.73,-1,-.36))
      const ankle=pedalAnkle(side,crank)
      if(side===-1&&rest)ankle.lerp(new T.Vector3(-.252,.151,-.27),rest)
      this.seatFoot(side,ankle)
    }
  }
  drive(steer:number){
    // The sedan seat is lower than the scooter saddle.
    this.body.position.y-=.247
    if(this.helmet)this.helmet.visible=false
    this.chest.rotateX(-.183)
    this.head.rotateX(.105)
    for(const side of [-1,1] as const){
      const a=clamp(steer*2.34,-.93,.93)+side*.29
      this.reach(side,new T.Vector3(side*.176*Math.cos(a),1.262+side*.152*Math.sin(a),.082+side*.058*Math.sin(a)),
        new T.Vector3(side*.75,-1,-.33))
      this.seatFoot(side,new T.Vector3(side*.117,.744,.468))
    }
  }
  sitOnBench(side:number){
    const hip=this.root.worldToLocal(this.hips.getWorldPosition(new T.Vector3()))
    this.body.position.y+=.539-hip.y
    this.body.position.z+=.063-hip.z
    this.chest.rotateX(.088)
    this.head.rotateY(side*.776)
    for(const s of [-1,1] as const){
      this.seatFoot(s,new T.Vector3(s*.113,.116,.372))
      this.reach(s,new T.Vector3(s*.124,.674,.254),new T.Vector3(s*.76,-1,-.22))
    }
  }
  dine(t:number,lift:number,wrist:T.Vector3){
    const hip=this.root.worldToLocal(this.hips.getWorldPosition(new T.Vector3()))
    this.body.position.y+=.666-hip.y
    this.body.position.z+=.038-hip.z
    this.chest.rotateX(.116+.058*lift)
    this.head.rotateX(.276-.17*lift+.039*Math.cos(4*t))
    this.head.rotateY(-.051)
    for(const s of [-1,1])this.seatFoot(s,new T.Vector3(s*.132,.147,.451))
    this.reach(1,new T.Vector3(.239,.948,.441),new T.Vector3(.724,-1,-.17))
    this.reach(-1,wrist.clone(),new T.Vector3(-.47,-1,-.02))
    // The hand is the last bone in this rig. Aim its local +Y down the
    // palm, so the fingertips wrap over the handle as the elbow drops.
    const hand=this.rigByName.RightHand
    const q=hand.getWorldQuaternion(new T.Quaternion())
    const axis=new T.Vector3(0,1,0).applyQuaternion(q)
    const towards=new T.Vector3(.67+.32*lift,-.094+.193*lift,.81-.96*lift).transformDirection(this.root.matrixWorld)
    const goal=new T.Quaternion().setFromUnitVectors(axis,towards).multiply(q)
    hand.quaternion.copy(hand.parent!.getWorldQuaternion(q).invert().multiply(goal))
  }
  poseHelm(steer:number){
    this.chest.rotateX(.079)
    this.head.rotateY(-.61*steer)
    for(const s of [-1,1] as const){
      const angle=steer*1.76
      // Keep the hands at ten and two as the wheel turns, with a limited
      // wrist arc before the driver changes grip.
      const a=clamp(angle,-.55,.55)+s*.266
      this.reach(s,new T.Vector3(s*.18*Math.cos(a),1.026+s*.174*Math.sin(a),.398+s*.06*Math.sin(a)),
        new T.Vector3(s*.93,-1,-.282))
    }
  }
  poseCounter(t:number,customer:number){
    // Keep elbows on the vendor side of the cart. Look up at a customer
    // and lift one hand from the work surface to offer a serving.
    const phase=t*1.837+this.phase,serve=.5+.5*Math.cos(phase)
    this.chest.rotateX(.075-.046*customer)
    this.head.rotateX(.237*(1-customer))
    this.reach(-1,new T.Vector3(-.139+.052*Math.sin(phase),1.107+.043*serve,.399),
      new T.Vector3(-.82,-1,-.2))
    this.reach(1,new T.Vector3(.166,.1*customer*serve+1.107,.353+.081*serve),
      new T.Vector3(.79,-1,-.21))
  }
  poseFishing(t:number,cast:number,pull:number,handle:T.Vector3,angle:number){
    const raise=cast+.839*pull
    this.chest.rotateX(.084+.011*Math.sin(t*2)-raise*.129)
    this.head.rotateX(.193-.125*raise)
    this.head.rotateY(-.084)
    const grip=(x:number,offset:number,lower:number)=>new T.Vector3(
      handle.x+x,handle.y+offset*Math.sin(-angle)-lower,handle.z+offset*Math.cos(angle)-.073)
    this.reach(-1,grip(-.036,.014,.024),new T.Vector3(-.67,-1,-.21))
    this.reach(1,grip(.086,.083,.092),new T.Vector3(.786,-1,-.239))
  }
  // Only a glancing contact is animation-driven. For a knockdown the
  // physical skeleton also handles the transition back to standing.
  private stagger(hit:Reaction){
    const {brace,step}=reactionPose(hit),k=this.body.scale.y
    this.body.rotation.x=-brace*.167
    this.body.position.z=k*this.base*.01*Math.sin(brace*.167)
    this.body.position.y-=k*.065*step
    this.chest.rotateX(.12*brace)
    this.chest.rotateZ(hit.side*.17*brace)
    this.head.rotateX(.17*brace)
    for(const s of [-1,1] as const){
      if(hit.age<.23)this.seatFoot(s,new T.Vector3(s*.139,.14+.12*step*(s===1?1:0),step*s*.24).multiplyScalar(k))
      if(brace>=.1)this.reach(s,new T.Vector3(s*(.283+.255*brace),.854+.35*brace,.104+.29*brace).multiplyScalar(k),
        new T.Vector3(s*.92,-.6,-.54))
    }
  }
  clearTraffic(traffic:readonly Footprint[],extra?:Footprint){
    if(this.root.visible&&!this.fall)clearStanding(this.body,this.rigByName,traffic,extra,this.settling>0)
  }
  animate(t:number,dt:number,opt:Motion){
    const ride=!!opt.ride,air=opt.air??0
    this.lift=opt.reaction?.lift??air
    // The return trip has variable length. Keep supporting the toes
    // until the last walking stride has blended into the idle pose.
    const returning=opt.returning&&opt.speed>0
    this.settling=this.fall?.restBlend||returning ? .5 : Math.max(0,this.settling-dt)
    this.fall=opt.reaction?.ragdoll
    this.body.quaternion.identity()
    this.body.position.x=0
    if(this.helmet)this.helmet.visible=ride||!!opt.helmet
    if(opt.reaction&&(opt.reaction.fall||opt.reaction.age<.2))this.movement=this.riding=0
    this.movement=damp(this.movement,ride||air>.09?0:clamp(opt.speed/1.21),17,dt)
    const weight=this.movement<.002?0:this.movement
    this.fast=damp(this.fast,opt.run?1:0,15,dt)
    this.walk.setEffectiveWeight(weight*(1-this.fast))
    this.run.setEffectiveWeight(weight*this.fast)
    this.walk.timeScale=clamp(opt.speed/1.48,.55,1.57)
    this.run.timeScale=clamp(opt.speed/4.24,.68,1.4)
    this.mixer.update(dt)
    this.riding=damp(this.riding,ride?1:0,21,dt)
    const rest=(1-weight)*(1-this.riding)
    const f=t+this.phase
    for(let i=0;i<this.pose.length;i++){
      const b=this.pose[i]
      if(!weight){b.node.position.copy(b.p);b.node.quaternion.copy(b.q)}
      else if(weight<.999){
        // AnimationMixer already blended with its captured rest pose.
        if(b.node===this.hips)b.node.position.y=T.MathUtils.lerp(this.base,b.node.position.y,weight)
      }
      if(this.riding>.001&&this.seated.length){
        b.node.quaternion.slerp(this.seated[i].q,this.riding)
        b.node.position.lerp(this.seated[i].p,this.riding)
      }
    }
    if(this.fall){
      this.opened=0
      if(this.canopy)this.canopy.visible=false
      skinFall(this.body,this.rigByName,this.fall)
      if(this.fall.restBlend){
        this.footing??=new Footing(this.rigByName)
        this.footing.rememberStance(this.root)
      }
      return
    }
    this.body.position.z=0
    this.body.position.y=rest*(.0012*Math.sin(f*2.6)-.007)-weight*(.019-.011*this.fast)
    this.chest.rotateX(rest*(.025+Math.sin(f*2.33)*.014))
    this.chest.rotateZ(rest*.016*Math.sin(f*1.16))
    this.head.rotateY(Math.sin(f*.825)*.117*rest)
    this.head.rotateX(.026*Math.cos(f*1.56)*rest)
    if(ride&&this.riding>.92){
      const angle=opt.steer??0
      this.chest.rotateX(opt.braking?.066:.006*Math.sin(f*9.7))
      this.head.rotateY(angle*.541)
      if(Math.abs(angle)>.002||opt.braking){
        for(const side of [-1,1] as const)this.reach(side,wrist(side,angle),new T.Vector3(side*.89,-1,-.27))
      }
    }
    if(!ride&&opt.land){
      const k=opt.land
      this.body.position.y-=k*.057
      this.chest.rotateX(k*.116)
      for(const limb of ['Left','Right']){
        this.rigByName[limb+'UpLeg'].rotateX(-k*.341)
        this.rigByName[limb+'Leg'].rotateX(k*.682)
        this.rigByName[limb+'Foot'].rotateX(-k*.341)
      }
    }
    if(air>.025){
      this.rigByName.LeftUpLeg.rotateX(-air*.59)
      this.rigByName.LeftLeg.rotateX(air*.52)
      this.rigByName.RightLeg.rotateX(air*.78)
      for(const side of [-1,1] as const)this.reach(side,new T.Vector3(.40*side,1.09+air*.22,.266),new T.Vector3(side,-.53,-.58))
    }
    if(opt.plant&&air<.001&&this.riding<.01){
      this.footing??=new Footing(this.rigByName)
      this.footing.update(this.root,this.body,dt,weight,opt.returning)
    }
    if(opt.umbrella&&!ride&&conditions.value.y>.131&&!sheltered(this.root.position,this.root.position.y+1.67)){
      if(!this.canopy){
        this.canopy=umbrella(Math.floor(this.phase*3.736))
        this.root.add(this.canopy)
      }
      this.opened=damp(this.opened,1,12,dt)
    }else if(this.opened)this.opened=damp(this.opened,0,14,dt)
    if(this.canopy){
      const u=this.canopy,scale=this.body.scale.y
      u.visible=this.opened>.063&&!ride
      if(u.visible){
        const bob=.018*weight*Math.sin(t*10.2+this.phase)
        u.scale.set(scale*this.opened,scale,scale*this.opened)
        u.position.set(.254*scale,1.213*scale+bob,.266*scale)
        u.rotation.set(-.172+.027*Math.sin(f*.883),0,.184+.049*Math.cos(f*1.822))
        if(this.close)this.reach(1,u.position.clone().add(new T.Vector3(.031,-.026,-.048)),new T.Vector3(.76,-1,-.233))
      }else this.opened=0
    }
    if(opt.wave&&!ride){
      this.reach(-1,new T.Vector3(-.338+.083*Math.sin(t*11),1.625,.199),new T.Vector3(-.88,-.419,-.127))
    }
    if(opt.reaction&&!opt.reaction.fall)this.stagger(opt.reaction)
  }
}
let mounted:T.Group|undefined
export function scooter(){
  if(mounted)return mounted.clone()
  const root=model('motor-scooter')
  // Fold up the parking stand on the rideable instance only.
  root.traverse(o=>{
    if(!(o instanceof T.Mesh))return
    const g=o.geometry as T.BufferGeometry,ix=g.index!,p=g.attributes.position
    const out=[]
    for(let i=0;i<ix.count;i+=3){
      const a=ix.getX(i),b=ix.getX(i+1),c=ix.getX(i+2)
      const y=(p.getY(a)+p.getY(b)+p.getY(c))/3
      const z=(p.getZ(a)+p.getZ(b)+p.getZ(c))/3
      if(y>.193||Math.abs(z)>.331)out.push(a,b,c)
    }
    o.geometry=g.clone().setIndex(out)
  })
  mounted=root
  return root.clone()
}
