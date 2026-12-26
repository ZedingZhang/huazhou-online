import { randomGenerator, TAU } from '../game/math.ts'
import { arcadeRows, displays, gateColumns, hotPots, minzhu, type Snack } from '../game/minzhu.ts'
import { TownBuilder, type World } from './builder.ts'
import { shade, type XYZ } from './geometry.ts'
import { roof } from './heritage.ts'
import { bamboo, bowlStack, cakeTray, garmentRail, urn } from './shopFixtures.ts'
import { crate } from './produce.ts'

const maroon=0x842e21,bronze=0xb78e46,gold=0xedbe69,slate=0x41433c,granite=0xc4c3b6

// The middle bay and both side bays each have a curved line of green bulbs.
function eave(w:TownBuilder,x:number,width:number,y:number,rise:number,depth:number){
  const center=x===0,sweep=center?.663:.393,n=center?53:17
  roof(w,x,y,0,width,depth,rise,slate,sweep,true)
  const bulbs=w.layer('bulbs')
  for(const s of [-1,1]){
    for(let i=0;i<=n;i++){
      const t=i/n-.5
      const h=y-.091+(2*t)**4*sweep
      bulbs.rock(x+width*t,h,s*(depth/2+.096),.055,.054,.052,0x52d478,0,true)
      if(i%2===0)w.detail.box(x+width*t,h-.159,s*(depth/2-.177),.128,.109,.369,bronze)
    }
  }
  for(const s of [-1,1]){
    const u=x+s*(width-depth*.383)*.5
    w.detail.rod([u,y+rise,0],[u+s*.309,y+rise+.361,0],.074,bronze,6,.47)
  }
}

function relief(w:TownBuilder,x:number,y:number,z:number,len:number){
  const b=w.base,d=w.detail
  b.box(x,y,z,len,.423,.42,maroon)
  for(const k of [-1,1])d.box(x,y+.186*k,z,len+.15,.043,.494,bronze)
  const n=Math.round(len/.317)
  for(let i=0;i<n;i++){
    const u=x+((i+.5)/n-.5)*len
    d.box(u,y,z+.218,.192,.192,.032,bronze,0,0,Math.PI/4)
    d.box(u,y,z+.238,.121,.12,.022,maroon,0,0,Math.PI/4)
    d.box(u,y,z+.261,.067,.065,.019,gold)
  }
}

function portal(w:TownBuilder){
  const b=w.base,d=w.detail
  for(const s of [-1,1]){
    for(const u of gateColumns){
      const inner=u===gateColumns[0],x=s*u,h=inner?6.41:4.992
      b.box(x,.269,0,.657,.555,.657,0x989488)
      b.cyl(x,.621,0,.391,.224,granite,10,.819)
      b.cyl(x,(.715+h)*.5,0,.235,h-.715,inner?maroon:granite,14)
      for(const y of [.762,3.96,4.17,h-.18])d.cyl(x,y,0,.259,.091,bronze,12)
      if(!inner)for(let j=0;j<12;j++){
        const a=j*TAU/12
        d.cyl(x+.23*Math.sin(a),2.361,.23*Math.cos(a),.029,3.115,granite,5)
      }
      b.box(x,4.193,0,.548,.278,.559,bronze)
      d.box(x,4.373,0,.724,.129,.691,granite)
    }
    eave(w,s*5.057,3.411,5.277,.807,2.144)
    b.box(s*5.06,4.671,0,2.878,1.013,.524,maroon)
  }
  eave(w,0,9.824,6.764,1.117,2.816)
  b.box(0,5.647,0,7.395,1.592,.581,maroon)
  b.box(0,6.533,0,7.921,.268,.788,slate)
  for(const s of [-1,1])w.local(0,0,0,s>0?0:Math.PI,()=>{
    for(const j of [-1,1]){
      relief(w,5.065*j,4.681,.328,2.673)
      for(let i=0;i<4;i++){
        const x=j*2.836
        d.rod([x-.537,5.114+.236*i,.301],[x+.533,5.114+.236*i,.301],.026,bronze,5)
      }
      w.layer('bulbs').box(5.07*j,4.296,.347,2.268,.063,.067,0xffab52)
    }
    relief(w,0,4.911,.348,7.332)
    relief(w,0,6.358,.401,7.861)
    for(const side of [-1,1])for(let j=0;j<4;j++){
      const x=side*3.69,y=5.221+j*.282
      d.box(x,y,.321,.692+j*.19,.091,.247,bronze)
      d.box(x,y+.097,.318,.342+j*.12,.113,.278,0x723824)
    }
    b.box(0,5.622,.523,4.432,1.378,.312,bronze)
    w.sign('民主街',0,5.623,.702,4.279,1.253,0,false)
    w.layer('bulbs').box(0,6.293,.737,4.302,.043,.051,0xffc66a)
    w.lamp(0,5.47,.94,9.662,.941,1.739)
  })
}

// Street vendors stand under stitched fabric canopies with a real underside.
function parasol(w:TownBuilder,col:number){
  const b=w.base,d=w.detail
  b.cyl(0,1.468,-.237,.033,2.963,0x767573,8)
  const at=(i:number,t:number):XYZ=>{
    const a=i*TAU/24,r=t*(1.442-.073*Math.abs(Math.sin(a*4)))
    return [Math.cos(a)*r,2.919-.262*t-.33*t*t-.059*Math.abs(Math.sin(a*4))*t,-.237+Math.sin(a)*r]
  }
  for(let i=0;i<24;i++){
    const p=at(i,1),q=at(i+1,1),paint=shade(col,i%3===1?.91:1.087)
    const a=at(i,.47),c=at(i+1,.47)
    b.face(at(0,0),c,a,paint)
    b.face(a,c,q,paint,p)
    d.face(p,q,c,shade(col,.884),a)
    d.face(a,c,at(0,0),col)
    d.rod(p,q,.011,0xd4c6a4,5)
    if(i%3===0)d.rod([0,2.378,-.237],p,.011,granite,5)
  }
  w.layer('trim').box(0,2.217,.121,1.036,.052,.082,0xfdf3d1)
  w.lamp(0,2.083,.226,4.86,.919,.769)
}

function stew(w:TownBuilder){
  const d=w.detail,metal=w.layer('steel'),steel=0xb6b9b5,rnd=randomGenerator(4298)
  d.cyl(0,.041,0,.286,.082,0x474641,20)
  metal.cyl(0,.197,0,.301,.239,steel,24,1.052)
  metal.hoop(0,.322,0,.313,.014,0xdddcd9,0,Math.PI/2)
  for(const s of [-1,1]){
    for(const z of [-.071,.071])d.box(s*.336,.259,z,.114,.023,.022,steel)
    d.box(s*.39,.259,0,.037,.041,.189,0x392f2c)
  }
  d.cyl(0,.318,0,.302,.009,0x88381c,24)
  for(let i=0;i<32;i++){
    const a=i*2.39996,r=Math.sqrt(i)*.045
    d.rock(Math.cos(a)*r,.325,Math.sin(a)*r,rnd(.022,.052),rnd(.011,.036),.029,
      [0x6b3018,0xc88343,0xdda857,0x9b542a][i%4],a,true)
  }
  metal.oval(.161,.333,-.092,.057,.019,.048,steel)
  d.rod([.183,.331,-.111],[.324,.543,-.318],.009,steel,7)
  d.rod([.324,.543,-.318],[.377,.628,-.398],.015,0x693115,7)
}

function counter(w:TownBuilder,dish:Snack){
  const d=w.detail
  if(dish==='老街牛杂'){
    const pot=hotPots[dish]
    w.local(pot.x,0,pot.z,0,()=>stew(w))
    for(const side of [-1,1])bowlStack(d,.293+side*.116,0,.169,side<0?4:6)
    d.cyl(.684,.085,.156,.063,.17,0x9b2c1a,10)
    for(let i=0;i<9;i++){
      const a=i*TAU/9
      d.rod([.684,.026,.156],[.684+.074*Math.cos(a),.31+i*.005,.156+.074*Math.sin(a)],.005,0xe9c184,5)
    }
    return
  }
  if(dish==='韭菜油簸箕炊'){
    const pot=hotPots[dish]
    bamboo(d,pot.x,0,pot.z)
    d.cyl(-.086,.024,.163,.162,.048,0xe4e1d7,18,1.17)
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
      d.box(-.086+i*.074,.073,.163+j*.074,.071,.052,.071,0xf6edd1)
      d.rock(-.086+i*.074,.099,.163+j*.074,.034,.008,.014,0x60772e,i-j,true)
    }
    d.cyl(.313,.056,.09,.089,.112,0xcdc9c1,14,1.28)
    d.cyl(.313,.113,.09,.103,.008,0x465d21,14)
    d.rod([.31,.119,.069],[.403,.201,-.052],.008,0x92692f)
    bowlStack(d,.657,0,.122,6)
    return
  }
  if(dish==='现烤拖罗饼'){
    const rnd=randomGenerator(681)
    for(const s of [-1,1])cakeTray(d,s*.456,-.008,.005,rnd,s>0)
    return
  }
  if(dish==='化橘红')crate(w,{x:-.461,z:.036},0,4,0)
  else{
    urn(w,-.626,0,-.051,false)
    urn(w,-.199,0,.044,true)
  }
  for(let j=0;j<5;j++){
    const x=.236+j*.122
    d.cyl(x,.112,.159,.043,.224,dish==='化橘红'?0xc98934:0xf3e6bd,9,1.24)
    d.cyl(x,.238,.159,.056,.03,0xeee8dc,9)
    d.rod([x,.253,.16],[x+.019,.347,.155],.006,j%2?0x99302a:0xe9d4b1,5)
  }
}

function cart(w:TownBuilder,col:number,dish:Snack){
  const b=w.base,d=w.detail
  parasol(w,col)
  b.box(0,.627,0,1.729,.728,.724,0x989894)
  b.box(0,.644,.376,1.664,.617,.041,col)
  w.layer('steel').box(0,1.025,0,1.841,.089,.795,0xc1c3be)
  for(const s of [-1,1]){
    const metal=w.layer('steel')
    metal.box(s*.841,.655,.39,.034,.646,.045,0xb9bcb6)
    for(const y of [.391,.907])metal.cyl(s*.841,y,.419,.014,.012,0x727470,7,1,Math.PI/2)
    metal.box(s*.751,.254,0,.083,.092,.711,0x80837d)
    for(const x of [-.682,.682])metal.box(x,.27,s*.305,.058,.12,.066,0x787a77)
  }
  for(const s of [-1,1])for(const e of [-1,1]){
    b.cyl(.682*s,.157,e*.307,.158,.071,0x383534,10,1,Math.PI/2)
    d.cyl(.682*s,.157,e*.307,.08,.083,0x99958e,9,1,Math.PI/2)
  }
  w.sign(dish,0,.638,.414,1.572,.463,0,false)
  w.local(0,1.07,0,0,()=>counter(w,dish))
}

function portico(w:TownBuilder){
  const b=w.base,d=w.detail
  for(const side of [-1,1]){
    for(const z of arcadeRows){
      const x=side*6.166
      b.box(x,1.826,z,.374,3.702,.412,0xe5dfce)
      b.box(x,.338,z,.536,.713,.546,0xaaa89b)
      for(let j=-1;j<=1;j++)d.box(x-side*.189,2.064,z+.117*j,.048,2.572,.048,0xc6bfac)
      for(const y of [.716,3.436,3.578])b.box(x,y,z,.562,.108,.563,granite)
      d.box(x,3.312,z,.472,.149,.519,0xc3bda9)
      if(z===arcadeRows[0])continue
      b.box(side*6.602,3.899,z+2.376,1.69,.604,4.761,0xe1ddcb)
      b.box(side*6.63,4.157,z+2.376,1.831,.145,4.759,0xa79679)
      d.box(side*5.756,3.932,z+2.376,.081,.231,4.74,0x988672)
      w.layer('bulbs').box(side*5.778,3.654,z+2.376,.045,.035,4.745,0xe2a751)
    }
  }
}

// Tie the strings to the actual arcade posts. Their lowest point clears a
// rider or a pedestrian carrying an umbrella.
function festivalLights(w:TownBuilder){
  const d=w.detail,bulbs=w.layer('bulbs'),wire=0x554135
  for(let i=0;i<arcadeRows.length;i++){
    const z=arcadeRows[i],peak=i%2?.831:1.196
    const point=(x:number):XYZ=>[x,4.532-peak*(1-(x/6.165)**2),z]
    for(const side of [-1,1])d.cyl(side*6.166,4.387,z,.027,.54,wire,5)
    for(let j=-12;j<12;j++){
      const t=j*.514,p=point(t),q=point(t+.514)
      d.rod(p,q,.013,wire,4)
      const [x,y,u]=p
      if(j%4===0&&j!==-12){
        d.cyl(x,y-.098,u,.014,.196,wire,5)
        bulbs.loft(x,y,u,[[-.507,.085,.085],[-.419,.168,.168],[-.317,.19,.19],[-.218,.177,.177],[-.126,.085,.085]],0xb92215,8)
        for(const h of [-.523,-.111])d.cyl(x,y+h,u,.093,.051,bronze,8)
        bulbs.cyl(x,y-.629,u,.021,.165,0xe7a349,5,1.37)
      }else bulbs.rock(x,y-.045,u,.049,.063,.049,0xffb65a,0,true)
    }
    if(i%2===0)w.lamp(0,3.224,z,8.137,.834,.725)
    for(const side of [-1,1])w.lamp(side*5.659,3.48,z,6.25,.554,0)
  }
  // Sparse strings continue along the next shop fronts, beyond the
  // dense lanterns at the portal. Their warm spots remain visible at dusk.
  for(let i=0;i<11;i++){
    const z=-55-i*7.6
    for(const side of [-1,1]){
      d.rod([0,4.48,z],[side*7.582,5.126,z],.018,wire,5)
      for(let j=1;j<=9;j++){
        bulbs.rock(side*j*.751,4.445+.064*j,z,.063,.083,.064,j%3?0xeca759:0xd86832,0,true)
      }
    }
    w.lamp(0,4.424,z,9.01,.613,.67)
  }
}

export function pedestrianStreet(world:World){
  const w=new TownBuilder(world)
  w.local(minzhu.x,0,minzhu.z,minzhu.a,()=>{
    portal(w)
    portico(w)
    festivalLights(w)
    for(const [i,[kind,x,z,yaw,col,dish]] of displays.entries()){
      if(kind==='rack')w.local(x,0,z,yaw,()=>garmentRail(w.detail,0,0,1.931,true,i*3))
      else if(kind==='bike')w.prop('motor-scooter',x,z,yaw,1,94,.007,col)
      else if(kind==='stall')w.local(x,0,z,yaw,()=>cart(w,col,dish))
      w.layer('contact').plane(x,.014,z,kind==='stall'?3.21:1.372,kind==='stall'?2.027:2.625,0xafafaf,yaw,-Math.PI/2)
    }
  })
  w.flush(minzhu.x,minzhu.z,319,171)
}
