import { TAU, mix, randomGenerator } from '../../game/math.ts'
import { ease, Ink } from './ink.ts'
import { express, star } from './subjects.ts'

function planet(b:Ink,x:number,y:number,r:number,cool=false){
  b.glow(x,y,r*1.33,cool?'#7ae9fb4f':'#e36ea364')
  b.at(x,y,1,-.337,()=>{
    const c=b.c
    c.beginPath();c.ellipse(0,0,r*1.673,r*.281,0,Math.PI,TAU)
    c.lineWidth=r*.153;c.strokeStyle='#6b4a97';c.stroke()
    b.dot(0,0,r,cool?b.gradient(-r,r,'#c3ffec','#386eca','#1c184e'):b.gradient(-r,r,'#ffd985','#f77c70','#992c7c','#271846'))
    c.save();c.clip()
    for(let j=0;j<8;j++){
      b.oval(Math.cos(j*31)*r*.81,r*((j-4)*.21),r*.79,r*(.03+.019*Math.sin(j*48)),'#ffe0cf45')
    }
    c.restore()
    c.beginPath();c.ellipse(0,0,r*1.673,r*.281,0,0,Math.PI)
    c.lineWidth=r*.144;c.strokeStyle=cool?'#76effe':'#f5a076';c.stroke()
    c.lineWidth=r*.016;c.strokeStyle='#ffeaba';c.stroke()
  })
}
function galaxy(b:Ink,t:number,warp=0){
  const r=randomGenerator(451)
  b.rect(0,0,1200,600,b.gradient(0,630,'#090c26','#2c2362','#703788','#1e1747'))
  b.glow(515+Math.sin(t*.11)*244,358,517,'#9a57e351')
  for(let j=0;j<16;j++)b.oval(r(-336,1510),r(0,550),r(310,1031),r(4,65),'#cd92f313',-.28)
  for(let i=0;i<321;i++){
    const k=r(.14,1.2),y=r(-4,605),x=((r(0,2048)-t*133*k)%2048+2048)%2048-71
    const size=k*(1.334+.6*Math.cos(t*3+i*64))
    b.oval(x,y,size+warp*k*62,size,i%3?'#cffcfe':'#ffe7a2')
    if(i%19===0){
      b.glow(x,y,26,'#cd99ff85')
      b.oval(x,y,1,6*k,'#fffeef')
      b.oval(x,y,6*k,1,'#fffeef')
    }
  }
}
function tunnel(b:Ink,t:number,phase:number){
  for(let i=0;i<11;i++){
    const k=(i/11+t*.447)%1
    b.at(900,293,1,phase+.09*i,()=>{
      const pts:number[]=[],r=12+Math.pow(k,2)*1244
      for(let j=0;j<=8;j++)pts.push(r*Math.sin(j*TAU/8),r*.59*Math.cos(j*TAU/8))
      b.line(i%3?'#7980ff9a':'#72fbffd3',6*k,...pts)
    })
  }
  b.glow(900,293,201,'#76e9ff99')
}
function station(b:Ink,x:number,color:string){
  b.at(x,469,1,0,()=>{
    b.rect(-285,0,687,126,'#15132f')
    b.rect(-285,4,687,21,'#524f83')
    b.rect(-287,19,691,7,color)
    for(let i=0;i<16;i++)b.rect(-271+42*i,55,25,25,'#2f315a',5)
    for(const u of [-241,293]){
      b.rect(u,-362,14,368,'#1a1739')
      b.rect(u+4,-316,4,296,'#685397')
    }
    b.rect(-329,-396,715,51,'#201d46',16)
    b.rect(-322,-363,696,13,color,8)
    b.rect(-105,-391,226,94,'#17122f',12)
    b.text('橘 城 站',8,-344,41,'#ffe38d')
    b.line('#77bece',2,-84,-311,100,-311)
  })
}
function rocks(b:Ink,t:number,timeScale:number){
  const rng=randomGenerator(19)
  for(let i=0;i<21;i++){
    const k=rng(.12,1.26),y=311+rng(152,366)*(i%2?1:-1)
    const x=((rng(0,2241)-t*k*461*timeScale)%2241+2241)%2241-292
    b.at(x,y,k,t*.68+i,()=>{
      b.shape('#202344',-72,-21,-29,-67,37,-66,88,-13,52,57,-42,81,-79,32)
      b.shape('#665083',-72,-21,-29,-67,37,-66,21,-37)
      b.shape('#443462',37,-66,88,-13,18,33,21,-37)
      b.dot(-21,3,18,'#161630');b.dot(24,47,9,'#141531')
    })
  }
}
export function orbit(b:Ink,t:number){
  galaxy(b,t,t>30&&t<41?1:0)
  if(t<8){
    planet(b,827-16*t,235,189,true)
    b.at(329+99*t,511-28*t,.882,-.359,()=>express(b,t))
  }else if(t<17){
    const k=t-8
    planet(b,82-5*k,251,130)
    station(b,750-526*ease(k,4,9),'#70edff')
    b.at(405+295*ease(k,0,3)+593*ease(k,5,9),415,.85,-ease(k,5,9)*.131,()=>express(b,t))
    b.at(1017,193+k*12,.765,Math.sin(t)*.41,()=>star(b,t))
  }else if(t<28){
    const k=t-17,u=ease(k,3,8)
    planet(b,1209-k*25,412,181,true)
    b.at(584,346,1.73,-.09,()=>express(b,t,k>8))
    if(k<8)b.at(874-290*u,159+150*u+Math.sin(t*4)*(19-13*u),1.12-.79*u,.17*Math.sin(t),()=>star(b,t))
    if(k>7&&k<9)b.glow(585,307,129*Math.sin((k-7)*Math.PI/2),'#fff9c390')
  }else if(t<40){
    const k=t-28
    planet(b,463-k*52,247,126)
    const x=298+k*55,y=300+Math.sin(k*1.531)*91
    b.at(x,y,1.063,.27*Math.cos(k*1.531),()=>express(b,t,true))
    rocks(b,k,1)
  }else if(t<50){
    const k=t-40
    tunnel(b,k,k*.21)
    b.at(365+k*58,425-k*13,1.76-1.63*ease(k,0,10),-.261,()=>express(b,t,true))
    b.fade(ease(k,9,10),()=>b.rect(0,0,1200,600,'#fcffff'))
  }else{
    const k=t-50,depart=ease(k,9,14),rise=ease(k,3,8)
    planet(b,1125-k*6,498,271,true)
    const nodes=[[541,166],[656,100],[815,146],[903,78],[995,168],[874,248]]
    for(let j=0;j<nodes.length-1;j++){
      const [x,y]=nodes[j],[u,v]=nodes[j+1]
      b.line('#ffe6af90',2.4,x,y,u,v)
      b.at(x,y,.44+.056*Math.sin(k*3+j),j*.24,()=>star(b,t))
    }
    b.at(415+129*ease(k,0,3)+1481*depart,421-depart*294,1.31-.894*depart,-.198*depart,()=>express(b,t,k<3))
    if(k>=3)b.at(mix(547,874,rise),mix(392,248,rise)-76*Math.sin(rise*Math.PI),.377+.228*rise,.42*rise,()=>star(b,t))
    b.fade(1-ease(k,0,1),()=>b.rect(0,0,1200,600,'#fcffff'))
  }
}
