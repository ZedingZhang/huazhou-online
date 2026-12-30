import { arcadeGames, diningStools, displays, heightOf, liftBanks } from '../game/mallLevels.ts'
import { TAU } from '../game/math.ts'
import type { TownBuilder } from './builder.ts'
import { boardUV, floorUV, type Board } from './mallSigns.ts'
import { printUV } from './wandaSigns.ts'
import { ink, silver, steel } from './wandaShapes.ts'

const gold=0xcba36c,cream=0xffefd5,red=0x8c1933,black=0x1d1d25
function sign(w:TownBuilder,name:Board,x:number,y:number,z:number,width:number,h:number,a=0){
  w.layer('mallSigns').plane(x,y,z,width,h,0xffffff,a,0,boardUV(name))
}

export function lifts(w:TownBuilder,floor:number){
  const b=w.base,g=w.layer('gallery'),y=heightOf(floor)
  for(const x of liftBanks)w.local(x,y,7.94,Math.PI,()=>{
    b.box(0,2.49,-1.49,5.91,5.08,2.96,0x303333)
    for(const s of [-1,1]){
      const u=s*1.45
      g.box(u,1.515,.043,2.25,3.03,.164,0xb38a59)
      b.box(u,1.463,.142,2.041,2.904,.072,black)
      for(const j of [-1,1]){
        g.box(u+j*.508,1.445,.185,.989,2.832,.05,0x97857b)
        g.box(u+j*.827,1.438,.215,.036,2.796,.023,0xbcae97)
        w.layer('mallGlow').box(u+j*1.132,1.536,.109,.043,3.01,.091,cream)
      }
      b.box(u,3.389,.052,1.134,.4,.153,ink)
      w.layer('mallSigns').plane(u,3.398,.142,1.062,.326,0xffffff,0,0,floorUV(floor))
      g.box(u,.033,.481,2.28,.058,.953,steel)
    }
    g.box(0,1.29,.079,.276,.723,.141,0x827668)
    for(const a of [-1,1])w.layer('mallGlow').cyl(0,1.29+.158*a,.17,.071,.053,0x6df2ef,10,1,Math.PI/2)
    sign(w,'lift',0,4.112,.101,4.37,.911)
    w.layer('mallGlow').box(0,4.672,.095,5.88,.084,.16,cream)
    w.lamp(0,3.71,1.34,6,.44,.11)
  })
}
function fashion(w:TownBuilder,sport:boolean){
  const g=w.layer('gallery'),b=w.base,d=w.detail
  const tint=sport?0x194239:0xb38866
  g.box(0,.139,0,9.76,.273,2.36,tint)
  b.box(0,.338,0,9.69,.18,2.32,0x957c68)
  g.box(0,.453,0,9.67,.064,2.33,cream)
  const colors=sport?[0x174552,0xee6a36,0xf4efe3]:[0xa25b55,0xf9dbb1,0x605578]
  // Different poses on the shop display, with a rail of garments behind.
  for(let i=0;i<3;i++)w.local((i-1)*1.157,.49,.29,.32*(i-1),()=>{
    const cloth=colors[i],arm=0xeee4d6
    for(const s of [-1,1]){
      const z=s*(i-1)*.091
      d.rod([s*.151,.101,z],[s*.112,.886,0],.088,arm,7,1.4)
      d.box(s*.151,.063,z+.055,.167,.139,.292,sport?cream:black)
      d.rod([s*.232,1.42,0],[s*.284,1.061,.049],.088,cloth,8,.85)
      d.rod([s*.284,1.061,.049],[s*.259,.859,.137],.065,arm,7,.69)
    }
    g.cyl(0,1.212,0,.197,.562,cloth,9,1.22)
    g.cyl(0,.81,0,sport?.245:.382,sport?.341:.71,cloth,10,.62)
    d.cyl(0,1.535,0,.072,.23,arm,8)
    d.oval(0,1.739,0,.133,.177,.151,arm)
    if(sport)d.cyl(0,1.868,.047,.18,.065,cloth,10,.89)
  })
  for(const s of [-1,1]){
    const u=s*3.44
    b.box(u,2.58,-.42,2.37,.066,.052,gold)
    for(const v of [u-1.16,u+1.16])b.box(v,1.491,-.42,.069,2.217,.063,gold)
    for(let j=0;j<10;j++){
      const v=u+(j-4.5)*.216
      d.box(v,2.401,-.42,.041,.339,.052,gold)
      g.box(v,1.716,-.42,.174,1.196,.686,colors[Math.floor(j/4)])
    }
    b.box(u,.821,.666,2.183,.684,.65,tint)
    for(let i=-2;i<=2;i++)for(let j=0;j<3;j++)d.box(u+i*.398,1.22+j*.125,.667,.365,.106,.396,colors[(j+i+2)%3])
  }
  g.box(0,3.192,-.621,5.12,.889,.123,tint)
  sign(w,sport?'sport':'fashion',0,3.195,-.552,4.86,.83)
  for(const s of [-1,1])b.box(s*2.487,1.532,-.66,.086,3.06,.098,gold)
}

function claw(w:TownBuilder,index:number){
  const g=w.layer('gallery'),d=w.detail
  const c=[0xf986ac,0x4bd3d9,0xffbf41,0xf4608b][index]
  g.box(0,.447,0,1.615,.89,1.84,c)
  g.box(0,1.631,-.827,1.607,1.56,.114,0x662e6f)
  g.box(0,2.394,0,1.653,.326,1.883,c)
  g.box(0,.817,.921,1.581,.193,.217,cream)
  g.box(.28,.408,.929,.71,.362,.054,0x391d55)
  d.cyl(-.424,1.017,.939,.059,.27,ink,7)
  d.oval(-.424,1.171,.939,.112,.112,.112,0xde2138)
  d.cyl(-.033,.957,.943,.101,.085,0xe14538,9)
  w.layer('glass').box(0,1.532,.028,1.532,1.44,1.63,0xccf8ff)
  for(const s of [-1,1]){
    w.layer('mallGlow').box(s*.744,1.566,.871,.093,1.39,.079,cream)
    d.rod([.011,1.746,0],[.221*s,1.567,0],.029,silver)
    d.rod([.221*s,1.567,0],[.124*s,1.453,0],.029,silver)
  }
  d.cyl(0,1.995,0,.033,.528,steel,6)
  for(let i=-2;i<=2;i++)for(let j=-1;j<=1;j++){
    const color=[0xffeede,0xf49cbd,0xa5ecf2,0xffb72a][(i+j+index+4)%4]
    d.rock(i*.253,1.02+(j+2)%2*.136,j*.417,.167,.179,.189,color,i*2,true)
  }
}

function arcade(w:TownBuilder){
  const g=w.layer('gallery'),b=w.base,d=w.detail
  b.box(0,2.394,-1.876,13.98,4.769,.188,0x26132b)
  b.box(0,.056,0,14,.115,3.921,0x261b37)
  b.box(0,4.54,0,14,.815,3.996,black)
  sign(w,'arcade',0,4.54,2.01,5.45,.819)
  for(const s of [-1,1])for(let i=0;i<3;i++){
    w.layer('mallGlow').box(s*4.932,4.323+i*.221,2.032,4.136,.081,.065,i===1?0x46e1ea:0xe04074)
  }
  for(let i=0;i<7;i++)w.local((i-3)*1.84,0,0,0,()=>{
    const c=i%2?0xff1944:0xd01c36
    w.layer('mallGlow').hoop(0,3.939,.522,.764,.055,c,0,Math.PI/2)
    w.layer('mallGlow').hoop(0,3.96,.522,.593,.032,0xff8391,0,Math.PI/2)
    b.box(0,1.465,-.433,1.536,2.79,1.09,0x221a30)
    g.box(0,1.971,.107,1.479,1.694,.173,i%2?0x145067:0x72235a)
    w.layer('plazaSigns').plane(0,1.93,.205,1.317,1.16,0xffffff,0,0,printUV(i%2?'screen':'flowers'))
    for(const s of [-1,1])w.layer('mallGlow').box(.717*s,1.99,.199,.041,1.661,.053,0xff328e)
    g.box(0,1.003,.324,1.487,.177,.803,0xc92443)
    g.cyl(.061,.561,1.441,.444,.878,0x384366,9)
    g.box(.061,1.021,1.722,.856,1.236,.174,0x9b1c4a)
    for(let j=0;j<4;j++)d.cyl(.105+j*.135,1.121,.531,.043,.065,j%2?0xffae26:cream,8)
    d.cyl(-.422,1.151,.554,.178,.067,black,9)
  })
  for(const [i,x] of arcadeGames.entries())w.local(x+42,0,-.77,0,()=>claw(w,i))
}

function karts(w:TownBuilder){
  const g=w.layer('gallery'),b=w.base,yellow=0xffcd28
  b.box(0,2.393,-3.232,21,4.788,.418,0xe5b51c)
  g.box(0,.049,0,20.91,.118,6.84,0x938a7b)
  for(let i=-10;i<=10;i++){
    const x=i*.973
    for(let j=0;j<2;j++)g.box(x,1+j*.412,-2.999,.972,.417,.081,(i+j)%2?cream:black)
  }
  for(const x of [-9.1,-3.8,3.8,9.1]){
    b.box(x,2.4,-2.434,.49,4.77,1.14,yellow)
    for(let j=0;j<5;j++)b.box(x,.267+j*.451,-1.818,.485,.205,.111,black)
  }
  sign(w,'race',0,3.1,-2.93,6.4,1.511)
  // Low chicanes, alternating yellow/black impact blocks and two karts.
  for(let i=0;i<48;i++){
    const a=TAU*i/48
    const p=(t:number)=>[9.85*Math.sin(t),2.89*Math.cos(t)]
    const [x,z]=p(a),[u,v]=p(a+TAU/48)
    b.box((x+u)/2,.343,(z+v)/2,Math.hypot(x-u,z-v)+.052,.457,.317,i%4<2?yellow:black,Math.atan2(z-v,u-x))
  }
  for(let i=-3;i<=3;i++)b.box(i*1.089,.311,0,1.087,.397,.43,i%2?black:yellow)
  for(const s of [-1,1])w.local(s*4.11,.14,1.48,s*1.52,()=>{
    const c=s===1?0xe42e2a:yellow
    g.box(0,.207,0,1.206,.226,1.92,c)
    b.box(0,.241,0,.661,.425,.816,black)
    b.box(0,.611,-.382,.616,.701,.15,ink,0,-.18)
    g.box(0,.376,.739,.727,.223,.485,c,0,.25)
    b.hoop(0,.779,.454,.216,.042,black,0,.545)
    b.rod([0,.742,.488],[0,.35,.562],.047,steel)
    for(const k of [-1,1])for(const j of [-1,1])b.cyl(k*.579,.22,j*.655,.227,.248,black,10,1,0,Math.PI/2)
  })
}

function cinema(w:TownBuilder){
  const g=w.layer('gallery'),b=w.base,d=w.detail
  b.box(0,2.54,-2.047,19.31,5.068,.413,0x4e2025)
  b.box(0,4.515,-.13,19.3,1.163,4.478,red)
  sign(w,'cinema',0,4.523,2.128,8.96,1.124)
  for(const y of [3.937,5.123])w.layer('mallGlow').box(0,y,2.122,19.28,.047,.086,0xffdf9d)
  for(const s of [-1,1]){
    b.box(7.087*s,2.069,-.108,4.918,4.149,4.012,red)
    for(const j of [1,2,3,4,5])w.layer('mallGlow').box(8.92*s,.485+j*.59,1.924,1.426,.049,.12,gold)
    g.box(7*s,2.2,1.944,2.28,3.106,.125,gold)
    w.layer('plazaSigns').plane(7*s,2.2,2.013,2.185,3,0xffffff,0,0,printUV(s>0?'movie':'mall'))
    for(let i=0;i<5;i++)w.layer('mallGlow').box(s*(4.906+i*.298),2.043,1.959,.033,3.83,.091,0xe0ae6c)
  }
  for(let i=-2;i<=2;i++){
    const u=i*1.744
    b.box(u,3.097,-1.528,1.746,1.282,.423,black)
    w.layer('plazaSigns').plane(u,3.111,-1.31,1.68,.878,0xffffff,0,0,printUV(i%2?'screen':'treat'))
    sign(w,'cinemaMenu',u,2.488,-1.279,1.678,.312)
    g.box(u,1.178,-1.147,1.573,2.246,.86,0x34282b)
    for(let j=0;j<4;j++)g.cyl(u+(j-1.5)*.318,1.532,-.597,.135,.499,j%2?0xf2ca70:0xdd3845,7)
    b.box(u,1.427,1.542,.471,.312,.164,ink)
    d.box(u,1.212,1.542,.09,.289,.076,steel)
    g.box(u,1.431,1.632,.416,.268,.017,0x7f97ac)
  }
  g.box(0,.536,1.54,9.72,1.033,1.299,red)
  g.box(0,1.086,1.549,9.786,.123,1.397,cream)
  sign(w,'concessions',0,.662,2.203,3.674,.642)
  sign(w,'screen',-6.971,3.823,2.194,4.337,.568)
  for(let i=0;i<9;i++)w.layer('mallGlow').cyl((i-4)*1.015,3.916,1.072,.127,.063,cream,8)
  for(const s of [-1,1]){
    b.box(s*3.312,1.636,1.512,1.091,1.019,.778,0x5b2837)
    g.box(s*3.312,1.604,1.905,.999,.835,.031,0xe99b3b)
    for(let i=0;i<35;i++)d.rock(s*3.312+.85*Math.sin(i*12.104)*.48,1.267+.086*(i%6),1.985,.092,.079,.084,i%2?0xffda7f:cream,i,true)
    w.layer('glass').box(s*3.312,1.74,1.966,1,1.056,.204,0xdac5a3)
  }
}


function dining(w:TownBuilder){
  const g=w.layer('gallery'),b=w.base,d=w.detail
  for(const [i,label] of (['noodles','meal','grill'] as const).entries())w.local((i-1)*7.31,0,0,0,()=>{
    const panel=[0x8f2120,0xc49a57,0x482b21][i]
    b.box(0,2.659,-1.973,7.311,5.31,.229,0x281f1b)
    g.box(0,4.514,.049,7.28,1.34,4.17,panel)
    sign(w,label,0,4.548,2.141,5.41,1.017)
    for(let j=-2;j<=2;j++){
      const u=j*1.302
      b.box(u,3.23,.534,1.289,1.022,.26,black)
      w.layer('plazaSigns').plane(u,3.238,.679,1.19,.896,0xffffff,0,0,printUV((['treat','fruit','chicken','treat','coffee'] as const)[j+2]))
      g.box(u,1.074,-1.19,1.28,1.72,.88,0x927152)
      d.cyl(u,2.031,-1.117,.38,.222,steel,11)
      w.layer('mallGlow').cyl(u,3.819,1.87,.092,.051,cream,7)
      g.cyl(u,1.157,1.332,.29,.182,cream,9,1.3)
      for(let k=0;k<7;k++)d.rock(u+.142*Math.sin(k),1.247,1.324+.114*Math.cos(k),.127,.121,.123,[0xc85a26,0x639346,0xf1b953][(k+i)%3],k,true)
    }
    for(const s of [-1,1]){
      b.box(s*3.517,2.23,-.254,.214,4.468,3.6,panel)
      w.layer('mallGlow').box(s*3.517,2.21,1.581,.046,4.432,.083,0xffce75)
    }
    g.box(0,.53,1.43,7.224,1.053,1.12,panel)
    g.box(0,1.059,1.361,7.29,.112,1.4,cream)
    d.box(0,.15,1.986,7.214,.116,.094,gold)
    w.layer('glass').box(0,1.393,1.984,7.251,.621,.054,0x9ed2ce)
  })
  for(const x of diningStools){
    const u=43-x
    b.cyl(u,.271,2.74,.077,.516,black,6)
    b.cyl(u,.102,2.74,.199,.122,steel,8)
    g.cyl(u,.547,2.74,.241,.173,0xda2d1e,10)
  }
}

export function retail(w:TownBuilder){
  for(let i=0;i<=3;i++)lifts(w,i)
  for(const {x,z,floor,type} of displays)w.local(x,heightOf(floor),z,z>0?Math.PI:0,()=>{
    if(type==='arcade')arcade(w)
    else if(type==='karts')karts(w)
    else if(type==='cinema')cinema(w)
    else if(type==='food')dining(w)
    else fashion(w,type==='sport')
    w.lamp(0,3.82,3,11,.75,.19)
  })
}
