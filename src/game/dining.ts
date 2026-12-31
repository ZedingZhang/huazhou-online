import type { Progress } from './progress.ts'
import { fixtures, seatedDining, shops, type Fixture, type Shop, type Tenant } from './shops.ts'

// The kitchen, menu illustrations and place settings use the same dishes.
export type Plating='pot'|'fish'|'grill'|'platter'|'noodles'|'pizza'|'dim'|'ice'|'soup'|'tea'|'bun'
type Recipe='seafood'|'mushrooms'|'beef'|'meatballs'|'tofu'|'chilled'|'beans'|'chicken'|'pigeon'|'trotter'|'duo'|'tomato'|'quarters'
function dish(name:string,plate:Plating,price:number,color:number,detail:string,recipe?:Recipe){
  return {name,plate,price,color,detail,recipe}
}
export type Dish=ReturnType<typeof dish>
const menus:Partial<Record<Tenant,Dish[]>>={
  haidilao:[
    dish('番茄麻辣鸳鸯锅','pot',8,0xe94422,'肥牛卷 · 鸭血 · 藕片','duo'),
    dish('浓香番茄锅','pot',6,0xf86739,'捞派虾滑 · 番茄 · 金针菇','tomato'),
    dish('四宫格小聚','pot',10,0xe8b455,'麻辣 · 番茄 · 菌汤 · 清水','quarters')],
  buffet:[
    dish('海鲜小火锅','pot',8,0xf66836,'鲜虾 · 青口 · 时蔬','seafood'),
    dish('炭烤双拼','grill',7,0xb64e2c,'牛小排 · 烤玉米'),
    dish('菌菇清汤锅','pot',5,0xe7bb68,'香菇 · 豆腐 · 菜心','mushrooms')],
  fish:[dish('鲜青椒烤鱼','fish',8,0x75a938,'青花椒 · 莲藕片'),dish('蒜香烤鱼','fish',7,0xf3b442,'金蒜 · 豆芽'),dish('香辣烤鱼','fish',8,0xdf3d20,'干辣椒 · 花生碎')],
  hotpot:[dish('鲜牛肉锅','pot',8,0xcd4740,'吊龙 · 牛肉丸','beef'),dish('潮汕丸子锅','pot',6,0xe2a274,'鱼丸 · 白萝卜','meatballs')],
  cuifish:[dish('豆花鲜鱼锅','pot',6,0xeeba55,'鱼片 · 豆花','tofu'),dish('鲜椒香鱼','fish',7,0xf46932,'鲜椒 · 香芹')],
  rice:[dish('酸汤肥牛米线','noodles',6,0xf49130,'番茄 · 肥牛'),dish('原味过桥米线','noodles',5,0xeec37a,'鸡汤 · 青菜')],
  pizza:[dish('田园披萨','pizza',6,0x75aa42,'玉米 · 青椒'),dish('香肠芝心披萨','pizza',7,0xd44721,'红肠 · 芝士')],
  grill:[dish('炭烤牛肋条','grill',7,0x9b4223,'洋葱 · 彩椒'),dish('蜜汁鸡排','grill',5,0xee963d,'蜂蜜 · 芝麻')],
  meal:[dish('虾饺皇','dim',6,0xffcaa2,'鲜虾 · 笋粒'),dish('蟹籽烧卖','dim',5,0xf3c949,'蟹籽 · 香菇')],
  ice:[dish('双球草莓','ice',3,0xf68092,'草莓 · 牛奶'),dish('薄荷巧克力','ice',3,0x63ceab,'薄荷 · 黑巧')],
  dim:[dish('鲜虾红米肠','dim',6,0xe46845,'红米 · 脆皮虾'),dish('水晶粉果','dim',4,0xf7e5c4,'沙葛 · 花生')],
  steak:[dish('黑椒牛扒','grill',8,0x893b23,'黑胡椒 · 牛柳'),dish('香煎鳕鱼','fish',7,0xf2b351,'黄油 · 柠檬')],
  coffee:[dish('橙香咖啡','tea',4,0x88462a,'橙皮 · 冰美式'),dish('拿铁配奶包','bun',5,0xc78643,'鲜奶 · 小餐包')],
  bakery:[dish('菠萝油','bun',4,0xf2ab38,'黄油 · 酥皮'),dish('紫薯包','bun',3,0xaf75b5,'紫薯 · 椰蓉')],
  noodles:[dish('化州牛腩粉','noodles',5,0xad582c,'牛腩 · 河粉 · 香菜'),dish('牛杂汤粉','noodles',5,0xcd8c56,'牛杂 · 萝卜')],
  dessert:[dish('椰奶清补凉','soup',4,0xf5e6cb,'椰奶 · 西瓜 · 莲子','chilled'),dish('陈皮红豆沙','soup',3,0x943d40,'陈皮 · 红豆','beans')],
  tea:[dish('鲜橙果茶','tea',4,0xff9a26,'橙片 · 绿茶'),dish('芝士葡萄','tea',4,0x985a9d,'葡萄 · 奶盖')],
  banquet:[
    dish('香油白切鸡','platter',7,0xf5c86a,'葱姜 · 香油','chicken'),
    dish('山姜头乳鸽','platter',8,0xab4b24,'山姜头 · 乳鸽','pigeon'),
    dish('柠檬猪手','platter',6,0xe48355,'柠檬 · 红椒','trotter')],
}
export const drinks=[
  {name:'温水',price:0,color:0xbbe9e7},{name:'橘红茶',price:1,color:0xd67b35},{name:'荔枝冰饮',price:2,color:0xf28b96},
]
export const courses=(id:Tenant)=>menus[id]??[]
export const restaurant=(id:Tenant)=>shops.find(r=>seatedDining(r)&&r.id===id&&menus[id])
export const tables=(r:Shop)=>fixtures(r).filter(f=>f.kind==='table').sort((a,b)=>a.t-b.t||a.u-b.u)
export function tableLabel(r:Shop,index:number){
  const {u,t,w}=tables(r)[index]
  if(r.id==='haidilao')return (index+1)+' 号桌 · '+(u<0?'左':'右')+(t>6?'里':'前')+(Math.abs(u)>8?'窗边':'走道')
  return (index+1)+' 号桌 · '+(u<0?'左':'右')+(w<2?'单座':t>6?'里侧':'临廊')
}
// One seat on the outer side of each table. Narrow counters have no
// second banquette. Both the mesh and the sitting pose use these offsets.
export function seating(f:Fixture){
  const single=f.w<2,side=Math.sign(f.u)
  return {side,single,seat:side*(single?.492:1.073),top:single?-side*.367:0}
}
export const bites=4
export type Selection={place:Tenant,main:number,drink:number,table:number}
export type Order=Selection & {eaten:number}
export function price({place,main,drink}:Selection){
  return courses(place)[main].price+drinks[drink].price
}
function valid(o:Selection){
  const shop=restaurant(o.place)
  return !!shop&&Number.isInteger(o.table)&&!!tables(shop)[o.table]&&Number.isInteger(o.main)&&
    !!courses(o.place)[o.main]&&Number.isInteger(o.drink)&&!!drinks[o.drink]
}
export function readOrder(o?:Order):Order|undefined{
  if(!o||!valid(o)||!Number.isInteger(o.eaten)||o.eaten<0||o.eaten>=bites)return
  const {place,main,drink,table,eaten}=o
  return {place,main,drink,table,eaten}
}
export function orderMeal(s:Progress,choice:Selection){
  if(s.outing.order||!valid(choice)||s.coins<price(choice))return false
  const {place,main,drink,table}=choice
  s.coins-=price(choice)
  s.outing.order={place,main,drink,table,eaten:0}
  return true
}
export function cancelOrder(s:Progress){
  const order=s.outing.order
  if(!order||order.eaten)return false
  s.coins+=price(order)
  delete s.outing.order
  return true
}
export function taste(s:Progress,order:Order){
  if(s.outing.order!==order||order.eaten>=bites)return false
  order.eaten++
  s.energy=Math.min(100,s.energy+25)
  if(order.eaten===bites){
    s.boost=95
    s.outing.meals=Math.min(999999,s.outing.meals+1)
    delete s.outing.order
  }
  return true
}
