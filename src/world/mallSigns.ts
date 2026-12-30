import * as T from 'three'
import { departments, floorName, layers } from '../game/mallLevels.ts'
import { canvasTexture } from './geometry.ts'
import { townLight } from './lighting.ts'

const boards={
  cinema:['万 达 影 城','WANDA CINEMAS','#701b2f'],
  concessions:['卖 品 部','SNACKS','#561429'],
  screen:['检 票 口   →','SCREEN  01 – 06','#641225'],
  toys:['宝 贝 王','KIDS LAND','#0076a9'],
  arcade:['1 号 机 长','GAME  ZONE','#2f194d'],
  race:['卡 丁 车','KART   CLUB','#18191d'],
  sport:['时 光 运 动','SPORTS LAB','#23392f'],
  fashion:['南 方 服 饰','SOUTH','#6b4b41'],
  meal:['广 府 点 心','DIM SUM','#a02e23'],
  grill:['炭 炉 烤 肉','BBQ','#261d1f'],
  noodles:['化 州 牛 腩 粉','HUAZHOU','#882b17'],
  market:['惠 顺 多 超 市','SUPERMARKET','#137362'],
  deli:['生鲜   ·   水果','FRESH','#2e6548'],
  bakery:['面 包 烘 焙','BAKERY','#864323'],
  snack:['休 闲 零 食','SNACKS','#773125'],
  lift:['客 梯   ↕','B2   –   4F','#254960'],
  entry:['↓   入口   B1','PARKING','#17604d'],
  out:['↑   出口   西北门','EXIT','#156b4e'],
  left:['←    出口','EXIT','#156b4e'],
  right:['出口    →','EXIT','#156b4e'],
  second:['↑   下层   B2','PARKING','#254576'],
  first:['↑   上层   B1','EXIT','#175741'],
  b1:['B1    E 区','充电车位','#155c55'],
  b2:['B2    F 区','地下停车场','#1e4b83'],
  charge:['E060   充电专区','EV','#822033'],
  mall:['商场入口   ↑','LIFT','#8a4c1b'],
  up:['↑    上行','UP','#036d58'],
  down:['↓    下行','DOWN','#036d58'],
  food:['美 食 广 场','FOOD COURT','#4b2933'],
  baby:['童 装 童 鞋','KIDS','#c75432'],
  cafe:['小 城 茶 饮','TEA','#255347'],
  shoes:['轻 步','WALK','#203852'],
  book:['花 城 书 局','BOOKS','#5a442d'],
  cosmetics:['花 间 美 妆','BEAUTY','#973854'],
  gold:['永 信 珠 宝','GOLD','#95211d'],
  cinemaMenu:['爆米花   |   可乐   |   冰淇淋','¥  28','#981724'],
}
export type Board=keyof typeof boards
const names=Object.keys(boards) as Board[]
const tileHeight=Math.floor(1024/Math.ceil((names.length+layers.length)/4))
type UV=[number,number,number,number]
function tile(i:number):UV{
  return [(i%4*512+3)/2048,1-((Math.floor(i/4)+1)*tileHeight-3)/1024,506/2048,(tileHeight-6)/1024]
}
export const boardUV=(name:Board)=>tile(names.indexOf(name))
export const floorUV=(floor:number)=>tile(names.length+floor+2)
function paint(c:CanvasRenderingContext2D){
  c.textAlign='center'
  c.textBaseline='middle'
  function text(str:string,x:number,size:number,color:string,width:number){
    c.font='bold '+size+'px "Microsoft YaHei", sans-serif'
    c.fillStyle=color
    c.fillText(str,x,53,width)
  }
  function panel(i:number,fill:string,draw:()=>void){
    c.save()
    c.translate(i%4*512,Math.floor(i/4)*tileHeight)
    c.scale(1,tileHeight/102)
    c.fillStyle=fill;c.fillRect(0,0,512,102)
    draw()
    c.restore()
  }
  for(const [i,name] of names.entries()){
    const [title,sub,bg]=boards[name]
    panel(i,bg,()=>{
      const accent=name==='race'?'#ffdb1c':name==='arcade'?'#66fff2':'#fff2da'
      text(title,178,55,accent,315)
      c.fillStyle=accent;c.fillRect(350,28,2,47)
      text(sub,429,25,accent,136)
      if(name==='cinema'||name==='arcade'||name==='cinemaMenu'){
        for(let j=12;j<512;j+=14)for(const y of [9,90])c.fillRect(j,y,5,4)
      }
    })
  }
  for(const floor of layers)panel(names.length+floor+2,'#152b44',()=>{
    c.fillStyle='#ececeb';c.fillRect(0,0,108,102)
    text(floorName(floor),54,63,'#182839',90)
    text(departments[floor+2],310,42,'#f9fdff',345)
    c.fillStyle='#69b8ed';c.fillRect(108,0,7,102)
  })
}
export const mallSigns=()=>townLight(new T.MeshLambertMaterial({
  map:canvasTexture(2048,1024,paint,true),vertexColors:true,emissive:0x0c0b09,
}),'store')
