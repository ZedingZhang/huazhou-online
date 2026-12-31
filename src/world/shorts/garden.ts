import { mix, randomGenerator, TAU } from '../../game/math.ts'
import { ease, Ink } from './ink.ts'
import { bird, blossom, letter } from './subjects.ts'
import { hills } from './river.ts'

function fruit(b:Ink,x:number,y:number,r:number){
  b.dot(x,y,r,b.gradient(y-r,y+r,'#fff489','#ffad23','#df611e'))
  b.oval(x-6,y-r*.5,r*.41,r*.23,'#fffabc8a',-.55)
  b.oval(x+r*.47,y-r*.93,r*.72,r*.255,'#286345',-.53)
  for(let i=0;i<8;i++)b.dot(x+r*.8*Math.sin(i*2.66),y+r*.57*Math.cos(i),r*.052,'#8d3e1e52')
}
function tree(b:Ink,x:number,y:number,k:number,bloom=0,ripe=0){
  const rng=randomGenerator(482)
  b.at(x,y,k,0,()=>{
    b.shape('#734527',-21,8,-3,-92,-72,-163,-60,-161,0,-120,4,-235,16,-188,18,-117,76,-154,81,-148,15,-87,23,8)
    for(let j=0;j<12;j++){
      const u=Math.cos(j*2.4)*94,v=-196+Math.sin(j*2.4)*49
      b.oval(u,v,57,62,j%2?'#11624c':'#1d7451')
    }
    for(let i=0;i<61;i++){
      const a=rng(0,TAU),r=Math.sqrt(rng()),x=136*r*Math.cos(a),y=-205+94*r*Math.sin(a)
      b.oval(x,y,28,13,['#397a3f','#449951','#76ad44','#235e3b'][i%4],rng(-2,2))
    }
    for(let j=0;j<26;j++){
      const a=rng(0,TAU),r=Math.sqrt(rng()),x=132*r*Math.cos(a),y=-188+97*r*Math.sin(a)
      const f=ease(bloom,j/42,.38+j/42)
      if(f>.05&&ripe<.95)b.at(x,y,.65*f*(1-ripe),a,()=>blossom(b))
      if(ripe>0)fruit(b,x,y,18*ripe)
    }
  })
}
function landscape(b:Ink,t:number,evening=false){
  b.rect(0,0,1200,600,evening?b.gradient(0,489,'#f99764','#ffd45c','#fff0a7'):
    b.gradient(0,441,'#70ccdb','#b1e7d2','#fff7ba'))
  b.dot(evening?920:344,evening?276:189,113,'#fffed5')
  for(let j=0;j<6;j++){
    const x=(j*300+t*21)%1800-322,y=113+Math.cos(j*10)*64
    b.oval(x,y,125,16,'#fffad4')
    b.oval(x-28,y-7,61,29,'#fffad4')
    b.oval(x+41,y-2,44,26,'#fffad4')
  }
  hills(b,t*7,317,evening?'#e9a458':'#6ab7a3',49)
  hills(b,t*21+9,401,evening?'#a49243':'#4b9a75',52)
  hills(b,t*37+53,475,evening?'#867930':'#267961',36)
  hills(b,t*93,546,'#a5bb43',18)
  for(let j=0;j<20;j++)b.oval((j*128+2600-t*78%2560)%2560-167,578+23*Math.cos(j),61,5,'#f8cd5f')
}
function petals(b:Ink,t:number,n:number){
  const r=randomGenerator(81)
  for(let j=0;j<n;j++){
    const s=r(.35,1.2),x=(r(0,1490)+1490-t*267*s%1490)%1490-142,y=(r(0,762)+t*68*s)%762-110
    b.oval(x,y,17*s,3+3*Math.sin(t*4+j),'#fffadecc',t*2+j)
  }
}
function mailbox(b:Ink,open:number){
  b.rect(-12,-106,24,154,'#77361b')
  b.rect(-67,-150,138,115,'#a6281b',31)
  b.rect(-70,-84,141,46,'#a6281b')
  b.rect(-67,-150,84,111,'#ea4821',29)
  b.rect(-67,-91,84,52,'#e94b26')
  b.rect(-54,-113,57,10,'#4f251b',4)
  b.rect(-47,-111,46,2,'#7a4a24')
  b.at(-25,-76,.62,-.1,()=>letter(b))
  b.at(43,-86,1,-open*1.42,()=>{
    b.rect(-4,-93,8,96,'#ffe6a2')
    b.rect(-4,-94,40,26,'#ffbb2f')
  })
}
export function garden(b:Ink,t:number){
  landscape(b,t,t>=43)
  if(t<7){
    tree(b,94,589,1.72,1,.15)
    tree(b,1198,591,1.26,1)
    const x=727+t*31
    b.at(x,274+Math.sin(t*3)*31,1.27,-.18,()=>bird(b,t))
  }else if(t<15){
    const k=t-7,fly=ease(k,1,8)
    tree(b,135-k*13,609,1.87,1)
    b.at(422-29*k,501,1.793,0,()=>mailbox(b,ease(k,2,4)))
    b.at(357+848*fly,239-134*fly+Math.sin(k*4)*12,1.16,-.11,()=>bird(b,t,true,.2+.8*fly))
  }else if(t<24){
    const k=t-15
    for(let j=0;j<6;j++)tree(b,(j*374+2276-k*183)%2244-380,580+Math.sin(j)*36,.586,.4)
    b.at(161+k*87,195+46*Math.sin(t*1.6),.746+.24*Math.cos(k*.8),-.15*Math.cos(t*1.6),()=>bird(b,t))
    for(let i=0;i<3;i++)tree(b,1679-k*491+i*1732,1103,2.16,1)
  }else if(t<34){
    const k=t-24,u=ease(k,1,5),v=ease(k,5,8)
    b.rect(0,0,1200,600,b.gradient(0,560,'#237579bb','#7aac62a0','#fff9ce53'))
    // The gust takes the letter. The courier dives after it.
    const x=mix(569,394,u)+211*v,y=mix(137,473,u)+Math.cos(t*3)*22
    for(let i=0;i<53;i++){
      const sy=(t*97+i*117)%586
      b.rect(((i*173-t*464)%1460+1460)%1460-132,sy,84+Math.sin(i*3)*69,3,'#eefbdda6',2)
    }
    if(k>=1&&k<8)b.at(x,y,1.168,t*2.65,()=>letter(b))
    const dive=ease(k,3.5,7.86),climb=ease(k,8,10)
    b.at(444+93*Math.sin(k)-87*dive+climb*595,125+Math.sin(k*3)*22+dive*333-climb*441,
      1.075,.924*Math.sin(dive*Math.PI)-.55*climb,()=>bird(b,t,k<1||k>=8))
    petals(b,k,86)
  }else if(t<43){
    const k=t-34
    tree(b,998,594,1.422,ease(k,4.23,8.91))
    b.at(768,527,1.511,0,()=>mailbox(b,1-ease(k,4,5)))
    const at=ease(k,0,4.36),rise=ease(k,5,8.833)
    const x=97+515*at-54*rise,y=205+158*at-176*rise
    b.at(x,y+Math.sin(t*5)*7,1.145,.12-.29*rise,()=>bird(b,t,k<4.22))
    if(k>=4.22&&k<5.5)b.at(727,364,.984*(1-ease(k,4.45,5.5)),0,()=>letter(b))
    b.glow(772,399,96,'#fff0a846')
  }else{
    const k=t-43,ripen=ease(k,1,6)
    for(let j=0;j<7;j++)tree(b,j*263-k*24,494+Math.sin(j*21)*36,.72,1,ripen)
    tree(b,259-k*33,613,1.48,1,ripen)
    tree(b,1243-k*19,676,1.527,1,ripen)
    b.at(321+k*64,229+Math.sin(k*2)*27,1.193-k*.085,-.15,()=>bird(b,t,false))
  }
  petals(b,t,t>40?54:23)
}
