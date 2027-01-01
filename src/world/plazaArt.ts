import * as T from 'three'
import { events } from '../game/plazas.ts'
import { sections } from '../game/shopping.ts'
import type { TownBuilder } from './builder.ts'
import { canvasTexture } from './geometry.ts'
import { afterDark, townLight } from './lighting.ts'
import { Ink } from './shorts/ink.ts'

// Separate strips for the two runs of perimeter lighting and the flat LED panel.
const tiles={
  clouds:[0,0,1024,154],bridge:[0,154,1024,180],river:[0,334,1024,338],
  wenguang:[1024,0,512,126],longxing:[1536,0,512,126],
  cinema:[1024,126,588,108],ruby:[1612,126,436,108],
  restaurant:[1024,234,512,116],estate:[1536,234,512,116],
  mart:[1024,350,640,160],kfc:[1664,350,384,160],
  ticket:[1024,510,512,104],cash:[1536,510,512,104],
  welcome:[0,672,585,124],orange:[592,672,156,156],pylon:[752,672,268,204],
  evening:[0,832,720,192],film:[740,880,284,144],
}
export type Artwork=keyof typeof tiles | number
function tile(id:Artwork){
  // Two sets of six labels, on the awnings and above the grocery aisles.
  return typeof id==='string'?tiles[id]:[1024+id%3*340,614+Math.floor(id/3)*102,340,102]
}
export function print(w:TownBuilder,id:Artwork,x:number,y:number,z:number,width:number,height:number,angle=0,tint=0xffffff){
  const [l,t,b,h]=tile(id)
  w.layer('plazaPrint').plane(x,y,z,width,height,tint,angle,0,[(l+3)/2048,1-(t+h-3)/1024,(b-6)/2048,(h-6)/1024])
}
function ornaments(b:Ink,sky:boolean){
  const c=b.c,blue='#64dfff',pink='#ff73c0',yellow='#ffc152'
  b.rect(0,0,1024,180,b.gradient(0,175,'#111b30','#222943','#091a37'))
  c.lineJoin=c.lineCap='round'
  const neon=(color:string,width:number,...points:number[])=>{
    c.shadowColor=color;c.shadowBlur=9
    b.line(color,width,...points)
    c.shadowBlur=0;b.line('#ffffffb9',width*.38,...points)
  }
  if(sky){
    for(const [x,y,s] of [[80,104,1],[324,65,.73],[622,111,.64],[880,72,1.15]]){
      b.at(x,y,s,0,()=>{
        const path=new Path2D('M-76 6h197c42 0 40-35 14-35-13 0-18 8-13 14 8 7 13-3 7-6M-37 -7c-17-17 14-41 35-23 13-37 56-40 69-13 32-11 47 10 35 22-14 12-32 2-21-6M-8 20h85m-50 13h27')
        c.shadowBlur=14;c.shadowColor='#345dff';c.lineWidth=7;c.strokeStyle='#3d72ff';c.stroke(path)
        c.lineWidth=2.6;c.strokeStyle='#dcffff';c.stroke(path)
      })
    }
    for(const [x,y,s] of [[236,87,.6],[478,98,1.2],[774,71,.77]]){
      b.at(x,y,s,-.16,()=>{
        neon(yellow,6,-68,-41,-25,-28,0,-1,17,-32,66,-51,43,-13,14,5,37,9,4,16,-35,40,-22,12,-46,-8,-68,-41)
        neon('#fff38a',3,-46,-22,-9,1,5,10,30,-18,47,-30)
      })
    }
    return
  }
  // Low arches, cable stays, eaves of Wenguang Tower and two riverside gates.
  for(let i=0;i<3;i++){
    const xy:number[]=[]
    for(let x=0;x<=1024;x+=4)xy.push(x,147+i*10+5*Math.sin((x+i*23)*.059))
    neon(i===1?'#3c55fa':blue,3.6,...xy)
  }
  for(let i=0;i<11;i++){
    const x=6+92*i,xy:number[]=[]
    for(let k=0;k<=16;k++)xy.push(x+5.75*k,135-22*Math.sin(k*Math.PI/16))
    neon(i%2?pink:yellow,4,...xy)
  }
  neon(yellow,6,0,103,1024,103)
  for(const x of [151,835]){
    neon(pink,5,x-50,99,x-50,60,x+50,60,x+50,99)
    for(let i=0;i<2;i++){
      const y=60-25*i
      neon(pink,5,x-65,y-8,x-46,y-1,x-29,y-15,x+29,y-15,x+46,y-1,x+65,y-8)
    }
    for(let j=-2;j<=2;j++)neon('#f58e94',4,x+j*19,65,x+j*19,99)
  }
  for(const x of [330,506]){
    neon(blue,6,x-13,104,x-2,21,x+2,21,x+13,104)
    for(const s of [-1,1])for(let k=1;k<=6;k++)neon(k%2?pink:blue,2.6,x+s*6,75-7*k,x+s*16*k,101)
  }
  for(let k=0;k<7;k++){
    const x=677,y=96-12*k,r=39-3*k
    neon(blue,4,x-r,y-5,x-r+7,y,x,y-5,x+r-7,y,x+r,y-5)
    neon(yellow,3,x-r+12,y-4,x-r+12,y-11,x+r-12,y-11,x+r-12,y-4)
  }
}

function paint(c:CanvasRenderingContext2D){
  const b=new Ink(c)
  function part(id:Artwork,f:(w:number,h:number)=>void){
    const [x,y,w,h]=tile(id)
    b.at(x,y,1,0,()=>{c.beginPath();c.rect(0,0,w,h);c.clip();f(w,h)})
  }
  part('bridge',()=>ornaments(b,false))
  part('clouds',()=>ornaments(b,true))
  part('orange',(w,h)=>{
    b.rect(0,0,w,h,'#172239')
    b.glow(76,91,79,'#ff9900')
    b.dot(75,92,51,'#ffdb17');b.dot(75,92,45,'#a14b13');b.dot(75,92,40,'#391f17')
    b.line('#6fff78',6,75,41,95,23,134,16,118,33,75,41,58,23,37,21,47,33,75,41)
    b.line('#ffdb17',4,47,84,51,75,59,68)
  })
  // Original river poster for the narrow LED screen, with a dusk sky and
  // an orange blossom spray. No frames from the reference videos are used.
  function river(w:number,h:number){
    c.scale(w/1024,h/338)
    b.rect(0,0,1024,338,b.gradient(0,338,'#062742','#164b66','#ec9554','#124f59','#0a3449'))
    b.dot(724,144,111,b.gradient(33,250,'#ffec99','#f89545'))
    for(let j=0;j<3;j++){
      const pts:number[]=[]
      for(let i=0;i<=104;i++)pts.push(i*10,180+21*j+Math.sin(i*.071+j)*27+Math.sin(i*.17-j)*14+Math.sin(i*.4)*6)
      b.shape(['#a65039','#284f5c','#0a3449'][j],0,254,...pts,1040,254)
    }
    for(let j=0;j<7;j++){
      const x=740,y=216-19*j,w=46-3.4*j
      b.rect(x-w+13,y-17,2*w-26,21,'#152835')
      b.shape('#122530',x-w,y-22,x-w+12,y-20,x,y-32,x+w-12,y-20,x+w,y-22,x+w-11,y-15,x-w+11,y-15)
      for(let i=-1;i<=1;i++)b.rect(x+12*i-2,y-10,4,7,'#ffb650')
    }
    b.line('#162137',4,740,76,740,53)
    for(let i=0;i<44;i++){
      const x=(i*161.7)%980,y=257+(i*57)%78
      b.rect(x,y,17+i*7%38,2,x>590&&x<856?'#ffb963':'#4b8999')
    }
    for(let i=0;i<4;i++){
      const x=558+37*i,y=84-29*Math.sin(i)
      b.line('#ffedae',3,x-13,y-3,x-6,y-4,x,y+2,x+6,y-4,x+16,y-7)
    }
    b.text('文 光 天 地',299,134,86,'#ffebc8',462)
    b.text('化   州     ·     鉴   江   之   畔',294,212,28,'#ffe1ab',406)
    for(const [x,y,s] of [[951,101,1],[880,83,.42],[969,257,.62],[53,264,.37]]){
      b.at(x,y,s,0,()=>{
        b.oval(-20,-73,57,15,'#408066',.59);b.oval(42,-67,49,14,'#609558',-.49)
        b.dot(0,16,78,b.gradient(-62,97,'#ffb93e','#eb5b21'))
        for(let k=0;k<5;k++)b.oval(-39+23*Math.sin(k*1.257),-47+23*Math.cos(k*1.257),13,24,'#fff9de',-k*1.257)
        b.dot(-39,-47,10,'#ffbe30')
      })
    }
  }
  part('river',river)
  part('evening',(w,h)=>{
    b.rect(0,0,w,h,b.gradient(0,h,'#c61c11','#ee3017','#a10f1d'))
    b.glow(102,68,183,'#ff9027')
    c.lineCap='round'
    for(let k=0;k<5;k++){
      const path:number[]=[]
      for(let x=0;x<=w;x+=4)path.push(x,142+9*k+23*Math.sin(x*.013+.16*k))
      b.line(k===0?'#ffe58a':'#ff9d46',2.6,...path)
    }
    c.scale(2.5,1)
    for(let j=0;j<5;j++){
      const a=j*Math.PI*.4
      b.oval(144+23*Math.sin(a),53+23*Math.cos(a),14,19,'#ffe7ae',-a)
    }
    b.dot(144,53,10,'#fb9834')
    b.text('橘 城 夜 色',144,121,39,'#fff7ce',245)
  })
  function label(id:Artwork,title:string,color:string,size:number,bg?:string){
    part(id,(w,h)=>{
      if(bg)b.rect(0,0,w,h,bg)
      c.shadowBlur=4;c.shadowOffsetY=3;c.shadowColor='#121824ae'
      b.text(title,w/2,h*.515,size,color,w-26,undefined,900)
    })
  }
  label('wenguang','文 光 天 地','#fffefa',111)
  label('longxing','龙 兴 广 场','#f32016',111)
  label('cinema','文 光 LED 影 城','#fffef5',88)
  label('restaurant','海龙阁酒家','#ff2622',101)
  label('ruby','红 宝 石','#f42539',96)
  label('estate','嘉 燕 悦 江 府','#542b1b',91)
  label('ticket','购 票  ·  取 票','#ffdda2',70,'#282735')
  label('cash','收 银 台   ›   出 口','#fcffe3',63,'#1a8460')
  label('welcome','惠 顺 多 超 市','#ffdf34',98,'#17653f')
  label('film','选 座 购 票','#2d2531',46,'#ffb949')
  part('mart',(w,h)=>{
    c.shadowColor='#4d2818';c.shadowBlur=7;c.shadowOffsetY=3
    b.text('惠顺多超市',w/2,56,100,'#ffde2e',w-12,undefined,900)
    b.text('H U I S H U N D U O    S U P E R M A R K E T',w/2,h-28,29,'#4be657',w-60)
  })
  for(const id of ['kfc','pylon'] as const)part(id,(w,h)=>{
    b.rect(0,0,w,h,'#c71b2b')
    for(const s of [-1,1])b.rect(w*.5+s*w*.432-8,0,16,h,'#fffdef')
    b.text('KFC',w/2,h*.36,h*.56,'#ffffff',w*.71,'Georgia,serif',900)
    b.text('肯 德 基',w/2,h*.796,h*.241,'#ffffff',w*.64)
  })
  events.forEach((name,i)=>label(i,name,'#ffefd0',72,['#a12b1c','#833021','#1f6959','#ba3523','#a0271c','#297960'][i]))
  sections.forEach((name,i)=>label(i+6,'0'+(i+1)+'  '+name,'#fffce6',54,['#358556','#116988','#c77020','#a33f28','#19745d','#206793'][i]))
}

export const plazaTime={value:0}
export function squareMaterials(aluminium:T.MeshLambertMaterial){
  const plazaPrint=new T.MeshBasicMaterial({map:canvasTexture(2048,1024,paint,true),alphaTest:.32,vertexColors:true,toneMapped:false})
  plazaPrint.onBeforeCompile=s=>{
    s.uniforms.dusk=afterDark
    s.fragmentShader='uniform float dusk;\n'+s.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      bool mural = vMapUv.x<.5 && vMapUv.y>.674;
      bool fruit = vMapUv.x>.289 && vMapUv.x<.366 && vMapUv.y<.344 && vMapUv.y>.191;
      if(mural||fruit)diffuseColor.rgb*=mix(.235,1.6,dusk);
      if(vMapUv.x<.352 && vMapUv.y<.187)
        diffuseColor.rgb=mix(vec3(.008,.012,.018),diffuseColor.rgb,smoothstep(.18,.83,dusk));
    `)
  }
  // Run the same perforation texture around the corner through the day.
  // At dusk the lower panels pick up a red travelling wash with a gold rim.
  const ribbon=new T.MeshLambertMaterial({map:aluminium.map,vertexColors:true,side:T.DoubleSide})
  ribbon.onBeforeCompile=s=>{
    s.uniforms.plazaTime=plazaTime
    s.fragmentShader='uniform float plazaTime;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      float wave = .5+.5*sin(vMapUv.x*.92 - plazaTime*.62 + vMapUv.y*1.06);
      vec3 reds=mix(vec3(.841,.011,.011),vec3(1.114,.038,.017),wave);
      float grain = .75 + .6 * diffuseColor.r;
      outgoingLight=mix(outgoingLight,grain*reds,smoothstep(.13,.84,dark));
      #include <opaque_fragment>
    `)
  }
  return {plazaPrint,ribbon:townLight(ribbon)}
}
