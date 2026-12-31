import type { Progress } from './progress.ts'
import type { Tenant } from './shops.ts'

export type Slot='outfit'|'shoes'
function style(name:string,detail:string,price:number,color:number,trim:number,base:number,cut:number){
  return {name,detail,price,color,trim,base,cut}
}
export type Style=ReturnType<typeof style>

// Indices live in saved games. The first four outfits keep the town's original
// colours, prices and quest reward. New two-piece sets don't include shoes.
export const outfits=[
  style('岩灰','灰色棉衫 · 靛蓝牛仔裤',0,0x68696c,0x515361,0x30333f,0),
  style('松柏绿','松绿短袖 · 深色牛仔裤',32,0x357363,0x2b504c,0x30333f,1),
  style('赤陶','砖红短袖 · 深色牛仔裤',48,0xa75b45,0x743d32,0x30333f,1),
  style('藏青','街坊宴纪念衫 · 深色牛仔裤',0,0x284360,0x112e4d,0x30333f,1),
  style('海盐蓝条纹','海魂衫 · 浅蓝水洗牛仔裤',8,0xfff4dc,0x1b5184,0x7093ae,2),
  style('橘洲 07 号','拼肩球衣 · 撞色边运动裤',10,0xe33720,0xfff2d1,0x212335,3),
  style('榛果格纹','格子衬衫 · 可可色直筒裤',12,0xdcb07d,0x743e32,0x633e32,4),
  style('青黛工装','牛仔衬衫 · 沙色工装裤',14,0x355d85,0xecd8b6,0xc3a683,5),
  style('荔枝汽水','撞色棒球衫 · 复古牛仔裤',9,0xfff0d5,0xa42744,0x3d5878,6),
  style('鉴江夜跑','反光拼色上衣 · 束脚运动裤',13,0x153c42,0xaff245,0x213033,7),
  style('水云薄荷','细条纹针织衫 · 米白长裤',11,0x4ba596,0xfdf0d2,0xe1d5bf,2),
  style('秋日山行','拉链户外衫 · 橄榄绿工装裤',16,0xe98628,0x254741,0x596141,7),
  style('蓝白 07 号','客场球衣 · 宝蓝运动裤',11,0x155be1,0xffffff,0x153b7a,3),
  style('樱花格纹','细格衬衫 · 浅色牛仔裤',9,0xffd3cb,0xb44d74,0x9bbacc,4),
  style('墨色棒球衫','撞色短袖 · 石墨黑长裤',10,0x242630,0xf7e4c9,0x313138,6),
  style('深海正装','细条纹马甲 · 领带和西裤',16,0x172f53,0xb13036,0x1e2c40,8),
  style('奶油翻领','拼边白色 Polo 衫 · 蓝黑长裤',9,0xf3ead5,0x234360,0x162f49,9),
  style('咖啡格调','烟棕马甲 · 领带和西裤',15,0x614338,0x20463d,0x49372c,8),
  style('暮绿翻领','墨绿 Polo 衫 · 浅卡其裤',10,0x25605b,0xe7c19f,0xceae82,9),
  style('飞驰 07 号','黑红球衣 · 红边运动裤',10,0x101820,0xeb423c,0x17191f,3),
  style('蓝莓小格','蓝紫格子衫 · 米灰直筒裤',11,0xc4caed,0x4b51a0,0xd4cbc2,4),
  style('木棉花开','胭脂条纹针织衫 · 象牙白长裤',8,0xfae2db,0xb73457,0xefe2cb,2),
]
export const shoes=[
  style('棕色便鞋','原色皮面 · 浅色鞋底',0,0x814428,0xb48b61,0xeee0cf,0),
  style('云白板鞋','白色鞋面 · 松绿后跟',6,0xfff6e3,0x137b6c,0xfdf9f1,1),
  style('海湾跑鞋','湖蓝网面 · 橙色鞋带',8,0x169ae3,0xff8126,0xf2f7f7,2),
  style('赤焰球鞋','红黑拼接 · 白色系带',9,0xe72023,0x16151e,0xfffaf0,3),
  style('黑糖乐福鞋','黑色皮面 · 金色横扣',10,0x201b22,0xeabe6f,0x332526,4),
  style('山野越野鞋','军绿鞋面 · 防滑深底',12,0x7e9438,0xd7f142,0x313129,2),
  style('杏仁奶咖','浅杏鞋面 · 焦糖横扣',7,0xf3cfab,0x9f542c,0x744330,4),
  style('莓果帆布鞋','莓紫鞋面 · 白色包头',8,0x9d579e,0xffdaee,0xf6efdb,3),
  style('午夜蓝板鞋','深蓝鞋面 · 黄褐胶底',7,0x203b68,0xf4e2c5,0xbb7240,1),
  style('红白帆布鞋','米白帆布 · 红边白色包头',6,0xf5e9cf,0xb72124,0xffffff,3),
  style('紫电跑鞋','葡萄紫拼色 · 荧光系带',9,0x5430ae,0xc4ed59,0xd3b7eb,2),
  style('可可皮鞋','深棕皮面 · 拉丝银扣',10,0x703922,0xe8dcd4,0x372722,4),
]
export const wardrobe={outfit:outfits,shoes}
const shop=(outfit:number[],shoes:number[]=[])=>({outfit,shoes})
// These are original game designs, with a different selection in each store.
const stock:Partial<Record<Tenant,Record<Slot,number[]>>>={
  anta:shop([19,16,9,12],[10,2,1,3]),erke:shop([12,5,16],[2,10,3,1]),
  warrior:shop([14,8,4],[9,8,7,1]),lining:shop([5,19,9,16],[3,10,2,8]),
  qiaodan:shop([19,12,5],[3,8,1,10]),goldlion:shop([15,17,16,18],[11,4]),
  hla:shop([16,18,6,7,15]),danny:shop([17,7,16,14]),knight:shop([14,18,7,6]),
  aijing:shop([16,21,10,13]),yoz:shop([4,21,10,6]),softjade:shop([13,16,7,18]),
  jane:shop([20,14,8,13]),lansitu:shop([7,4,20,18]),ajug:shop([14,20,21,10]),
  efantu:shop([21,6,20,10]),
  yishion:shop([4,8,6,7,14,1,2]),fashion:shop([8,10,13,6,1,2]),
  amonavis:shop([10,6,4,7]),mokin:shop([13,10,8,14]),shuijian:shop([10,4,13,6]),
  denim:shop([7,6,8,14]),outdoor:shop([11,9,7],[5,8,2]),
  nike:shop([5,9,14],[3,2,1,8]),adidas:shop([12,14,9,5],[2,1,8,3]),
  degrees:shop([9,5,12],[5,2,1]),sport:shop([9,14,12,5],[1,2,3,5]),
  jersey:shop([5,12,8],[3,8,2]),baby:shop([8,4,13],[7,1,2]),
  nbllp:shop([],[2,8,1,3,5]),dusto:shop([],[1,6,7,4,3,8]),shoes:shop([],[8,1,4,6,7,2]),
}
export const stockFor=(id:Tenant,slot:Slot)=>stock[id]?.[slot]??[]
export const ownedStyles=(s:Progress,slot:Slot)=>slot==='outfit'?s.owned:s.ownedShoes
export const clothingStores=(Object.keys(stock) as Tenant[]).filter(id=>stockFor(id,'outfit').length)
export const shoeStores=(Object.keys(stock) as Tenant[]).filter(id=>stockFor(id,'shoes').length)

// A fitting never calls this. Only an explicit purchase or change can mutate a save.
export function equip(s:Progress,slot:Slot,index:number,buy=false){
  if(!Number.isInteger(index)||(slot!=='outfit'&&slot!=='shoes'))return false
  const item=wardrobe[slot][index]
  if(!item)return false
  const owned=ownedStyles(s,slot)
  if(!owned.includes(index)){
    if(!buy||!item.price||s.coins<item.price)return false
    s.coins-=item.price
    owned.push(index)
  }
  s[slot]=index
  return true
}
