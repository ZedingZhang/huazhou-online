import * as T from 'three'
import { type Point, distance } from '../game/math.ts'
import type { Footprint } from '../game/contact.ts'
import { RailTrip, cars, alongRail } from '../game/rail.ts'
import { texture } from './assets.ts'
import { canvasTexture, footShadow, part } from './geometry.ts'

const base=0x293032,frame=0x495052,roof=0x94958d,band=0xd4ba66,body=0x1e493c
const metal=new T.MeshStandardMaterial({roughness:.52,metalness:.17,vertexColors:true})
metal.onBeforeCompile=s=>{
  s.uniforms.wear={value:texture('concrete_wall_004')}
  s.vertexShader='varying vec3 metalPos;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nmetalPos=position;')
  s.fragmentShader='uniform sampler2D wear;varying vec3 metalPos;\n'+s.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec3 n=abs(normalize(cross(dFdx(metalPos),dFdy(metalPos))));
    vec2 v=n.x>.59?metalPos.zy:n.y>.59?metalPos.xz:metalPos.xy;
    float grime=texture2D(wear,v*vec2(.236,.112)).g;
    float roll=texture2D(wear,v*.943).r;
    float low=mix(.55,1.,smoothstep(.42,1.99,metalPos.y));
    diffuseColor.rgb*=clamp(.504+1.12*grime+.849*roll,.582,1.294)*low;
  `)
}
const windows=new T.MeshStandardMaterial({color:0x30454b,roughness:.153,metalness:.67,emissive:0xe8c690,emissiveIntensity:0})
const screen=new T.MeshStandardMaterial({color:0x233742,roughness:.24,metalness:.54})
const lamps=new T.MeshBasicMaterial({color:0xfff4da})
const nameplate=new T.MeshLambertMaterial({map:canvasTexture(1024,256,c=>{
  c.fillStyle='#e4e2d3';c.fillRect(0,0,1024,256)
  c.strokeStyle='#202a33';c.lineWidth=10;c.strokeRect(11,11,1002,234)
  c.textBaseline='middle';c.textAlign='center'
  c.fillStyle='#1f3445'
  c.font='bold 130px "Microsoft YaHei", sans-serif'
  c.fillText('河 茂 线',512,97)
  c.font='bold 56px Arial';c.fillText('H E M A O    R A I L W A Y',512,197)
})})
function carriage(engine=false){
  const g=new T.Group(),length=engine?19.9:24.23
  const l=length/2,w=engine?1.542:1.559
  const panel=engine?0x22655a:body
  part(g,0,0,0,b=>{
    b.box(0,1.114,0,w*1.98,.354,length,base)
    b.box(0,.762,0,2.131,.57,engine?9.29:11.8,0x434541)
    b.box(0,2.479,0,w*2,2.451,length,panel)
    b.box(0,3.798,0,w*2-.042,.252,length-.088,roof)
    for(let i=0;i<11;i++){
      const a=(i-5)*.178
      const x=1.852*Math.sin(a)
      b.box(x,2.402+1.85*Math.cos(a),0,.36,.118,length-.142,roof,0,0,-a)
      if(i%2)b.box(x,2.481+1.85*Math.cos(a),0,.043,.051,length-.234,0xa8a9a1)
    }
    for(const s of [-1,1]){
      const end=s*l
      b.box(0,1.039,end,1.089,.18,1.01,frame)
      b.box(0,.914,end,.347,.268,1.32,base)
      const mid=s*(l-3.27)
      b.box(0,.667,mid,2.16,.471,3.994,base)
      b.box(0,.613,mid,2.856,.263,3.62,0x434744)
      const axles=engine?[-1.658,0,1.658]:[-1.327,1.327]
      for(const j of axles){
        b.cyl(0,.534,mid+j,.278,2.45,base,12,1,0,Math.PI/2)
        for(const a of [-1,1]){
          b.cyl(a*.782,.538,mid+j,.477,.215,0x74736e,16,1,0,Math.PI/2)
          b.cyl(a*.691,.538,mid+j,.491,.065,0x50504c,16,1,0,Math.PI/2)
          b.cyl(a*1.365,.565,mid+j,.197,.194,base,10,1,0,Math.PI/2)
          b.cyl(a*1.462,.565,mid+j,.124,.043,0x848280,10,1,0,Math.PI/2)
          for(let k=-1;k<=1;k++)b.cyl(a*1.272,.822+k*.088,mid+j*.7,.168,.048,0x272b2b,8)
        }
      }
      const x=s*w
      b.box(x,1.617,0,.038,engine?.26:.087,length,band)
      b.box(x,3.491,0,.041,.076,length,band)
      for(const f of [-1,1]){
        const z=f*(l-1.523)
        b.box(x,2.417,z,.038,2.231,1.006,0x173d34)
        b.box(x+s*.025,2.393,z,.033,2.116,.929,0x2d5548)
        b.box(x+s*.054,2.79,z,.042,.694,.606,0x132529)
        b.box(x+s*.075,2.78,z,.043,.574,.509,0x526260)
        b.box(x+s*.059,2.098,z-.311,.06,.053,.221,0xaaa997)
        for(const k of [-1,1])b.cyl(x+s*.079,1.805,z+k*.563,.022,1.68,0xc7c5b9,6)
        for(let j=0;j<3;j++)b.box(x-s*.085,.77+.235*j,z,.302,.075,1.003,0x85847c)
      }
      if(engine){
        for(let i=-3;i<4;i++){
          b.box(x,2.682,i*1.78,.045,1.152,1.525,0x122d2c)
          for(let j=0;j<11;j++)b.box(x+s*.034,2.164+j*.106,i*1.78,.045,.064,1.446,0x4b6561)
        }
        for(let f=0;f<3;f++){
          b.cyl(0,4.277,2.98+f*1.81,.788,.169,0x525958,16)
          b.cyl(0,4.374,2.98+f*1.81,.686,.055,0x2c373a,16)
        }
        b.box(0,4.321,-2.16,1.178,.315,1.768,0x4f5352)
        b.box(0,4.523,-2.16,.779,.128,1.114,0x303233)
      }else{
        const zz=end+s*.15
        b.box(0,2.36,zz,1.225,2.226,.32,0x252b2e)
        b.box(0,4.239,s*8.616,1.722,.378,2.582,0x9f9f95)
        for(let j=0;j<12;j++){
          const z=(j-5.5)*1.588
          b.box(x,2.755,z,.048,1.155,1.359,0x142a26)
          b.box(x,2.759,z,.061,1.064,1.308,0xa29e8c)
          b.box(x+s*.081,2.972,z,.042,.041,1.275,0x747972)
          b.box(x,1.263,z,.116,.086,1.56,0x354a41)
        }
      }
    }
    if(engine)for(const f of [-1,1]){
      const z=l*f
      b.box(0,2.56,z,3.074,2.338,.121,0x287064)
      b.box(0,3.16,z+.071*f,2.89,1.013,.07,0x162927)
      b.box(0,3.752,z+.081*f,3.163,.115,.267,0x938e7d)
      b.box(0,1.642,z+.122*f,3.108,.214,.099,band)
      b.box(0,.779,z,2.832,.762,.243,0x7e2b1e)
      b.box(0,1.181,z+.061*f,3.046,.265,.171,0x343838)
      for(const s of [-1,1]){
        b.box(.768*s,2.133,z+.115*f,1.599,.116,.091,band,0,0,s*.36)
        b.box(s*1.156,1.905,z+.124*f,.488,.275,.129,0x282f2a)
        b.rod([s*.315,2.718,z+.175*f],[s*.875,3.215,z+.183*f],.021,0x242928,6)
        b.box(s*.875,3.215,z+.183*f,.716,.037,.034,base,0,0,s*.106)
      }
      b.box(0,3.901,z,.581,.266,.263,frame)
    }
  },metal)
  if(engine){
    part(g,0,0,0,b=>{
      for(const s of [-1,1])for(const f of [-1,1]){
        b.box(s*.716,3.138,(l+.131)*f,1.312,.825,.029,0xffffff)
        b.box(s*w,3.077,(l-.5)*f,.063,.891,.737,0xffffff)
      }
    },screen)
    part(g,0,0,0,b=>{
      for(const s of [-1,1]){
        b.cyl(s*1.16,1.905,l+.194,.107,.067,0xffffff,12,1,Math.PI/2)
        b.cyl(s*.136,3.916,l+.161,.097,.066,0xffffff,12,1,Math.PI/2)
      }
    },lamps)
    const beam=footShadow(5.46,11)
    beam.position.set(0,.078,l+4)
    beam.material.blending=T.AdditiveBlending
    beam.material.color.setHex(0xffe7ae)
    beam.material.opacity=.45
    beam.name='beam';g.add(beam)
  }else{
    part(g,0,0,0,b=>{
      for(const s of [-1,1])for(let j=0;j<12;j++)b.box((w+.044)*s,2.757,(j-5.5)*1.588,.038,.979,1.242,0xffffff)
    },windows)
    part(g,0,0,0,b=>{
      for(const s of [-1,1])b.plane(s*(w+.058),1.937,0,1.326,.323,0xffffff,s*Math.PI/2)
    },nameplate)
  }
  const shadow=footShadow(6.39,length*1.47)
  shadow.position.y=.085
  shadow.material.opacity=.7;g.add(shadow)
  return g
}

export class Train {
  trip=new RailTrip()
  readonly bodies:Footprint[]
  private consist:T.Group[]
  private beam:T.Object3D
  constructor(scene:T.Scene){
    const coach=carriage(),engine=carriage(true)
    this.consist=cars.map((_,i)=>i===0?engine:i===1?coach:coach.clone())
    this.bodies=this.consist.map((c,i)=>({center:c.position,heading:0,width:3.36,long:i?24.42:20.4}))
    this.beam=engine.getObjectByName('beam')!
    scene.add(...this.consist)
  }
  update(p:Point,dt:number,night:number,vehicle?:Footprint){
    this.trip.update(p,dt,vehicle)
    this.beam.visible=night>.17
    windows.emissiveIntensity=night*.339
    for(const [i,c] of this.consist.entries()){
      const d=this.trip.at-cars[i]
      const front=alongRail(d+7),back=alongRail(d-7)
      c.position.set((front.x+back.x)*.5,.009,(front.z+back.z)*.5)
      this.bodies[i].heading=c.rotation.y=Math.atan2(front.x-back.x,front.z-back.z)
      c.visible=distance(p,c.position)<558
    }
  }
}
