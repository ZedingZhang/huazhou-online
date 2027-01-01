import { maohe, mhPoint } from '../game/maohe.ts'
import { mhBollards, mhEntryLane, mhExitLane, mhGrade, mhPillars, mhRamp, mhShaft, mhSpaces, mhToe, mhWalkway, mhZone } from '../game/mhGarage.ts'
import { deck } from '../game/mallLevels.ts'
import { randomGenerator, type Point } from '../game/math.ts'
import { TownBuilder, type World } from './builder.ts'
import type { XYZ } from './geometry.ts'
import { arrow, parkedFleet } from './garage.ts'
import { glyphUV } from './mallSigns.ts'
import { parkingUV, spaceUV, type ParkingSign } from './mhParkingSigns.ts'

const cream=0xe7e6dc,white=0xfffdf1,ink=0x212a30,green=0x068779,amber=0xffb62b
const paint={A:green,B:0x2369a9,C:0xc45c32}
const {x:start,w:width,z:lane,roof}=mhRamp,edge=lane+width/2
const half=Math.PI/2

function board(w:TownBuilder,id:ParkingSign,x:number,y:number,z:number,a:number,span=4.4){
  w.layer('mhParking').plane(x,y,z,span,span*.24,0xffffff,a,0,parkingUV(id))
}

export function parkingPortal(w:TownBuilder){
  const b=w.base,g=w.layer('mallGlow')
  // A lane on either side of the reader island. The folded arms are
  // animated by the same mechanism as the barriers at the other mall.
  b.box(0,3.97,lane,.71,1.18,width,ink)
  b.box(-.266,3.345,lane,.408,.112,width,ink)
  for(const s of [-1,1]){
    const v=lane+s*2.55
    board(w,s>0?'entry':'closed',-.378,3.97,v,-half,4.66)
    board(w,s<0?'exit':'slow',.369,3.97,v,half,4.61)
    g.box(-.496,3.335,v,.082,.092,4.87,s>0?0x35ff94:0xff4932)
    b.box(0,1.7,lane+s*5.17,.74,3.46,.27,ink)
    for(let j=0;j<9;j++)b.box(-.396,.174+j*.354,lane+s*5.17,.086,.234,.28,amber,0,.435)
    b.box(1.67,.83,lane+s*.269,.43,1.369,.249,amber)
    b.box(1.666,1.46,lane+s*.271,.464,.128,.25,ink)
    b.box(1.66-s*.923,.91,lane,.132,1.5,.158,ink)
    b.box(1.66-s*.923,1.633,lane,.362,.231,.327,cream)
    b.box(1.66-s*1.111,1.63,lane,.042,.204,.28,ink)
    g.box(1.66-s*1.14,1.668,lane,.021,.045,.12,0x66ffaa)
  }
  b.box(1.66,.123,lane,2.84,.229,.76,amber)
  for(let i=0;i<6;i++)b.box(.433+i*.49,.126,lane,.27,.228,.773,ink)
  b.box(roof,2.687,lane,.19,5.914,width,0xac9b83)
  b.box(roof/2,2.762,edge+.04,roof,5.72,.197,0xc5beb4)
}

function incline(w:TownBuilder){
  const b=w.layer('concrete'),g=w.layer('mallGlow')
  const q=(u:number,v:number,h:number):XYZ=>[u,mhGrade(u)+h,v]
  const strip=(x:number,to:number,z:number,d:number,c:number,h=.053)=>
    b.face(q(x,z+d/2,h),q(to,z+d/2,h),q(to,z-d/2,h),c,q(x,z-d/2,h))
  strip(start-.04,mhToe+.02,lane,width,0x596368,.026)
  const soffit=(x:number)=>3.98-4.34*x/roof
  for(const s of [-1,1]){
    const v=lane+s*(width/2-.172)
    strip(start,mhToe,lane+s*.131,.125,amber)
    strip(start,mhToe,v-s*.361,.148,white)
    b.box(start/2,1.811,v,start,3.7,.142,cream)
    b.box(start/2,1.332,v-s*.088,start,.71,.101,s>0?green:0x2369a9)
    for(let x=start;x<mhToe;x+=1.5){
      const end=x+1.5,c=(x-start)%3?amber:ink
      const up=(x:number):XYZ=>[x,x>=roof?-.32:soffit(x)+.05,v]
      b.face(q(x,v,0),q(end,v,0),up(end),cream,up(x))
      const stripe=v-s*.018
      b.face(q(x,stripe,1.09),q(end,stripe,1.09),q(end,stripe,1.92),s>0?green:0x2369a9,q(x,stripe,1.92))
      for(const k of [-1,1])b.rod(q(x+.69+s*.28,v-s*.048,1.495),q(x+.69-s*.13,v-s*.048,1.495+k*.296),.057,white,5)
      const lip=v-s*.199
      b.face(q(x,lip,.01),q(end,lip,.01),q(end,lip,.345),c,q(x,lip,.345))
      b.face(q(x,lip,.345),q(end,lip,.345),q(end,v,.345),c,q(x,v,.345))
    }
    const z=s>0?mhEntryLane:mhExitLane
    for(let x=7;x<38;x+=9){
      arrow(w,x,mhGrade(x)+.063,z,s,-deck/mhRamp.length)
      for(let k=0;k<5;k++)strip(x+2.37+k*.33,x+2.504+k*.33,z,3.989,0xc5c3ac)
    }
  }
  for(let x=0;x<roof;x+=4){
    const a=soffit(x),b2=soffit(x+4)
    b.face([x,a,lane-width/2],[x+4,b2,lane-width/2],[x+4,b2,edge],0x899398,[x,a,edge])
    const u=x+2
    b.box(u,soffit(u)-.05,lane,.361,.12,width,ink)
    for(const s of [-1,1])g.box(u,soffit(u)-.135,lane+s*2.49,.164,.071,3.61,white)
  }
  for(const x of [28,33,38])for(const s of [-1,1])g.box(x,-.48,lane+s*2.51,.146,.12,3.46,white)
}

function shell(w:TownBuilder){
  const b=w.layer('concrete'),glow=w.layer('mallGlow')
  const cap=deck-.36
  // Two L-shaped surfaces avoid a flat road across the incline.
  for(const [x,z,l,d] of [[66.5,(edge-3)/2,133,-3-edge],[(133+mhToe)/2,lane,133-mhToe,width+.58]]){
    b.plane(x,.016,z,l,d,0x98a4a1,0,-half)
  }
  b.plane(66.5,cap,(edge-3)/2,133,-3-edge,0x9ba49f,0,half)
  b.plane((133+roof)/2,cap,lane,133-roof,width+.6,0x9ba49f,0,half)
  for(const [x,z,l,d] of [[86,-43.9,94,.34],[66.5,-3.1,133,.34],[132.9,-23.5,.34,41],[.1,(edge-3)/2,.34,-3-edge],[mhToe/2,edge,mhToe,.238]]){
    b.box(x,cap/2,z,l,cap,d,cream)
    b.box(x,1.422,z,l+.031,.795,d+.031,green)
    b.box(x,.294,z,l+.05,.59,d+.05,ink)
  }
  for(const {x,z} of mhPillars){
    const zone=mhZone(x)
    w.layer('contact').plane(x,.065,z,1.91,1.93,white,0,-half)
    b.box(x,cap/2,z,.788,cap,.788,cream)
    b.box(x,2.211,z,.811,2.494,.811,paint[zone])
    b.box(x,.54,z,.815,1.08,.815,ink)
    for(const s of [-1,1]){
      for(const n of [-1,1])for(let j=0;j<3;j++)b.box(x+s*.38,.209+j*.344,z+n*.38,.11,.15,.11,amber)
      w.layer('mallSigns').plane(x,2.336,z+s*.411,.757,.816,white,s>0?0:Math.PI,0,glyphUV(zone))
      w.layer('mallSigns').plane(x+s*.411,2.336,z,.747,.816,white,s*half,0,glyphUV(zone))
      glow.box(x,3.535,z+s*.413,.79,.04,.028,0xfff0c6)
    }
  }
  // Exposed fire mains and the return air trunk stop at the portal.
  for(const [z,begin] of [[lane,40],[-18,0],[-6,0]]){
    const length=133-begin,x=begin+length/2
    b.box(x,4.408,z+2.882,length,.521,1.06,0xa5adaa)
    for(const dz of [-2.51,-2.194])b.rod([begin,4.24,z+dz],[133,4.24,z+dz],.093,0xb72725,7)
    for(let u=begin+3;u<133;u+=7.4){
      b.box(u,4.755,z,.466,.569,10.711,0x9da49b)
      b.box(u,4.408,z+2.882,.107,.583,1.128,0x636d70)
      b.box(u,4.087,z-2.32,.11,.083,.754,ink)
      for(const dz of [-1.47,1.47]){
        b.box(u,4.261,z+dz,.255,.14,2.237,0x4c5c5a)
        glow.box(u,4.167,z+dz,.18,.068,2.179,0xf2fcff)
      }
    }
  }
  for(const x of [9,27,62,82,99,117]){
    const color=paint[mhZone(x)]
    b.box(x,2.26,-3.31,6.5,4.523,.111,color)
    w.layer('mallSigns').plane(x-2.15,2.46,-3.38,1.46,1.72,white,Math.PI,0,glyphUV(mhZone(x)))
    board(w,'b1',x+.897,2.44,-3.385,Math.PI,4.11)
  }
}

function markings(w:TownBuilder){
  const b=w.layer('concrete')
  const line=(x:number,z:number,width:number,d:number,c:number,h=.039)=>b.plane(x,h,z,width,d,c,0,-half)
  for(const [i,{x,z,dir,zone,access,parked}] of mhSpaces.entries()){
    const back=z-dir*2.546
    if(parked)w.layer('contact').plane(x,.068,z,3.15,6.36,white,0,-half)
    line(x,z,2.91,5.12,access?0x2a719d:0x798885,.028)
    for(const s of [-1,1]){
      line(x+s*1.46,z,.076,5.18,white)
      b.box(x+s*.689,.09,z-dir*1.975,.748,.146,.18,ink)
      b.box(x+s*.689,.114,z-dir*1.975,.415,.126,.19,amber)
    }
    line(x,back,2.924,.108,white)
    line(x,z+dir*2.142,1.65,.711,access?ink:paint[zone],.046)
    w.layer('mhParking').plane(x,.055,z+dir*2.142,1.235,.575,white,dir>0?0:Math.PI,-half,spaceUV(i))
  }
  for(let x=mhToe+1.5;x<132;x+=3.3)line(x,lane,1.95,.143,amber)
  for(const x of [44,62,78,106,122])for(const s of [-1,1]){
    arrow(w,x,.058,s>0?mhEntryLane:mhExitLane,s)
    if(x!==44)arrow(w,x,.05,-17.94+s*1.99,s)
  }
  for(const x of [52,90,126])w.local(x,0,-27.517,-half,()=>{
    arrow(w,0,.046,2,1)
    arrow(w,0,.046,-2,-1)
  })
  // A painted footpath links the parking rows to the lift's two sides.
  for(const [x,z,l,d] of [[mhWalkway,-27.68,2.74,10.92],[40.423,-24.365,8.55,2.77],[mhWalkway,-10.85,2.74,5.77]]){
    line(x,z,l,d,green,.061)
  }
  for(let k=0;k<11;k++)line(mhWalkway,-21.716+k*.744,2.74,.398,white,.062)
  for(const x of [49.8,91.236])for(let k=0;k<13;k++)line(x,-43.13+k*.74,2.59,.38,white)
  for(const x of [42.25,84.42,115.7]){
    line(x,-35.8,.29,3.996,amber)
    line(x,-41.1,.29,3.995,amber)
  }
}

function wayfinding(w:TownBuilder){
  const b=w.layer('concrete'),g=w.layer('mallGlow')
  for(const {x,z} of mhBollards){
    b.cyl(x,.461,z,.089,.892,ink,9)
    for(const y of [.569,.773])b.cyl(x,y,z,.094,.102,amber,9)
  }
  const {x,z,w:span,d}=mhShaft
  b.box(x,2.54,z,span,5.08,d,0x525950)
  b.box(x,1.68,-27,3.73,3.36,.22,0xb19865)
  for(const s of [-1,1]){
    b.box(x+s*.82,1.58,-26.878,1.615,3.16,.102,0xc0aa8c)
    b.box(x+s*2.134,1.455,-26.941,.213,.842,.11,ink)
    g.box(x+s*2.133,1.52,-26.871,.128,.121,.052,0xffcc50)
    b.box(x+s*3,2.49,z,.103,5.012,d,green)
    board(w,s>0?'lobby':'up',x+s*3.072,2.49,z,s*half,4.188)
  }
  board(w,'up',x,3.942,-26.928,0,4.19)
  g.box(x,3.315,-26.861,3.61,.081,.054,white)
  board(w,'cinema',x,2.48,z-d/2-.02,Math.PI,5.5)
  function suspended(x:number,z:number,front:ParkingSign,back:ParkingSign,a=half){
    w.local(x,3.47,z,a,()=>{
      b.box(0,0,0,4.27,1.081,.145,ink)
      for(const s of [-1,1])b.cyl(s*1.81,1.009,0,.032,1.19,ink,6)
      board(w,front,0,0,.081,0,4.18)
      board(w,back,0,0,-.081,Math.PI,4.18)
    })
  }
  for(const x of [47,73,104,121]){
    suspended(x,mhEntryLane,'b1',x===47?'lobby':'parking')
    suspended(x,mhExitLane,'exit','b1')
  }
  suspended(49,-18,'walk','b1')
  suspended(52,-25,'turn','parking',0)
  suspended(90,-25,'turn','parking',0)
  suspended(126,-25,'turn','parking',0)
  for(const x of [52,90,126])board(w,'turn',x,2.326,-43.694,0,5.298)
  board(w,'right',132.694,2.263,-38.42,-half,5.72)
  board(w,'turn',132.694,2.263,-18,-half,5.72)
}

export function maoheGarage(world:World){
  const meshes=world.capture(()=>{
    const w=new TownBuilder(world)
    w.local(maohe.x,0,maohe.z,0,()=>{
      incline(w)
      w.local(0,-deck,0,0,()=>{
        shell(w);markings(w);wayfinding(w)
      })
    })
    w.flush(maohe.x+66,maohe.z-22,192,162,0)
  })
  for(const m of meshes)m.userData.noCast=true
  const cars=parkedFleet(world,mhSpaces.filter(s=>s.parked),randomGenerator(8756))
  cars.position.set(maohe.x,-deck,maohe.z)
  return (p:Point)=>{
    const {x,z}=mhPoint(p),y=p.y??0
    const visible=y<=0&&(y<0&&x>=0&&x<=134&&z>=-45&&z<=0||x<31&&x> -86&&Math.abs(z-lane)<48)
    if(!visible)for(const m of meshes)m.visible=false
    cars.visible=visible&&y< -1.15
  }
}
