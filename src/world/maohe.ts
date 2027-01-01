import { arcPanels, frontage, maohe, mhArc, mhBanks, mhShops, mhWalls, panel } from '../game/maohe.ts'
import { mhRamp } from '../game/mhGarage.ts'
import { heightOf } from '../game/mallLevels.ts'
import { TownBuilder, type World } from './builder.ts'
import type { XYZ } from './geometry.ts'
import { escalators } from './escalators.ts'
import { crownUV, mhSign, videoUV } from './maoheArt.ts'
import { maoheStreet } from './maoheStreet.ts'
import { parkingPortal } from './mhGarage.ts'
import { maoheInterior } from './maoheInterior.ts'
import { slab } from './wandaShapes.ts'

const cream=0xe1d5ba,bronze=0x654632,ink=0x302f32,brass=0xc9a976
const top=heightOf(3)
const plan=frontage.map(([x,z])=>({x,z}))
const angle=(i:number)=>(i/arcPanels-1)*Math.PI/2
const arcPoint=(i:number,y:number,r:number):XYZ=>{
  const [x,z]=mhArc(angle(i),r)
  return [x,y,z]
}
// One UV span over all panels of a curved sign, without stretching the
// end facets. The carrier behind the letters is open to the sky.
function arcPrint(w:TownBuilder,l:number,r:number,y:number,h:number,radius:number,uv:typeof crownUV){
  const [u,v,width,height]=uv,dx=width/(r-l)
  for(let i=l;i<r;i++){
    w.layer('mhArt').patch(arcPoint(i,y,radius),arcPoint(i+1,y,radius),arcPoint(i+1,y+h,radius),arcPoint(i,y+h,radius),
      0xffffff,u+(i-l)*dx,v,dx,height)
  }
}
function drum(w:TownBuilder){
  const b=w.base,d=w.detail,lit=w.layer('bulbs')
  for(let i=0;i<arcPanels;i++){
    const {x,z,w:len,a}=panel(mhArc(angle(i)),mhArc(angle(i+1)))
    w.local(x,0,z,a,()=>{
      const half=len/2,door=mhWalls[i+1].door
      // Full-height bronze mullions framing smoke-tinted curved glazing.
      if(!door){
        w.layer('glass').box(0,2.15,0,len,4.3,.056,0x98b0b5)
        b.box(-half,2.19,0,.112,4.38,.19,ink)
        b.box(half,2.19,0,.112,4.38,.19,ink)
        for(const y of [.19,3.37])b.box(0,y,0,len,.095,.177,bronze)
        d.box(0,1.56,.045,len,.106,.049,brass)
      }
      b.box(0,4.52,0,len+.034,.71,.44,bronze)
      b.box(0,11.87,0,len+.02,13.74,.23,0x364650)
      w.layer('curtainWall').patch([-half,5,.124],[half,5,.124],[half,18.63,.124],[-half,18.63,.124],
        0xa6bdcd,i*.21,.08,.21,.883)
      b.box(-half,11.73,.136,.06,13.7,.092,ink)
      for(const y of [6.28,7.47,16.31,17.58])b.box(0,y,.141,len,.056,.099,ink)
      if(i>0&&i<15){
        b.box(0,11.92,.19,len*1.04,8.51,.22,ink)
        for(const y of [7.71,16.14])b.box(0,y,.297,len*1.04,.134,.21,brass)
      }
      // The projecting canopy has an inset round light in each coffer.
      b.box(0,4.926,1.33,len*1.206,.455,3.47,bronze)
      b.box(0,5.116,3.022,len*1.22,.229,.22,cream)
      lit.box(0,4.938,3.042,len*1.22,.082,.2,0xffd998)
      for(const dz of [.811,2.285]){
        d.cyl(0,4.704,dz,.69,.09,0x311f1b,20)
        d.cyl(0,4.681,dz,.583,.078,0x885236,20)
        d.cyl(0,4.659,dz,.489,.084,0x563328,20)
        w.layer('mallGlow').cyl(0,4.603,dz,.143,.069,0xffedc6,12)
      }
      if(i%4===1)w.lamp(0,4.41,2,7,.73,1.33)
      b.box(0,18.79,0,len*1.037,.711,.85,cream)
      b.box(0,19.24,0,len*1.06,.256,1.21,bronze)
      for(const [j,c] of [0x26b775,0xffdf90,0xec3b20].entries())lit.box(0,18.55+j*.203,.493,len*1.04,.098,.17,c)
      b.box(-half,20.84,-.6,.09,3.98,.109,0x695e55)
      b.rod([-half,22.61,-.61],[-half,18.19,-2.82],.057,0x6e6662,5)
      for(const y of [19.98,22.5])b.box(0,y,-.569,len,.078,.118,0x72655c)
    })
  }
  arcPrint(w,1,15,7.8,8.26,16.36,videoUV)
  arcPrint(w,1,15,19.566,3.934,15.67,crownUV)
  w.local(4.686,0,-4.686,-Math.PI/4,()=>{
    b.box(0,3.961,.015,8.03,1.108,.36,ink)
    mhSign(w,'one',0,3.958,.204,4.04,1.034)
    for(const s of [-1,1]){
      b.box(s*3.27,3.96,.229,1.21,.422,.084,bronze)
      lit.box(s*3.27,3.905,.28,.81,.051,.041,0xffdfa1)
      b.box(s*3.973,1.716,-.08,.11,3.35,.12,ink)
      b.box(s*3.07,1.716,-.08,.11,3.35,.12,ink)
      w.layer('glass').box(s*3.52,1.735,.009,.778,3.02,.06,0xb2b4ac)
      d.box(s*3.15,1.34,.18,.054,1.46,.082,brass)
    }
  })
}
const neon=[0x37d6db,0x6297ff,0x9471ee,0xe967ab,0xffaf60,0x37e6a2]
function windowBand(w:TownBuilder,x:number,y:number,width:number,h:number,k:number,clear=false){
  const b=w.base,d=w.detail,lit=w.layer('bulbs')
  if(clear){
    w.layer('glass').box(x,y,.248,width,h,.051,0x648290)
    for(const s of [-1,1]){
      b.box(x+s*(width/2+.096),y,.17,.208,h+.39,.49,bronze)
      b.box(x,y+s*(h/2+.093),.17,width,.198,.49,bronze)
    }
    // The slabs are visible behind the real glass on the east wing.
    b.box(x,heightOf(2)-.22,.029,width,.5,.37,0x373a39)
  }else{
    b.box(x,y,.166,width+.43,h+.39,.4,bronze)
    b.box(x,y,.351,width,h,.143,0x233338)
  }
  const n=Math.ceil(width/1.72)
  for(let i=0;i<n;i++){
    const l=x+width*(i/n-.5),r=l+width/n
    if(!clear)w.layer('curtainWall').patch([l,y-h/2,.432],[r,y-h/2,.432],[r,y+h/2,.432],[l,y+h/2,.432],
      0x8d9fa5,i*.24,.024,.24,h*.075)
    d.box(l,y,.45,.064,h,.039,0x383239)
  }
  for(let i=1;i<h/1.38;i++)d.box(x,y-h/2+1.38*i,.451,width,.048,.051,0x383239)
  for(const s of [-1,1]){
    for(let i=0;i<n;i++)lit.box(x+((i+.5)/n-.5)*width,y+s*h/2,.494,width/n+.006,.093,.09,
      neon[(Math.floor(i*4/n)+k+(s===1?0:1))%6])
    lit.box(x+s*width/2,y,.485,.109,h+.096,.099,neon[(s===1?3+k:k)%6])
  }
}

// Repeated buff panels, large dark upper lights and a shorter lit ribbon
// above each ground-floor unit. Heights follow the corner mullions.
function wings(w:TownBuilder){
  const b=w.base,d=w.detail,lit=w.layer('bulbs')
  for(const [j,r] of mhWalls.entries()){
    if(r.curved)continue
    const {x,z,w:len,a,door,back}=r
    w.local(x,0,z,a,()=>{
      if(back){
        b.box(0,top/2,0,len,top,.416,cream)
        for(let i=1;i<len/6;i++)b.box(-len/2+i*6,top/2,.27,.39,top,.31,0xc9bda9)
        for(const y of [5.1,11.2,17.3])b.box(0,y,.25,len,.238,.168,bronze)
        return
      }
      const clear=x>100&&len>35
      const clad=(l:number,r:number,low:number,high:number)=>{
        b.box((l+r)/2,(low+high)/2,0,r-l+.019,high-low,.392,cream)
        w.layer('aluminium').patch([l,low,.219],[r,low,.219],[r,high,.219],[l,high,.219],
          0xffedd2,l/7.66,low/6,(r-l)/7.66,(high-low)/6)
      }
      if(clear){
        const half=len/2
        clad(-half,half,4.2,10.582);clad(-half,half,16.942,19.025)
        for(const u of [-half,0,half])clad(Math.max(-half,u-1.19),Math.min(half,u+1.19),10.582,16.942)
      }else clad(-len/2,len/2,4.2,19.025)
      b.box(0,18.97,0,len+.112,.432,.991,bronze)
      lit.box(0,18.932,.56,len,.083,.153,0xffc272)
      b.box(0,4.719,.811,len,.443,2.61,0x564037)
      b.box(0,4.866,2.136,len,.273,.19,cream)
      lit.box(0,4.59,2.096,len,.077,.223,0xffe2b1)
      const start=j?0:mhRamp.z+mhRamp.w/2+44,span=len-start
      const n=Math.ceil(span/2)
      if(door){
        b.box(0,3.718,0,len,1.373,.41,0x085747)
        mhSign(w,'east',0,3.733,.216,5.64,1.274)
        w.lamp(0,4.21,.92,8,.77,1.1)
      }else{
        w.layer('glass').box(start/2,2.175,0,span,4.35,.071,0xabc1c4)
        b.box(start/2,.204,0,span,.354,.331,bronze)
        b.box(start/2,3.731,.021,span,1.511,.413,ink)
        if(span>10)for(let i=1;i<n;i++){
          const u=start/2+(i/n-.5)*span
          b.box(u,1.563,0,.106,2.98,.197,ink)
          d.box(u,1.33,.123,span/n,.095,.028,brass)
          if(i%4===2){
            w.layer('mallGlow').box(u,4.45,1.36,3.9,.063,.089,0xffebb7)
            w.lamp(u,4.22,1.73,5,.46,.83)
          }
        }
      }
      for(const s of [-1,1])b.box(s*(len/2-.21),9.44,0,.449,18.89,.789,cream)
      if(len<6)return
      const count=Math.max(1,Math.round(len/23.6)),pitch=len/count
      for(let i=0;i<count;i++){
        const u=(i-(count-1)*.5)*pitch
        windowBand(w,u,13.762,pitch-2.38,6.36,i+j,clear)
        for(const s of [-1,1])windowBand(w,u+s*pitch*.229,7.159,pitch*.388,2.067,i+(s>0?4:2))
        if(i)b.box(u-pitch/2,11.916,.351,.723,13.725,.484,cream)
      }
    })
  }
  for(const s of mhShops.filter(s=>!s.floor&&s.side<0)){
    mhSign(w,s,s.x,3.716,.24,6.36,1.385)
    for(const dir of [-1,1])b.box(s.x+dir*s.w/2,2.212,0,.727,4.424,.547,cream)
  }
  mhSign(w,mhShops[0],-.245,3.708,-22.74,5.33,1.341,-Math.PI/2)
  const [sx,sz]=mhArc(-.167,16.42)
  w.local(sx,0,sz,-.167,()=>{
    b.box(0,3.72,-.087,4.81,1.414,.224,mhShops[0].color)
    mhSign(w,mhShops[0],0,3.72,.037,4.749,1.363)
  })
  mhSign(w,'mart',103,3.731,-2.734,9.6,1.375)
  mhSign(w,'cinema',122,3.731,-2.734,8.75,1.375)
  for(const x of [16,76,82,133]){
    const z=x<78?0:-3
    b.box(x,9.49,z,.96,18.94,1.14,cream)
    b.box(x,.748,z,1,1.5,1.18,bronze)
  }
  b.box(112,18.34,-2.81,25.11,.394,1.43,bronze)
  for(let i=-6;i<=6;i++){
    b.box(112+1.97*i,19.98,-3.221,.086,3.98,.107,ink)
    b.rod([112+1.97*i,21.65,-3.221],[112+1.97*i,18.34,-6],.075,ink,5)
  }
  w.layer('mhArt').plane(112,20.61,-2.91,24.15,4.02,0xffffff,0,0,crownUV)
}
function roof(w:TownBuilder){
  const b=w.base,d=w.detail
  slab(b,plan,[],top,0xaba9a5)
  // The low white grid and dark centre sit forward of the residential towers.
  w.local(19,top,-16.5,0,()=>{
    b.box(0,.297,0,20.5,.584,20.5,0x7b8180)
    for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){
      const rim=Math.max(Math.abs(i),Math.abs(j))
      b.box(i*2.874,.62+(3-rim)*.198,j*2.874,2.827,.172,2.827,rim<1?0x273841:0xe6e8e5)
    }
    b.box(0,1.165,0,4.72,.164,4.72,0x243b45)
    for(let u=-2;u<3;u++){
      d.box(u,1.268,0,.053,.09,4.71,0x708184)
      d.box(0,1.268,u,4.72,.09,.053,0x708184)
    }
    b.box(0,.289,-18.41,22.79,.575,14.546,0xe6e8e5)
  })
  for(const x of [42,68,91,110]){
    const z=x%3?-31:-21
    b.box(x,top+.86,z,12.8,1.71,5.53,0xd9d6ca)
    b.box(x,top+1.79,z,13.03,.18,5.81,0x858689)
    for(let i=-2;i<3;i++){
      b.box(x+i*2.36,top+.901,z+2.786,2.21,1.21,.084,0x565859)
      b.cyl(x+i*2.36,top+1.943,z,.944,.152,0x60666b,12)
      d.cyl(x+i*2.36,top+2.032,z,.26,.146,0xabb1b1,8)
      for(let k=0;k<3;k++)d.box(x+i*2.36,top+2.035,z,1.67,.076,.178,0x939698,k*Math.PI/3)
    }
    b.box(x,top+.384,z+6.86,1.5,.75,8.21,0xafa798)
  }
  b.box(42,top+1.8,-36,7.51,3.6,9.44,0xd6c9b9)
  b.box(42,top+3.64,-36,8.4,.32,10.32,0x77685c)
}
export function maoheCentre(world:World){
  const {x,z}=maohe
  const shell=new TownBuilder(world)
  shell.local(x,0,z,0,()=>{
    drum(shell);wings(shell);roof(shell);parkingPortal(shell)
  })
  shell.flush(x+66,z-22,662,252,158)
  maoheStreet(world)
  const circulation=new TownBuilder(world)
  circulation.local(x,0,z,0,()=>escalators(circulation,mhBanks))
  circulation.flush(x+31,z-20,161,122,112)
  return maoheInterior(world,plan)
}
