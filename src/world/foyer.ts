import type { TownBuilder } from './builder.ts'
import { foyerUV, type Print } from './foyerPrint.ts'
import { boardUV, type Board } from './mallSigns.ts'
import { TAU } from '../game/math.ts'

const black=0x18171c,brass=0xb48443,cream=0xffe0ab,gold=0xffc552
const posters=['river','bird','train'] as const
function ad(w:TownBuilder,name:Print,x:number,y:number,z:number,width:number,height:number,yaw=0){
  w.layer('foyer').plane(x,y,z,width,height,0xffffff,yaw,0,foyerUV(name))
}
function panel(w:TownBuilder,name:Board,x:number,y:number,z:number,width:number,height:number){
  w.layer('mallSigns').plane(x,y,z,width,height,0xffffff,0,0,boardUV(name))
}
function plant(w:TownBuilder,size=1){
  const g=w.layer('gallery'),d=w.detail
  g.cyl(0,.28*size,0,.21*size,.54*size,0xeee5ce,13,1.22)
  g.cyl(0,.55*size,0,.232*size,.018*size,0x47301c,12)
  for(let i=0;i<12;i++){
    const a=i*2.4,r=size*(.11+i%5*.05),y=(.72+(i%6)*.095)*size
    d.oval(r*Math.cos(a),y,r*Math.sin(a),.14*size,.41*size,.098*size,i%2?0x4b8845:0x62933f,.68,0,a)
  }
}

// Fixtures in this file share the floor plan used by the navigation mesh.
export function foyer(w:TownBuilder){
  const g=w.layer('gallery'),lit=w.layer('mallGlow'),d=w.detail
  for(const s of [-1,1]){
    g.box(s*14.307,2.53,-6.54,.18,5.07,12.72,0x241f1f)
    for(let j=0;j<3;j++){
      const z=-2.12-3.89*j,x=s*14.147
      g.box(x,2.18,z,.111,2.75,2.085,brass)
      ad(w,posters[j],x-s*.067,2.18,z,1.979,2.645,-s*Math.PI/2)
    }
    for(let j=0;j<4;j++)lit.box(s*14.061,2.36,-.9-j*3.8,.056,4.62,.036,cream)
    for(let i=0;i<34;i++){
      const x=s*(4.13+i*.29)
      g.box(x,4.61,.232,.072,1.176,.134,brass)
      if(i%3===1)lit.box(x,4.61,.303,.024,1.114,.02,cream)
    }
  }
  ad(w,'gold',0,4.582,.235,7.6,1.246)
  g.box(-13.958,2.006,.029,.927,4.018,.516,0x231b1c)
  for(let i=0;i<4;i++){
    const [u,v,du,dv]=foyerUV('gold')
    w.layer('foyer').plane(-13.958,3.35-i*.875,.293,.882,.895,0xffffff,0,0,[u+du*(.297+i*.15),v+dv*.298,du*.138,dv*.61])
  }
  // A bank of walnut slats fans out from the ticket machines. Stop each
  // slat at the shop boundary so it cannot cut into the next restaurant.
  for(let i=0;i<76;i++){
    const a=.1+i*2.86/75,dx=Math.cos(a),dz=Math.sin(a)
    const length=Math.min((dx>0?6.6:-20.4)/dx,11.4/dz)
    const x=7.23+length*dx/2,z=-11.97+length*dz/2
    g.box(x,4.761,z,.118,.37,length,i%2?0x7b4b31:0x4d3325,Math.PI/2-a)
    if(i%5===2)lit.box(x,4.553,z,.061,.04,length*.59,0xffefd5,Math.PI/2-a)
  }
  for(let i=0;i<24;i++){
    const x=-13.86+i*1.15
    d.box(x,4.96,-6.5,.052,.073,12.67,brass)
  }
  // Polished black granite with fine brass joints.
  for(let i=-6;i<=6;i++)g.box(i*2.17,.051,-6.52,.016,.005,12.78,0x927357)
  for(let j=1;j<=5;j++)g.box(0,.052,-j*2.24,28.51,.007,.017,0x775e43)
  for(let j=0;j<3;j++){
    const x=-11.89+j*1.62
    g.box(x,2.14,-12.774,1.56,2.112,.214,black)
    ad(w,posters[j],x,2.14,-12.655,1.465,1.967)
  }
  w.lamp(-1,3.18,-8.57,12,.57,.18)
}

export function boxOffice(w:TownBuilder){
  const g=w.layer('gallery'),d=w.detail,lit=w.layer('mallGlow')
  g.box(0,2.339,-1.91,19.28,4.64,.39,0x271f1f)
  g.box(0,3.771,.326,19.26,1.286,3.944,0x38291f)
  for(let i=-46;i<=46;i++){
    const x=i*.206
    g.box(x,3.86,2.311,.123,1.295,.19,i%3?0x815339:0x946740)
    if(i%2)lit.box(x-.076,3.87,2.301,.031,1.31,.068,0xeeb975)
  }
  ad(w,'gold',0,3.863,2.431,6.52,1.306)
  for(const y of [3.19,4.512])lit.box(0,y,2.365,19.27,.038,.061,gold)
  // Recessed cold cases with illuminated bottle shelves.
  for(let j=-5;j<=5;j++){
    const x=j*1.686
    g.box(x,1.203,-1.145,1.603,2.352,.93,black)
    for(let k=0;k<3;k++){
      const y=1.093+.378*k
      g.box(x,y,-.557,1.517,.054,.57,0x9e937c)
      lit.box(x,y+.037,-.276,1.422,.032,.032,cream)
      for(let i=-3;i<=3;i++){
        const u=x+i*.194
        d.cyl(u,y+.17,-.396,.072,.242,[0xd54736,0x438573,0xecab35,0x426ead][(k+j+5)%4],6)
        d.cyl(u,y+.316,-.396,.048,.076,cream,6)
      }
    }
    g.box(x,2.741,1.37,1.69,.889,.183,black,0,.224)
    const art=(['popcorn','soda','iceCream','combo'] as const)[(j+5)%4]
    w.layer('foyer').plane(x,2.739,1.489,1.62,.813,0xffffff,0,.224,foyerUV(art))
    lit.cyl(x,3.052,2.064,.072,.073,cream,8)
    if(j%2){
      g.box(x,1.263,1.749,.094,.324,.086,brass)
      g.box(x,1.418,1.759,.599,.388,.098,black,0,-.192)
      lit.box(x,1.421,1.819,.538,.322,.016,0xe1f4ff,0,-.192)
      d.box(x,1.412,1.847,.476,.074,.017,0x6e9cbb)
    }
  }
  g.box(0,.565,1.535,19.16,1.013,1.175,0x37302a)
  for(const x of [-6.36,0,6.36])ad(w,'stone',x,.582,2.139,6.361,.942)
  g.box(0,1.09,1.547,19.27,.119,1.382,0x57443b)
  for(const y of [.128,1.051])lit.box(0,y,2.218,19.16,.03,.054,cream)
  for(const s of [-1,1]){
    const x=s*6.786
    panel(w,'cinemaMenu',x,.597,2.152,3.32,.638)
    g.box(x,1.618,1.572,1.362,1.025,.703,0x81222a)
    g.box(x,1.606,1.947,1.215,.823,.044,0xf19e34)
    for(let i=0;i<38;i++)d.rock(x+.507*Math.sin(i*2.678),1.216+.092*(i%7),2.021,.102,.09,.095,i%2?0xffda7f:cream,i,true)
    w.layer('glass').box(x,1.645,2.09,1.315,1,.056,0xffe0c1)
    lit.box(x,2.052,2.09,1.219,.041,.054,0xffd489)
    for(let i=0;i<5;i++){
      const u=s*(3.034+i*.199)
      g.cyl(u,1.32,1.912,.092,.336,i%2?0xc23122:0xf9ab35,9,1.22)
      d.cyl(u,1.498,1.912,.125,.036,cream,9)
    }
  }
  panel(w,'concessions',0,.61,2.161,3.67,.687)
}

export function entry(w:TownBuilder){
  const g=w.layer('gallery'),d=w.detail,lit=w.layer('mallGlow')
  g.box(0,2.39,-1.163,6.163,4.71,.486,black)
  for(const x of [-1.821,-.74,.341]){
    g.box(x,.897,.438,.855,1.724,.67,black)
    g.box(x,1.423,.853,.803,1.224,.237,0x2d2826,0,-.135)
    ad(w,'ticket',x,1.438,1.063,.648,.871)
    lit.box(x,.73,.787,.44,.037,.014,0xffca6e)
    d.box(x,.611,.773,.546,.114,.068,0x655346)
  }
  ad(w,'side',-.746,2.712,-.821,3.411,.943)
  w.local(-2.59,0,.131,0,()=>plant(w,1.07))
  // Ticket check and the lit entrance to the screening corridor.
  g.box(1.992,1.855,-.85,2.236,3.7,.178,0x08080a)
  panel(w,'screen',1.941,3.55,.234,2.286,.615)
  for(const x of [1.08,2.824]){
    lit.box(x,1.627,-.723,.061,3.177,.087,cream)
    g.box(x,1.58,-.32,.12,3.089,.774,0x6d4328)
    g.box(x,.532,1.127,.21,1.064,.571,0x47403f)
    lit.box(x,1.065,1.121,.167,.065,.371,0x81eff2)
  }
  for(let i=0;i<3;i++)lit.box(1.947,3.042,-.64+i*.38,1.571,.033,.042,cream)
  w.lamp(1.95,2.61,.983,4,.36,.11)
}
export function yellowKiosk(w:TownBuilder){
  const g=w.layer('gallery'),lit=w.layer('mallGlow'),d=w.detail
  for(let j=-1;j<=1;j++){
    const x=j*1.247
    g.box(x,.447,0,1.198,.825,1.523,0xe9ae21)
    g.box(x,1.398,-.487,1.177,1.216,.164,black)
    ad(w,posters[j+1],x,1.467,-.388,.792,1.061)
    g.box(x,2.132,0,1.176,.251,1.418,black)
    lit.box(x,2.131,.725,1.071,.173,.055,0xffde41)
    for(const s of [-1,1]){
      lit.box(x+.539*s,1.384,.687,.047,1.116,.061,0xffe249)
      d.hoop(x+.286*s,.492,.771,.19,.019,black)
      g.box(x+.541*s,1.428,-.626,.089,1.22,.169,black)
    }
    g.cyl(x,.948,.56,.151,.231,0x666fc3,10)
    for(let i=0;i<4;i++)d.oval(x-.4+i*.26,1.025,.137,.118,.187,.124,i%2?0xffaa3f:0xcfe5e1)
  }
}
export function lounge(w:TownBuilder){
  const g=w.layer('gallery'),d=w.detail,lit=w.layer('mallGlow')
  g.cyl(0,.815,0,.587,.082,0xfff9e9,22)
  g.cyl(0,.428,0,.043,.732,black,8)
  g.cyl(0,.093,0,.276,.061,black,14)
  w.local(0,.862,0,0,()=>plant(w,.283))
  for(const s of [-1,1])w.local(s*1.114,0,.013,-s*Math.PI/2+s*.23,()=>{
    g.cyl(0,.429,0,.469,.172,0x362e2e,15)
    for(let i=-5;i<=5;i++){
      const a=i*.349,x=Math.sin(a)*.457,z=-Math.cos(a)*.457,h=.631-.012*i*i
      g.box(x,.408+h/2,z,.173,h,.069,0xf4f3e8,-a)
      d.box(x*.898,.51+(h-.14)/2,z*.898,.156,h-.143,.032,0x302b2b,-a)
    }
    for(const u of [-1,1])for(const v of [-1,1])d.rod([u*.25,.38,v*.23],[u*.304,.058,v*.304],.026,black)
  })
  lit.cyl(0,4.565,0,.087,.063,cream)
}
export function waitingBench(w:TownBuilder){
  const g=w.layer('gallery'),lit=w.layer('mallGlow')
  g.cyl(0,.191,0,.806,.25,0x462823,24)
  g.loft(0,0,0,[[.123,1.61,.781],[.29,1.868,1.057],[.516,1.86,1.019],[.674,1.522,.83],[.904,.71,.44],[.944,.01,.01]],0xcb7e48,27)
  for(let j=0;j<16;j++){
    const a=j*TAU/16
    g.rod([.59*Math.sin(a),.921,.357*Math.cos(a)],[1.793*Math.sin(a),.549,.983*Math.cos(a)],.011,0xa96035)
  }
  lit.cyl(0,.163,0,.861,.046,cream,24)
}
