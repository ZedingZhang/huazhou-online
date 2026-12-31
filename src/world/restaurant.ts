import { seating } from '../game/dining.ts'
import { type Fixture, type Shop } from '../game/shops.ts'
import type { TownBuilder } from './builder.ts'
import { boardUV, foodLetter } from './mallSigns.ts'
import { menuUV } from './menuPrint.ts'
import { artUV } from './mallArt.ts'
import { TAU } from '../game/math.ts'

const ink=0x211d1c,copper=0xba6630,cream=0xffe7b5,amber=0xffb253,red=0xbf2923
function foliage(w:TownBuilder,potted=true){
  const d=w.detail
  if(potted)d.cyl(0,.078,0,.082,.145,0xe6ddc6,9,1.32)
  for(let i=0;i<7;i++){
    const a=i*2.4
    d.oval(.078*Math.cos(a),.211,.078*Math.sin(a),.042,.124,.019,i%2?0x448856:0x799d49,.79,0,a)
  }
}

export function booth(w:TownBuilder,r:Shop,f:Fixture,finish:number){
  const g=w.layer('gallery'),d=w.detail,glow=w.layer('mallGlow')
  const {side,single,seat,top}=seating(f)
  const hot=r.id==='haidilao',pot=r.id==='buffet'||r.id==='hotpot'||hot
  const color=pot?0x236147:r.id==='fish'?0x703531:finish
  const width=single?.981:1.278
  g.box(top,.825,0,width,.134,1.422,0x68402e)
  g.box(top,.888,0,width+.017,.056,1.434,hot?0xfff7eb:pot?0xf3e4cc:0xc08555)
  g.box(top,.3,0,.19,.523,.64,ink)
  g.box(top,.086,0,.576,.098,.873,ink)
  for(const dir of single?[side]:[-1,1]){
    const x=dir*Math.abs(seat)
    if(hot){
      // Individual ivory chairs with squared ash armrests, under a white
      // tabletop with a flush black induction hob.
      const wood=0xc4996a,pad=0xe8d3ae
      g.box(x,.447,0,.649,.111,.738,wood)
      g.soft(x,.531,0,.641,.104,.714,pad)
      g.soft(x+dir*.343,.858,0,.138,.694,.739,pad,0,0,-dir*.069)
      for(const s of [-1,1]){
        for(const end of [-1,1]){
          const u=x+dir*end*.26
          d.rod([u+dir*end*.031,.061,s*.34],[u,.793,s*.343],.033,wood,7)
        }
        g.box(x,.794,.343*s,.666,.073,.064,wood)
      }
      if(dir!==side){
        const hob=seat-.753*side
        g.box(hob,.916,0,.581,.005,.601,ink)
        d.cyl(hob,.919,0,.252,.002,0x454041,24)
        d.cyl(hob,.921,0,.222,.002,0x221e20,24)
        for(let i=-1;i<=1;i++)d.box(hob+i*.054,.919,.279,.026,.002,.018,i?0x82796d:0xe5321e)
        d.cyl(-side*.467,.957,-.096,.143,.099,cream,14,1.16)
        d.cyl(-side*.469,1.013,-.096,.123,.017,0xb95526,14)
        d.cyl(-side*.459,1.027,.301,.064,.21,0xfffbef,10)
        for(const j of [0,1])d.box(-side*(.486+.026*j),.928,-.461,.016,.015,.237,wood)
      }
      continue
    }
    g.box(x,.262,0,.592,.432,1.281,0x402e25)
    g.box(x,.507,0,.673,.134,1.318,color)
    g.box(x+dir*.361,.816,0,.138,.919,1.335,color,0,0,-dir*.099)
    d.box(x+dir*.275,.926,0,.065,.628,1.304,color,0,0,-dir*.099)
    for(const z of [-.32,0,.32])d.box(x+.244*dir,.952,z,.013,.57,.016,ink,0,0,-dir*.099)
    if(dir!==side){
      if(pot){
        g.cyl(-side*.318,.942,.074,.236,.064,ink,18)
        g.cyl(-side*.318,1.038,.074,.183,.171,copper,17,1.245)
        d.cyl(-side*.318,1.128,.074,.221,.023,0xe8a357,17)
        g.cyl(-side*.318,1.171,.074,.209,.067,0xb0612d,17,.64)
        d.oval(-side*.318,1.234,.074,.047,.043,.047,ink)
      }else{
        d.cyl(-side*.341,.937,0,.194,.039,cream,15,1.14)
        d.cyl(-side*.341,.961,0,.138,.072,0xe3d3b8,14,1.162)
      }
      d.cyl(-side*.32,1.018,side*.421,.067,.2,0xfff9ea,10)
    }
  }
  w.local(top,.922,-.538,0,()=>foliage(w))
  d.box(top,.982,.521,.164,.119,.119,0xffddae)
  d.box(top,1.072,.521,.116,.071,.035,0xfffdf8,0,.23)
  if(hot)return
  // Short pendants, well above the guest's head and the table camera.
  d.cyl(top,3.928,0,.018,2.128,ink,6)
  if(pot){
    for(let j=0;j<2;j++){
      g.cyl(top,2.849-j*.263,0,.121,.186,0xb77a43,14)
      glow.cyl(top,2.733-j*.263,0,.118,.073,cream,14)
    }
    g.cyl(top,2.917,0,.25,.052,copper,15)
  }else{
    g.cyl(top,2.676,0,.323,.399,finish,14,.38)
    glow.cyl(top,2.459,0,.279,.037,cream,14)
  }
}

// Segments bend back at both ends. The counter, the gold reveal under
// its top and the waiting stools all follow the same radius.
export function curvedBar(w:TownBuilder,f:Fixture,buffet:boolean){
  const g=w.layer('gallery'),d=w.detail,lit=w.layer('mallGlow'),glass=w.layer('glass')
  const count=9,step=f.w/count
  const tint=buffet?0x822226:0x9d2417
  for(let i=-4;i<=4;i++){
    const x=i*step,z=-.22-i*i*.021
    w.local(x,0,z,.042*i/step,()=>{
      g.box(0,.617,0,step+.109,1.157,1.21,tint)
      g.box(0,1.225,0,step+.129,.099,1.344,buffet?0xede1c9:ink)
      for(const y of [.176,1.146])lit.box(0,y,.627,step+.073,.046,.043,amber)
      g.box(0,4.08,0,step+.135,.713,1.69,0x511e1b)
      for(let k=0;k<3;k++)lit.box(0,3.783+k*.212,.858,step+.092,.044,.031,amber)
      if(i%2===0){
        g.box(0,1.331,-.024,.541,.088,.664,0xb3a390)
        for(let k=0;k<9;k++)d.rock((k%3-1)*.136,1.415,-.228+.18*Math.floor(k/3),.088,.104,.126,[0xc74629,0x5b8c40,0xe7b35f][k%3],k,true)
        if(buffet)glass.box(0,1.617,.465,step,.571,.077,0x9eacb7)
      }
    })
  }
  const n=Math.floor(f.w/.75)
  for(let j=0;j<n;j++){
    const x=(j-(n-1)/2)*.742,z=1.193-(x/step)**2*.021
    const high=buffet&&f.u>0,color=high?ink:0xb41e1f
    g.box(x,.718,z,.46,.085,.463,color)
    for(const dx of [-1,1])for(const dz of [-1,1]){
      g.rod([x+dx*.209,.052,z+dz*.212],[x+dx*.16,.705,z+dz*.16],high?.026:.042,color,6)
      if(dz>0&&high)g.box(x+dx*.173,.883,z+.17,.04,.4,.037,color)
    }
    if(high)g.box(x,1.078,z+.17,.408,.151,.067,color)
    else for(const dx of [-1,1])g.box(x+dx*.174,.58,z,.058,.222,.432,red)
    d.box(x,.291,z+.178,.387,.037,.048,color)
  }
  if(buffet)for(const x of [-f.w*.285,f.w*.285]){
    for(const s of [-1,1])d.cyl(x+s*.92,3.621,0,.016,1.459,ink,6)
    for(let j=0;j<2;j++)lit.hoop(x,3.108+j*.294,0,1.149-j*.193,.028,cream,.1,Math.PI/2+.112*j)
  }
  if(!buffet){
    // The opening-day balloon clusters visible above the red bar.
    for(let i=0;i<7;i++){
      const u=i*2.39,x=Math.sin(u)*.471,z=Math.cos(u)*.396,y=2.784+i%3*.365
      d.rod([0,1.32,.1],[x,y,z],.008,cream,5)
      g.oval(x,y,z,.236,.314,.234,[0xde3648,0xffbbb6,0xffefd7][i%3])
    }
    w.layer('mallSigns').plane(0,4.104,.692,f.w*.84,.801,0xffffff,0,0,boardUV('redBar'))
  }
}

function framedWindow(w:TownBuilder,x:number,z:number,width:number,height:number,color:number){
  const lit=w.layer('mallGlow')
  const hw=width/2,hh=height/2,r=.361
  for(const s of [-1,1]){
    lit.box(x,2.09+s*hh,z,width-2*r,.043,.054,color)
    lit.box(x+s*hw,2.09,z,.042,height-2*r,.054,color)
    for(const t of [-1,1])for(let j=0;j<7;j++){
      const angle=j*TAU/28,theta=angle+TAU/28
      const point=(a:number):[number,number,number]=>[x+s*(hw-r+r*Math.cos(a)),2.09+t*(hh-r+r*Math.sin(a)),z]
      lit.rod(point(angle),point(theta),.025,color,6)
    }
  }
}
// The illuminated arch follows the opening used by walking and camera
// collision. The two light boxes sit on the solid sides of the doorway.
function restaurantFront(w:TownBuilder,r:Shop){
  const g=w.layer('gallery'),lit=w.layer('mallGlow'),sign=w.layer('mallSigns')
  const fish=r.id==='fish',half=r.door/2,hw=r.w/2
  const bg=fish?0x191518:0x891209
  for(const s of [-1,1]){
    const x=s*(half+1.281)
    g.box(x,2.065,.136,2.549,4.086,.217,bg)
    if(s===1){
      for(let j=0;j<2;j++)sign.plane(x,2.914-j*1.601,.261,1.64,1.61,0xffffff,0,0,foodLetter(j+(fish?0:2)))
    }else{
      lit.box(x,2.086,.261,2.228,3.235,.069,amber)
      if(fish)w.layer('mallArt').plane(x,2.086,.308,2.115,3.102,0xffffff,0,0,artUV('fish'))
      else{
        w.layer('foyer').plane(x,2.59,.308,2.115,2.094,0xffffff,0,0,menuUV(r.id,1,true))
        w.layer('foyer').plane(x,1.042,.308,2.115,1.011,0xffffff,0,0,menuUV(r.id,0))
      }
    }
    const left=half+2.51,width=hw-left
    if(fish){
      for(let j=0;j<2;j++){
        const u=s*(left+width*(.25+.5*j))
        g.box(u,2.073,.09,width/2,.036,.082,ink)
        framedWindow(w,u,.16,width/2-.177,3.431,0xffa245)
        framedWindow(w,u,.162,width/2-.363,3.252,0xff6220)
      }
      g.box(s*half,.804,.173,.236,1.593,.286,0x811d0c)
      lit.box(s*half,.804,.332,.064,1.593,.06,0xfa4a1c)
      g.box(s*((hw+3.4)/2),4.611,.23,hw-3.38,.59,.078,0xc64022)
      for(const y of [4.398,4.84])lit.box(s*((hw+3.4)/2),y,.29,hw-3.38,.097,.061,0xff7d1b)
      for(let j=0;j<9;j++)g.box(s*(hw-.322),2.306,-.763-j*1.244,.214,4.43,.073,0x4e2823)
    }else{
      for(let j=0;j<4;j++){
        const u=s*(left+(j+.5)*width/4)
        g.box(u,.677,.11,width/4,1.263,.14,0x761413)
        g.box(u,3.566,.116,width/4,.822,.14,0x9b1610)
        g.box(u+.5,2.272,.141,.074,2.46,.144,bg)
        lit.box(u,3.229,.197,.876,.061,.054,cream)
        lit.cyl(u,2.393,-1.205,.362,.427,0xffca6a,6,1.217)
        g.cyl(u,3.61,-1.205,.017,2.02,ink,5)
      }
      for(let j=0;j<36;j++)g.box(s*(3.38+.195*j),4.581,.229,.052,1.217,.056,0x7f1c0e)
    }
  }
  if(!fish)return
  const point=(a:number,z:number):[number,number,number]=>[half*Math.cos(a),1.572+2.393*Math.sin(a),z]
  for(let i=0;i<32;i++){
    const a=i*Math.PI/32,b=(i+1)*Math.PI/32
    const start=point(a,.118),end=point(b,.118)
    g.face(end,start,[start[0],4.064,.118],bg,[end[0],4.064,.118])
    g.rod(point(a,.19),point(b,.19),.156,0x9b1f11,8)
    lit.rod(point(a,.338),point(b,.338),.045,i%4?0xff4c1e:0xffaf3b,6)
    if(i%2)lit.cyl(start[0]*1.065,start[1]+.171,.247,.048,.037,0xff8244,9,1,Math.PI/2)
  }
}

export function restaurant(w:TownBuilder,r:Shop){
  const g=w.layer('gallery'),d=w.detail,lit=w.layer('mallGlow')
  const {id,w:span,d:depth}=r,hw=span/2
  const buffet=id==='buffet',fish=id==='fish'
  if(fish||id==='rice')restaurantFront(w,r)
  if(id==='banquet'){
    // Warm pendant lanterns, timber screens and copper tracery.
    for(const s of [-1,1]){
      for(let j=0;j<2;j++){
        const x=s*(2.99+2.42*j)
        d.cyl(x,3.928,-1.32,.018,2.092,copper,5)
        g.oval(x,3.042,-1.32,.452,.395,.452,0xbd4326)
        for(const dir of [-1,1])g.cyl(x,3.042+dir*.348,-1.32,.195,.097,copper,10)
        lit.hoop(x,3.042,-1.32,.452,.015,amber,0,Math.PI/2)
        d.cyl(x,2.49,-1.32,.041,.39,0xb42417,7,1.81)
      }
      for(let j=0;j<15;j++){
        g.box(s*(hw-.224),2.296,-.339-j*.584,.092,4.391,.113,0x613322)
        g.box(s*(hw-1.634),3.482-j*.196,.061,2.8,.029,.095,copper)
      }
      g.hoop(s*(hw-1.669),2.188,.092,1.245,.058,0xa66b37)
      for(const y of [.792,3.583])lit.box(s*(hw-.216),y,-depth/2,.036,.052,depth-.373,amber)
    }
    for(let j=-3;j<=3;j++){
      g.box(j*1.82,4.813,-depth/2,.139,.424,depth-.19,0x6f3722)
      lit.box(j*1.82,4.571,-depth/2,.047,.043,depth-.345,cream)
    }
  }
  if(buffet||fish||id==='cuifish'||id==='rice'){
    const tone=fish?0x231e1f:id==='rice'?0x97231c:0x6c1f19
    g.box(0,4.947,-depth/2,span-.23,.121,depth-.22,tone)
    for(let i=0;i<3;i++){
      const y=4.365+i*.146,z=-depth+.671+i*.463
      g.box(0,y,z,span-1.82-i*.94,.597,.503,tone)
      lit.box(0,y-.31,z,span-1.82-i*.94,.035,.084,0xff5a2e)
      for(const s of [-1,1]){
        const x=s*(hw-.726-i*.467)
        g.box(x,y,-depth/2,.509,.593,depth-.3,tone)
        lit.box(x,y-.314,-depth/2,.092,.036,depth-.28,i===2?cream:0xff6231)
      }
    }
    for(const s of [-1,1]){
      for(let i=0;i<6;i++)lit.box(s*(hw-.227),.779+i*.635,-depth/2,.037,.031,depth-.329,amber)
      if(buffet){
        const x=s*4.952
        g.box(x,4.179,-5.71,1.589,1.321,8.61,0x65161b)
        for(let j=0;j<9;j++)g.box(x-.751+j*.189,4.172,-5.716,.066,1.276,8.65,0x8a361c)
        lit.box(x,3.49,-5.73,1.288,.036,8.54,0xffcc7d)
        for(const z of [-4.014,-7.003,-9.997]){
          g.box(s*6.763,.556,z,4.578,1,.459,0x481c16)
          g.box(s*6.763,1.071,z,4.546,.236,.462,0x562d22)
          d.box(s*6.763,1.185,z,4.596,.034,.474,0x94723a)
          for(let j=-6;j<=6;j++){
            w.local(s*6.762+j*.337,1.029,z,Math.cos(j*7),()=>foliage(w,false),1.35+Math.sin(11*j)*.293)
            if(j%4===0)d.oval(s*6.762+j*.337,1.391,z,.054,.058,.041,0xd4481b)
          }
        }
      }
    }
    if(buffet){
      const x=5.431
      g.box(x,2.492,-2.426,6.524,2.487,.196,ink)
      w.layer('foyer').plane(x-1.148,2.641,-2.312,4.168,1.992,0xffffff,0,0,menuUV(r.id,1))
      w.layer('foyer').plane(x+2.083,2.641,-2.312,2.205,1.992,0xffffff,0,0,menuUV(r.id,0,true))
      w.layer('mallSigns').plane(x,1.669,-2.265,6.401,.713,0xffffff,0,0,boardUV('charcoal'))
      for(let i=0;i<24;i++)d.box(i*.708-8.168,4.563,.231,.054,1.066,.067,0x954b30)
      w.layer('mallSigns').plane(0,4.573,.286,7.485,1.11,0xffffff,0,0,boardUV('buffet'))
    }
    if(id==='cuifish')for(let i=0;i<3;i++){
      g.cyl(0,4.417+i*.185,-5.471,3.12+i*.356,.209,0x772315,32)
      lit.cyl(0,4.308+i*.185,-5.471,3.162+i*.356,.095,amber,32)
    }
    for(let i=-1;i<=1;i++){
      lit.box(i*1.187,4.84,-depth/2,.138,.043,depth-.846,cream)
      for(let j=0;j<3;j++)g.box(i*3.334,4.752,-2.31-j*3.969,2.626,.071,.227,tone)
    }
  }
}
