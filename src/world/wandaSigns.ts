import * as T from 'three'
import { canvasTexture } from './geometry.ts'
import { randomGenerator } from '../game/math.ts'
import { foyerPrint } from './foyerPrint.ts'
import { mallArt } from './mallArt.ts'
import { mallSigns } from './mallSigns.ts'
import { townLight } from './lighting.ts'

// Locally typeset lettering, wayfinding and seasonal artwork. One atlas for
// both entrances, the outdoor street, the atrium and the residential plinth.
const regions={
  roof:[0,0,1170,230],one:[1180,0,225,225],two:[1410,0,225,225],estate:[1640,55,405,79],welcome:[1640,139,405,89],
  garage:[1642,1,401,49],pylon:[0,242,124,776],food:[138,242,132,776],
  chicken:[286,248,536,84],tea:[286,344,536,84],coffee:[286,440,536,84],
  street:[286,536,536,88],left:[286,636,536,84],right:[286,732,536,84],
  stop:[286,828,536,92],bank:[286,932,536,84],
  screen:[834,240,708,398],flowers:[1552,240,492,398],
  fruit:[834,650,292,368],movie:[1139,650,292,368],mall:[1444,650,292,368],treat:[1748,650,292,368],
}
export type Print=keyof typeof regions
export function printUV(id:Print):[number,number,number,number]{
  const [x,y,w,h]=regions[id]
  return [(x+2)/2048,1-(y+h-2)/2048,(w-4)/2048,(h-4)/2048]
}
type C=CanvasRenderingContext2D
export function tenantUV(index:number,window=false):[number,number,number,number]{
  const h=window?320:96,y=(window?1408:1024)+Math.floor(index/4)*h
  return [(index%4*512+3)/2048,1-(y+h-3)/2048,506/2048,(h-6)/2048]
}
function draw(c:C){
  shopDisplay(c)
  function tile(id:Print,ink:(w:number,h:number)=>void){
    const [x,y,w,h]=regions[id]
    c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip()
    c.textAlign='center';c.textBaseline='middle'
    ink(w,h);c.restore()
  }
  function text(str:string,x:number,y:number,size:number,color:string,width=2000,bold=800){
    c.fillStyle=color;c.font=`${bold} ${size}px "Microsoft YaHei",sans-serif`
    c.fillText(str,x,y,width)
  }
  function circle(x:number,y:number,r:number,tint:string){
    c.fillStyle=tint;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()
  }
  function bloom(x:number,y:number,s:number,color:string){
    c.save();c.translate(x,y);c.scale(s,s)
    for(let k=0;k<5;k++){
      c.rotate(Math.PI*2/5)
      c.fillStyle=color;c.beginPath();c.ellipse(0,-.58,.355,.57,.12,0,7);c.fill()
      c.fillStyle='#ffffff42';c.beginPath();c.ellipse(.09,-.73,.095,.28,.1,0,7);c.fill()
    }
    circle(0,0,.251,'#ffce5b');c.restore()
  }
  const red='#ee1328'
  tile('roof',()=>{
    c.save();c.transform(1,0,-.095,1,24,0)
    for(const y of [6,0]){
      const ink=y?'#6b071a':red
      c.strokeStyle=ink;c.lineWidth=17
      c.beginPath();c.ellipse(112,110+y,99,86,0,0,7);c.stroke()
      text('W',112,120+y,146,ink,165,1000)
      for(const [i,ch] of [...'万达广场'].entries()){
        c.save();c.translate(355+i*221,92+y);c.scale(1.3,1);c.lineWidth=6
        c.font='1000 168px "Microsoft YaHei",sans-serif'
        c.strokeText(ch,0,0);c.fillStyle=ink;c.fillText(ch,0,0);c.restore()
      }
      text('W A N D A    P L A Z A',684,197+y,53,ink,885,900)
    }
    c.restore()
  })
  for(const k of [1,2] as const)tile(k===1?'one':'two',(w,h)=>{
    circle(w/2,h/2,108,red);circle(w/2,h/2,96,'#fff6ea');circle(w/2,h/2,88,red)
    text(String(k),w/2,h/2+9,154,'#fffcef')
  })
  tile('estate',(w,h)=>{
    text('绿景',61,h*.55,57,'#fff4d9',117)
    text('ZOLL',w/2,h*.49,67,'#f65321',157,900)
    text('佐阾',w-61,h*.55,57,'#fff4d9',117)
  })
  tile('welcome',(w,h)=>{
    text('绿景国际花城',w/2,h*.5,60,'#a37c3e',w-20)
  })
  tile('food',w=>{
    for(const [i,ch] of [...'罗州新墟'].entries()){
      text(ch,w/2+4,113+i*178,125,'#093b36')
      text(ch,w/2,107+i*178,125,'#179567')
    }
  })
  tile('pylon',(w,h)=>{
    c.fillStyle='#fffbee';c.fillRect(0,0,w,h)
    c.fillStyle=red;c.beginPath();c.moveTo(0,0);c.lineTo(w,0);c.quadraticCurveTo(-20,130,10,380)
    c.bezierCurveTo(19,503,168,639,105,774);c.lineTo(0,h);c.fill()
    text('W',70,116,72,red,69)
    for(const [i,ch] of [...'万达广场'].entries())text(ch,71,196+i*69,67,'#b20825',72)
  })
  const blades:[Print,string,string,string][]=[
    ['garage','P   地下停车场入口   ↓','#12557e','#ffffff'],
    ['chicken','KFC    肯德基','#b21025','#fff1de'],['tea','HEYTEA    喜 茶','#303637','#fff'],
    ['coffee','luckin coffee  瑞幸咖啡','#253044','#f3f4ff'],['street','好心化州文化美食街','transparent','#eb2023'],
    ['left','↑　2 号门　　金沙路','#283135','#ffe6ad'],['right','↑　1 号门　　湖景路','#283135','#ffe6ad'],
    ['stop','绿景万达广场　　404 路','#195947','#fffef1'],['bank','中国银行   BANK OF CHINA','#e6e2dc','#292929'],
  ]
  for(const [id,copy,bg,fill] of blades)tile(id,(w,h)=>{
    c.fillStyle=bg;c.fillRect(0,0,w,h)
    text(copy,w/2,h*.53,Math.min(54,h*.76),fill,w-40)
  })
  tile('flowers',()=>{
    bloom(69,67,53,'#fcaba9');bloom(32,145,27,'#ffcc85');bloom(433,301,54,'#f7839b')
    bloom(470,230,25,'#ffdfb2');bloom(358,344,39,'#fba680')
    text('好心化州',234,159,75,'#ffe6df',354)
    text('花开橘城',247,241,75,'#ffe6df',354)
  })

  const posters:[Print,string,string,string,string,number][]=[
    ['screen','橘香四季','茂名化州  ·  万达广场','#b20b46','#fa8357',1],
    ['fruit','化橘红','化州好物','#075553','#78b58d',1],
    ['movie','万达影城','WANDA CINEMAS','#122143','#5c4fc5',0],
    ['mall','花城有约','相聚在万达','#cf1352','#ff9152',0],
    ['treat','化州糖水','甜蜜入夏','#07676d','#3cbcc4',1],
  ]
  for(const [id,title,sub,first,last,fruit] of posters)tile(id,(w,h)=>{
    const horizontal=id==='screen'
    const g=c.createLinearGradient(0,0,w*.74,h)
    g.addColorStop(0,first);g.addColorStop(1,last)
    c.fillStyle=g;c.fillRect(0,0,w,h)
    const x=horizontal?558:146,y=horizontal?210:264
    for(let i=0;i<7;i++)circle(x,y,221-i*18,'#ffffff12')
    if(fruit){
      circle(x,y,97,'#fd9b15');circle(x-17,y-10,75,'#ffe6ae')
      for(let a=0;a<10;a++){
        c.fillStyle=a%2?'#ff8d28':'#ffbb29'
        c.beginPath();c.moveTo(x-17,y-10);c.arc(x-17,y-10,67,a*.628+.036,(a+1)*.628-.023);c.fill()
      }
      c.fillStyle='#34775a';c.beginPath();c.ellipse(x+48,y-103,49,18,-.48,0,7);c.fill()
    }
    bloom(x+(fruit?59:0),y+(fruit?44:0),fruit?58:86,'#ffeadd')
    bloom(21,h-45,53,'#ffce77');bloom(w-12,16,44,'#ffded7')
    text(title,horizontal?235:w/2,horizontal?168:79,horizontal?101:63,'#fffde7',horizontal?414:w-32,900)
    text(sub,horizontal?232:w/2,horizontal?262:140,horizontal?34:24,'#fff0bc',horizontal?408:w-32,600)
  })
}
export function plazaMaterials(){
  const plazaSigns=townLight(new T.MeshLambertMaterial({
    map:canvasTexture(2048,2048,draw,true),vertexColors:true,alphaTest:.4,emissive:0x160910,
  }),'store')
  const panel=canvasTexture(512,256,c=>{
    c.fillStyle='#ebeef0';c.fillRect(0,0,512,256)
    for(let y=0;y<256;y+=8)for(let x=0;x<512;x+=8){
      const f=Math.abs((x%128)-64)+Math.abs((y%128)-64)
      c.fillStyle=f<50?'#abb5bb':'#737e85'
      c.beginPath();c.arc(x+4,y+4,f<50?1.36:2.21,0,7);c.fill()
    }
    c.strokeStyle='#9ba7ad';c.lineWidth=1.5
    for(let i=0;i<4;i++)c.strokeRect(i%2*256,Math.floor(i/2)*128,256,128)
  })
  panel.wrapS=panel.wrapT=T.RepeatWrapping
  const aluminium=townLight(new T.MeshLambertMaterial({map:panel,vertexColors:true,side:T.DoubleSide}))
  const gallery=townLight(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),'store')
  const polished=townLight(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),'polished')
  const concrete=townLight(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),'garage')
  const mallGlow=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false})
  return {plazaSigns,aluminium,gallery,polished,concrete,mallGlow,mallSigns:mallSigns(),mallArt:mallArt(),foyer:foyerPrint()}
}

// Fictional tenants keep the everyday street hardware stores out of the
// atrium. Each bay gets a deep window display and a separate light box.
const tenants=[
  ['南 方 服 饰','SOUTH','#232426'],['橘色光年','ORANGE','#873b33'],['绮 丽','FLEUR','#694b3f'],['时 光 运 动','STUDIO','#283541'],
  ['花城书局','BOOKS','#284e53'],['青 柠','CITRUS','#587557'],['喜 悦','BAKERY','#795137'],['童 趣','KIDS','#cc6651'],
  ['万 达 影 城','CINEMAS','#1c2739'],['一 笼 点 心','DIM SUM','#a62f25'],['糖水小站','SWEETS','#134446'],['炭炉烤肉','GRILL','#562e24'],
  ['FRESH','鲜 果 汇','#6e7940'],['新 悦','NEW DAY','#43342c'],['PURE','花 间','#974555'],['永 信 珠 宝','GOLD','#72432c'],
]
function shopDisplay(c:C){
  const rnd=randomGenerator(8014)
  for(const [i,[title,small,bg]] of tenants.entries()){
    c.save();c.translate(i%4*512,1024+96*Math.floor(i/4))
    c.fillStyle=bg;c.fillRect(0,0,512,96)
    c.textBaseline='middle';c.textAlign='center'
    c.fillStyle=i%3?'#ffeacd':'#f6f8fd';c.font='bold 51px "Microsoft YaHei"'
    c.fillText(title,187,49,308)
    c.font='600 23px "Microsoft YaHei"';c.fillText(small,416,50,146)
    c.restore()
  }
  for(let i=0;i<8;i++){
    c.save();c.translate(i%4*512,1408+320*Math.floor(i/4))
    c.beginPath();c.rect(0,0,512,320);c.clip()
    const paint=(x:number,y:number,w:number,h:number,col:string)=>{
      c.fillStyle=col;c.fillRect(x,y,w,h)
    }
    const dress=i<4,wall=['#b1977b','#e0d0b6','#cca684','#a1968b','#bd8761','#a79e9e','#b79781','#cbc5b9'][i]
    const light=c.createLinearGradient(0,0,0,320)
    light.addColorStop(0,'#58483a');light.addColorStop(.54,'#dac7ac');light.addColorStop(1,'#715847')
    c.fillStyle=light;c.fillRect(0,0,512,320)
    paint(51,59,410,186,wall)
    for(const x of [32,126,224,324,417]){
      paint(x,22,65,5,'#ffeac1')
      paint(x+23,50,44,4,'#fff5e0')
      const glow=c.createRadialGradient(x+40,69,0,x+40,69,96)
      glow.addColorStop(0,'#fffadbcd');glow.addColorStop(1,'#fff4da00')
      c.fillStyle=glow;c.fillRect(x-50,0,189,162)
    }
    if(i<5)for(let j=0;j<4;j++){
      const xx=j*124+13,colours=['#342e29','#6f7373','#42727a','#ac6250','#eadccf','#e7b77f','#e3dbc7','#cc9992']
      paint(xx,64,116,173,'#3a312881')
      paint(xx+5,70,106,161,wall)
      if(dress){
        paint(xx,87,116,5,'#30251d')
        for(let k=0;k<10;k++){
          const x=xx+9+k*10,y=99+rnd(-3,5)
          paint(x,88,2,16,'#583e30')
          paint(x-5,y+10,13,rnd(56,106),colours[Math.floor(rnd(0,8))])
          paint(x+3,y+12,4,55,'#3728205c')
        }
        paint(xx+9,215,95,9,'#452c1e')
        for(let k=0;k<4;k++)paint(xx+18+k*22,204,16,10,'#efe4d4')
      }else for(let k=0;k<5;k++){
        for(let l=0;l<9;l++)paint(xx+6+l*12,75+k*31,10,rnd(18,28),colours[Math.floor(rnd(0,8))])
        paint(xx,99+k*31,116,4,'#503423')
        paint(xx,103+k*31,116,2,'#ffeebb')
      }
    }
    if(i===4)for(const x of [57,370]){
      paint(x-14,208,127,67,'#59483e')
      paint(x-10,214,119,51,'#af8367')
      paint(x-12,214,121,4,'#ffdfa5')
      for(let k=0;k<5;k++)paint(x+19*k,183,17,24,k%2?'#f1dfbb':'#e6ac65')
    }
    // Foreground silhouettes make each bay read differently from the
    // aisle. Put the practical lights and menu boards behind the glass.
    const oval=(x:number,y:number,rx:number,ry:number,col:string)=>{
      c.fillStyle=col;c.beginPath();c.ellipse(x,y,rx,ry,0,0,7);c.fill()
    }
    if(dress){
      const color=['#292b30','#e05c39','#deaa83','#4c8186'][i]
      paint(150,61,204,180,color)
      c.font='900 33px sans-serif';c.fillStyle='#fff3ce';c.textAlign='center'
      c.fillText(tenants[i][1],254,96,180)
      paint(102,267,242,18,'#ece0cd')
      for(const [j,x] of [146,236,304].entries()){
        const y=j===0?97:119,l=j===0?100:77,tone=['#fcf5dd',color,'#151e28'][j]
        oval(x,y,12,15,'#c2a78a')
        paint(x-5,y+10,10,18,'#d4bd9e')
        for(const s of [-1,1]){
          paint(x+s*11-5,y+l-11,11,278-y-l,j===1?'#ded2bd':'#39373a')
          paint(x+s*30-4,y+38,8,49,'#c6a78c')
        }
        c.fillStyle=tone;c.beginPath();c.moveTo(x-32,y+25);c.lineTo(x-11,y+18)
        c.lineTo(x,y+29);c.lineTo(x+11,y+18);c.lineTo(x+32,y+25)
        c.lineTo(x+40,y+57);c.lineTo(x+24,y+63);c.lineTo(x+21,y+48)
        c.lineTo(x+24,y+l);c.lineTo(x-24,y+l);c.lineTo(x-21,y+48)
        c.lineTo(x-24,y+63);c.lineTo(x-40,y+57);c.closePath();c.fill()
      }
    }else if(i===5){
      // Tea counter with backlit menu boards and a row of glass jars.
      paint(16,50,480,194,'#1f3e35')
      for(let j=0;j<5;j++){
        const x=23+94*j
        paint(x,63,86,76,j%2?'#bdde97':'#efdcbc')
        oval(x+45,98,29,26,'#fff8e2')
        oval(x+45,94,24,21,j%2?'#cc5140':'#eea842')
        for(let k=0;k<13;k++)oval(x+rnd(28,62),rnd(83,108),4,4,k%2?'#92ae51':'#ffd470')
        for(let k=0;k<3;k++)paint(x+9,149+k*12,73-k*7,4,'#e6c8a4')
      }
      paint(26,207,452,58,'#997452')
      paint(17,199,470,15,'#faded3')
      for(let k=0;k<11;k++){
        const x=k*42+44
        paint(x-13,180,26,19,'#b7783c')
        oval(x,183,13,6,'#fff2cd')
        oval(x,180,10,5,k%2?'#a2b746':'#ec8831')
      }
    }else if(i===6){
      paint(18,51,476,191,'#381e16')
      for(let x=30;x<484;x+=15)paint(x,44,8,184,'#6c3526')
      for(const x of [67,247,421]){
        paint(x-2,1,4,74,'#302b27')
        oval(x,65,23,19,'#c68233')
        oval(x,74,27,7,'#fff6d2')
      }
      for(const x of [125,344]){
        paint(x-46,217,92,10,'#332d27');paint(x-4,226,8,56,'#251d19')
        for(const s of [-1,1]){
          paint(x+s*45-19,238,38,7,'#dba050')
          paint(x+s*61-5,206,10,74,'#583526')
          paint(x+s*31-3,242,6,39,'#583526')
        }
      }
    }else if(i===7){
      // A deeper shop with a refrigerated display and wooden trays.
      paint(9,42,492,195,'#332a26')
      for(let x=20;x<470;x+=116){
        paint(x,61,107,175,'#55493c')
        for(let j=0;j<4;j++){
          const y=101+j*41
          paint(x,y,107,7,'#d2b795')
          paint(x+1,y+6,105,3,'#fffdd2')
          for(let k=0;k<10;k++){
            const tint=['#a54735','#dd9b56','#839b41','#dbd485'][Math.floor(rnd(0,4))]
            oval(x+9+k*10,y-rnd(6,15),7,9,tint)
          }
        }
      }
      for(const x of [6,185,357]){
        paint(x,202,147,69,'#926443')
        for(let h=0;h<4;h++)paint(x,210+h*17,147,4,'#5f3827')
        const tint=x===6?'#e69a38':x===185?'#abc651':'#da582f'
        for(let k=0;k<37;k++)oval(x+rnd(7,140),rnd(182,205),9,8,tint)
        paint(x+49,213,49,27,'#ffe9ba')
        for(let j=0;j<4;j++)paint(x+54+j*10,219,8,14,'#b52e20')
      }
    }
    paint(0,0,512,320,'#281d191c')
    for(let j=0;j<100;j++)paint(rnd(0,512),rnd(0,320),rnd(1,5),rnd(1,4),'#fffcde36')
    c.restore()
  }
}
