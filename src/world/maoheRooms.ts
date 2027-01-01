import { craneRow, mhTills, pit, type MhFixture } from '../game/maohe.ts'
import { randomGenerator } from '../game/math.ts'
import type { TownBuilder } from './builder.ts'
import { foyerUV } from './foyerPrint.ts'
import { claw } from './mallRetail.ts'
import { floorUV, glyphUV } from './mallSigns.ts'
import { print } from './plazaArt.ts'
import { crownUV, mhPoster, mhSign } from './maoheArt.ts'
import { register } from './supermarket.ts'

const ivory=0xfff8e8,honey=0xd7aa56,walnut=0x70402d,ink=0x24262b
const mint=0x7fd9c8,rose=0xff9fae,blue=0x179ad3,yellow=0xffda32
const swatches=[0xa74429,0xffc463,0x7a9a91,0x345683,0xe1baae,0xede2cf,0x645977]
const posters=['river','bird','train'] as const

// Broad padded rims and yellow end rings on the blue play barrels, as in
// the opening-day photo. The balls are small, low-poly pieces in one batch.
export function playRoom(w:TownBuilder){
  const g=w.layer('gallery'),lit=w.layer('mallGlow'),d=w.detail
  g.box(106,.052,-24.2,51.65,.039,38.4,0xf2d7c1)
  for(let x=81;x<130;x+=2){
    g.box(x,.081,-11.7,1.97,.016,2.38,x%4===1?0xd3ebdf:0xfff9e5)
    g.box(x,5.61,-26,.048,.06,35,0xa6a5a0)
  }
  for(const x of [87,96,106,116,126])for(const z of [-10,-18,-29,-38]){
    lit.cyl(x,5.53,z,.134,.112,ivory,12)
    lit.cyl(x+3,5.53,z,.134,.112,ivory,12)
    g.cyl(x-2,5.53,z,.16,.121,0xe1ddd3,10)
  }
  g.box(108,2.839,-43.71,49,5.61,.36,0xf6e0e8)
  g.box(132.7,2.84,-24, .24,5.68,39,0xe4eee4)
  for(let i=0;i<15;i++){
    const x=85+i*3.25,r=1.22+.31*Math.cos(i*2.1)
    g.cyl(x,2.714+Math.sin(i*3.1),-43.412,r,.14,[ivory,yellow,rose,mint][i%4],16,1,Math.PI/2)
  }
  mhSign(w,'kids',115,3.608,-43.227,14.65,2.82)
  mhSign(w,'kids',132.511,3.112,-29,14.044,2.527,-Math.PI/2)
  g.box(91,3.17,-32.986,16.76,1.18,.198,0xc4426c)
  mhSign(w,'crane',91,3.189,-32.87,5.39,1.111)
  for(const s of [-1,1])mhSign(w,'kids',91+s*5.55,3.187,-32.87,5.526,1.128)
  g.box(117,4.16,-18.5,11.96,1.85,.192,0x2397a8)
  mhSign(w,'kids',117,4.16,-18.38,9.5,1.84)
  mhSign(w,'kids',117,4.16,-18.62,9.5,1.84,Math.PI)
  for(const s of [-1,1])d.cyl(117+s*4.96,5.346,-18.5,.04,.84,ink,6)
}
const pearl=0xf5f0e8
function ballPit(w:TownBuilder){
  const g=w.layer('gallery'),d=w.detail,rnd=randomGenerator(112319)
  const hw=pit.w/2,hd=pit.d/2
  g.box(0,.32,0,pit.w,.64,pit.d,0xf1b7c3)
  for(let i=0;i<4;i++)w.local(0,0,0,i*Math.PI/2,()=>{
    const x=i%2?hd:hw,z=i%2?hw:hd
    g.box(0,.626,z-.223,2*x,1.252,.446,i%2?mint:ivory)
    g.box(0,1.225,z-.203,2*x,.185,.52,ivory)
    for(let j=-x+1;j<x;j+=2){
      g.box(j,.592,z+.011,1.869,.873,.048,[mint,rose,0xadd5ed][(Math.floor(j+x)+i)%3])
      d.cyl(j,.621,z+.052,.221,.073,ivory,10,1,Math.PI/2)
    }
  })
  for(let i=0;i<730;i++){
    const r=rnd(.171,.28)
    d.rock(rnd(-hw+.54,hw-.54),rnd(.679,.989),rnd(-hd+.54,hd-.54),r,r,r,
      [0xfba3c6,ivory,rose,0xffdd67,0xfdb6db,0xbfdeef][i%6],i,true)
  }
  for(const [x,z,a] of [[-6,3,-.55],[3,4,.52],[2,-3,-1.21]])w.local(x,1.979,z,a,()=>{
    for(const s of [-1,1]){
      for(let j=0;j<18;j++){
        const angle=j*Math.PI/9
        g.box(s*1.723,1.186*Math.cos(angle),1.186*Math.sin(angle),.454,.375,.46,yellow,0,angle)
      }
    }
    for(let i=0;i<7;i++){
      const t=i*Math.PI*2/7
      g.cyl(0,1.142*Math.cos(t),1.142*Math.sin(t),.225,3.337,i===4?yellow:blue,12,1,0,Math.PI/2)
    }
  })
}
export function theatre(w:TownBuilder){
  const g=w.layer('gallery'),lit=w.layer('mallGlow')
  g.box(106.78,.044,-24,52,.031,39.6,0x352831)
  g.box(106.78,5.525,-24,52,.227,39.6,0x302129)
  g.box(132.637,2.851,-24,.317,5.7,39.68,0x631d23)
  g.box(106.5,2.848,-43.713,52,5.69,.195,0x4b1d2b)
  for(const x of [83,91,99,107,115,123,131]){
    lit.box(x,5.332,-28,.133,.113,30.692,0xfdb270)
    for(const z of [-9,-15,-21,-27,-33,-39])lit.cyl(x+1,5.321,z,.164,.14,0xffdbc2,10)
  }
  for(let i=0;i<8;i++){
    const z=-11.5-i*4.067
    g.box(132.42,2.316,z,.27,3.94,2.997,honey)
    w.layer('foyer').plane(132.256,2.31,z,2.72,3.69,0xffffff,-Math.PI/2,0,foyerUV(posters[i%3]))
  }
  for(const [x,width] of [[105,18],[124,9]]){
    g.box(x,4.28,-29.64,width,1.89,1.79,0x63202c)
    for(const h of [3.34,5.22])lit.box(x,h,-28.711,width,.085,.139,0xffba57)
    mhSign(w,x===105?'cinema':'cafe',x,4.289,-28.703,x===105?12.65:6.728,1.79)
  }
  g.box(82.12,4.115,-21,.32,1.59,11.61,0x3d1722)
  mhSign(w,'cinema',81.924,4.116,-21,11.377,1.566,-Math.PI/2)
}

function snacks(w:TownBuilder,f:MhFixture){
  const g=w.layer('gallery'),lit=w.layer('mallGlow'),counter=f.kind==='ticket'
  g.box(0,.552,0,f.w,1.094,f.d,0x51252a)
  g.box(0,1.137,0,f.w+.104,.119,f.d+.092,0x2f2231)
  lit.box(0,.164,f.d*.51,f.w,.066,.08,0xf39e55)
  for(const u of [-.322,0,.322]){
    const x=u*f.w
    if(counter){
      mhSign(w,'tickets',x,.619,f.d/2+.01,3.19,.717)
      g.box(x,1.387,0,.141,.551,.17,ink)
      g.box(x,1.645,0,1.26,.78,.152,ink)
      w.layer('foyer').plane(x,1.645,.083,1.186,.713,0xffffff,0,0,foyerUV('ticket'))
      dCup(w,x+.967,1.228,.171)
    }else{
      w.layer('foyer').plane(x,.664,f.d/2+.011,1.899,.86,0xffffff,0,0,foyerUV(u===0?'popcorn':u>0?'iceCream':'soda'))
      for(let k=-1;k<=1;k++)dCup(w,x+k*.48,1.202,0)
    }
  }
}
function dCup(w:TownBuilder,x:number,y:number,z:number){
  w.detail.cyl(x,y+.21,z,.146,.421,0xb83923,10,1.31)
  w.detail.cyl(x,y+.235,z,.181,.116,ivory,10,1.04)
  w.detail.rock(x,y+.425,z,.18,.074,.18,0xffdf89,0,true)
}
function restaurantTable(w:TownBuilder,f:MhFixture){
  const g=w.layer('gallery'),d=w.detail
  for(const s of [-1,1]){
    g.box(s*1.11,.284,0,.73,.544,1.461,walnut)
    g.box(s*1.373,.793,0,.196,.764,1.46,f.shop!.color)
    g.box(s*1.044,.588,0,.613,.13,1.424,0xe6b68b)
    d.cyl(s*.521,.917,0,.184,.058,ivory,10,1.12)
    for(const u of [-1,1])d.box(s*.52+u*.031,.931,.37,.02,.027,.442,walnut)
  }
  g.box(0,.46,0,.343,.91,.41,walnut)
  const pepper=f.shop!.name==='椒王火锅'
  g.box(0,.857,0,1.48,.093,1.39,pepper?0x383432:0xc28b61)
  if(f.shop!.style==='food'&&(f.shop!.name==='椒王火锅'||f.shop!.name==='米小姐肉蟹煲')){
    g.cyl(0,1.008,0,.273,.183,ink,14,1.19)
    d.cyl(0,1.106,0,.293,.037,0xbf331a,14)
    for(let i=0;i<6;i++)d.rock(.17*Math.sin(i),1.133,.17*Math.cos(i),.068,.041,.056,i%2?ivory:0x6ab245,i,true)
    if(pepper){
      d.cyl(0,1.147,0,.164,.102,honey,15)
      d.cyl(0,1.198,0,.148,.009,0xffda96,14)
      d.box(.469,1.082,-.51,.313,.355,.064,0x981e1c,0,-.13)
      for(const h of [1.097,1.157])d.box(.469,h,-.453,.248,.023,.016,ivory)
      d.box(-.484,.995,-.49,.33,.166,.213,ink)
      d.box(-.484,1.098,-.49,.219,.116,.031,ivory)
      d.cyl(0,4.011,0,.021,1.72,ink,6)
      w.layer('mallGlow').cyl(0,2.949,0,.249,.651,0xffedc3,10)
      for(let i=0;i<5;i++)d.cyl(0,2.625+.164*i,0,.254,.021,walnut,10)
      return
    }
    if(f.shop!.name==='米小姐肉蟹煲'){
      d.rock(0,1.179,0,.172,.079,.109,0xe95822,.05,true)
      for(const s of [-1,1])d.rock(.167*s,1.19,.099,.07,.068,.052,0xff6622,.48*s,true)
    }
  }else if(f.shop!.style==='cafe'){
    for(const s of [-1,1]){
      d.cyl(s*.276,1.048,-.231,.092,.276,ivory,10,1.27)
      d.cyl(s*.276,1.043,-.231,.11,.108,f.shop!.color,10,1.083)
      d.cyl(s*.276,1.2,-.231,.129,.036,ink,10)
    }
  }else dCup(w,0,.915,-.39)
  d.cyl(0,4.077,0,.018,2.181,ink,6)
  g.cyl(0,2.992,0,.302,.372,honey,10,.29)
  w.layer('mallGlow').cyl(0,2.796,0,.246,.094,0xffdd92,9)
}
function display(w:TownBuilder,f:MhFixture){
  const g=w.layer('gallery'),d=w.detail,lit=w.layer('mallGlow'),span=f.w
  const clothing=f.kind==='rail'||f.kind==='kid',device=f.kind==='island'
  if(f.kind==='toy'){
    g.box(0,.307,0,span,.61,1.24,blue)
    g.box(0,.664,0,span+.038,.103,1.28,ivory)
    for(let i=0;i<5;i++){
      const x=(i-2)*span*.19,c=[yellow,mint,rose,0xff8541,0x44a9ff][i]
      if(i%2){
        g.box(x,.911,.17,.628,.241,.392,c)
        d.box(x,1.127,.17,.348,.191,.317,0xabc6cb)
        for(const dx of [-.193,.193])for(const z of [-.04,.375])d.rock(x+dx,.822,z,.102,.103,.049,ink,0,true)
      }else{
        g.rock(x,.914,.17,.212,.21,.156,c,0,true)
        g.rock(x,1.189,.17,.239,.184,.19,c,0,true)
        for(const s of [-1,1]){
          d.rock(x+s*.18,1.339,.167,.088,.082,.058,c,0,true)
          d.rock(x+s*.081,1.198,.35,.029,.033,.023,ink,0,true)
          d.rock(x+s*.14,.79,.345,.093,.089,.094,ivory,0,true)
        }
      }
    }
    return
  }
  if(clothing){
    g.box(0,.167,0,span,.256,1.071,0xe3c7a2)
    const h=f.kind==='kid'?1.37:1.827
    for(const s of [-1,1])g.cyl(s*(span/2-.091),h*.5,0,.044,h,honey,6)
    g.box(0,h,0,span,.081,.083,honey)
    const n=Math.floor(span/.251)
    for(let i=1;i<n;i++){
      const x=span*(i/n-.5),tone=swatches[(Math.floor(i*.58)+Math.round(f.x))%7]
      d.box(x,h-.101,0,.024,.196,.031,ink)
      d.box(x,h-.238,0,.062,.079,.623,walnut)
      g.box(x,h*.545,0,.204,h*.652,.551,tone)
      for(const s of [-1,1])d.box(x,h*.658,s*.335,.205,.479,.204,tone,0,s*.39)
    }
    return
  }
  if(f.kind==='shelf'){
    const rows=f.h>2?4:3,n=Math.ceil(span/.635)
    const scale=f.d/1.3
    g.box(0,f.h/2,-.406*scale,span,f.h,.48*scale,0x866b56)
    for(let j=0;j<rows;j++){
      const y=.24+(f.h-.29)*j/rows
      g.box(0,y,0,span,.102,1.16*scale,0xc9ab86)
      for(let k=0;k<n;k++){
        const x=span*((k+.5)/n-.5),c=swatches[(j+k+Math.round(f.x))%7]
        const h=.289+.083*((j+k)%3)
        d.box(x,y+.061+h/2,.114*scale,.537,h,.603*scale,c)
        if(f.shop?.style==='jewels')d.oval(x,y+.084+h/2,.439*scale,.124,.095,.072,honey)
        else if(k%2===0)d.box(x,y+.054+h/2,.424,.248,.134,.019,ivory)
      }
      lit.box(0,y-.069,.542*scale,span-.102,.031,.04,0xffe7be)
    }
    return
  }
  const counter=f.kind==='desk'
  g.box(0,.443,0,span,.868,f.d,counter?f.shop!.color:device?0xd7c4ad:0x97342d)
  g.box(0,.898,0,span+.066,.085,f.d+.056,ivory)
  if(counter){
    for(const x of [-span*.35,span*.35]){
      g.box(x,1.179,0,.81,.434,.25,ink)
      lit.box(x,1.19,.133,.756,.378,.026,0x5ca7c2)
      dCup(w,x-.779,.945,0)
    }
    mhSign(w,f.shop!,0,.478,.596,2.998,.703)
    return
  }
  const n=Math.floor(span/.72)
  if(!device){
    w.layer('glass').box(0,1.151,0,span,.482,f.d,0xa7dade)
    lit.box(0,1.421,0,span,.035,.087,0xfff2ba)
    for(const s of [-1,1])d.box(0,1.386,s*.626,span,.064,.061,honey)
  }
  for(let i=0;i<n;i++){
    const x=((i+.5)/n-.5)*span
    if(device){
      d.box(x,1.103,0,.227,.362,.045,ink,0,-.4)
      lit.box(x,1.11,.026,.193,.322,.016,swatches[i%7],0,-.4)
    }else{
      d.box(x,1.026,0,.534,.153,.549,0x45312b)
      d.hoop(x,1.15,.018,.135,.018,honey,0,-1.144)
      d.box(x,.992,.361,.218,.107,.043,ivory,0,-.45)
    }
  }
}

export function furnishing(w:TownBuilder,f:MhFixture){
  const g=w.layer('gallery'),lit=w.layer('mallGlow'),d=w.detail
  switch(f.kind){
    case 'banner':directoryWall(w,f);break
    case 'displayWall':storeBack(w);break
    case 'washer':case 'rice':case 'fridge':appliances(w,f);break
    case 'counter':register(w,0,0,mhTills.indexOf(f.x));break
    case 'poster':
      for(let j=0;j<3;j++){
        g.box((j-1)*3.56,2.13,0,3.523,4.146,.486,0x442637)
        for(const s of [-1,1])w.layer('foyer').plane((j-1)*3.56,2.135,s*.252,2.706,3.64,0xffffff,s<0?Math.PI:0,0,foyerUV(posters[j]))
      }
      break
    case 'screen':{
      const hall=1+Math.round((f.x-84.52)/6.3)
      g.box(0,2.847,0,f.w,5.694,f.d,0x47212b)
      g.box(0,1.826,1.986,3.209,3.656,.094,honey)
      for(const s of [-1,1]){
        g.box(s*.735,1.698,2.062,1.437,3.397,.099,ink)
        d.box(s*.23,1.429,2.169,.067,.894,.157,honey)
        lit.box(s*2.82,2.58,2.022,.086,4.667,.08,0xffbe8a)
      }
      if(hall===5||hall===6)mhSign(w,hall===5?'fifth':'sixth',0,4.431,1.98,5.038,1.288)
      else w.layer('mallSigns').plane(0,4.418,1.978,1.536,1.231,0xffffff,0,0,glyphUV(String(hall)))
      break
    }
    case 'pad':case 'pillar':
      g.box(0,2.826,0,f.w*.95,5.65,f.d*.95,pearl)
      g.box(0,f.kind==='pad'?.929:.365,0,f.w,f.kind==='pad'?1.85:.73,f.d,f.kind==='pad'?0x2a99da:0xac9a89)
      g.box(0,5.247,0,f.w+.2,.684,f.d+.2,ivory)
      lit.box(0,4.911,0,f.w+.211,.068,f.d+.211,0xffe4ae)
      break
    case 'ticket':case 'popcorn':snacks(w,f);break
    case 'claw':
      if(f.floor===2){
        claw(w,1,0xd12229)
        mhSign(w,'crane',0,2.41,.966,1.58,.321)
        for(const s of [-1,1])g.box(s*.794,1.544,.857,.092,1.583,.104,0xbc1523)
      }else claw(w,craneRow.indexOf(f.x))
      break
    case 'host':case 'bar':case 'massage':case 'chair':waitingRoom(w,f);break
    case 'locker':case 'weights':case 'kiosk':case 'bangles':shopDetails(w,f);break
    case 'pool':ballPit(w);break
    case 'table':restaurantTable(w,f);break
    case 'trainer':
      g.box(0,.219,0,1.286,.345,2.594,0x74777a)
      g.box(0,.374,0,1,.132,2.435,ink)
      for(const s of [-1,1]){
        g.box(s*.54,.899,-.844,.132,1.271,.136,ink,0,.31)
        d.box(s*.54,1.33,-.279,.097,.117,1.01,0x494443)
      }
      g.box(0,1.416,-.642,1.178,.65,.224,ink,0,-.512)
      lit.box(0,1.455,-.507,.783,.368,.051,0x53a8ac,0,-.512)
      break
    case 'sofa':{
      const c=f.floor===1?mint:f.floor===2?0x8a3844:0x996644
      g.box(0,.23,0,f.w-.18,.376,f.d-.18,ink)
      g.box(0,.507,0,f.w,.241,f.d,c)
      g.box(0,.824,0,f.w>f.d?f.w:.342,.489,f.w>f.d?.342:f.d,c)
      break
    }
    case 'plant':
      g.cyl(0,.488,0,.346,.946,ivory,10,1.45)
      g.cyl(0,.944,0,.496,.091,walnut,10)
      for(let i=0;i<8;i++){
        const a=i*2.399,r=.133+(i%3)*.087
        g.rock(r*Math.sin(a),1.379+.26*Math.cos(i),r*Math.cos(a),.229,.51,.241,i%2?0x578346:0x317356,a,true)
      }
      break
    default:display(w,f)
  }
  if(f.kind!=='pool')w.layer('contact').plane(0,.091,0,f.w*1.35+.42,f.d*1.35+.42,0xffffff,0,-Math.PI/2)
}

function appliances(w:TownBuilder,f:MhFixture){
  const g=w.layer('gallery'),d=w.detail
  g.box(0,.155,0,f.w,.214,f.d,0x272833)
  g.box(0,.158,.66,f.w,.163,.03,0xf5bf2b)
  const tones=[0x505458,0xd4d3cc,0x8d979e,0xe5ebe9]
  const fridge=f.kind==='fridge',washer=f.kind==='washer'
  if(!fridge&&!washer)g.box(0,.537,0,f.w,.754,f.d,ivory)
  for(let i=0;i<4;i++){
    const x=(i-1.5)*1.313,c=tones[(i+Math.floor(f.x))%4],h=1.936+.133*(i%2)
    if(fridge){
      g.box(x,h/2+.256,0,1.171,h,1.11,c)
      d.box(x,.899,.564,1.143,.033,.036,ink)
      d.box(x,1.535,.563,.037,1.286,.042,ink)
      d.box(x+.301,1.581,.568,.24,.412,.039,0x2a3139)
      w.layer('mallGlow').box(x+.301,1.68,.593,.117,.066,.025,0x85daef)
      d.box(x-.313,1.99,.571,.318,.229,.015,0xfff0a9)
    }else if(washer){
      g.box(x,.817,0,1.116,1.113,1.115,c)
      g.cyl(x,.767,.556,.443,.133,0x35363c,20,1,Math.PI/2)
      g.cyl(x,.767,.624,.354,.063,0x93b0ba,18,1,Math.PI/2)
      d.cyl(x,.767,.664,.305,.034,0x283848,16,1,Math.PI/2)
      d.box(x-.22,1.266,.57,.583,.117,.052,ink)
      d.cyl(x+.339,1.267,.597,.067,.091,ink,10,1,Math.PI/2)
    }else for(const s of [-1,1]){
      d.cyl(x,.936+.193,s*.33,.271,.41,c,12,1.18)
      d.cyl(x,1.358,s*.33,.315,.079,ink,12)
      d.box(x,1.431,s*.33,.303,.079,.092,ink)
      d.box(x,1.101,s*.636,.274,.122,.059,ink)
    }
    d.box(x,fridge||washer?.233:.78,.686,.518,.171,.037,0xffc533)
    d.box(x,fridge||washer?.233:.78,.706,.342,.069,.015,0xfefff3)
  }
}
function directoryWall(w:TownBuilder,f:MhFixture){
  const g=w.layer('gallery'),lit=w.layer('mallGlow'),art=w.layer('mallSigns')
  w.local(0,0,0,-Math.PI/2,()=>{
    g.box(0,2.228,0,8.49,4.408,.32,0x413331)
    for(const s of [-1,1]){
      g.box(s*4.018,2.238,.18,.202,4.336,.136,honey)
      lit.box(s*3.868,2.239,.211,.067,4.316,.073,0xffcc8f)
    }
    w.layer('mhArt').plane(0,3.658,.171,5.117,1.007,0xffffff,0,0,crownUV)
    for(let i=0;i<3;i++){
      const y=.771+i*.887
      art.plane(0,y,.19,4.643,.797,0xffffff,0,0,floorUV(i,true))
      if(i===f.floor)for(const s of [-1,1])lit.box(s*2.54,y,.171,.146,.794,.06,0xffb347)
    }
  })
}
function storeBack(w:TownBuilder){
  const g=w.layer('gallery'),d=w.detail
  for(let i=0;i<6;i++)w.local((i-2.5)*7.9,0,0,0,()=>{
    g.box(0,1.371,0,7.82,2.678,.722,0x333436)
    print(w,i+6,0,2.978,.374,5.218,1.056)
    for(let j=0;j<4;j++){
      const y=.213+j*.536
      g.box(0,y,.343,7.8,.062,.691,0xe1d4bd)
      w.layer('mallGlow').box(0,y+.063,.659,7.713,.038,.041,0xffdea6)
      for(let k=0;k<19;k++){
        const x=(k-9)*.396
        d.box(x,y+.283,.489,.369,.411,.332,swatches[(i+j+Math.floor(k/4))%7])
        d.box(x,y+.268,.656,.224,.12,.019,0xf9ebd3)
      }
    }
  })
}

function waitingRoom(w:TownBuilder,f:MhFixture){
  const g=w.layer('gallery'),d=w.detail,lit=w.layer('mallGlow')
  if(f.kind==='chair'){
    g.box(0,.501,0,.759,.083,.733,ink)
    g.box(0,.779,-.33,.76,.62,.087,ink,0,-.153)
    for(const s of [-1,1])for(const u of [-1,1])d.cyl(s*.318,.242,u*.287,.029,.498,ink,5)
  }else if(f.kind==='massage'){
    const coal=0x352c2d,orange=0xe27f32
    g.box(0,.272,0,1.371,.541,1.769,ink)
    g.soft(0,.548,0,1.018,.254,1.33,coal)
    g.soft(0,.891,-.673,1.172,1.287,.43,ink,0,-.412)
    g.soft(0,1.369,-.701,.761,.333,.321,0x684438,0,-.412)
    for(const s of [-1,1]){
      g.soft(s*.594,.622,0,.319,.698,1.27,coal,0,-.165)
      g.box(s*.594,.985,0,.243,.099,1.034,orange,0,-.165)
      g.soft(s*.277,.426,.768,.501,.601,.573,coal,0,-.31)
      g.soft(s*.277,.669,.797,.354,.198,.364,0x1c1b20,0,-.31)
      g.box(s*.539,1.117,-.573,.104,.784,.217,orange,0,-.412)
    }
    lit.box(.48,1.101,.064,.172,.024,.272,0x91e4ec)
  }else if(f.kind==='host'){
    g.box(0,.564,0,1.832,1.128,1.218,ink)
    g.box(0,1.167,0,1.91,.097,1.255,walnut)
    mhSign(w,'queue',0,.683,.612,1.715,.494)
    g.box(.273,1.452,0,.622,.492,.108,0x191617,0,.126)
    d.box(-.492,1.243,0,.396,.061,.559,ivory)
  }else{
    // Double-sided condiment counter with inset bowls and a lit header.
    g.box(0,.496,0,f.w-.176,.966,f.d-.146,0x503124)
    g.box(0,1.014,0,f.w,.137,f.d,0x393235)
    for(let i=0;i<6;i++){
      const z=(i-2.5)*.606
      for(const s of [-1,1]){
        d.cyl(s*.867,1.103,z,.242,.081,ivory,10)
        d.cyl(s*.867,1.15,z,.203,.023,[0x6c963a,0xdf5832,0xf2d593,0xb45c1d,0x793119,0x61a142][i],9)
        d.rod([s*.867,1.125,z],[s*1.13,1.233,z+.066],.021,0xe3dfda,5)
        for(let k=0;k<3;k++)d.cyl(s*.341,1.126+k*.079,z,.174,.088,ivory,9,1.22)
      }
    }
    g.box(0,2.837,0,.217,.926,3.759,walnut)
    g.box(0,2.837,1.879,2.771,.926,.129,walnut)
    mhSign(w,'sauce',0,2.837,1.955,2.604,.771)
    lit.box(0,2.378,1.943,2.552,.036,.077,0xffdda7)
    for(const s of [-1,1]){
      d.cyl(0,1.76,s*1.82,.041,1.416,honey,6)
      mhSign(w,'sauce',s*.118,2.84,0,3.63,.833,s*Math.PI/2)
      lit.box(s*.132,2.39,0,.052,.057,3.55,0xffdfac)
    }
  }
}

function shopDetails(w:TownBuilder,f:MhFixture){
  const g=w.layer('gallery'),d=w.detail,lit=w.layer('mallGlow')
  if(f.kind==='kiosk'){
    g.box(0,.115,0,.743,.181,.499,ink)
    g.box(0,.581,0,.407,.899,.244,ink)
    g.box(0,1.445,0,.743,1.248,.303,0xeee4da,0,-.115)
    g.box(0,1.455,.162,.663,1.176,.054,ink,0,-.115)
    mhPoster(w,'combo',0,1.522,.25,.575,.891)
    lit.box(0,1.01,.257,.198,.048,.041,0x22ca8c)
  }else if(f.kind==='bangles'){
    g.box(0,1.817,0,3.26,3.641,.278,0x351e1d)
    for(const s of [-1,1]){
      mhPoster(w,'gold',s*.777,1.665,.153,1.46,2.991)
      lit.box(s*1.571,1.69,.154,.054,3.181,.053,0xffcd7c)
    }
    mhSign(w,f.shop!,0,3.608,.149,3.239,.733)
  }else if(f.kind==='locker'){
    g.box(0,1.256,0,f.w,2.503,.996,0x182939)
    for(let i=0;i<11;i++)for(let j=0;j<2;j++){
      const x=(i-5)*.674,y=.692+j*1.184
      g.box(x,y,.498,.657,1.147,.061,i%3===1?0x9fa9af:0x48758b)
      d.box(x+.212,y,.54,.041,.212,.04,ink)
    }
  }else{
    const metal=0x868892
    for(const s of [-1,1])for(const i of [-1,0,1])d.box(s*.511,.404,i*3.91,.13,.806,.137,metal)
    for(const z of [-2.09,2.09])for(const sign of [-1,1]){
      const k=sign>0?.768:.434,x=sign*.395
      g.box(x,k,z,.763,.109,4.086,metal)
      for(let j=-3;j<=3;j++){
        const v=z+j*.533,r=.135+(j+3)*.011
        d.rod([x-.23,k+.23,v],[x+.23,k+.23,v],.043,ivory,6)
        for(const u of [-1,1])g.cyl(x+u*.242,k+.235,v,r,.182,ink,7,1,0,Math.PI/2)
      }
    }
  }
}
