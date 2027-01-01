import { bayDoor, mhGlass, mhLift, type MhBay } from '../game/maohe.ts'
import { galleryLevel } from '../game/wanda.ts'
import type { TownBuilder } from './builder.ts'
import { mhPoster, mhSign } from './maoheArt.ts'
import { floorUV } from './mallSigns.ts'

const pearl=0xf5efe1,black=0x282628,steel=0x7c8583,brass=0xd4b082,red=0xb81120
const half=Math.PI/2,high=galleryLevel-.47

// The glazed shaft is visible immediately after entering under the canopy.
// Keep the diagonal approach open on both sides of the lift.
function glassLift(w:TownBuilder,floor:number){
  const g=w.layer('gallery'),lit=w.layer('mallGlow'),d=w.detail
  const {x,z,w:span,d:depth}=mhGlass
  w.local(x,0,z,-half,()=>{
    g.box(0,.166,0,depth,.33,span,0x433738)
    g.box(0,5.362,0,depth,.623,span,0x2c393d)
    g.box(0,3.101,-span*.441,depth-.317,5.1,.215,0x243638)
    for(const s of [-1,1]){
      const u=s*(depth/2-.055)
      g.box(u-s*.155,1.419,0,.135,2.442,span-.37,0x607d7a)
      g.box(u-s*.155,2.675,0,.147,.131,span-.35,brass)
      for(const k of [-1,1])g.box(u-s*.46,4.146,k*.81,.07,2.874,.087,steel)
      w.layer('glass').box(u+s*.126,2.82,0,.047,5.47,span,0xb8faff)
      for(const k of [-1,1]){
        g.box(u+s*.173,2.82,k*1.727,.118,5.64,.19,steel)
        d.box(u+s*.171,2.8,k*.55,.089,5.6,.068,steel)
        g.box(s*1.291,2.819,k*.918,.088,5.64,.083,steel)
      }
      for(const y of [.433,2.747,4.549,5.144])g.box(u+s*.177,y,0,.17,.142,span,steel)
      for(let n=0;n<3;n++)d.box(s*(.232+n*.312),2.763,-1.17,.027,5.562,.055,0x987951)
      const v=span/2
      g.box(s*1.37,2.827,v-.143,.798,5.654,.197,0x244648)
      g.box(s*1.083,1.512,v,.267,3.011,.206,brass)
      g.box(s*.469,1.444,v-.055,.924,2.868,.148,0x8d9b9e)
      g.box(s*.698,1.446,v+.03,.212,2.883,.068,0xb6bcb4)
      lit.box(s*.373,1.441,v+.048,.027,2.85,.074,0xffe7bd)
      g.box(s*1.428,1.372,v,.157,.57,.143,black)
      lit.box(s*1.428,1.393,v+.083,.079,.1,.019,0xffc475)
    }
    g.box(0,2.998,1.785,2.432,.196,.178,steel)
    w.layer('glass').box(0,4.207,1.782,depth,2.522,.048,0x89bdbb)
    for(const u of [-1.791,-.47,.47,1.791])g.box(u,4.388,1.828,.116,2.646,.102,steel)
    for(const y of [3.188,4.712,5.312])g.box(0,y,1.839,depth,.109,.086,steel)
    mhSign(w,'glass',0,3.54,1.884,2.317,.634)
    w.layer('mallSigns').plane(0,4.284,1.895,2.813,.464,0xffffff,0,0,floorUV(floor,true))
    for(const s of [-1,1])mhPoster(w,'banner',s*2.048,3.671,0,1.22,3.74,s*half)
  })
}

export function liftLobby(w:TownBuilder,floor:number){
  const g=w.layer('gallery'),lit=w.layer('mallGlow'),d=w.detail
  glassLift(w,floor)
  w.local(mhLift,0,-27,0,()=>{
    g.box(0,high/2,-8.5,5.97,high,17,0x433633)
    g.box(0,high/2,0,6,high,.129,0x947555)
    g.box(0,1.744,.088,3.636,3.49,.155,brass)
    for(const s of [-1,1]){
      g.box(s*.819,1.625,.182,1.617,3.25,.051,0xbb916a)
      d.box(s*1.009,1.625,.218,.512,3.25,.012,0xd3ad7d)
      g.box(s*2.147,1.432,.113,.231,.758,.131,black)
      for(const y of [1.277,1.535])lit.cyl(s*2.147,y,.189,.065,.036,0xffc650,10,1,half)
      for(const i of [0,1])g.box(s*(2.51+i*.402),2.724,.083,.039,5.38,.119,brass)
      g.box(s*2.53,.049,1.9,.207,.016,3.66,0x73513e)
      lit.box(s*1.82,1.783,.206,.029,3.384,.026,0xffdfa0)
    }
    mhSign(w,'lift',0,4.364,.091,3.49,.978)
    w.layer('mallSigns').plane(0,5.123,.092,3.49,.497,0xffffff,0,0,floorUV(floor,true))
    lit.box(0,3.494,.193,3.566,.059,.05,0xffe6b5)
    for(const v of [.771,1.512,2.253,2.994])g.box(0,.046,v,5.157,.014,.128,0x987a5e)
  })
  // Curved coves and dark tile edging around the front hall.
  for(const [x,z,r] of [[9,-10,5.14],[11.2,-19.67,3.813]]){
    g.cyl(x,high-.06,z,r,.156,0xe5dac9,32)
    lit.cyl(x,high-.148,z,r-.18,.063,0xffe8b9,32)
    g.cyl(x,high-.177,z,r-.517,.085,pearl,32)
    for(let k=0;k<12;k++){
      const u=x+(r-.794)*Math.sin(k*Math.PI/6),v=z+(r-.794)*Math.cos(k*Math.PI/6)
      lit.cyl(u,high-.241,v,.107,.043,0xfffdf7,8)
    }
  }
  for(const z of [-23.266,-16.73])g.box(23,.044,z,28,.013,.213,0x655952)
  g.box(9,.044,-20,.213,.013,6.515,0x655952)
  if(floor===1)mhSign(w,'gym',49.41,3.879,-27.674,5.63,1.128)
  if(floor===2)mhSign(w,'massage',31.3,2.618,-27.823,4.53,.971)
}

export function specialFront(w:TownBuilder,s:MhBay){
  const g=w.layer('gallery'),d=w.detail,lit=w.layer('mallGlow')
  if(s.name==='肯德基'){
    w.local(s.w/2,0,-s.d/2,half,()=>{
      g.box(0,4.419,0,s.d,2.514,.31,black)
      g.box(0,3.16,.116,s.d,.374,.44,red)
      lit.box(0,5.37,.169,s.d,.076,.077,0xffdeb6)
      mhSign(w,s,0,4.16,.183,5.265,1.273)
      const pane=(s.d-bayDoor)/2
      for(const dir of [-1,1]){
        g.box(dir*(bayDoor/2+.125),1.594,.091,.344,3.184,.477,red)
        g.box(dir*(s.d/2-.336),1.628,.074,.731,3.25,.419,black)
        w.layer('glass').box(dir*(s.d+bayDoor)/4,1.61,0,pane,3.22,.068,0xbce3e2)
        for(const y of [.153,2.934])g.box(dir*(s.d+bayDoor)/4,y,0,pane,.106,.213,steel)
        d.box(dir*3.178,1.434,.117,.076,1.472,.134,brass)
        mhPoster(w,'combo',dir*4.56,1.492,.106,1.261,1.99)
      }
    })
    g.box(0,4.341,.297,s.w-.186,2.448,.127,black)
    g.box(0,3.164,.323,s.w-.176,.348,.394,red)
    mhSign(w,s,0,4.28,.368,5.929,1.258)
    mhSign(w,'meals',0,2.833,-s.d+1.841,3.873,.876)
    for(const dir of [-1,1]){
      g.box(dir*2.86,1.547,.15,.329,3.099,.535,red)
      g.box(dir*8.96,1.548,.15,.837,3.092,.482,red)
      lit.box(dir*3.024,1.55,.426,.052,3.097,.054,0xffcc9c)
      for(const i of [0,1,2]){
        const u=dir*(2.63+1.146*i)
        g.box(u,2.76,-s.d+1.694,1.162,1.74,.228,black)
        mhPoster(w,'combo',u,2.76,-s.d+1.816,1.036,1.612)
      }
      mhPoster(w,'combo',dir*7.327,1.716,.136,1.44,2.269)
    }
  }else if(s.name==='六福珠宝'){
    for(const dir of [-1,1]){
      for(let k=0;k<12;k++)d.box(dir*(4.773+.201*k),3.899,.291,.087,1.29,.057,brass)
      g.box(dir*2.788,1.546,.104,.232,3.132,.207,black)
      lit.box(dir*2.601,1.547,.183,.042,3.096,.065,0xffe6ae)
    }
    g.box(0,4.675,.151,s.w,.123,.667,black)
    lit.box(0,4.721,.496,s.w,.057,.039,0xffd896)
  }else if(s.name==='椒王火锅'){
    // Inset dark dining room, wood screens and a peaked red canopy over
    // the host counter. Leave the centre clear for the entrance.
    g.box(0,5.076,-s.d/2,s.w-.14,.321,s.d-.14,0x252225)
    g.box(0,3.962,.203,s.w-.228,1.933,.459,0x322523)
    g.box(0,.062,-s.d/2,s.w-.284,.022,s.d-.224,0x754936)
    mhSign(w,s,0,3.896,.461,5.881,1.254)
    for(const sign of [-1,1]){
      const a=-sign*.355
      g.box(sign*2.349,4.371,.964,5.237,.212,1.882,0x4b211c,0,0,a)
      g.box(sign*2.344,4.333,1.949,5.22,.213,.154,0x9d2919,0,0,a)
      lit.box(sign*2.343,4.277,2.023,5.19,.041,.038,0xffcf81,0,0,a)
      g.box(sign*2.722,1.643,.152,.289,3.286,.441,0x311a1b)
      g.box(sign*4.971,1.678,.259,.394,3.356,.519,0x3f201a)
      mhPoster(w,'pot',sign*3.793,1.703,.178,1.608,2.488)
      for(let u=5.32;u<18.77;u+=.823)g.box(sign*u,1.553,.121,.091,3.092,.194,0x36241f)
      for(let i=0;i<5;i++){
        const x=sign*(2.943+i*3.164),y=i?2.907:3.34
        d.cyl(x,y+.526,.893,.021,.611,black,5)
        g.cyl(x,y,.893,.236,.558,0xac1b16,9)
        lit.cyl(x,y,.893,.24,.387,0xff6440,9)
        for(const k of [-1,1])d.cyl(x,y+k*.269,.893,.244,.064,brass,9)
        d.cyl(x,y-.405,.893,.036,.244,red,6)
      }
      for(let x=2.378;x<14;x+=4.89){
        g.box(sign*x,1.521,-s.d+.42,3.982,2.96,.183,0x412d2b)
        for(let i=-4;i<=4;i++)d.box(sign*x+i*.422,1.865,-s.d+.57,.11,2.193,.263,0x845437)
      }
    }
    for(const v of [3.74,7.561,11.432])g.box(0,4.78,-v,s.w-.45,.286,.275,0x43291f)
  }
}
