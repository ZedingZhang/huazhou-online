import { TAU } from '../../game/math.ts'
import { Ink } from './ink.ts'

export function paperBoat(b:Ink,light:number){
  b.shape('#d3835d',-128,-48,0,-26,132,-49,78,11,-80,11)
  b.shape('#fef1c3',-59,-13,-5,-111,64,-11)
  b.shape('#ecbb86',-5,-111,64,-11,9,-18)
  b.shape('#faedcc',-128,-48,48,-5,-48,12,-83,8)
  b.shape('#fff8d8',-83,8,132,-49,78,12)
  b.shape('#efc997',-12,12,132,-49,78,12)
  b.line('#ba7952',2,-96,-28,-47,-16)
  b.line('#db9861',2,33,-5,94,-28)
  b.shape('#c94433',-10,-65,-3,-73,6,-66,0,-56)
  b.fade(light,()=>{
    b.glow(1,-43,170,'#ff9357b0')
    b.glow(0,-47,55,'#fff88cee')
    b.oval(-2,-50,5,10,'#fffedd',.19)
  })
}
export function letter(b:Ink){
  b.rect(-28,-15,56,34,'#ffedbe',3)
  b.line('#cf6947',2,-26,16,0,-5,26,16)
  b.shape('#fffbd9',-28,-15,28,-15,0,6)
  b.dot(0,5,6,'#d7412d')
}
export function blossom(b:Ink,color='#fff8df'){
  for(let i=0;i<5;i++){
    const a=TAU*i/5
    b.oval(11*Math.cos(a),11*Math.sin(a),13,7,color,a)
  }
  b.dot(0,0,7,'#ed9525')
  for(let j=0;j<7;j++)b.dot(5*Math.sin(j*.91),5*Math.cos(j*.91),1.66,'#ffe583')
}
export function bird(b:Ink,t:number,mail=true,flap=1){
  const turn=Math.sin(t*13)*.87*flap
  b.at(-8,-13,.89,turn-.6,()=>b.oval(-43,-12,71,22,'#194e65',.17))
  b.shape('#135269',-20,-21,-122,-11,-68,4,-110,23,-28,20)
  b.oval(-2,2,69,41,'#006789',-.18)
  b.oval(15,16,51,28,'#ff9a36',-.19)
  b.dot(42,-17,36,'#08739a')
  b.oval(29,-38,33,8,'#25b3b2',-.2)
  b.oval(25,-29,16,6,'#5dc2bf',-.1)
  b.oval(56,-5,26,21,'#fff5d6',-.12)
  b.shape('#292632',69,-18,120,-7,66,-1)
  b.shape('#ef772c',69,-9,120,-7,66,-1)
  b.oval(55,-22,16,11,'#123645',-.1)
  b.dot(57,-24,7,'#061821')
  b.dot(58,-27,3,'#fff')
  b.at(-14,-9,1,turn+.43,()=>{
    for(let j=0;j<4;j++){
      b.oval(-56+j*6,-21+j*11,70-j*6,12,['#0c3e60','#006f8c','#098fa3','#33c3c5'][j],.25-j*.04)
    }
    b.oval(-12,-3,46,23,'#149bb1',.02)
    for(let j=0;j<4;j++)b.oval(-33+j*12,-10,5,2,'#83e3d0',.62)
  })
  if(mail)b.at(99,5,.92,-.29+.14*turn,()=>letter(b))
}
export function star(b:Ink,t:number){
  const xy:number[]=[]
  b.glow(0,0,123,'#ffa637ab')
  for(let i=0;i<10;i++){
    const a=i*Math.PI/5,r=i%2?24:51
    xy.push(Math.sin(a)*r,-Math.cos(a)*r)
  }
  b.shape(b.gradient(-45,40,'#fffdd3','#ffd448','#ff8b2f'),...xy)
  for(const s of [-1,1]){
    b.oval(9*s,-3,2.7,Math.cos(t*3)>.98?1:5,'#491b40')
    b.oval(16*s,6,5.2,2.6,'#fa7255')
  }
  b.line('#671e47',2.6,-4,4,0,7,4,4)
}
export function express(b:Ink,t:number,passenger=false){
  for(let j=2;j>=0;j--){
    b.at(-j*185,Math.sin(t*3-j*.72)*4,1,0,()=>{
      b.rect(-95,-51,181,91,'#2b2054',22)
      b.rect(-92,-55,179,81,'#a993df',21)
      b.rect(-92,-55,179,54,'#f4e6ff',24)
      if(!j){
        b.oval(73,-12,63,38,'#ece4ff',.32)
        b.oval(86,-25,39,17,'#343e84',.37)
        b.oval(89,-29,25,6,'#68deff',.37)
        b.oval(123,4,10,6,'#fffbc8')
        b.glow(124,4,26,'#ffee93')
      }
      b.rect(-90,5,j?173:197,7,'#fa6854',3)
      b.rect(-83,-39,138,36,'#211e56',8)
      for(let i=0;i<4;i++){
        b.rect(-79+i*34,-34,26,26,i===2?'#ffb447':'#60d8ee',5)
        b.rect(-79+i*34,-34,26,9,i===2?'#ffe285':'#cefaff',5)
      }
      if(!j&&passenger)b.at(1,-22,.29,.09,()=>star(b,t))
      for(const x of [-58,42]){
        b.rect(x-25,31,49,12,'#624ab4',6)
        b.rect(x-19,40,37,5,'#b7ffff',3)
        b.glow(x,43,33,'#70eeffb3')
      }
      b.line('#fff7ce',2,-72,-48,50,-48)
    })
  }
  b.shape('#d67bff62',-455,-23,-752,0,-453,29)
  b.oval(-469,3,26,15,'#fcbdff')
  b.glow(-468,4,72,'#e568fa')
}
