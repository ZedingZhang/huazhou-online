import { memorialWall, stoneRails } from '../game/baoshan.ts'
import { flights, hillTop, monument, terrace } from '../game/sites.ts'
import type { TownBuilder } from './builder.ts'
import { shade } from './geometry.ts'
import { inscription } from './lettering.ts'

const granite=0xb1b9ba,ash=0x949e9f,pale=0xd0d5d2,joint=0x6e797d
const {radius:r,opening,steps,run,rise,plinth}=terrace

function platform(w:TownBuilder){
  const b=w.base,d=w.detail
  w.local(monument.x,hillTop,monument.z,0,()=>{
    b.box(0,rise*.5-.024,0,r*2-.024,rise+.038,r*2-.024,ash)
    b.box(0,.098,0,r*2+.134,.19,r*2+.134,granite)
    b.box(0,rise-.151,0,r*2+.028,.047,r*2+.028,joint)
    b.box(0,rise-.061,0,r*2+.126,.13,r*2+.126,granite)
    for(let j=-3;j<=3;j++)for(let k=-3;k<=3;k++)
      b.box(j*1.412,rise+.005,k*1.412,1.396,.011,1.397,shade(0xb9c0c0,1+.036*Math.cos(j*37+k*3)))
    for(const {angle,rise:h} of flights)w.local(0,0,0,angle,()=>{
      for(let i=0;i<steps;i++){
        const z=r+(steps-i-.5)*run,y=(i+.74)*h
        b.box(0,y*.5,z,opening*2,y,run+.004,ash)
        b.box(0,y-.036,z,opening*2,.08,run+.05,granite)
        d.box(0,y-.011,z+run*.5+.023,opening*2,.026,.017,pale)
      }
    })
    for(let i=0;i<4;i++)w.local(0,0,0,i*Math.PI/2,()=>{
      for(let j=-3;j<=3;j++)d.box(j*1.375,.592,r-.009,.012,.864,.009,joint)
    })
  })
  for(const {x,z,a,length,drop} of stoneRails)w.local(x,hillTop+rise,z,a,()=>{
    const n=Math.round(length/1.5),angle=-Math.atan2(drop,length),span=Math.hypot(length,drop)
    const rail=(h:number,depth:number,width:number,color:number)=>
      b.box(0,h-drop*.5,0,span,depth,width,color,0,0,angle)
    rail(.065,.179,.354,ash)
    rail(.217,.106,.328,granite)
    rail(.452,.442,.189,granite)
    rail(.691,.061,.218,pale)
    rail(.947,.121,.191,pale)
    for(let i=0;i<=n;i++){
      const at=length*(i/n-.5),y=-drop*i/n
      b.box(at,y+.538,0,.278,1.104,.285,granite)
      d.box(at,y+.205,0,.336,.15,.34,ash)
      d.box(at,y+1.085,0,.289,.064,.301,pale)
      d.box(at,y+1.146,0,.219,.065,.218,granite)
      if(i<n)d.box(at+length/(2*n),y+.794-drop/(2*n),0,.167,.219,.148,ash)
    }
  })
}

function stele(w:TownBuilder){
  const b=w.base,d=w.detail
  const block=(y:number,h:number,width:number,color:number)=>b.box(0,y+h*.5,0,width,h,width,color)
  block(0,.169,plinth,ash)
  block(.169,.14,3.476,granite)
  block(.309,1.624,3.204,0x9ea9aa)
  block(1.933,.074,3.352,joint)
  block(2.007,.136,3.474,granite)
  block(2.143,.165,3.284,ash)
  block(2.308,.252,3.063,granite)
  block(2.56,.203,2.907,pale)
  // A pale inset is visible in the photographs. The small type cannot
  // be read reliably, so only the documented main dedication is lettered.
  b.box(0,1.14,1.613,2.53,1.077,.062,joint)
  b.box(0,1.14,1.654,2.427,.996,.044,pale)
  b.box(0,1.14,1.678,2.256,.869,.017,0xc4bbbc)

  const bottom=2.763,h=.853,half=1.387,top=bottom+8*h
  block(bottom,8*h,half*2-.03,joint)
  for(let j=0;j<8;j++){
    const y=bottom+j*h
    b.box(0,y+h*.5,0,half*2,h-.014,half*2,shade(0xc7cfd1,1+.019*Math.cos(j*3.64)))
    for(const side of [-1,1])b.box(side*1.187,y+h*.5,half+.029,.381,h-.013,.078,pale)
  }
  for(const side of [-1,1]){
    d.box(side*.984,bottom+h*4,half+.008,.018,h*8,.013,joint)
    d.box(side*1.17,bottom+.163,half+.064,.474,.017,.011,ash,0,0,side*-.691)
  }
  inscription(w,'革命烈士永垂不朽',0,bottom+4*h-.039,half+.024,.893,h*7.94,'#b52f2a',0,true,'KaiTi')
  block(top,.355,2.787,pale)
  block(top+.355,.086,2.865,ash)
  block(top+.441,.595,2.786,ash)
  for(let i=0;i<4;i++)w.local(0,0,0,i*Math.PI/2,()=>{
    for(let j=-10;j<=10;j++)d.box(j*.131,top+.732,1.395,.089,.563,.073,granite)
  })
  block(top+1.036,.149,2.951,granite)
  block(top+1.185,.106,3.134,pale)
  block(top+1.291,.266,3.054,granite)
  block(top+1.557,.104,2.916,pale)
  // Four sloping faces between two horizontal stone courses.
  for(let i=0;i<4;i++)w.local(0,top+1.661,0,i*Math.PI/2,()=>{
    b.face([-1.399,0,1.399],[1.399,0,1.399],[.985,.676,.985],granite,[-.985,.676,.985],pale)
  })
  block(top+2.337,.129,2.103,pale)
}

export function memorial(w:TownBuilder){
  const b=w.base
  w.local(monument.x,hillTop,monument.z,Math.PI/2,()=>{
    // Grey flagstones from the landing to the tree line, with a narrow border.
    b.box(-.39,-.029,2.627,22.631,.093,26.769,0x777e7c)
    for(let i=-7;i<=7;i++)for(let j=-9;j<=9;j++){
      const k=.98+.042*Math.cos(i*57+j*2.143)
      b.box(-.39+i*1.505,.009,2.627+j*1.408,1.491,.036,1.394,shade(0xadb3b3,k))
    }
    for(const s of [-1,1]){
      b.box(-.39+s*11.354,.031,2.627,.186,.132,26.796,ash)
      b.box(-.39+s*11.084,.033,2.627,.284,.011,26.75,0x879194)
    }
    b.box(0,.022,15.785,20.26,.027,.238,0x999e99)
    w.local(0,rise,0,0,()=>stele(w))
  })
  platform(w)
  const {x,z,length}=memorialWall
  w.local(x,hillTop,z,Math.PI/2,()=>{
    b.box(0,1.208,0,length,2.376,.434,granite)
    b.box(0,2.416,0,length+.081,.12,.567,pale)
    b.box(0,.214,0,length+.113,.35,.588,ash)
    for(const s of [-1,1]){
      b.box(s*2.073,1.316,.219,3.706,1.534,.062,0x594533)
      b.box(s*2.073,1.316,.255,3.566,1.395,.039,0x3c332b)
    }
  })
}
