import * as T from 'three'
import { randomGenerator, TAU } from '../game/math.ts'
import { apparel, footwear, jewellers, mobile, type Tenant } from '../game/shops.ts'
import { canvasTexture } from './geometry.ts'
import { townLight } from './lighting.ts'

// Small original light-box prints in the shop windows. The upper two rows
// are retail posters, the lower rows are food menus and attraction marquees.
const prints={
  pearl:['珠光流转','FINE JEWELLERY','#78132a','#df5b44'],
  scent:['花间香氛','EAU DE PARFUM','#b24c63','#f5b396'],
  shoes:['轻装上场','RUN  /  MOVE','#184049','#368d74'],
  cotton:['当季新装','NEW ARRIVALS','#a3604b','#f7c681'],
  bags:['周末出发','WEEKEND','#51392d','#ce8a59'],
  book:['翻开新一页','BOOKS  +  GIFTS','#164757','#48a19a'],
  play:['欢乐时光','HAPPY HOURS','#683098','#f471a2'],
  digital:['掌心视界','STUDIO','#151626','#6046c7'],
  fruit:['鲜果上市','FRESH','#206952','#91be46'],
  tea:['冰爽柠茶','ICED LEMON TEA','#187472','#bacc72'],
  grill:['炭火烤肉','BBQ','#44171a','#b0481a'],
  fish:['香辣烤鱼','SPICY FISH','#34211c','#822e17'],
  meal:['一盅两件','DIM SUM','#8b261c','#e99747'],
  soup:['金汤牛腩粉','RICE NOODLES','#5c281b','#cd8136'],
  movie:['星夜放映','CINEMA','#192646','#865a96'],
  race:['驰骋弯道','KARTING','#282631','#584049'],
}
type Print=keyof typeof prints
const names=Object.keys(prints) as Print[]
export function artUV(id:Print):[number,number,number,number]{
  const i=names.indexOf(id)
  return [(i%4+.008)/4,1-(Math.floor(i/4)+.992)/4,.246,.246]
}
export function promotion(id:Tenant):Print{
  if(jewellers.includes(id))return 'pearl'
  if(mobile.includes(id))return 'digital'
  if(footwear.includes(id)&&id!=='goldlion')return 'shoes'
  if(apparel.includes(id))return 'cotton'
  switch(id){
    case 'cosmetics':case 'skincare':return 'scent'
    case 'passion':return 'shoes'
    case 'bags':case 'home':return 'bags'
    case 'art':case 'book':case 'gifts':return 'book'
    case 'toys':case 'kids':case 'arcade':return 'play'
    case 'tea':case 'cafe':case 'molly':case 'starbucks':case 'ice':case 'coffee':return 'tea'
    case 'snacks':case 'dessert':return 'fruit'
    case 'grill':case 'steak':case 'buffet':return 'grill'
    case 'fish':case 'cuifish':return 'fish'
    case 'noodles':case 'hotpot':case 'rice':return 'soup'
    case 'cinema':return 'movie'
    case 'race':return 'race'
    default:return 'meal'
  }
}
function paint(c:CanvasRenderingContext2D){
  const rnd=randomGenerator(2080)
  const orange='#ffb137',white='#fff3df',black='#201728',mint='#69dcca',red='#f34c40'
  function rect(x:number,y:number,w:number,h:number,color:string,r=0,a=0){
    c.save();c.translate(x,y);c.rotate(a);c.fillStyle=color
    c.beginPath();c.roundRect(-w/2,-h/2,w,h,r);c.fill();c.restore()
  }
  function dot(x:number,y:number,r:number,color:string,h=r,a=0){
    c.fillStyle=color;c.beginPath();c.ellipse(x,y,r,h,a,0,TAU);c.fill()
  }
  for(const [i,id] of names.entries()){
    const [title,sub,dark,light]=prints[id]
    c.save()
    c.translate(i%4*384,Math.floor(i/4)*384)
    c.beginPath();c.rect(0,0,384,384);c.clip()
    const tint=c.createRadialGradient(212,207,27,205,178,287)
    tint.addColorStop(0,light);tint.addColorStop(1,dark)
    c.fillStyle=tint;c.fillRect(0,0,384,384)
    for(let j=0;j<45;j++)dot(rnd(0,384),rnd(0,384),rnd(1,6),'#ffffff18')
    c.lineWidth=2;c.strokeStyle='#ffffff60';c.strokeRect(13,13,358,358)
    c.textAlign='center';c.fillStyle=white
    c.font='900 48px "Microsoft YaHei",sans-serif';c.fillText(title,192,73,322)
    c.font='bold 18px sans-serif';c.fillText(sub,192,107)
    dot(194,331,120,'#25142141',13)
    if(id==='pearl'){
      for(let k=0;k<2;k++){
        const x=160+68*k,y=215+32*k
        dot(x,y,91,'#f4ae38',63,.344-k*.76);dot(x,y,84,'#ffefb0',55,.344-k*.76)
        dot(x,y,79,dark,48,.344-k*.76)
        for(let j=0;j<15;j++)dot(x+5*j-32,y+54-j*k*1.52,6,white)
      }
      for(const u of [0,1])rect(263,154,5,57,white,2,u*Math.PI/2)
    }else if(id==='scent'||id==='tea'){
      const tea=id==='tea'
      rect(190,237,132,172,white,14)
      rect(190,237,119,146,tea?orange:'#e68c93',13)
      if(tea){
        rect(220,160,10,94,black,4,.26)
        rect(190,160,149,19,white,6)
        for(const x of [88,268]){
          dot(x,280,45,'#ddf042');dot(x,280,37,'#fff7a2')
          for(let j=0;j<10;j++)rect(x,280,2,71,white,1,j*.32)
        }
      }else{
        rect(190,148,85,51,black,6)
        rect(190,180,62,12,orange)
        for(const x of [117,275])for(let j=0;j<5;j++)dot(x+29*Math.sin(j*TAU/5),296+27*Math.cos(j*TAU/5),24,'#ffb9ad')
      }
      rect(190,235,103,59,white)
      c.fillStyle=dark;c.font='bold 33px serif';c.fillText(tea?'TEA':'花 间',190,248)
    }else if(id==='shoes'){
      c.save();c.translate(188,250);c.rotate(-.341)
      rect(0,29,273,43,white,20);rect(0,6,256,38,orange,18)
      rect(-67,-17,115,69,orange,20)
      rect(-22,-27,125,49,orange,11,.426)
      for(let j=-3;j<=3;j++)rect(j*14,-21+j*5,7,37,white,3,.432)
      rect(-95,-34,33,15,black,6)
      for(let j=-5;j<=5;j++)rect(j*22,43,11,10,black,3)
      c.restore()
    }else if(id==='cotton'){
      for(const s of [-1,1])rect(192+s*78,188,80,83,white,8,-.55*s)
      rect(192,236,139,187,white,12)
      dot(192,136,37,light);dot(192,237,37,mint)
      for(let k=0;k<5;k++)dot(192+20*Math.sin(k*TAU/5),237+20*Math.cos(k*TAU/5),14,white)
      dot(192,238,10,orange)
    }else if(id==='digital'||id==='book'){
      for(let j=-1;j<=1;j++){
        c.save();c.translate(192+j*76,224+(1-Math.abs(j))*12);c.rotate(j*.243)
        const color=[orange,mint,red][j+1],book=id==='book'
        rect(0,0,115,185,book?white:black,book?3:14)
        rect(0,0,102,171,color,book?1:10)
        if(book){rect(0,-23,79,28,white);rect(-33,0,3,171,dark)}
        else for(let k=0;k<3;k++)dot(-27+25*(k%2),-64+22*Math.floor(k/2),12,black)
        c.restore()
      }
    }else if(id==='bags'){
      for(const s of [-1,1]){
        dot(190+s*27,197,38,orange,57);dot(190+s*27,197,29,dark,46)
      }
      rect(190,260,217,141,'#7d3623',12)
      rect(190,221,217,67,'#c06a31',12)
      for(const s of [-1,1])rect(190+s*58,260,18,141,'#522b1e',5)
      rect(190,253,36,25,orange,6)
    }else if(id==='race'){
      for(let j=0;j<3;j++)for(let k=0;k<9;k++)rect(60+k*33,292+j*20,33,20,(j+k)%2?black:white)
      for(const u of [113,187,261])for(const s of [-1,1])rect(u,201+s*32,36,95,'#ffcf20',2,-s*.657)
    }else if(id==='movie'){
      for(const s of [-1,1])for(let k=0;k<10;k++)rect(188+s*128,144+k*20,16,12,white)
      dot(199,237,81,'#ffac49')
      for(let k=0;k<18;k++)rect(k*13+76,290,rnd(12,18),rnd(43,115),black)
      for(const x of [137,211,255])dot(x,251,4,white)
    }else if(id==='play'){
      for(const s of [-1,1])dot(192+s*66,167,41,orange)
      dot(192,233,102,orange,98);dot(192,278,63,white,47)
      for(const s of [-1,1]){
        dot(192+s*38,221,12,black,15);dot(192+s*38-3,217,4,white)
      }
      dot(192,257,19,black,15)
    }else food(id)
    c.restore()
  }
  function food(id:Print){
    dot(192,237,139,'#592622',108)
    dot(192,231,135,'#fff8dd',107)
    dot(192,231,122,id==='fruit'?'#fcecc3':'#ad481b',96)
    if(id==='soup')for(let i=0;i<40;i++){
      c.strokeStyle=i%2?'#efc56b':'#fff1b6';c.lineWidth=3
      c.beginPath();c.ellipse(192,231,110-i*1.6,52+i*.5,i*.032,0,TAU);c.stroke()
    }
    for(let k=0;k<28;k++){
      const a=k*2.381,r=102*Math.sqrt(k/28),x=192+r*Math.sin(a),y=228+r*.757*Math.cos(a)
      if(id==='grill'||id==='soup'){
        rect(x,y,51,36,'#833115',7,k)
        rect(x,y-5,49,29,k%3?'#d97b48':'#da562a',7,k)
        for(const s of [-1,1])rect(x+s*9,y-8,4,16,'#73341b',2,.29)
      }else{
        dot(x,y,21,'#581c2166')
        dot(x,y-6,20,id==='fruit'?[orange,red,'#9bd152'][k%3]:id==='meal'?white:'#d33226')
        dot(x-6,y-11,9,'#fffacd7f',5)
      }
    }
    if(id==='fish'){
      dot(192,230,89,'#fdd580',34,.256)
      for(let j=-3;j<=3;j++)rect(192+15*j,230+3*j,5,36,'#974321',2,.66)
      dot(128,204,6,black)
    }
    for(let j=0;j<36;j++)dot(rnd(111,277),rnd(172,293),rnd(2,5),j%3?'#498241':'#fff7c7',3,j)
  }
}
export function mallArt(){
  return townLight(new T.MeshLambertMaterial({map:canvasTexture(1536,1536,paint,true),emissive:0x161114,vertexColors:true}),'store')
}
