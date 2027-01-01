import { local } from '../geo/city.ts'
import { lingxing } from './academy.ts'
import { atGate, galleryEscalators, gates, gateStops, plazaPoint, threshold, wanda } from './wanda.ts'
import { mhEntrance, mhExitLane, mhSpaces } from './mhGarage.ts'
import { maohe, mhBanks, mhClaw, mhDoor, mhGlassDoor, mhPosition, mhRegister, mhShops, mhStreetView } from './maohe.ts'
import { jiayan, longxing, onPlaza, type Plaza } from './plazas.ts'
import { arena } from './kangjing.ts'
import { bridgeHead } from './jucheng.ts'
import { marketWalk } from './marketplaces.ts'
import { monument, platform, platformBoards } from './sites.ts'
import { drum, places, temple } from './town.ts'
import { checkSpot } from './garage.ts'
import { apparel, clawStart, footwear, inRoom, kartStart, shops, tenants } from './shops.ts'
import { basementBank, carEntrance, exitLane, floorName, landing, liftDoor, mallPosition, mallYaw } from './mallLevels.ts'
import { apart, distance, type Point } from './math.ts'

// Camera stops don't change quest, stamp or save identifiers. Keep their
// landing positions on the walkways and aim the travel camera along the view.
export type Viewpoint={name:string,desc:string,point:Point,yaw:number,pitch:number,portrait?:number}
const academy=(z:number)=>local(temple,temple.a,0,z)
// News stories and signs use several names for the same destinations.
// Keep a single pin, travel camera and saved name for each one.
const aliases=new Map([
  [maohe.name,['化州茂和购物中心','茂和广场','茂和商场','嘉荣购物广场','化州嘉荣','橘洲一号','橘洲壹号','橘州一号','茂和一号门','茂和1号门','MAOHE','JIARONG']],
  ['北京东三路望茂和',['茂和街景','茂和夜景','农业渠望茂和']],
  ['橘洲一号站',['H1','公交站','橘洲一号公交站','嘉荣公交站','茂和公交站']],
  ['茂和一楼门厅',['茂和中庭','茂和入口','茂和一层','茂和1F']],
  ['茂和东侧入口',['茂和东门','嘉荣东门']],
  ['茂和 2F · 苏宁易购',['苏宁家电','嘉荣苏宁','苏宁易购嘉荣广场店','退税商店']],
  ['茂和扶梯',['茂和自动扶梯','茂和上楼']],
  ['茂和直梯',['茂和电梯','茂和客梯','茂和3号梯']],
  ['茂和车库入口',['茂和购物中心停车场入口','茂和停车场入口','橘洲一号车库','茂和坡道','嘉荣停车场']],
  ['茂和地下停车场 B1',['茂和购物中心地下停车场','茂和B1','茂和负一层','茂和车库','茂和地下车库','茂和停车场','茂和车库出口']],
  ['茂和 B1 电梯厅',['茂和车库电梯','茂和停车场直梯']],
  ['茂和 B1 车位区',['茂和车位','茂和地下车位','茂和车库内景']],
  ['茂和二楼连廊',['茂和2F连廊','茂和二楼扶梯口']],
  ['茂和三楼候餐区',['茂和3F餐饮区','茂和火锅店门口','茂和按摩椅']],
  ['茂和嘉荣超市',['嘉荣购物','嘉荣超市化州店','茂和超市','SPAR']],
  ['嘉荣超市收银台',['茂和结账','茂和收银台','嘉荣结账']],
  ['茂和童乐汇',['古树益智童乐汇','茂和二楼','茂和2F','茂和儿童乐园','海洋球']],
  ['茂和观光梯',['茂和观光电梯','茂和玻璃电梯']],
  ['茂和 1F · 肯德基',['茂和KFC','化州肯德基','嘉荣肯德基']],
  ['茂和三楼娃娃机',['茂和红色娃娃机','茂和3F娃娃机','茂和三楼抓娃娃']],
  ['茂和抓娃娃',['茂和娃娃机','童乐汇抓娃娃']],
  ['中娱国际巨幕影城',['中娱影城','中娱国际影城','茂和电影院','茂和影院','茂和影城','茂和看电影','嘉荣影城','茂和三楼','茂和3F']],
  [jiayan.name,['嘉燕·文光天地','嘉燕悦江府','悦江府','文光新天地','嘉燕广场','化州文光广场','文光广场','JIAYAN','WENGUANG']],
  [longxing.name,['忠信广场','忠信百货','忠信百货广场','化州龙兴广场','龙信广场','龙兴购物广场','LONGXING']],
  ['文光 LED 影城',['文光LED影城','嘉燕影城','文光影城','嘉燕电影院','文光天地影城','嘉燕看电影']],
  ['东堤南路望嘉燕',['嘉燕街景','文光天地街景','文光公园望嘉燕']],
  ['北京桥东望龙兴',['龙兴夜景','北京桥龙兴','龙兴桥头']],
  ['北京东一路望龙兴',['龙兴街景','红宝石','龙兴路口']],
  ['文光天地中庭',['嘉燕中庭','文光天地入口','嘉燕入口']],
  ['嘉燕外广场',['嘉燕小吃','文光天地夜市','嘉燕美食']],
  ['龙兴惠顺多超市',['龙兴超市','惠顺多龙兴店','龙兴广场超市','忠信超市']],
  ['龙兴惠顺多收银台',['龙兴收银台','龙兴结账']],
  ['龙兴美食街',['龙兴夜市','龙兴广场美食街','龙兴嘉年华']],
  ['化州万达广场',['绿景万达','绿景国际花城','茂名化州万达广场','绿景万达广场','万达2号门','万达广场2号门','万达二号门']],
  ['万达广场1号门',['万达1号门','万达一号门','湖景路万达']],
  ['绿景佐阾购物中心',['绿景佐邻','绿景佐邻购物中心','佐阾广场','绿景ZOLL','绿景zoll']],
  ['罗州新墟',['罗州新圩','万达美食街']],
  ['万达中庭',['万达广场中庭','万达商场','万达一楼','万达1F']],
  ['万达扶梯',['绿景万达扶梯','万达自动扶梯','万达上楼','万达电扶梯']],
  ['万达直梯',['万达电梯','万达客梯']],
  ['万达二楼 · 服饰',['万达2F','万达2楼','万达二层','万达运动']],
  ['万达三楼 · 游乐',['万达3F','万达3楼','万达三层','万达游戏厅','万达亲子']],
  ['万达四楼 · 影城',['万达4F','万达4楼','万达四层','万达影城','万达电影院','万达美食']],
  ['万达 2F · 以纯',['服装店','服饰店','试穿','买衣服','换装','换衣服','试衣间','YISHION']],
  ['万达 1F · 耐克',['NIKE','运动服','时光运动']],
  ['万达 1F · 阿迪达斯',['ADIDAS','运动鞋','运动装备','买球鞋']],
  ['万达 1F · 361度',['361°','运动服','运动鞋']],
  ['万达 1F · NBLLP',['鞋店','轻步','试鞋']],
  ['万达 1F · 水云间',['女装','SHUI YUN JIAN']],
  ['万达 1F · 安踏',['ANTA','运动服饰','运动鞋店']],
  ['万达 1F · 鸿星尔克',['ERKE','运动鞋']],
  ['万达 1F · 李宁',['LINING','李宁运动']],
  ['万达 1F · 乔丹运动',['乔丹','QIAODAN']],
  ['万达 1F · 回力1927',['回力','帆布鞋','WARRIOR']],
  ['万达 1F · 小米',['MI','XIAOMI','小米之家']],
  ['万达 1F · 苹果手机专柜',['苹果','APPLE','IPHONE','手机店']],
  ['万达 1F · 荣耀',['HONOR']],
  ['万达 1F · 小真',['SOFTJADE']],
  ['万达 2F · 海澜之家',['HLA','男装','衬衫']],
  ['万达 2F · 金利来',['GOLDLION','2012铺','西装']],
  ['万达 2F · 骆克·骑士',['骆克骑士']],
  ['万达 1F · 华为',['数码体验','HUAWEI']],
  ['万达 2F · 大东',['DUSTO','大东鞋店','鞋店','买鞋','试鞋','换鞋','女鞋','鞋柜']],
  ['万达 2F · 海底捞优选店',['海底捞','海底捞火锅','捞派','万达海底捞','二楼火锅','番茄锅','鸳鸯锅','HAIDILAO']],
  ['万达 4F · 万达影城',['看电影','电影院','万达影院','买票选座','四楼影城','绿景万达影城','观影']],
  ['万达 4F · 嗨吃围炉',['万达美食','餐厅','四楼餐饮区','万达点餐','海鲜烤肉自助','吃饭','自助餐']],
  ['万达 4F · 海龙阁酒家',['白切鸡','山姜头乳鸽','柠檬猪手','化州粤菜','四楼海龙阁']],
  ['万达 4F · 东和烤肉',['炭炉烤肉']],
  ['万达 4F · 湛龙牛庄',['牛肉火锅','潮汕火锅']],
  ['万达 B2 · 3 号梯',['K区','B2K区','万达3号电梯','3号直梯','影城直梯']],
  ['万达车库入口',['绿景万达停车场入口','万达停车场','万达西北门','万达地下车库入口']],
  ['万达地下停车场 B1',['万达B1','万达负一楼','万达负一层','万达地下车库','万达充电站']],
  ['万达地下停车场 B2',['万达B2','万达负二楼','万达负二层','万达地下二层']],
  ['万达超市',['惠顺多超市','万达B1超市','惠顺多购物']],
  ['万达超市收银台',['万达结账','万达收银','超市结算']],
  ['万达卡丁车',['万达赛车','三楼卡丁车','卡丁车馆','KART']],
  ['万达抓娃娃',['娃娃机','夹娃娃','1号机长','抓娃娃机','三楼抓娃娃']],
  [places.arch.name,['民主街']],
  [places.show.name,['鉴江夜游','鉴江一号','乘画舫夜游','北京桥夜游']],
  ['北京桥',['北京大桥']],
  ['北京桥水幕',['北京大桥水幕']],
  ['宝山革命烈士纪念碑',['宝山烈士陵园','宝山烈士纪念碑','宝山纪念碑']],
])
// A numbered bay points at the aisle, even when a parked car fills it.
// Exact short codes (B03) must outrank the other garage's prefixes (B031).
export const mhParkingStops=mhSpaces.map(({x,z,dir,code,parked,access})=>({
  name:'茂和 '+code+' · B1 车位',code,point:mhPosition(x+dir*1.03,z+dir*4.21,-1),
  yaw:dir>0?-.08:Math.PI-.08,pitch:.268,
  desc:(parked?'此处停有车辆。':access?'无障碍车位。':'')+'目的地在车位旁的通道上。分区与编号为游戏设定。',
}))
const mhCodes=new Map(mhParkingStops.map(s=>[s.name,s.code]))
export function placeMatch(name:string,query:string){
  if(name===query)return 3
  const q=query.toUpperCase(),code=mhCodes.get(name)
  if(code){
    const id=q.replace(/\s/g,'')
    return id===code||id==='茂和'+code||id==='茂和车位'+code||id==='茂和B1'+code?3:0
  }
  return name.toUpperCase().includes(q)?2:aliases.get(name)?.some(alias=>alias.includes(q))?1:0
}
export function photoStop(p:Point){
  const nearby=(v:Viewpoint)=>!apart(p,v.point)&&distance(p,v.point)<2.5
  const bay=(p.y??0)<0?mhParkingStops.find(v=>!apart(p,v.point)&&distance(p,v.point)<1.32):undefined
  return bay??plazaStops.find(nearby)??mallStops.find(nearby)??shopStops.find(nearby)??viewpoints.find(nearby)
}

// These stops also carry a storey, which is lost in a longitude/latitude
// round-trip. They are searchable without stacking pins on the city map.
export const mallStops:Viewpoint[]=[
  {name:'万达扶梯',point:landing(galleryEscalators[1],1,0),yaw:mallYaw(Math.PI/2),pitch:-.12,
    desc:'首层中庭。走向绿色箭头或按 E 上楼，另一侧扶梯可下楼。三座中庭都连通 1F 至 4F。'},
  {name:'万达直梯',point:liftDoor(64,0),yaw:mallYaw(0),pitch:.015,
    desc:'在直梯门前按 E 或点屏幕提示选择楼层。可到 B2 至 4F。'},
  {name:'万达二楼 · 服饰',point:mallPosition(-34,1,1),yaw:mallYaw(-2.2),pitch:.035,
    desc:'走进服装店和大东试穿鞋服，沿回廊到中庭吃海底捞。'},
  {name:'万达三楼 · 游乐',point:mallPosition(-33,1,2),yaw:mallYaw(-2.23),pitch:.025,
    desc:'进游乐厅抓娃娃，穿过中庭去黄黑格旗的卡丁车馆。地图可分别搜索。'},
  {name:'万达四楼 · 影城',point:mallPosition(-29,1,3),yaw:mallYaw(-2.13),pitch:.015,
    desc:'沿回廊走进金色招牌的万达影城买票、选座看电影。旁边的嗨吃围炉可以点餐入座。'},
  {name:'万达 B2 · 3 号梯',point:liftDoor(-49,-2),yaw:mallYaw(0),pitch:-.15,
    desc:'K 区的 3 号梯可直达 4F，出电梯对面是万达影城和自助餐厅。'},
  {name:'万达地下扶梯',point:landing(basementBank,-1,0),yaw:mallYaw(-Math.PI/2),pitch:.31,
    desc:'1 号门一侧的地下扶梯可下到 B1、B2。反方向的扶梯可回商场。'},
  {name:'万达车库入口',point:carEntrance,yaw:mallYaw(-Math.PI/2),pitch:.1,
    desc:'西北门双向坡道。按 F 上车，直行进 B1，继续沿坡道到 B2。停稳按 F 下车，可搭直梯逛商场。'},
  {name:'万达地下停车场 B1',point:mallPosition(73,exitLane,-1),yaw:mallYaw(.5),pitch:.075,
    desc:'E 区充电位与直梯相邻。按 F 上车后沿出口车道直行回西北门。'},
  {name:'万达地下停车场 B2',point:mallPosition(-11,exitLane,-2),yaw:mallYaw(Math.PI/2),pitch:.09,
    desc:'按 F 上车，直行沿两段坡道驶出。步行到直梯可前往商场各层。'},
  {name:'万达超市',point:mallPosition(-79,11.56,-1),yaw:mallYaw(.14),pitch:.052,
    desc:'B1 惠顺多超市。进店按 E 选购商品，支持自助结算，也能带着购物篮走到收银台。'},
  {name:'万达超市收银台',point:mallPosition(checkSpot.x,checkSpot.z,-1),yaw:mallYaw(-.47),pitch:.086,
    desc:'惠顺多出口旁的收银区。核对购物篮、支付金币，商品会放进背包。'},
  {name:'万达卡丁车',point:mallPosition(kartStart.x,kartStart.z,2),yaw:mallYaw(0),pitch:.09,
    desc:'3F 卡丁车馆。走到观赛台按 E 或点提示，挑战两圈计时赛，完赛赚金币。'},
  {name:'万达抓娃娃',point:mallPosition(clawStart.x,clawStart.z,2),yaw:mallYaw(-2.943),pitch:.048,
    desc:'3F 游乐厅。按 E 或点提示控制夹爪，抓到的玩偶带回背包。'},
]

// Share map selections without moving the player or changing a parked car.
// Only known destinations can come from the URL.
const visitLinks=new Map([
  ['maohe',maohe.name],['jiarong',maohe.name],['mh-street','北京东三路望茂和'],['mh-bus','橘洲一号站'],
  ['mh-east','茂和东侧入口'],['mh-suning','茂和 2F · 苏宁易购'],
  ['mh-parking','茂和车库入口'],['mh-b1','茂和地下停车场 B1'],['mh-b1-lift','茂和 B1 电梯厅'],
  ['mh-hall','茂和一楼门厅'],['mh-lift','茂和直梯'],['mh-stairs','茂和扶梯'],
  ['mh-market','茂和嘉荣超市'],['mh-till','嘉荣超市收银台'],['mh-play','茂和童乐汇'],
  ['mh-bays','茂和 B1 车位区'],['mh-2f','茂和二楼连廊'],['mh-dining','茂和三楼候餐区'],
  ['mh-glass','茂和观光梯'],['mh-kfc','茂和 1F · 肯德基'],['mh-3f-claw','茂和三楼娃娃机'],
  ['mh-claw','茂和抓娃娃'],['mh-cinema','中娱国际巨幕影城'],
  ['mh-pot','茂和 3F · 椒王火锅'],['mh-gold','茂和 1F · 周大福'],['mh-gym','茂和 2F · 战辰健身'],
  ...mhShops.map((s,i):[string,string]=>['mh-shop-'+i,'茂和 '+(s.floor+1)+'F · '+s.name]),
  ['jiayan',jiayan.name],['wenguang',jiayan.name],['longxing',longxing.name],['zhongxin',longxing.name],
  ['wg-street','东堤南路望嘉燕'],['lx-bridge','北京桥东望龙兴'],['lx-street','北京东一路望龙兴'],
  ['wg-cinema','文光 LED 影城'],['wg-hall','文光天地中庭'],['wg-fair','嘉燕外广场'],
  ['lx-market','龙兴惠顺多超市'],['lx-till','龙兴惠顺多收银台'],['lx-fair','龙兴美食街'],
  ['fashion','万达 2F · 以纯'],['sports','万达 1F · 阿迪达斯'],['anta','万达 1F · 安踏'],['shoes','万达 2F · 大东'],['haidilao','万达 2F · 海底捞优选店'],
  ['cinema','万达 4F · 万达影城'],['dining','万达 4F · 嗨吃围炉'],['banquet','万达 4F · 海龙阁酒家'],['lift3','万达 B2 · 3 号梯'],
  ['kart','万达卡丁车'],['claw','万达抓娃娃'],['market','万达超市'],['parking','万达车库入口'],
])
export function linkedStop(id:string|null){
  if(!id)return
  const target=visitLinks.get(id)
  return viewpoints.find(v=>v.name===target)??plazaStops.find(v=>v.name===target)??
    mallStops.find(v=>v.name===target)??shopStops.find(v=>v.name===target)
}

// Search individual shop names without covering the city map in pins.
export const shopStops:Viewpoint[]=shops.filter(r=>r.id!=='race'&&r.id!=='arcade').map(r=>{
  const at=inRoom(r,0,Math.min(r.d*.36,3.21))
  return {name:'万达 '+floorName(r.floor)+' · '+tenants[r.id],point:mallPosition(at.x,at.z,r.floor),
    yaw:mallYaw(r.side>0?0:Math.PI),pitch:r.id==='cinema'?-.027:.062,
    desc:r.id==='cinema'?'4F 万达影城。按 E 或点提示，选原创短片、挑座位，再用游戏金币购票入场。':
      r.id==='haidilao'?'2F 中庭 · 海底捞优选店。按 E 或点提示，选锅底、饮品和桌位，坐下吃火锅。':
      apparel.includes(r.id)?floorName(r.floor)+' · 按 E 或点提示试穿'+(footwear.includes(r.id)?'鞋服':'新衣')+'。可转身看效果，买下后在背包里随时换装。':
      footwear.includes(r.id)?floorName(r.floor)+' · 按 E 或点提示试鞋，近看鞋面和鞋底。买下后可在背包里换鞋。':
      r.floor===3?'4F 餐饮区。按 E 或点提示选菜、选桌，用游戏金币点餐，坐下来品尝。':
        floorName(r.floor)+' 店内。沿柜台参观，按 E 或点屏幕提示互动。'}
})

function entrance(i:number){
  const g=gates[i],stop=gateStops[i],door=atGate(g,0,threshold)
  const point=plazaPoint(stop.x,stop.z),focus=plazaPoint(door.x,door.z)
  return {point,yaw:Math.atan2(focus.x-point.x,point.z-focus.z),pitch:i?-.202:-.213}
}
function view(site:Plaza,u:number,v:number,toU:number,toV:number,pitch:number){
  return {point:onPlaza(site,u,v),yaw:Math.atan2(toU-u,v-toV)-site.a,pitch}
}
// Additional stops remain searchable without stacking pins on the main
// landmarks. These also supply the local guides and the return route on tickets.
export const plazaStops:Viewpoint[]=[
  {name:'北京东三路望茂和',point:mhStreetView,yaw:.766,pitch:-.19,portrait:.64,
    desc:'从农业渠往东看北京东三路，圆弧大屏和红色屋顶字就在路口。按 E 或点互动可预览夜景、步行进商场。'},
  {name:'橘洲一号站',point:mhPosition(96.68,13.17),yaw:-1.211,pitch:-.112,portrait:.6,
    desc:'北京东三路北侧，H1 经过的公交站。沿人行道往西到 1 号门，往北从东侧入口进超市。'},
  {name:'茂和东侧入口',point:mhPosition(86.73,7.61),yaw:.387,pitch:-.19,portrait:.58,
    desc:'从橘洲一号站走到商场东侧，嘉荣收银台就在入口右手边。'},
  {name:'茂和一楼门厅',point:mhPosition(8.3,-8.5),yaw:.956,pitch:-.049,portrait:.62,
    desc:'从弧形雨棚下走进 1 号门。前方是珠宝柜，右边长廊通往扶梯和嘉荣超市。'},
  {name:'茂和观光梯',point:mhGlassDoor(0),yaw:Math.PI/2,pitch:-.226,
    desc:'按 E 或点互动可在一至三楼间乘梯。到地下停车场请使用商场内侧的 3 号直梯。'},
  {name:'茂和三楼娃娃机',point:mhPosition(mhClaw.x,mhClaw.z+2.88,2),yaw:0,pitch:.027,
    desc:'三楼直梯旁的红色娃娃机。按 E 或点互动试玩，抓到的玩偶收入背包。'},
  {name:'茂和扶梯',point:landing(mhBanks[0],1,0),yaw:Math.PI/2,pitch:-.24,
    desc:'跟随绿色箭头逐层上楼。到达后走回扶梯另一头，可再上层楼。'},
  {name:'茂和直梯',point:mhDoor(0),yaw:0,pitch:-.16,
    desc:'3 号梯，B1 至 3F 互通，按 E 或点互动选择楼层。'},
  {name:'茂和车库入口',point:mhEntrance,yaw:1.322,pitch:-.066,portrait:.4,
    desc:'京河东北路一侧。按 F 或点「开车」，沿绿色箭头直行下坡。下车后打开茂和导览去 B1 电梯厅。坡道位置为游戏推演。'},
  {name:'茂和地下停车场 B1',point:mhPosition(52,mhExitLane,-1),yaw:-Math.PI/2,pitch:.05,
    desc:'面朝出口，按 F 或点「开车」后直行上坡回到街面。下车可去电梯厅，地图「我的车位」可带你找回轿车。'},
  {name:'茂和 B1 车位区',point:mhPosition(51.94,-18.27,-1),yaw:1.366,pitch:.038,portrait:.6,
    desc:'B1 停车通道，白线划分车位。按 M 搜车位号（如 B03）可步行到相邻通道，也可从背包或地图返回爱车。'},
  {name:'茂和 B1 电梯厅',point:mhDoor(-1),yaw:0,pitch:-.086,
    desc:'跟随人行道到直梯前，按 E 或点互动选择 1F、2F、3F。中娱影城观影可领四小时停车券。'},
  {name:'茂和嘉荣超市',point:mhPosition(89.51,-16.72),yaw:.967,pitch:.012,portrait:.65,
    desc:'生鲜、熟食、化州特产等六区，单笔满 10 金币赠化州甜橙。可自助付款或到收银台结账。'},
  {name:'嘉荣超市收银台',point:mhRegister,yaw:Math.PI-.68,pitch:.057,
    desc:'靠近东侧出口。购物篮可跨店保留，付款后的商品在背包里。'},
  {name:'茂和二楼连廊',point:mhPosition(43.06,-16.02,1),yaw:-1.309,pitch:-.087,portrait:.69,
    desc:'二楼扶梯的西侧是童装和玩具，东侧通向健身区、家电卖场和童乐汇。'},
  {name:'茂和三楼候餐区',point:mhPosition(25.49,-24.17,2),yaw:-.551,pitch:.016,portrait:.55,
    desc:'三楼椒王火锅店外。红灯笼下是候餐椅，往 3 号梯方向还有按摩椅和红色娃娃机。'},
  {name:'茂和童乐汇',point:mhPosition(104.08,-17.43,1),yaw:.773,pitch:.114,portrait:.6,
    desc:'二楼的古树益智童乐汇，蓝黄滚筒、粉色海洋球池和一排可以试玩的娃娃机。'},
  {name:'茂和抓娃娃',point:mhPosition(91,-28.12,1),yaw:.11,pitch:.014,portrait:.66,
    desc:'在二楼娃娃机前按 E 或点互动试玩，抓到的玩偶收入背包。'},
  {name:'中娱国际巨幕影城',point:mhPosition(104,-20.3,2),yaw:.044,pitch:-.107,portrait:1.21,
    desc:'茂和三楼，可选厅选座、买票、看原创短片。中途离开可凭本店影票续看。'},
  ...mhShops.map(s=>({
    name:'茂和 '+(s.floor+1)+'F · '+s.name,point:mhPosition(s.x,s.z-s.side*(s.style==='appliances'?3.55:2.38),s.floor),yaw:s.a+.19,pitch:.035,
    desc:'茂和购物中心 · '+s.name+'。'+(s.style==='food'||s.style==='cafe'?'可买一份招牌餐点补充体力。':'可进店参观、拍照或打开商场导览。'),
  })),
  {name:'东堤南路望嘉燕',...view(jiayan,-43,57,-6,-5,-.211),portrait:.72,
    desc:'从文光公园一侧回望玻璃转角、悦江府高楼和南侧的尖顶商铺。'},
  {name:'北京桥东望龙兴',...view(longxing,-133.289,-81.708,-62,-13,-.113),portrait:.52,
    desc:'站在北京桥东端，顺着北京东一路看转角灯带。在相机里切到夜景，红色灯幕会沿街亮起。'},
  {name:'北京东一路望龙兴',...view(longxing,-105.775,67.945,-60,-14,-.106),portrait:.52,
    desc:'朝北京桥方向回望广场，寻找红宝石屋顶字、南侧大屏和街角招牌。'},
  {name:'文光天地中庭',...view(jiayan,14,18.9,14,-8,-.319),portrait:.7,
    desc:'影城白字下的玻璃门通往四层通高的中庭。向前走，进门按 E 可选座看原创短片。'},
  {name:'文光 LED 影城',...view(jiayan,14,-12,14,-33,-.292),portrait:.83,
    desc:'沿中庭走到影城售票区。按 E 选片、选座或凭本店的电影票续看。厅位和节目为游戏设计。'},
  {name:'嘉燕外广场',...view(jiayan,-55,-12.7,-58,-12.7,.015),
    desc:'小吃摊在大屏旁的广场上，走近摊位按 E 购买糖水、牛腩粉或簸箕炊。'},
  {name:'龙兴惠顺多超市',...view(longxing,1,-7.3,1,-22,.016),portrait:.51,
    desc:'从广场入口进店，按 E 挑选商品。两家惠顺多共用购物篮，结账后商品会放进背包。'},
  {name:'龙兴惠顺多收银台',...view(longxing,15,-7.39,15,-2.13,.013),portrait:.54,
    desc:'出口旁的收银区，按 E 查看购物篮、确认结账。'},
  {name:'龙兴美食街',...view(longxing,33.3,18.83,33.3,22,.028),
    desc:'外广场的小吃嘉年华。走到摊前按 E 买烤串、鱿鱼或柠檬茶。'},
]
export const viewpoints:Viewpoint[]=[
  {name:maohe.name,point:mhPosition(-1.37,16.28),yaw:.482,pitch:-.367,portrait:.75,
    desc:'北京东三路 18 号，橘洲一号裙楼。沿弧幕下的 1 号门步入三层商场，逛嘉荣、抓娃娃、看电影。按 E 或点互动打开导览。'},
  {name:jiayan.name,...view(jiayan,-57,23,-33,-8,-.248),portrait:.87,
    desc:'文光公园对面，玻璃转角亮起橘子和桥塔灯画。按 E 可导航到中庭、文光 LED 影城或小吃摊。'},
  {name:longxing.name,...view(longxing,-72,35,-37,-4,-.204),portrait:.85,
    desc:'北京桥东侧的原忠信百货。沿波浪形外墙走到惠顺多或外广场夜市，按 E 查看导览。'},
  {name:'化州万达广场',...entrance(0),
    desc:'金沙路边的 2 号门。穿过银色挑檐下的玻璃门，可以沿首层连廊走到另一端的 1 号门。'},
  {name:'万达广场1号门',...entrance(1),
    desc:'从湖景路口看向万达。左边是金沙路，沿右侧外墙走到转角可见罗州新墟。'},
  {name:'万达中庭',point:plazaPoint(-19.2,2.8),yaw:Math.PI/2-wanda.a-.126,pitch:-.265,
    desc:'首层中央的采光天井。走近扶梯乘到楼上，或在直梯门前选层。地图可搜「万达扶梯」「万达车库入口」。'},
  {name:'罗州新墟',point:plazaPoint(151,-29),yaw:-Math.PI/2-wanda.a,pitch:-.157,
    desc:'万达侧面的露天美食街。沿灯笼下的步道往里走，两边的商铺由二层连桥相接。'},
  {name:'绿景佐阾购物中心',point:plazaPoint(-188,111),yaw:Math.PI-wanda.a-.466,pitch:-.19,
    desc:'金沙路对面的金色弧形商场。站在棕榈树旁，可以看见绿景国际花城的住宅楼。转身过街就是万达 2 号门。'},
  {name:'孔子文化广场',point:{x:-591,z:422},yaw:-.132,pitch:-.058,
    desc:'从广场望向学宫。迎面是三座并列的石门，穿过中门可上状元桥。'},
  {name:'学宫棂星门',point:academy(lingxing.z+12),yaw:-temple.a,pitch:-.123,
    desc:'六根石柱围出三道入口。沿中轴往北，过泮池、穿大成门，到大成殿前集章。'},
  {name:'学宫泮池与状元桥',point:academy(55.32),yaw:-temple.a,pitch:-.045,
    desc:'状元桥自南向北横跨半月形的泮池。向两侧转动镜头，可以看见池中的倒影。'},
  {name:'文光塔夜市',point:local(marketWalk,marketWalk.a,-1.37,20),yaw:Math.PI+.094,pitch:-.217,
    desc:'凉亭到文光塔的江边小路。按 C 打开相机，再按 T 切换到夜景，看看塔灯和糖水摊。'},
  {name:'西堤路滨江步道',point:{x:-407.5,z:-478.21},yaw:1.612,pitch:.033,
    desc:'沿罗江南岸往东走，白色栏杆内侧是树荫和灯笼，前方通往民主桥。'},
  {name:'北京桥水幕',point:{x:-32.75,z:-977},yaw:.866,pitch:-.05,
    desc:'从北堤路望向北京桥的三道拱。按 C 打开相机，按 T 切到夜景，可以看桥下的彩色水幕和画舫。'},
  {name:'康景体育馆南门',point:{x:arena.x+6,z:arena.z+91},yaw:-.076,pitch:-.112,
    desc:'从府前路走进南门广场，弧形挑檐下是金色馆名。沿花槽之间的阶梯登上环廊，可绕场馆走一圈。'},
  {name:'宝山革命烈士纪念碑',point:{x:monument.x+11.6,z:monument.z},yaw:-Math.PI/2-.151,pitch:-.32,
    desc:'宝山公园山顶的纪念碑广场。正面和两侧的石阶通往高台，转身可沿林荫下的登山道下山。'},
  {name:'化州大桥东桥头',point:local(bridgeHead,bridgeHead.a,-13.83,-41),yaw:Math.PI-bridgeHead.a-.196,pitch:.014,
    desc:'站在桥南侧，往东看橘城中路的指路牌和两轮车等候区。'},
  {name:'化州站老站牌',point:local(platform,platform.a,platformBoards[1]-3.51,-7.487),yaw:.536-platform.a,pitch:.048,
    desc:'站台雨棚东侧的白色双柱站牌。走近可见旧式站名和米山、山底岭的方向箭头。'},
  {name:'鼓楼环岛',point:local(drum,drum.a,6.435,21.52),yaw:-drum.a-.291,pitch:-.181,
    desc:'中山路北端的路口。留意转盘车流，沿绿篱之间的小路穿过鼓楼门洞。'},
]
