import * as T from 'three'
import { randomGenerator, TAU } from '../game/math.ts'
import { canvasTexture } from './geometry.ts'
import { paintMenu, printHeight } from './menuPrint.ts'
import { Ink } from './shorts/ink.ts'
import { poster } from './shorts/posters.ts'

type UV=[number,number,number,number]
const regions={
  gold:[0,0,1024,256],side:[1024,0,512,256],
  river:[0,256,384,512],bird:[384,256,384,512],train:[768,256,384,512],ticket:[1152,256,384,512],
  stone:[0,768,1536,256],
  popcorn:[0,1024,384,192],soda:[384,1024,384,192],iceCream:[768,1024,384,192],combo:[1152,1024,384,192],
}
export type Print=keyof typeof regions
export function foyerUV(name:Print):UV{
  const [x,y,w,h]=regions[name]
  return [(x+3)/1536,1-(y+h-3)/printHeight,(w-6)/1536,(h-6)/printHeight]
}
function paint(c:CanvasRenderingContext2D){
  const b=new Ink(c),rng=randomGenerator(154)
  b.rect(0,0,1536,1024,'#221911')
  for(let i=0;i<1536;i+=14){
    b.rect(i,0,9,256,b.gradient(0,256,'#72573c','#362115','#563823'))
    b.rect(i+12,0,2,256,'#bb8546')
  }
  c.shadowColor='#ffab22';c.shadowBlur=16
  b.text('万 达 影 城',598,101,123,'#ffdc66',682)
  b.text('W A N D A   C I N E M A S',597,202,38,'#ffde85')
  b.dot(155,130,84,'#ffd356')
  c.shadowBlur=0
  b.dot(155,130,71,'#412b18')
  for(let j=0;j<6;j++)b.dot(155+42*Math.cos(j*TAU/6),130+42*Math.sin(j*TAU/6),17,'#ffe48c')
  b.dot(155,130,12,'#ffe28b')
  b.text('自 助 取 票',1280,92,79,'#ffda61')
  b.text('SELF   SERVICE',1280,180,34,'#ffeab4')
  for(let i=0;i<3;i++)b.at(i*384,256,1,0,()=>poster(b,i))
  b.at(1152,256,1,0,()=>{
    b.rect(0,0,384,512,'#222230')
    b.rect(0,0,384,102,'#f6ae35')
    b.text('购 票  ·  取 票',192,53,35,'#372726')
    for(let j=0;j<3;j++)b.at(12+124*j,135,.29,0,()=>poster(b,j))
    b.rect(37,347,310,79,'#fcd76c',32)
    b.text('点 击 选 座',192,388,30,'#262035')
    b.text('WANDA   CINEMAS',192,472,19,'#ffeecc')
  })
  b.rect(0,768,1536,256,b.gradient(768,1024,'#47362d','#2a2826','#382a24'))
  for(let i=0;i<86;i++){
    let x=rng(-550,1610),y=rng(697,1096),dx=rng(9,40),dy=rng(-23,19)
    for(let j=0;j<21;j++){
      const u=x+dx+rng(-7,5),v=y+dy+rng(-9,13)
      b.line(i%6?'#d3af8035':'#e9cb9477',rng(.4,3.4),x,y,u,v)
      x=u;y=v
    }
  }
  for(let j=0;j<4;j++)b.at(j*384,1024,1,0,()=>{
    const colors=['#91212b','#064f7d','#7c2855','#aa471f']
    b.rect(0,0,384,192,b.gradient(0,202,colors[j],['#f68621','#32b7c2','#e8898f','#f2a423'][j]))
    b.text(['焦糖爆米花','冰爽果饮','双球雪糕','观影套餐'][j],107,83,34,'#fff9e3',166)
    b.text(['POPCORN','FRUIT  SODA','ICE  CREAM','6 金币'][j],107,125,22,'#ffe688')
    if(j===2){
      b.shape('#ec8f35',247,94,317,94,288,177)
      b.dot(282,86,44,'#ffabb5')
      b.dot(284,53,37,'#fff2bb')
      b.dot(295,22,13,'#dc2e22')
    }
    if(j===3||j===1)for(let i=0;i<2;i++){
      const x=266+(j===3?59:37)*(i-.5)*1.8
      b.line('#fff',7,x,99,x+13,29,x+35,13)
      b.shape(i?'#ed7924':'#7f2223',x-36,50,x+36,50,x+27,166,x-25,166)
      b.rect(x-40,52,80,11,'#fff1df',5)
      b.dot(x,95,18,'#fff3b8')
    }
    if(j===0||j===3)b.at(j?245:278,82,j?.861:1,0,()=>{
      b.shape('#ffefcb',-68,-1,68,-1,53,90,-53,90)
      for(let i=-2;i<=2;i++)b.line('#ce2221',13,i*27,2,i*21,89)
      for(let i=0;i<96;i++)b.dot(rng(-63,63),rng(-43,4),rng(5,14),['#ffb236','#ffdf72','#fff39c'][i%3])
      b.dot(0,52,27,'#ffda77')
    })
  })
  paintMenu(b)
}
export const foyerPrint=()=>new T.MeshBasicMaterial({map:canvasTexture(1536,printHeight,paint,true),vertexColors:true,toneMapped:false})
