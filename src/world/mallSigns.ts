import * as T from 'three'
import { goods } from '../game/shopping.ts'
import { zones } from '../game/garage.ts'
import { mhDirectory } from '../game/maohe.ts'
import { departments, floorName, layers } from '../game/mallLevels.ts'
import { canvasTexture } from './geometry.ts'
import { townLight } from './lighting.ts'

const boards={
  anta:['ANTA  安踏','','#69645f'],
  freshStyles:['本 季 上 新','NEW','#ba181b'],
  erke:['鸿 星 尔 克','ERKE','#153766'],
  warrior:['回 力 1927','WARRIOR','#9c1b20'],
  lining:['李 宁','LI-NING','#292929'],
  qiaodan:['乔 丹 运 动','','#312f32'],
  yoz:['优 主 义','','#b78967'],
  softjade:['小 真','SOFTJADE','#83695c'],
  aijing:['爱 境','','#717b70'],
  jane:['简 潮','','#5f526c'],
  lansitu:['兰 思 图','','#415369'],
  hla:['海 澜 之 家','HLA','#202b46'],
  danny:['丹 豪 尼','','#393335'],
  knight:['骆 克 · 骑 士','','#605347'],
  ajug:['AJUG','','#171717'],
  goldlion:['金 利 来','2012','#312523'],
  efantu:['衣 梵 图','','#a18c71'],
  chinaGold:['中 国 黄 金','CHINA GOLD','#921d20'],
  starbucks:['星 巴 克','COFFEE','#015541'],
  molly:['茉 莉 奶 白','','#b56975'],
  passion:['派 森 健 身','FITNESS','#2143a4'],
  xiaomi:['小 米','XIAOMI','#ea5f15'],
  vivo:['vivo','','#2446be'],
  oppo:['OPPO','','#125445'],
  apple:['苹果手机专柜','','#414249'],
  honor:['HONOR  荣耀','','#182840'],
  yishion:['以 纯','YISHION','#faf7ef'],
  nike:['NIKE','','#151517'],
  adidas:['adidas','','#4a4743'],
  degrees:['361°','','#303338'],
  nbllp:['NBLLP','','#f6f4f2'],
  dusto:['DUSTO  大东','','#831b2b'],
  amonavis:['AMONAVIS','','#79766c'],
  mokin:['mokin.','','#ac9283'],
  shuijian:['水云间','SHUI YUN JIAN','#eee9df'],
  huawei:['HUAWEI','','#535254'],
  haidilao:['海 底 捞 优 选 店','','#2e211f'],
  hotSign:['海 底 捞 火 锅','','#978772'],
  hotWelcome:['Hi','','#ffedcd'],
  fitting:['试 衣 间','FITTING ROOM','#644635'],
  checkout:['收 银 台','CASHIER','#333438'],
  waiting:['等 位 取 号','A026    B018','#1652a5'],
  sauces:['自 选 小 料 台','SAUCES','#ffedc5'],
  vegetables:['蔬 菜 自 取','VEGETABLES','#ffedc5'],
  nails:['美 甲 区','','#87573d'],
  teashop:['茶 水 铺','','#87573d'],
  refreshment:['冷 饮　·　茶 饮','','#ffedc5'],
  cinema:['万 达 影 城','WANDA CINEMAS','#211d1a'],
  concessions:['卖 品 部','SNACKS','#382928'],
  screen:['检 票 口   →','SCREEN  01 – 08','#312321'],
  lift3:['3 号梯   ·   影城','B2 K  ↕  4F','#674021'],
  selfService:['自 助 取 票','TICKETS','#201d22'],
  foodLetters:['探鱼大鼓','', '#1a151a'],
  redBar:['萃 渔','鱼 鲜','#901f19'],
  charcoal:['海 鲜 烤 肉 自 助','BUFFET','#621a1b'],
  toys:['宝 贝 王','KIDS LAND','#0076a9'],
  arcade:['1 号 机 长','GAME  ZONE','#142837'],
  pickup:['取 餐 处','PICK  UP','#693923'],
  order:['点 餐 处','ORDER','#631c22'],
  fresh:['面 包   ·   熟 食','DELI','#974727'],
  race:['卡 丁 车','KART   CLUB','#18191d'],
  sport:['时 光 运 动','SPORTS LAB','#23392f'],
  fashion:['南 方 服 饰','SOUTH','#6b4b41'],
  meal:['广 府 点 心','DIM SUM','#a02e23'],
  grill:['东 和 烤 肉','BBQ','#261d1f'],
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
  b1:['B1   停车区','PARKING','#155c55'],
  b2:['B2   停车区','PARKING','#1e4b83'],
  charge:['E060   充电专区','EV','#822033'],
  mall:['商场入口   ↑','LIFT','#8a4c1b'],
  up:['↑    上行','UP','#036d58'],
  down:['↓    下行','DOWN','#036d58'],
  food:['美 食 广 场','FOOD COURT','#4b2933'],
  baby:['童 装 童 鞋','KIDS','#c75432'],
  cafe:['小 城 茶 饮','TEA','#255347'],
  shoes:['轻 步','WALK','#203852'],
  book:['花 城 书 局','BOOKS','#5a442d'],
  beautyBar:['美 妆 体 验','','#fff9dc'],
  cosmetics:['花 间 美 妆','BEAUTY','#973854'],
  gold:['永 信 珠 宝','GOLD','#95211d'],
  gifts:['创 意 生 活','LIFESTYLE','#2b775b'],
  digital:['数 码 体 验','DIGITAL','#353b45'],
  denim:['牛 仔 工 坊','DENIM','#1b3953'],
  tea:['喜 茶','TEA','#313138'],
  fish:['探 鱼','TANYU','#1b191e'],
  jersey:['运 动 装 备','TEAM','#36303a'],
  kids:['童 趣 乐 园','PLAY','#7e43aa'],
  dessert:['化 州 糖 水','DESSERT','#964036'],
  pizza:['手 作 披 萨','PIZZA','#9d3528'],
  jewelry:['金 饰 工 坊','JEWELLERY','#9d671a'],
  skincare:['香 氛 护 理','SCENTS','#a4625d'],
  outdoor:['户 外 旅 行','OUTDOOR','#425a48'],
  snacks:['零 食 铺','SNACKS','#a12a33'],
  coffee:['咖 啡 工 坊','COFFEE','#49362a'],
  bags:['箱 包 皮 具','BAGS','#765036'],
  home:['家 居 生 活','HOME','#755a38'],
  hotpot:['湛 龙 牛 庄','牛肉火锅','#a22b21'],
  dim:['粤 式 茶 点','CANTON','#7e461d'],
  banquet:['海 龙 阁 酒 家','粤 菜','#76271a'],
  cuifish:['萃 渔','FISH','#9e3328'],
  steak:['铁 板 烧','STEAK','#4c3531'],
  ice:['冰 淇 淋','GELATO','#006e83'],
  rice:['大 鼓 米 线','RICE NOODLES','#ab251b'],
  art:['文 具 美 术','ART','#1a6e79'],
  buffet:['嗨 吃 围 炉','BUFFET','#742321'],
  frozen:['冷藏   ·   冷冻','FROZEN','#285486'],
  special:['化 州 特 产','SPECIAL','#79491e'],
  supplies:['日 用 百 货','DAILY','#45537d'],
  drinks:['饮料   ·   糖果','DRINKS','#963552'],
  cashier:['收 银 台','CHECKOUT','#166654'],
  claw:['抓 娃 娃','CLAW   CLUB','#74337e'],
  goKart:['两圈计时挑战','GO   KART','#28252c'],
  family:['爱 心 车 位','PRIORITY','#295498'],
  marketExit:['惠顺多超市   ↑','MARKET','#277059'],
  cinemaMenu:['爆米花   |   可乐   |   冰淇淋','6 金币','#981724'],
}
export type Board=keyof typeof boards
const names=Object.keys(boards) as Board[]
const mhIndex=names.length+layers.length
const start=mhIndex+mhDirectory.length
const glyphRows=Math.ceil((zones.length+10)/5)
const offers=start+zones.length+glyphRows
const atlasSize=2048
const tileHeight=Math.floor(atlasSize/Math.ceil((offers+goods.length)/4))
type UV=[number,number,number,number]
function tile(i:number):UV{
  return [(i%4*512+3)/2048,1-((Math.floor(i/4)+1)*tileHeight-3)/atlasSize,506/2048,(tileHeight-6)/atlasSize]
}
export const priceUV=(item:number)=>tile(offers+item)
export const boardUV=(name:Board)=>tile(names.indexOf(name))
export const floorUV=(floor:number,mh=false)=>tile(mh?mhIndex+floor:names.length+floor+2)
export const zoneUV=(letter:string)=>tile(start+zones.indexOf(letter))
export function foodLetter(i:number):UV{
  const [u,v,w,h]=boardUV('foodLetters')
  return [u+w*(i+.2)/4,v,w*.15,h]
}
const glyphs=zones+'0123456789'
export function glyphUV(glyph:string):UV{
  const i=glyphs.indexOf(glyph)
  const [u,v,w,h]=tile(start+zones.length+Math.floor(i/5))
  return [u+w*(i%5)/5+.001,v,w/5-.002,h]
}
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
      if(name==='foodLetters'){
        for(let j=0;j<4;j++){
          c.shadowColor='#ff9326';c.shadowBlur=8
          if(j===2){c.fillStyle='#891209';c.fillRect(256,0,256,102)}
          text(title[j],64+128*j,74,'#fff3df',88)
        }
        return
      }
      if(name==='hotWelcome'){
        c.translate(256,51);c.scale(3.14,1)
        c.fillStyle='#d62920';c.font='italic bold 84px Georgia, serif';c.fillText('Hi',0,1,137)
        return
      }
      if(name==='anta')for(let j=0;j<512;j+=6){
        c.fillStyle='#36383c80'
        c.fillRect(j,0,2.1,102)
      }
      const pale=['yishion','shuijian','nbllp','sauces','vegetables','refreshment','beautyBar'].includes(name)
      if(!sub){
        const dark=pale
        c.font=(name==='mokin'?'italic 76px Georgia, serif':'bold 71px Arial, "Microsoft YaHei", sans-serif')
        c.fillStyle=dark?'#191a20':'#fffef7'
        c.shadowBlur=dark?0:7
        c.shadowColor='#ffffff88'
        c.fillText(title,256,53,468)
        return
      }
      const accent=pale?'#25262a':name==='race'?'#ffdb1c':name==='arcade'?'#f4ffe0':'#fff2da'
      text(title,178,55,accent,315)
      c.fillStyle=accent;c.fillRect(350,28,2,47)
      text(sub,429,25,accent,136)
      if(name==='cinema'||name==='arcade'||name==='cinemaMenu'){
        for(let j=12;j<512;j+=14)for(const y of [9,90])c.fillRect(j,y,5,4)
      }
    })
  }
  for(const [i,letter] of Array.from(zones).entries())panel(start+i,i<5?'#166554':'#214d88',()=>{
    text(floorName(i<5?-1:-2),98,66,'white',148)
    c.fillStyle='#f9f3e2';c.fillRect(198,15,3,72)
    text(letter+' 区',354,62,'#ffe79a',222)
  })
  for(let row=0;row<glyphRows;row++)panel(start+zones.length+row,'#34464d',()=>{
    for(let j=0;j<5;j++)text(glyphs[row*5+j]??'',54+j*101,82,'white',85)
  })
  for(const [i,item] of goods.entries())panel(offers+i,'#fff6d8',()=>{
    c.fillStyle='#a72618'
    c.fillRect(270,0,242,102)
    text(item.name,135,48,'#45251c',242)
    text(item.price+' 金币 / '+item.unit,391,42,'#fff6da',210)
  })
  const directory=(floor:number,mh=false)=>panel(mh?mhIndex+floor:names.length+floor+2,mh?'#513831':'#152b44',()=>{
    c.fillStyle='#ececeb';c.fillRect(0,0,108,102)
    text(floorName(floor),54,63,'#182839',90)
    text(mh?mhDirectory[floor]:departments[floor+2],310,42,'#f9fdff',345)
    c.fillStyle=mh?'#f8c479':'#69b8ed';c.fillRect(108,0,7,102)
  })
  for(const floor of layers)directory(floor)
  for(const i of mhDirectory.keys())directory(i,true)
}
export const mallSigns=()=>townLight(new T.MeshLambertMaterial({
  map:canvasTexture(2048,atlasSize,paint,true),vertexColors:true,emissive:0x0c0b09,
}),'store')
