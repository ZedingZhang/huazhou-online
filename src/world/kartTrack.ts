import { laneHalf, onTrack, pads, track } from '../game/kart.ts'
import type { Batch, XYZ } from './geometry.ts'

export const yellow=0xffc522,black=0x201f26,white=0xfff2d9

// The walk-in viewing area and the driving scene use the same ribbon,
// direction, starting grid, boost markings and impact blocks.
export function course(b:Batch,glow:Batch){
  b.box(0,.062,0,35.68,.115,19.82,0xb6aa91)
  const n=track.length
  const edge=(i:number,t:number,h:number):XYZ=>{
    const a=track[i%n],p=track[(i+n-1)%n]
    return [a.x-t*(a.tz+p.tz)/2,h,a.z+t*(a.tx+p.tx)/2]
  }
  for(let i=0;i<n;i++){
    b.face(edge(i,-2.49,.13),edge(i,2.49,.13),edge(i+1,2.49,.13),0x928f88,edge(i+1,-2.49,.13))
    for(const s of [-1,1]){
      const off=s*(laneHalf+.08),[x,,z]=edge(i,off,0),[u,,v]=edge(i+1,off,0)
      const width=Math.hypot(u-x,v-z),a=Math.atan2(z-v,u-x)
      b.box((x+u)/2,.395,(z+v)/2,width+.046,.52,.36,i%6<3?yellow:black,a)
      const l=s*2.058
      b.face(edge(i,l-.128,.142),edge(i,l+.128,.142),edge(i+1,l+.128,.142),
        i%4<2?white:0xd8412c,edge(i+1,l-.128,.142))
    }
  }
  for(const j of [0,1,2])for(let k=-6;k<=6;k++){
    b.box(-6.825+j*.327,.149,6.48+k*.327,.327,.013,.327,(k+j)%2?black:white)
  }
  for(const {s,offset} of pads){
    const p=onTrack(s,offset)
    b.at(p.x,.162,p.z,-p.angle,()=>{
      b.box(0,0,0,2.14,.018,1.47,0x174d53)
    })
    glow.at(p.x,.162,p.z,-p.angle,()=>{
      for(const x of [-.68,-.08,.52])for(const u of [-1,1])
        glow.box(x,.014,u*.283,.73,.034,.187,0x50ffd1,u*1.017)
    })
  }
  for(const s of [-1,1]){
    b.box(-6.5,1.951,6.48+s*2.67,.238,3.72,.244,black)
    for(let k=0;k<6;k++)b.box(-6.5,.81+k*.397,6.48+s*2.67,.249,.127,.252,yellow)
  }
  b.box(-6.5,3.796,6.48,.335,.694,5.65,black)
  for(let j=0;j<3;j++)for(let k=-12;k<=12;k++){
    if((k+j)%2)b.box(-6.5,3.58+j*.22,6.48+k*.22,.355,.218,.218,white)
  }
  for(let i=-2;i<=2;i++)glow.cyl(-6.692,3.347,6.48+i*.39,.12,.11,0x42ffb3,10,1,0,Math.PI/2)
}

export function kartBody(b:Batch,c:number,animatedWheels=false){
  b.soft(0,.211,0,1.292,.223,1.92,black)
  b.soft(0,.237,.925,1.226,.245,.225,c)
  b.soft(0,.234,-.9,1.163,.224,.182,0x383640)
  b.soft(0,.398,.637,.679,.217,.761,c,0,.27)
  b.soft(0,.491,.706,.123,.025,.493,white,0,.27)
  b.soft(0,.57,-.422,.664,.741,.186,black,0,-.18)
  b.rod([0,.72,.421],[0,.318,.56],.047,0x75828b)
  b.hoop(0,.752,.421,.213,.032,black,0,.504)
  b.box(0,.751,.421,.357,.059,.034,0x888d92)
  for(const s of [-1,1]){
    b.soft(.588*s,.349,-.038,.169,.287,.858,c)
    b.soft(.585*s,.417,-.144,.182,.063,.514,white)
    b.soft(.462*s,.428,-.644,.295,.379,.423,black)
    for(let j=0;j<3;j++)b.box(s*.463,.474+j*.064,-.707,.222,.021,.322,0x717478)
    b.soft(s*.425,.254,-1.004,.224,.076,.044,0xff4d2b)
    if(!animatedWheels)for(const z of [-.659,.659]){
      b.cyl(s*.593,.236,z,.227,.274,black,14,1,0,Math.PI/2)
      b.cyl(s*.735,.236,z,.133,.031,0xb7b1a6,12,1,0,Math.PI/2)
    }
    b.rod([s*.139,.501,-.046],[s*.22,.576,.282],.126,0x30313e,10)
    b.rod([s*.22,.576,.282],[s*.2,.352,.567],.094,black,9)
    b.rod([s*.241,.884,-.112],[s*.336,.74,.139],.105,c,9,.94)
    b.rod([s*.336,.74,.139],[s*.187,.792,.39],.086,0x272731,9)
    b.oval(s*.188,.773,.395,.092,.095,.097,white)
  }
  b.oval(0,.71,-.139,.323,.399,.248,0x242632)
  b.box(0,.926,-.145,.512,.112,.285,c)
  b.cyl(0,1.031,-.125,.14,.226,black)
  helmet(b,c)
}

export function helmet(b:Batch,c:number){
  b.oval(0,1.297,-.137,.339,.343,.357,c)
  b.oval(0,1.315,-.133,.097,.351,.376,white)
  b.oval(0,1.289,-.135,.344,.092,.372,black)
  b.oval(0,1.324,.041,.307,.158,.244,0x263447)
  b.oval(0,1.404,.166,.179,.031,.105,0x779da8)
  b.oval(0,1.116,-.11,.298,.082,.339,black)
  for(const s of [-1,1])b.cyl(.344*s,1.31,-.088,.052,.021,white,9,1,0,Math.PI/2)
}
