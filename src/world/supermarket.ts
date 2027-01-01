import { gatesAtMarket, market, marketWalls, shelves, tills } from '../game/garage.ts'
import type { TownBuilder } from './builder.ts'
import { boardUV, glyphUV, priceUV, type Board } from './mallSigns.ts'
import { printUV, tenantUV } from './wandaSigns.ts'
import { ink, silver, steel } from './wandaShapes.ts'

const dark=0x22232a,white=0xfffbeb,cream=0xffdf9d,green=0x185848
const labels:Board[]=['deli','frozen','fresh','special','drinks','supplies']
type Shelf=typeof shelves[number]
function board(w:TownBuilder,id:Board,x:number,z:number,width:number,h=3.02){
  const b=w.layer('gallery')
  b.box(x,h,z,width,.894,.179,dark)
  for(const s of [-1,1]){
    w.layer('mallSigns').plane(x,h,z+s*.099,width-.092,.812,white,s>0?0:Math.PI,0,boardUV(id))
    b.cyl(x+s*width*.39,(h+4.164)/2,z,.027,4.164-h,silver,6)
  }
}

function coldCounter(w:TownBuilder,r:Shelf,i:number){
  const b=w.layer('gallery'),d=w.detail,glow=w.layer('mallGlow'),glass=w.layer('glass')
  const {w:width,d:depth,section}=r
  const produce=section===0,deli=section===2
  const tone=produce?0x965235:dark
  b.box(0,.478,0,width,.781,depth,tone)
  b.box(0,.868,0,width+.042,.087,depth+.054,steel)
  for(const s of [-1,1]){
    b.box(0,.372,s*depth/2,width-.041,.531,.061,produce?0x723917:0x242b2d)
    b.box(0,.155,s*(depth/2+.088),width-.038,.073,.066,silver)
    b.box(s*width/2,.13,0,.051,.097,depth,steel)
    glow.box(s*width/2,.839,0,.056,.041,depth-.16,produce?cream:0xf2ffef)
  }
  if(produce){
    const colors=[0xf18f13,0xaac437,0xe75031,0x5d9e49,0xfab62c,0x82b044]
    for(const s of [-1,1])for(let j=0;j<3;j++){
      const x=s*.57,z=(j-1)*depth/3
      b.box(x,.958,z,1.133,.12,depth/3-.062,0x472a1c)
      for(let u=-1;u<=1;u++)for(let k=-2;k<=2;k++){
        const seed=k*9+u*5+i+j,dx=.348*u+.047*Math.sin(seed)
        d.rock(x+dx,1.159+.064*Math.sin(seed),z+.272*k,.191,.164,.177,colors[(i*2+j+(s>0?3:0))%6],seed)
      }
      b.box(x+s*.5,1.017,z,.067,.19,depth/3-.097,tone)
    }

  }else{
    const h=deli?1.511:1.223
    for(let k=-3;k<=3;k++)for(let i=-2;i<=2;i++){
      const x=i*.427,z=k*.577
      d.box(x,.981,z,.388,.147,.539,deli?0xc16c26:0xf1d79d)
      d.box(x,1.063,z,.29,.046,.326,deli?0xfead3b:i%2?0x7abbc8:0xd25416)
    }
    for(const s of [-1,1]){
      const x=s*(width-.075)/2
      b.box(x,h,0,.073,.067,depth,dark)
      b.box(0,h,s*depth/2,width,.067,.074,dark)
      glow.box(0,h-.047,s*depth/2,width-.172,.032,.052,deli?0xffda81:white)
      glass.box(x,(.94+h)/2,0,.046,h-.91,depth-.074,0xe2f2fa)
      glass.box(0,(.94+h)/2,s*depth/2,width-.169,h-.91,.043,0xbef0eb)
      for(const t of [-1,1])b.box(x,(.94+h)/2,t*depth/2,.063,h-.91,.065,dark)
    }
    glass.box(0,h,0,width-.062,.039,depth-.051,deli?0xffe7c2:0xb2e6fa)
    for(let j=-1;j<=1;j++)b.box(0,h+.014,j*depth/4,width-.078,.05,.074,dark)
  }
  for(const s of [-1,1]){
    w.layer('mallSigns').plane(0,.535,s*(depth/2+.043),2.139,.416,white,s>0?0:Math.PI,0,boardUV(labels[section]))
    const z=s*(depth/2-.57)
    b.box(0,1.45,z,.069,.687,.054,dark)
    b.box(0,1.793,z,1.589,.39,.074,dark)
    for(const f of [-1,1])w.layer('mallSigns').plane(0,1.793,z+f*.041,1.51,.313,white,
      f>0?0:Math.PI,0,priceUV(section*2+(s>0?1:0)))
  }
}
function packaged(w:TownBuilder,r:Shelf,seed:number){
  const {w:width,d:depth,section}=r,b=w.layer('gallery'),d=w.detail
  const colors=section===3?[0xffb51d,0xef5a21,0xdb3820,0x632e23,0xf2c455]:
    section===4?[0x67a68f,0x8db8ca,0xffd25c,0xbe2924,0x9dcbce]:[0x296485,0xf9f3e5,0x75c3d4,0x92b276,0xeea4bf]
  b.box(0,.991,0,.132,1.922,depth,dark)
  for(const s of [-1,1]){
    const z=s*(depth/2-.089)
    b.box(0,.951,z,width,1.827,.151,0x322921)
    b.box(0,2.096,z,width,.397,.121,dark)
    w.layer('mallSigns').plane(0,2.096,z+s*.067,width-.078,.318,white,s>0?0:Math.PI,0,priceUV(section*2+(s>0?1:0)))
    // End caps have a low, stepped pyramid of feature packs.
    for(let tier=0;tier<5;tier++){
      const n=5-Math.floor(tier/2)
      for(let j=0;j<n;j++){
        const x=(j-(n-1)/2)*.316,c=colors[(tier+seed)%5],v=z+s*.18
        b.box(x,.316+tier*.348,v,.305,.331,.35,c)
        d.box(x,.345+tier*.348,v+s*.184,.23,.102,.016,white)
        d.box(x,.276+tier*.348,v+s*.184,.13,.032,.016,0x591f1d)
      }
    }
    for(let k=0;k<3;k++)w.layer('plazaSigns').plane(s*.423,1.02,(k-1)*depth/3,depth/3,1.85,white,s*Math.PI/2,0,tenantUV(7,true))
    for(let i=0;i<4;i++){
      const y=.242+i*.439
      b.box(s*.42,y,0,width*.476,.062,depth,0xe4d4ac)
      const n=Math.floor(depth/.486)
      for(let k=0;k<n;k++){
        const z=(k-(n-1)/2)*(depth-.33)/n,c=colors[(Math.floor(k/4)+seed+i)%5]
        if(section===4){
          d.cyl(s*.646,y+.172,z,.135,.31,c,6,.915)
          d.cyl(s*.646,y+.361,z,.076,.086,white,6,.835)
          d.cyl(s*.646,y+.204,z,.141,.077,0xf6cc5a,6)
        }else{
          d.box(s*.603,y+.198,z,.384,.321,.425,c)
          d.box(s*.799,y+.217,z,.019,.138,.276,white)
        }
        if(k%3===1)d.box(s*.828,y,z,.036,.079,.219,0xffce58)
      }
    }
  }
  b.box(0,1.958,0,width,.079,depth,0x372e26)
}

// Circular soffit and small hanging pennants over the local-specialty
// aisle. Keep light strips and pendants above the player's sight line.
function specialty(w:TownBuilder){
  const b=w.layer('gallery'),glow=w.layer('mallGlow')
  b.cyl(0,3.945,0,4.18,.297,0x522916,44)
  glow.cyl(0,3.733,0,1.94,.231,white,36)
  for(let i=0;i<36;i++)w.local(0,0,0,i*Math.PI/18,()=>{
    b.box(0,3.714,2.998,.132,.175,2.122,0x845232)
    if(i%6===1)glow.box(0,3.614,2.999,.079,.046,1.968,cream)
    const color=[0xde3721,0xec9a24,0xc32918,0x326855][i%4]
    b.box(0,3.487,3.841,.297,.505,.037,color)
    for(const s of [-1,1])b.box(0,3.507,3.841+s*.024,.162,.122,.015,cream)
  })
  glow.hoop(0,3.632,0,4.128,.038,cream,0,Math.PI/2)
  board(w,'special',0,-1.9,4.36,2.925)
}

export function register(w:TownBuilder,x:number,z:number,i:number){
  const b=w.layer('gallery'),d=w.detail
  b.box(x,.517,z,1.392,.939,2.59,green)
  b.box(x,1.019,z,1.424,.133,2.672,steel)
  b.box(x,1.097,z+.382,1.019,.062,1.428,blackBelt)
  b.box(x,1.192,z-.462,1.045,.222,.368,dark)
  b.box(x,1.362,z-.927,.146,.428,.138,dark)
  b.box(x,1.602,z-.927,.842,.501,.087,dark)
  b.box(x,2.586,z-.924,.052,3.191,.053,steel)
  b.box(x,2.513,z-.926,.725,.759,.081,green)
  for(const s of [-1,1]){
    w.layer('mallGlow').box(x,1.602,z-.927+s*.047,.771,.416,.013,0xa2dad5)
    for(let j=-1;j<=1;j++)d.box(x,1.602+j*.11,z-.927+s*.055,.52,.038,.013,0x285756)
    w.layer('mallSigns').plane(x,.61,z+s*1.307,1.253,.371,white,s>0?0:Math.PI,0,boardUV('cashier'))
    w.layer('mallSigns').plane(x,2.51,z-.926+s*.05,.67,.68,white,s>0?0:Math.PI,0,glyphUV(String(i+1)))
  }
}
const blackBelt=0x273534

export function stockShelf(w:TownBuilder,r:Shelf,i:number){
  w.local(r.x,0,r.z,0,()=>{
    w.layer('contact').plane(0,.047,0,r.w*1.9,r.d*1.37,white,0,-Math.PI/2)
    if(r.section<=2)coldCounter(w,r,i)
    else packaged(w,r,i)
  })
}

export function supermarket(w:TownBuilder){
  const b=w.layer('gallery'),glow=w.layer('mallGlow')
  for(const {x,z,w:width,d:depth} of marketWalls){
    b.box(x,2.37,z,width,4.787,depth,0x39403c)
    if(z===9)b.box(x,1.721,z,width-.038,3.19,.422,green)
  }
  b.box(market.x,4.028,9,market.w,1.471,.571,green)
  b.box(market.x,4.336,22,77.89,.317,25.75,0x19191d)
  w.layer('concrete').plane(market.x,.021,market.z,market.w,market.d,0xe2dcd3,0,-Math.PI/2)
  for(const x of [-79,-37]){
    for(const s of [-1,1]){
      w.layer('mallSigns').plane(x,4.027,9+s*.312,7.466,1.45,white,s>0?0:Math.PI,0,boardUV('market'))
      b.box(x+s*2.94,1.577,9,.107,3.166,.217,silver)
      b.box(x+s*3.723,1.443,9,1.662,2.914,.499,0x71999a)
      glow.box(x+s*2.864,1.615,9,.08,3.228,.143,white)
    }
  }
  for(const {x,z} of gatesAtMarket){
    b.box(x,.681,z,.203,1.348,.513,silver)
    glow.box(x,1.359,z,.207,.051,.514,0x61ffa7)
    for(const s of [-1,1])b.box(x,.991,z+s*.265,.131,.297,.031,dark)
  }
  for(const [i,x] of [-91,-69,-57,-47,-27].entries())for(const s of [-1,1]){
    w.layer('plazaSigns').plane(x,1.71,9+s*.23,4.188,2.951,white,s>0?0:Math.PI,0,printUV(i%2?'fruit':'treat'))
  }
  for(let x=-94;x<-21;x+=6){
    b.box(x,3.991,22,.393,.206,24,dark)
    glow.box(x,3.864,22,.096,.061,23,white)
    for(const z of [13,18,23,28,32])for(const s of [-1,1]){
      b.cyl(x+s*.377,3.782,z,.124,.327,ink,8)
      glow.cyl(x+s*.377,3.606,z,.112,.055,cream,8)
    }
    w.layer('plazaSigns').plane(x,1.571,34.71,5.962,3.07,white,Math.PI,0,tenantUV(7,true))
  }
  for(const z of [10,15.7,22,29,32]){
    b.box(-59,4.039,z,77.6,.181,.221,ink)
    for(const t of [-1,1])b.box(-59,4.039,z+t*.21,77.6,.093,.079,steel)
  }
  for(const [i,r] of shelves.entries())stockShelf(w,r,i)
  for(const [i,x] of [-86,-74,-62,-53,-44,-32].entries()){
    if(i===3)w.local(x,0,18.42,0,()=>specialty(w))
    else board(w,labels[i],x,i<4?16.191:19.1,4.72,3.038)
    w.layer('mallSigns').plane(x,3.396,34.62,5.473,1.047,white,Math.PI,0,boardUV(labels[i]))
  }
  board(w,'cashier',-37,15,5.06,3.297)
  for(const [i,r] of tills.entries())register(w,r.x,r.z,i)
}
