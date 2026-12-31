import type { Fixture } from '../game/shops.ts'
import type { TownBuilder } from './builder.ts'
import { boardUV, type Board } from './mallSigns.ts'
import { menuUV } from './menuPrint.ts'

const wood=0x926346
const red=0xb9201b,orange=0xde492e,wine=0x811714,gold=0xd7a06c,birch=0xe2b887
const white=0xfff4df,warm=0xffdda0,ink=0x2c2322,metal=0xa58e77
function sign(w:TownBuilder,key:Board,x:number,y:number,z:number,length:number,h:number){
  w.layer('mallSigns').plane(x,y,z,length,h,0xffffff,0,0,boardUV(key))
}
function print(w:TownBuilder,i:number,x:number,y:number,z:number,width:number,h:number,icon=false){
  w.layer('foyer').plane(x,y,z,width,h,0xffffff,0,0,menuUV('haidilao',i,icon))
}

// Bowed red soffit, a pale fascia and the pair of suspended screens over
// the host stand, as seen from the atrium in the plaza's opening clip.
export function hotpotFront(w:TownBuilder,span:number){
  const g=w.layer('gallery'),light=w.layer('mallGlow')
  const unit=span/31
  for(let j=-15;j<=15;j++){
    const x=j*unit,z=.73-.00199*x*x
    w.local(x,0,z,.00398*x,()=>{
      g.box(0,4.534,-.222,unit+.007,1.308,.672,0x9c8971)
      g.box(0,3.946,-.328,unit+.016,.341,1.433,red)
      g.box(0,3.832,-.325,unit+.014,.078,1.474,wine)
      light.box(0,5.113,.147,unit+.015,.101,.116,white)
      light.box(0,4.136,.129,unit+.012,.038,.074,warm)
      light.cyl(0,3.762,.092,.076,.035,white,9)
    })
  }
  sign(w,'hotSign',0,4.606,.861,6.23,.888)
  for(const s of [-1,1]){
    const x=s*(span/2-.378)
    g.box(x,1.986,.027,.713,3.963,.756,red)
    for(let j=-2;j<=2;j++)g.box(x+j*.13,1.968,.402,.037,3.887,.038,wine)
  }
}

export function hotpotRoom(w:TownBuilder){
  const g=w.layer('gallery'),light=w.layer('mallGlow'),d=w.detail
  // Exposed dark ceiling with terracotta coffers, timber borders and
  // clusters of four lights over each run of tables in the opening video.
  for(const s of [-1,1]){
    const span=11.12,depth=6.516,cx=s*8.49
    w.local(cx,0,-5.63,0,()=>{
      g.box(0,3.896,0,span,.724,depth,0xd8ae81)
      g.box(0,3.524,0,span-.225,.068,depth-.221,0xcb5c47)
      for(let j=-4;j<=4;j++)g.box(j*(span-.2)/8,3.456,0,.095,.148,depth-.119,birch)
      for(let k=-2;k<=2;k++)g.box(0,3.456,k*(depth-.18)/4,span-.052,.149,.093,birch)
      for(const z of [-1.57,1.57])for(let i=-1;i<=1;i++){
        const x=i*(span-.2)/4
        g.box(x,3.347,z,.644,.104,.644,0x744730)
        for(const u of [-1,1])for(const v of [-1,1]){
          const dx=x+.171*u,dz=z+.171*v
          g.cyl(dx,3.263,dz,.141,.128,0x785438,8)
          light.cyl(dx,3.183,dz,.122,.057,white,10)
        }
      }
      for(const end of [-1,1]){
        light.box(0,3.434,end*(depth/2-.213),span-.42,.032,.051,warm)
        g.box(end*4.28,4.598,0,.133,.817,.121,ink)
      }
    })
    for(let i=0;i<5;i++){
      const t=1.64+1.67*i,x=15.65*s
      g.box(x,2.014,-t,.36,3.88,1.635,birch)
      g.box(x-s*.158,1.274,-t,.174,2.378,1.598,0xae6840)
      for(let j=-3;j<=3;j++)d.box(x-s*.211,2.937,-t+.204*j,.056,1.459,.043,0xb37943)
    }
    for(const x of [2.222,14.64]){
      g.box(s*x,4.523,-5.874,.209,.953,7.937,x<4?0xb2743c:0xd69b67)
      light.box(s*x,4.023,-5.874,.16,.102,7.927,warm)
    }
    // Two illuminated menu panels flank the manicure counter.
    const u=8.53+s*4.426
    g.box(u,2.034,-9.729,4.374,3.913,.262,0xce975e)
    g.box(u,2.312,-9.538,3.507,1.917,.194,ink)
    print(w,s>0?1:2,u,2.313,-9.425,3.45,1.812)
    light.box(u,3.441,-9.371,3.59,.111,.127,warm)
    for(let k=-4;k<=4;k++)g.box(u+k*.415,.689,-9.561,.063,1.223,.067,0x955439)
    // Celebration bouquets stand just inside the ends of the waiting rows.
    w.local(s*14.095,0,-1.223,0,()=>{
      for(const j of [-1,1])g.rod([j*.283,.083,.176],[0,1.463,0],.034,wine,6)
      g.rod([0,.076,-.297],[0,1.453,0],.036,wine,6)
      g.cyl(0,1.089,0,.138,.548,orange,9,2.306)
      for(let k=0;k<17;k++){
        const a=2.4*k,rad=.32*Math.sqrt(k/16)
        d.rock(Math.sin(a)*rad,1.534-rad*.47,Math.cos(a)*rad,.13,.147,.12,[red,0xff8934,0xf5bc3e,0xc92533][k%4],a)
      }
      for(const j of [-1,1])d.box(j*.135,.913,.18,.116,.857,.026,red,0,0,j*.186)
    })
  }
}

function vegetableBar(w:TownBuilder){
  const g=w.layer('gallery'),light=w.layer('mallGlow'),d=w.detail
  const steel=0xc1c6c5
  g.box(0,.486,0,9.53,.878,1.057,0x613729)
  g.box(0,1.944,-.476,9.52,2.174,.138,birch)
  g.box(0,2.992,-.038,9.58,.706,1.031,wood)
  light.box(0,2.962,.487,9.47,.563,.043,white)
  for(const s of [-1,1]){
    sign(w,'vegetables',s*2.37,2.952,.528,3.786,.43)
    g.box(s*2.37,1.975,-.393,4.688,1.153,.051,0x224937)
    // Low relief of fresh leaves on the green lightbox above each chiller.
    for(let i=-6;i<=6;i++){
      const x=s*2.37+i*.342
      for(const j of [-1,1]){
        const a=Math.sin(i*3+j)
        d.oval(x+j*.07,1.98+.2*a,-.316,.207,.309,.063,[0xb3d44a,0x7ea125,0x44a53f,0x59c455][(i+j+7)%4],0,0,-a)
        d.box(x+j*.07,1.962+.198*a,-.248,.013,.337,.018,0xdcee85,0,0,-a)
      }
    }
    light.box(s*2.37,2.577,-.194,4.658,.07,.485,white)
  }
  g.box(0,.965,.045,9.572,.111,1.035,steel)
  g.box(0,1.128,-.221,9.534,.087,.588,steel,0,.28)
  for(let i=-7;i<=7;i++){
    const x=i*.616
    d.box(x,1.031,.131,.56,.016,.652,0x5a6669)
    for(const s of [-1,1])for(let j=-1;j<=1;j++){
      const u=x+s*.113,z=.115+j*.167
      d.rock(u,1.081+.046*Math.cos(i*j),z,.104,.111,.115,
        [0x5a9834,0xf4e69c,0x229040,0xff882e,0x80b440,0x92cc59,0xe04627,0xe4c591][(i+8)%8],j)
    }
    d.box(x,.952,.576,.229,.083,.019,white)
    for(let h=-1;h<=1;h++)d.box(x+h*.129,1.147,-.216,.041,.023,.07,ink)
  }
  for(const x of [-4.76,-2.38,0,2.38,4.76]){
    g.box(x,1.102,.023,.052,.219,.968,steel)
    g.box(x,2.071,-.236,.054,1.79,.104,birch)
    g.box(x,.503,.536,.035,.802,.035,metal)
  }
  light.box(0,.142,.536,9.416,.041,.031,warm)
}

function serviceBar(w:TownBuilder,nails:boolean){
  const g=w.layer('gallery'),light=w.layer('mallGlow'),d=w.detail
  const width=nails?4.252:3.124
  const base=nails?-.091:0
  g.box(0,.553,base,width-.074,.98,1.008,nails?0xc09268:0xb07952)
  g.box(0,1.066,base,width,.082,1.124,white)
  for(const s of [-1,1]){
    const x=s*(width/2-.232)
    g.box(x,4.211,0,.067,1.626,.073,wood)
    g.box(x,2.858,0,.061,1.115,.073,wood)
    light.oval(x,2.187,0,.137,.143,.138,0xffedb6)
  }
  g.box(0,2.884,0,width,.553,.441,wood)
  sign(w,nails?'nails':'teashop',0,2.881,.232,2.287,.482)
  if(nails){
    g.box(0,1.89,-.892,width,3.639,.223,0x976840)
    g.box(0,1.946,-.692,width-.322,1.413,.129,0xf4e4cc)
    for(let j=0;j<4;j++){
      const y=1.441+j*.284
      g.box(0,y,-.531,width-.5,.037,.239,metal)
      for(let k=-9;k<=9;k++){
        const x=k*.187
        d.box(x,y+.08,-.514,.109,.127,.094,[0x9b2f37,0xe77683,0xd59480,0xc9485c,0x611527,0x865a73,0xefb2b8][(k+j*2+9)%7])
        d.box(x,y+.185,-.514,.062,.087,.075,0x3e2921)
      }
    }
    light.box(0,2.665,-.459,width-.4,.052,.347,white)
    for(let j=-1;j<=1;j++){
      const x=j*1.255
      g.cyl(x,.266,.768,.068,.383,metal,8)
      g.cyl(x,.094,.768,.267,.066,metal,12)
      g.soft(x,.517,.767,.662,.157,.522,0xe7c5a6)
      d.box(x,1.115,-.13,.736,.017,.434,0xf1d6c6)
      d.soft(x+.161,1.189,-.025,.327,.153,.303,0xd3bfbd)
      d.box(x+.161,1.166,.129,.253,.097,.011,ink)
    }
  }else{
    sign(w,'refreshment',0,.611,.518,2.465,.512)
    light.box(0,.132,.519,2.986,.041,.066,warm)
    for(const s of [-1,1]){
      g.box(.764*s,2.023,-.393,1.487,.457,.175,wood)
      sign(w,'refreshment',.764*s,2.022,-.29,1.348,.379)
      g.box(1.117*s,1.421,-.125,.49,.632,.504,ink)
      d.box(1.117*s,1.584,.132,.42,.197,.042,metal)
      d.box(1.117*s,1.462,.216,.075,.118,.173,metal)
    }
    for(let j=-2;j<=2;j++){
      const x=j*.302
      d.cyl(x,1.239,.109,.103,.25,j%2?0xf9b52d:0xffdda0,11,1.143)
      d.cyl(x,1.372,.109,.122,.025,white,11)
      d.cyl(x,1.456,.109,.013,.174,red,6,1,0,.225)
    }
  }
}

export function reception(w:TownBuilder,f:Fixture){
  const g=w.layer('gallery'),light=w.layer('mallGlow'),d=w.detail
  if(f.kind==='produce')return vegetableBar(w)
  if(f.kind==='nails'||f.kind==='drinks')return serviceBar(w,f.kind==='nails')
  if(f.kind==='post'){
    g.box(0,1.766,0,.274,3.426,.253,0xb27c50)
    g.box(0,.369,0,.303,.643,.284,wine)
    d.box(0,1.838,.133,.16,.285,.064,white)
    light.oval(0,1.968,.254,.109,.141,.117,warm)
  }else if(f.kind==='queue'){
    const dir=Math.sign(f.u)
    const x=-dir*3.47
    g.cyl(x,2.09,0,.536,4.117,0xfbe4bf,18)
    g.cyl(x,.22,0,.546,.316,red,18)
    g.cyl(x,3.598,0,.544,.093,red,18)
    for(let i=-1;i<=1;i++)w.local(x,0,0,Math.PI*.585*i,()=>{
      sign(w,'hotWelcome',0,2.081,.549,.882,.643)
      g.hoop(0,2.091,.573,.434,.039,red)
      print(w,i+1,0,3.046,.555,.642,.659,true)
    })
    for(let i=-3;i<=3;i++){
      const u=dir*i*.86
      const c=i%2?ink:0x9c211b
      g.cyl(u,.473,0,.291,.108,c,11)
      for(const j of [-1,1])for(const k of [-1,1]){
        d.rod([u+j*.198,.079,k*.209],[u+j*.153,.425,k*.151],.027,c,6)
        if(k===1)d.box(u+j*.184,.207,0,.036,.04,.341,c)
      }
    }
  }else if(f.kind==='welcome'){
    g.box(0,.602,0,2.33,1.09,1.188,red)
    g.box(0,1.192,0,2.416,.121,1.291,birch)
    light.box(0,.22,.606,2.289,.041,.042,warm)
    sign(w,'haidilao',0,.699,.602,2.129,.466)
    g.box(-.562,1.48,0,.672,.474,.073,ink,0,-.243)
    sign(w,'waiting',-.562,1.49,.117,.63,.216)
    g.box(.273,1.38,0,.34,.25,.277,white)
    g.box(.273,1.501,0,.238,.036,.168,ink)
    for(const s of [-1,1]){
      const x=s*.837
      g.box(x,4.166,0,.108,1.771,.114,birch)
      g.box(x,3.118,0,1.646,1.022,.162,ink)
      g.box(x,3.119,.084,1.548,.912,.021,0x176bc4)
      sign(w,'waiting',x,3.262,.101,1.548,.442)
      for(let i=-2;i<=2;i++)d.box(x+i*.279,2.879,.104,.218,.119,.015,i===s?warm:0x84cdff)
      light.oval(x,2.353,0,.172,.17,.171,white)
      g.cyl(x,2.567,0,.045,.172,gold,6)
    }
  }else{
    g.box(0,.568,0,5.387,1.032,1.662,0x766861)
    g.box(0,1.136,0,5.421,.116,1.768,white)
    g.box(0,.863,.843,5.328,.113,.05,red)
    sign(w,'haidilao',0,.547,.844,2.453,.442)
    light.box(0,.19,.843,5.29,.043,.048,warm)
    for(const s of [-1,1])g.box(2.551*s,2.032,-.462,.109,2.123,.088,gold)
    g.box(0,2.907,-.388,5.237,.501,.678,white)
    sign(w,'sauces',0,2.913,-.032,2.365,.426)
    light.box(0,2.638,-.191,5.028,.052,.318,warm)
    for(const s of [-1,1])for(let i=-4;i<=4;i++){
      const x=i*.51,z=s*.268
      g.cyl(x,1.226,z,.192,.126,metal,12,1.13)
      d.cyl(x,1.292,z,.192,.036,[0x662414,0xf5cc54,0x448440,0xb52915,0x61422b][(i+s+5)%5],12)
      d.rod([x,1.301,z],[x+.124,1.553,z-.067],.015,ink,6)
      if(s>0)d.box(x,1.134,.89,.236,.112,.026,red)
    }
  }
}
