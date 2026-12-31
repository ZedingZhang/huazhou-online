import { clamp, mix, randomGenerator } from '../../game/math.ts'
import { Ink, ease } from './ink.ts'
import { paperBoat } from './subjects.ts'

export function hills(b:Ink,offset:number,y:number,color:string,height:number){
  const points=[-80,640]
  for(let x=-64;x<=1280;x+=16){
    const at=x+offset
    const k=Math.cos(at*.0172)+Math.sin(at*.007)-.2*Math.cos(at*.053)+.054*Math.cos(at*.573)
    points.push(x,y+height*k)
  }
  b.shape(color,...points,1260,640)
}
function clouds(b:Ink,t:number,y:number){
  const r=randomGenerator(47)
  for(let i=0;i<19;i++){
    const x=(r(0,1760)+t*(i+8))%1760-294
    b.oval(x,r(9,y),r(48,255),r(1,8),'#fff2b427')
  }
}
function tower(b:Ink){
  b.rect(-40,-7,80,10,'#172c46')
  for(let i=0;i<7;i++){
    const y=-5-i*22,w=29-i*2
    b.rect(-w,y-17,2*w,17,'#273249')
    for(let j=-1;j<=1;j++)b.rect(j*w*.63-2,y-12,4,8,'#ffdc89')
    b.shape('#101e38',-w-14,y-23,-w,y-20,0,y-35,w,y-20,w+14,y-23,w+3,y-13,-w-3,y-13)
    b.line('#e1924d',1.5,-w-14,y-23,-w,y-20,0,y-35,w,y-20,w+14,y-23)
  }
  b.line('#1d2641',3,0,-159,0,-190)
  b.dot(0,-181,4,'#ffe897')
  b.glow(0,-183,19,'#ffd86793')
}
function bank(b:Ink,t:number,lit:boolean){
  const r=randomGenerator(1374)
  for(let j=0;j<24;j++){
    const x=((j*67-t*13)%1608+1608)%1608-213,h=r(22,86),y=349-h
    b.rect(x,y,64,h,lit?'#252443':'#794448')
    b.rect(x-3,y,70,4,lit?'#794442':'#562936')
    for(let i=0;i<4;i++)for(let j=0;j<h/19;j++){
      const u=x+6+i*14,v=y+9+j*15
      if(r()<.43)continue
      b.rect(u,v,8,7,lit?'#ffb15d':'#ad6350')
      if(lit)b.oval(u,383+(h-j*12)*.4,2,r(21,87),'#ffc75e42')
    }
  }
  b.rect(0,344,1200,8,lit?'#191e34':'#582f3a')
  for(let i=0;i<57;i++)b.dot(i*22,341,2.1,'#ffd287')
}
function water(b:Ink,t:number,night:boolean,shine:number,rough=false){
  b.rect(0,348,1200,252,night?b.gradient(348,602,'#655779','#213854','#101e38'):
    b.gradient(348,602,'#fac27a','#c37666','#453251'))
  b.glow(shine,382,157,night?'#8ce7ff25':'#ffe37176')
  const r=randomGenerator(21)
  for(let j=0;j<257;j++){
    const k=r(),x=(r(0,1440)-t*(8+125*k)%1440+1440)%1440-121
    const y=354+k*k*246+(rough?9:3)*Math.sin(t*4+x*.033+k*67)
    const a=r(7,77),hot=Math.abs(x-shine)<(54+k*88)
    const color=hot?(night?'#9bfffd74':'#fffb9fcd'):j%3?'#ffecc72c':'#191d414a'
    b.oval(x,y,a*.5,(k+.3)*r(.9,3.1),color,.03*Math.sin(t*4+y*.06))
  }
}
function sky(b:Ink,t:number,night:boolean,shine:number,sunY:number,storm=false){
  b.rect(0,0,1200,395,storm?b.gradient(0,411,'#0f1a31','#434865','#8289a0'):
    night?b.gradient(0,351,'#161b3e','#463e74','#df7a7f'):
      b.gradient(0,374,'#92546a','#fb9958','#ffdc8c'))
  const r=randomGenerator(646)
  if(night)for(let i=0;i<99;i++)b.dot(r(0,1200),r(0,310),r(.3,1.63),'#ffffe5')
  if(!storm){
    b.glow(shine,sunY,222,night?'#b4cbff77':'#ffdf59')
    b.dot(shine,sunY,night?39:87,night?'#ddffff':'#fff2ae')
    clouds(b,t,257)
  }
  hills(b,t*6,257,night?'#444263':'#b4655e',37)
  hills(b,t*13+150,306,night?'#233553':'#733e4b',29)
}
function bridge(b:Ink,t:number,x:number){
  // Pilings pass the camera as the small vessel goes under the span.
  for(let j=-1;j<3;j++){
    const at=x+654*j
    b.rect(at-51,158,102,254,'#141f38')
    b.rect(at-44,183,12,216,'#995953')
    b.rect(at-90,399,183,22,'#131e30')
    b.rect(at-85,146,170,51,'#253049')
    b.line('#101c2d',27,at,248,at+72,193,at+158,155)
    b.line('#101c2d',27,at-158,155,at-72,193,at,248)
    for(let k=0;k<3;k++){
      const u=at+k*218
      b.line('#1c223b',6,u,105,u,21,u+53,18)
      b.rect(u+30,14,36,8,'#ffe291')
      b.glow(u+43,24,56,'#ffe79294')
    }
  }
  b.rect(0,99,1200,56,'#1b1d32')
  b.rect(0,105,1200,10,'#8c4055')
  b.rect(0,149,1200,3,'#ef874a')
  for(let i=0;i<19;i++){
    const x=(i*73+t*283)%1387-100
    b.rect(x,84,33,8,i%3?'#ffd47a':'#f57238',3)
  }
}
function sail(b:Ink,x:number,y:number,size:number,t:number,flame:number,rough=false){
  const angle=Math.sin(t*3.72)*(rough?.18:.051)
  b.at(x,y+Math.sin(t*4)*(rough?18:4),size,angle,()=>{
    b.oval(0,13,126,7,'#0a194263')
    b.fade(.23,()=>{
      b.c.save();b.c.translate(0,20);b.c.scale(1,-.61)
      paperBoat(b,flame);b.c.restore()
    })
    paperBoat(b,flame)
    for(let i=0;i<8;i++){
      const k=(t*.932+i/8)%1
      b.oval(-64-k*159,14+Math.cos(i*33)*k*17,k*55+3,1.5,'#f3f5e293')
    }
  })
}
function rain(b:Ink,t:number){
  const r=randomGenerator(2)
  for(let i=0;i<307;i++){
    const speed=r(.5,1.8),x=((r(0,1450)-t*416*speed)%1450+1450)%1450-146,y=(r(0,650)+t*731*speed)%650-55
    b.line('#caf5ff69',speed,x,y,x-15*speed,y+27*speed)
    if(i%4===0)b.oval(x,400+r(0,181),3+(y+55)%14,1.4,'#cdfaf67e')
  }
}
function reeds(b:Ink,t:number){
  for(let i=0;i<24;i++){
    const x=((i*128-t*264)%3072+3072)%3072-179
    const y=532+Math.sin(i*39)*108
    b.line('#101c30',6,x,662,x+12,y+50,x+24,y)
    b.oval(x+34,y,8,51,'#131e32',.44)
    b.oval(x-10,y+45,11,75,'#152738',-.38)
  }
}
export function river(b:Ink,t:number){
  const night=t>=18,storm=t>=27&&t<37
  const sun=night?828-(t-18)*9:897-t*21
  sky(b,t,night,sun,night?123:166+7*t,storm)
  water(b,t,night,sun,storm)
  bank(b,t,night)
  if(t<8){
    b.at(984-t*16,325,1.34,0,()=>tower(b))
    sail(b,435+58*t,481,.93,t,.7)
    reeds(b,t+1)
  }else if(t<18){
    const k=t-8
    for(let i=0;i<7;i++){
      const x=1332-i*66-k*133,y=149+Math.abs(i-2)*33-7*k
      const dy=Math.cos(t*6-i)*14
      b.line('#4b3040',4,x-18,y+dy,x,y,x+18,y+dy)
    }
    sail(b,147+k*80,491,1.71,t,.86)
    if(k>5)reeds(b,k)
  }else if(t<27){
    bridge(b,t,1013-174*(t-18))
    sail(b,331+58*(t-18),496,1.074,t,1)
  }else if(storm){
    const k=t-27
    b.fade(.67*clamp(1-Math.abs(k-3.62)*6),()=>b.rect(0,0,1200,600,'#e3ffff'))
    sail(b,607+Math.sin(k*.78)*196,494,1.9,t,1-ease(k,2,5),true)
    rain(b,k)
  }else if(t<48){
    const k=t-37
    b.at(883-33*k,336,1.078,0,()=>tower(b))
    sail(b,403+24*k,476,1.12,t,ease(k,6,7.32))
    for(let j=0;j<34;j++){
      const p=ease(k,j*.133,6+j*.13)
      const x=mix(1200+j*11,546,p)+Math.sin(t*2+j*7)*(1-p*.74)*113
      const y=mix(183+Math.cos(j)*101,417,p)+Math.cos(t*3+j)*(1-p*.74)*101
      b.glow(x,y,27,'#ffd842ad');b.dot(x,y,3.46,'#fff38c')
    }
  }else{
    const k=t-48
    b.at(532-11*k,316,.93,0,()=>tower(b))
    for(let j=0;j<9;j++)sail(b,1297-j*61-78*k,368+j*12,.267+.043*j,t+j,.86)
    sail(b,145+k*69,520,1.13,t,1)
    for(let i=0;i<17;i++){
      const y=414-((t*21+i*58)%465),x=(i*53+t*16)%1200
      b.glow(x,y,28,'#ffb04294');b.oval(x,y,6,9,'#ffc64d')
    }
  }
}
