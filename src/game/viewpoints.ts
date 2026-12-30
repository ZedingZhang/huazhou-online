import { local } from '../geo/city.ts'
import { lingxing } from './academy.ts'
import { atGate, gates, gateStops, plazaPoint, threshold, wanda } from './wanda.ts'
import { arena } from './kangjing.ts'
import { bridgeHead } from './jucheng.ts'
import { marketWalk } from './marketplaces.ts'
import { monument, platform, platformBoards } from './sites.ts'
import { drum, places, temple } from './town.ts'
import { distance, type Point } from './math.ts'

// Camera stops don't change quest, stamp or save identifiers. Keep their
// landing positions on the walkways and aim the travel camera along the view.
type Viewpoint={name:string,desc:string,point:Point,yaw:number,pitch:number}
const academy=(z:number)=>local(temple,temple.a,0,z)
// News stories and signs use several names for the same destinations.
// Keep a single pin, travel camera and saved name for each one.
const aliases=new Map([
  ['化州万达广场',['绿景万达','绿景国际花城','茂名化州万达广场','绿景万达广场','万达2号门','万达广场2号门','万达二号门']],
  ['万达广场1号门',['万达1号门','万达一号门','湖景路万达']],
  ['绿景佐阾购物中心',['绿景佐邻','绿景佐邻购物中心','佐阾广场','绿景ZOLL','绿景zoll']],
  ['罗州新墟',['罗州新圩','万达美食街']],
  ['万达中庭',['万达广场中庭','万达商场']],
  [places.arch.name,['民主街']],
  [places.show.name,['鉴江夜游','鉴江一号','乘画舫夜游','北京桥夜游']],
  ['北京桥',['北京大桥']],
  ['北京桥水幕',['北京大桥水幕']],
  ['宝山革命烈士纪念碑',['宝山烈士陵园','宝山烈士纪念碑','宝山纪念碑']],
])
export const placeMatch=(name:string,query:string)=>name===query?3:name.includes(query)?2:
  aliases.get(name)?.some(alias=>alias.includes(query))?1:0
export const photoStop=(p:Point)=>viewpoints.find(v=>distance(p,v.point)<2.5)

function entrance(i:number){
  const g=gates[i],stop=gateStops[i],door=atGate(g,0,threshold)
  const point=plazaPoint(stop.x,stop.z),focus=plazaPoint(door.x,door.z)
  return {point,yaw:Math.atan2(focus.x-point.x,point.z-focus.z),pitch:i?-.202:-.213}
}
export const viewpoints:Viewpoint[]=[
  {name:'化州万达广场',...entrance(0),
    desc:'金沙路边的 2 号门。穿过银色挑檐下的玻璃门，可以沿首层连廊走到另一端的 1 号门。'},
  {name:'万达广场1号门',...entrance(1),
    desc:'从湖景路口看向万达。左边是金沙路，沿右侧外墙走到转角可见罗州新墟。'},
  {name:'万达中庭',point:plazaPoint(-19.2,2.8),yaw:Math.PI/2-wanda.a-.126,pitch:-.265,
    desc:'首层中央的采光天井。抬头看玻璃穹顶，穿过环廊下的商铺，向两端的门厅走可回到街上。'},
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
