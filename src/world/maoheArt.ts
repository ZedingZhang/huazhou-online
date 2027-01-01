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
  lift:['直 梯','LIFT   /   1F — 3F',0x304046],
  mart:['嘉 荣 超 市','JIARONG   MARKET',0x087353],
  cash:['收 银 台','CHECKOUT',0x135844],
  kids:['古树益智童乐汇','CHILDREN’S   CLUB',0x2397a8],
  crane:['抓 娃 娃','PICK   A   PRIZE',0xc4426c],
  way:['直梯 ↑    嘉荣超市 →','1F     /     珠宝   ·   生活',0x45423e],
  fun:['直梯 ↑    童乐汇 →','2F     /     亲子   ·   健身',0x45423e],
  film:['直梯 ↑    中娱影城 →','3F     /     餐饮   ·   影城',0x45423e],
  home:['← 1 号门   ↑ 直梯','MAOHE   /   茂和购物中心',0x55483f],
  complex:['橘 洲 一 号','北京东三路 18 号',0x5f4636],
} as const
type Sign=keyof typeof boards|MhBay
type UV=[number,number,number,number]
const keys=Object.keys(boards) as (keyof typeof boards)[]
const labels:Sign[]=[...keys,...mhShops]
export const crownUV:UV=[.002,.006,.496,206/1024]
export const videoUV:UV=[.002,1-396/1024,.496,392/1024]
function tile(id:Sign){
  const i=labels.indexOf(id)
  return [1026+i%3*340,Math.floor(i/3)*93]
}
export function mhSign(w:TownBuilder,id:Sign,x:number,y:number,z:number,width:number,h:number,a=0){
  const [u,v]=tile(id)
  w.layer('mhArt').plane(x,y,z,width,h,0xffffff,a,0,[(u+2)/2048,1-(v+91)/1024,336/2048,89/1024])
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
function paint(c:CanvasRenderingContext2D){
  const b=new Ink(c)
  adverts(b)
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
    if(shop){
      b.text(name,x+170,y+47,52,fg,295)
    }else{
      b.text(name,x+170,y+34,40,fg,305)
      b.text(sub,x+170,y+73,17,'#ffe1a4',312)
    }
  }
}
export function maoheArt(){
  const mat=new T.MeshBasicMaterial({map:canvasTexture(2048,1024,paint,true),alphaTest:.31,vertexColors:true,toneMapped:false})
  mat.onBeforeCompile=s=>{
    s.uniforms.dusk=afterDark
    s.uniforms.clockMH=plazaTime
    s.fragmentShader='uniform float dusk,clockMH;\n'+s.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      if(vMapUv.x<.5){
        if(vMapUv.y>.61){
          vec4 second=texture2D(map,vMapUv-vec2(0.,.390625));
          float swipe=smoothstep(-.17,.17,sin(clockMH*.3927)+.46*(vMapUv.x-.25));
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
