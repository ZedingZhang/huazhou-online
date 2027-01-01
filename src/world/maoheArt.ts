import * as T from 'three'
import { mhShops, type MhBay } from '../game/maohe.ts'
import { giftCost } from '../game/shopping.ts'
import type { TownBuilder } from './builder.ts'
import { canvasTexture } from './geometry.ts'
import { afterDark } from './lighting.ts'
import { plazaTime } from './plazaArt.ts'
import { Ink } from './shorts/ink.ts'

// Both faces of the curved display and all signs fit in one adaptive atlas.
// The lettering and promotional illustrations are drawn in-game.
const boards={
  refund:['退税商店','TAX  REFUND  STORE',0x135797],
  bus:['橘洲一号','H1   北京东三路   •   茂和购物中心',0x164f4b],
  one:['1 号门','MAOHE   ·   WEST',0x352823],
  east:['嘉荣超市','东侧入口   /   ENTRANCE',0x00753f],
  cinema:['中娱国际巨幕影城','ZHONGYU  CINEMA',0x3d1722],
  cafe:['卖 品 部','SNACKS   &   DRINKS',0x70261d],
  tickets:['售 票 处','TICKETS   /   3F',0x2c2326],
  lift:['3 号直梯','B1  停车场    /    1F — 3F',0x322f2c],
  glass:['观 光 梯','LIFT    /    1F — 3F',0x314142],
  gym:['3 号梯  ←   健身区','2F     /     FITNESS',0x252832],
  meals:['点 餐   /   取 餐','ORDER        PICK UP',0x262327],
  sauce:['自 助 调 料','香油    ·    蒜蓉    ·    葱花    ·    香菜',0x37241c],
  queue:['椒王火锅','取 号 候 餐',0x8c1417],
  fifth:['5 号激光巨幕厅','情侣座     /     沙发厅',0x662b32],
  sixth:['6 号超宽银幕厅','宽银幕    /    沙发厅',0x662b32],
  massage:['休 息 区','MASSAGE     /     3F',0x352e2d],
  mart:['嘉 荣 超 市','JIARONG   MARKET',0x087353],
  cash:['收 银 台','CHECKOUT',0x135844],
  kids:['古树益智童乐汇','CHILDREN’S   CLUB',0x2397a8],
  crane:['抓 娃 娃','PICK   A   PRIZE',0xc4426c],
  way:['直梯 ↑    嘉荣超市 ↑','1F     /     珠宝   ·   生活',0x212126],
  fun:['直梯 ↑    童乐汇 ↑','2F     /     亲子   ·   健身',0x212126],
  film:['直梯 ↑    中娱影城 ↑','3F     /     餐饮   ·   影城',0x212126],
  home:['← 1 号门   ↑ 直梯','MAOHE   /   茂和购物中心',0x55483f],
  complex:['橘 洲 一 号','北京东三路 18 号',0x5f4636],
} as const
type Sign=keyof typeof boards|MhBay
type UV=[number,number,number,number]
const keys=Object.keys(boards) as (keyof typeof boards)[]
const labels:Sign[]=[...keys,...mhShops]
const atlasWidth=2560
export const crownUV:UV=[4/atlasWidth,.006,1016/atlasWidth,206/1024]
export const videoUV:UV=[4/atlasWidth,1-396/1024,1016/atlasWidth,392/1024]
function tile(id:Sign){
  const i=labels.indexOf(id)
  return [1026+i%4*340,Math.floor(i/4)*93]
}
export function mhSign(w:TownBuilder,id:Sign,x:number,y:number,z:number,width:number,h:number,a=0){
  const [u,v]=tile(id)
  w.layer('mhArt').plane(x,y,z,width,h,0xffffff,a,0,[(u+2)/atlasWidth,1-(v+91)/1024,336/atlasWidth,89/1024])
}
function citrus(b:Ink,x:number,y:number,r:number,angle:number){
  b.at(x,y,r/110,angle,()=>{
    b.oval(31,-112,51,19,'#194c42',-.6)
    b.oval(-25,-105,36,15,'#39805b',.4)
    b.dot(0,0,110,'#ffb431');b.dot(0,0,101,'#fff0bd')
    const c=b.c
    for(let i=0;i<10;i++){
      const a=i*Math.PI/5
      c.beginPath();c.moveTo(7*Math.cos(a),7*Math.sin(a));c.arc(0,0,94,a-.282,a+.282)
      c.closePath();c.fillStyle=i%2?'#ff8220':'#ff9625';c.fill()
      b.oval(72*Math.cos(a),72*Math.sin(a),7,3,'#ffe882',a)
    }
    b.dot(0,0,9,'#fff1cb')
  })
}
function adverts(b:Ink){
  b.rect(0,0,1024,400,b.gradient(0,386,'#b72319','#de3823','#f6622c'))
  for(let i=0;i<5;i++)b.oval(920,290,356-i*46,283-i*38,'#ffde6219',-.7)
  b.oval(71,429,225,76,'#f49127')
  citrus(b,746,212,154,.51);citrus(b,937,299,103,-.42);citrus(b,965,70,45,.63)
  b.text('茂 和 购 物 中 心',291,72,39,'#ffe29d')
  b.text('满额有礼',294,190,111,'#fff4cf')
  b.rect(65,277,455,66,'#ffdb8a',33)
  b.text('嘉荣超市   满 '+giftCost+' 金币赠甜橙',292,310,32,'#ac2c16')
  b.at(0,400,1,0,()=>{
    b.rect(0,0,1024,400,b.gradient(0,400,'#11234e','#57569a','#ed8276'))
    b.dot(791,168,128,'#ffe7c7')
    for(let i=0;i<40;i++)b.dot((i*137+8)%1024,4+(i*41)%236,1+i%3,'#fff4cf')
    b.rect(0,320,1024,80,b.gradient(320,400,'#5465a0','#252d64'))
    for(let i=0;i<70;i++)b.rect((i*79)%1014,322+(i*7)%78,8+i%29,2,'#ffebc067')
    b.shape('#fff2dc',571,216,761,254,965,217,856,322,682,322)
    b.shape('#ffb295',571,216,759,283,965,217,761,254)
    b.shape('#ffe8c4',686,247,782,124,854,243,761,279)
    b.shape('#e39170',761,279,782,124,854,243)
    b.text('3F   /   中 娱 国 际 巨 幕 影 城',299,92,31,'#ffe9cc')
    b.text('纸船过鉴江',299,202,91,'#fff7d9')
    b.text('原 创 短 片     ·     正 在 热 映',299,302,30,'#ffffff')
  })
}
// Four original lightbox prints occupy the narrow outside strip of the atlas.
const posters=['gold','banner','pot','combo'] as const
export function mhPoster(w:TownBuilder,id:typeof posters[number],x:number,y:number,z:number,span:number,h:number,a=0){
  const row=posters.indexOf(id)
  w.layer('mhArt').plane(x,y,z,span,h,0xffffff,a,0,[2396/atlasWidth,1-(row*256+253)/1024,158/atlasWidth,250/1024])
}
function prints(b:Ink){
  for(const [i,id] of posters.entries())b.at(2393,i*256,1,0,()=>{
    const gold='#ffe09a'
    b.rect(0,0,164,256,b.gradient(0,256,'#661315','#d21c19','#811116'))
    if(id==='banner'){
      b.rect(0,0,164,256,b.gradient(0,256,'#f68344','#ffb54f','#ff6f48'))
      b.text('茂 和',80,33,26,'#ffebd0')
      b.at(80,145,1,Math.PI/2,()=>b.text('SHOPPING',0,0,39,'#d92846',189))
      for(const [j,ch] of [...'购物中心'].entries())b.text(ch,133,110+j*16,12,'#fff3cb')
    }else if(id==='gold'){
      b.text('六 福 珠 宝',82,28,21,'#fff6dc',146)
      for(let k=0;k<5;k++)b.at(44+k*19,187-k*24,1,-.47,()=>{
        b.oval(0,0,42,29,'#ba6119')
        b.oval(0,-4,43,28,'#ffeca0')
        b.oval(0,-5,34,20,'#761415')
        b.oval(0,-8,34,16,'#d0271f')
        for(let j=0;j<9;j++)b.dot(39*Math.sin(j*.34-1.36),24*Math.cos(j*.34-1.36)-2,3,j%2?'#e39a24':'#fff7df')
      })
      b.text('足  金  系  列',82,234,17,gold)
    }else if(id==='pot'){
      b.text('椒 王 火 锅',82,38,26,gold,142)
      b.dot(82,136,72,'#201812');b.dot(82,136,66,gold)
      b.dot(82,136,61,'#de4419');b.dot(82,136,35,gold);b.dot(82,136,31,'#f5d79f')
      for(let n=0;n<23;n++)b.oval(82+48*Math.sin(n*1.37),136+48*Math.cos(n*1.37),5,8,n%3?'#91291a':'#58a035',n)
      b.text('鲜 香 鸳 鸯 锅',82,227,17,'#fff6e1')
    }else{
      b.text('人 气 套 餐',82,36,25,'#fff5e4',145)
      b.rect(24,155,116,28,'#ee9335',14)
      for(const [j,c] of ['#783b1c','#ffd664','#bd4525','#8cc634'].entries())b.rect(19,144-j*11,126,14,c,7)
      b.oval(82,105,60,31,'#ffbf5b');b.rect(22,103,120,11,'#ffbf5b')
      for(let j=0;j<12;j++)b.oval(44+j*7,84+j%4*6,3,1.6,'#ffeea6',j)
      b.text('汉堡   ·   薯条   ·   可乐',82,220,16,'#ffe4be',144)
    }
  })
}

function paint(c:CanvasRenderingContext2D){
  const b=new Ink(c)
  adverts(b)
  prints(b)
  b.at(0,806,1,0,()=>{
    b.dot(96,103,77,'#fff6e6')
    for(let i=0;i<5;i++){
      const a=i*Math.PI*.4
      b.oval(96+38*Math.sin(a),103+38*Math.cos(a),15,30,'#f3401c',-a)
    }
    b.dot(96,103,13,'#ffad29')
    c.shadowColor='#83210d';c.shadowBlur=3;c.shadowOffsetY=4
    b.text('茂和购物中心',601,83,135,'#ff341e',809)
    c.shadowBlur=c.shadowOffsetY=0
    b.text('M A O H E    S H O P P I N G    C E N T E R',598,175,31,'#ffca65',804)
  })
  for(const label of labels){
    const [x,y]=tile(label),shop=typeof label!=='string'
    const [name,sub,color]=shop?[label.name,'',label.color] as const:boards[label]
    const dark=shop&&[0xe6e4e0,0xe8d5bd,0xf8c130,0xffbb18].includes(color)
    const fg=dark?'#33211f':'#fff7e4'
    b.rect(x,y,340,93,'#'+color.toString(16).padStart(6,'0'))
    if(label==='way'||label==='fun'||label==='film'){
      b.text(sub.slice(0,2),x+285,y+45,54,'#ffd150',74)
      b.rect(x+235,y+17,2,60,'#cfb894')
      b.text(name,x+120,y+35,31,'#ffffff',205)
      b.text(sub.split('/')[1].trim(),x+120,y+70,19,'#edeadd',177)
    }else if(shop&&name==='六福珠宝'){
      b.text(name,x+170,y+35,39,'#fff3d6',306)
      b.text('LUKFOOK  JEWELLERY',x+170,y+73,21,'#f9d59a',314)
    }else if(shop&&name==='肯德基'){
      for(const s of [-1,1])for(const j of [0,1])b.rect(x+162+s*(119+22*j),y,16,93,'#fff0db')
      b.text('肯 德 基',x+170,y+44,49,'#fff7e9',193)
    }else if(shop){
      b.text(name,x+170,y+47,52,fg,295)
    }else{
      b.text(name,x+170,y+34,40,fg,305)
      b.text(sub,x+170,y+73,17,'#ffe1a4',312)
    }
  }
}
export function maoheArt(){
  const mat=new T.MeshBasicMaterial({map:canvasTexture(atlasWidth,1024,paint,true),alphaTest:.31,vertexColors:true,toneMapped:false})
  mat.onBeforeCompile=s=>{
    s.uniforms.dusk=afterDark
    s.uniforms.clockMH=plazaTime
    s.fragmentShader='uniform float dusk,clockMH;\n'+s.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      if(vMapUv.x<.4){
        if(vMapUv.y>.61){
          vec4 second=texture2D(map,vMapUv-vec2(0.,.390625));
          float swipe=smoothstep(-.17,.17,sin(clockMH*.3927)+.575*(vMapUv.x-.2));
          diffuseColor=mix(diffuseColor,second,swipe);
          diffuseColor.rgb*=.975+.025*cos(vMapUv.y*1900.);
        }else if(vMapUv.y<.215){
          diffuseColor.rgb*=1.+.49*dusk;
        }
      }
    `)
  }
  return mat
}
