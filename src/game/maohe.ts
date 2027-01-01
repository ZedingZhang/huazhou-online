import { buildings, inside, type Line } from '../geo/city.ts'
import { galleryLevel, garageLevel } from './wanda.ts'
import { distance, type Point } from './math.ts'

// Beijing East Third Road runs obliquely along the shopfront. Coordinates
// here are metres east and south of the outside corner of the old podium.
// The 2020 opening photos and 2026 bus video show different fascia signs.
export const maohe={x:2236,z:-1163,a:0,name:'茂和购物中心'}
export const mhPoint=(p:Point)=>({x:p.x-maohe.x,z:p.z-maohe.z})
export const mhPosition=(x:number,z:number,floor=0):Point=>({x:x+maohe.x,z:z+maohe.z,y:floor*(floor<0?garageLevel:galleryLevel)})
export const mhLine=(pairs:number[][]):Line=>pairs.flatMap(([x,z])=>[x+maohe.x,z+maohe.z])
export const mhArc=(a:number,r=16)=>[16+r*Math.sin(a),-16+r*Math.cos(a)]
export const arcPanels=16
export const corner=Array.from({length:arcPanels+1},(_,i)=>mhArc((i/arcPanels-1)*Math.PI/2))
export const frontage=[[0,-44],...corner,[77,0],[82,-3],[133,-3],[133,-44]]
export const mhShell=mhLine(frontage)
export const mhYard=mhLine([[-3,-45],[-3,19.8],[137,10.6],[137,-45]])
export const nearMaohe=(p:Point)=>p.x>2232&&p.x<2374&&p.z> -1209&&p.z< -1142
export const atMaohe=(p:Point)=>nearMaohe(p)&&inside(p.x,p.z,mhYard)
// The viewpoint across the road offers the same guide, without moving
// the actual building, room labels or traffic limits into the street.
export const mhStreetView=mhPosition(-16.51,34.64)
export const atMaoheGuide=(p:Point)=>atMaohe(p)||distance(p,mhStreetView)<3.5
export const mhDeck=mhLine([[0,-44],[0,-3],[133,-3],[133,-44]])
export const inMaohe=(p:Point)=>nearMaohe(p)&&inside(p.x,p.z,(p.y??0)<0?mhDeck:mhShell)
// Retain the originals for the reference map, including the low infill
// along the pavement. Neighbouring residential towers remain intact.
const plots=new Set([16737,19401,20981,20982,20983,20984,20985,38834])
export const mhReplaced=(id:number)=>plots.has(id)
export const mhOriginal=buildings.filter(b=>mhReplaced(b.id)).map(b=>b.p)
export const mhFloors=[0,1,2],mhLevels=[-1,...mhFloors]
export const mhDirectory=['珠宝 · 数码 · 嘉荣超市','家电 · 健身 · 童乐汇','餐饮 · 中娱国际巨幕影城']
export const mhLevelName=(floor:number)=>floor<0?'地下停车场 · 取车':mhDirectory[floor]
export const mhBanks=[{x:30.5,z:-20,from:0,to:2,maohe:true}]
export const mhLift=42
export const mhGlass={x:16.83,z:-19.91,w:3.58,d:3.64}
export const mhGlassDoor=(floor:number)=>mhPosition(mhGlass.x-3.95,mhGlass.z,floor)
export const mhClaw={x:37.6,z:-26.42}
export const mhDoor=(floor:number)=>mhPosition(mhLift,-24.5,floor)
const eastEntry=87

// Segments ordered around the envelope. Removing a pane removes its
// collision and leaves the overhead spandrel on the upper levels.
export function panel(u:number[],v:number[]){
  const dx=v[0]-u[0],dz=v[1]-u[1]
  return {x:(v[0]+u[0])/2,z:(v[1]+u[1])/2,w:Math.hypot(dx,dz),a:Math.atan2(-dz,dx)}
}
const edges=[[0,-44],...corner,[77,0],[82,-3],[eastEntry-4.4,-3],[eastEntry+4.4,-3],[133,-3],[133,-44]]
export const mhWalls=edges.map((p,i)=>({
  ...panel(p,edges[(i+1)%edges.length]),
  curved:i>=1&&i<=arcPanels,door:i>=7&&i<=10||i===arcPanels+4,
  back:i>=edges.length-2,
}))
export const mhShelves=[0,1,2,3,4,5].flatMap((section,k)=>{
  const x=93+k*6.7,w=k<3?2.4:1.68
  return [-22.8,-35.2].map(z=>({x,z,w,d:7.12,section}))
})
export const mhTills=[94,98,102,106,110]
export const mhRegister=mhPosition(100,-11.8)
export const mhMarket=(x:number,z:number)=>x>81&&z< -6.5
export const mhCheckout=(x:number,z:number)=>x>91&&x<113&&z> -15.8
export const mhSection=(x:number)=>Math.min(5,Math.max(0,Math.round((x-93)/6.7)))

// The tenant mix combines the opening directory with later unit listings.
// Individual bays are approximate. South and north storefronts face one
// another across the same uninterrupted gallery on all three storeys.
type Style='jewels'|'tech'|'fashion'|'fitness'|'food'|'cafe'|'home'|'kids'|'toys'|'appliances'
function bay(floor:number,left:number,right:number,side:1|-1,name:string,style:Style,color:number){
  const z=side===1?-28:-12,depth=side===1?(!floor&&left===1?5.22:16):left>=82?9:12
  return {floor,left,right,side,name,style,color,x:(left+right)/2,z,w:right-left,d:depth,a:side===1?0:Math.PI}
}
export type MhBay=ReturnType<typeof bay>
export const mhShops=[
  bay(0,1,24,1,'周大福','jewels',0x9f1325),
  bay(0,24,39,1,'六福珠宝','jewels',0x312621),
  bay(0,45,57,1,'华为','tech',0xe6e4e0),
  bay(0,57,69,1,'绿米智能家居','home',0x173d48),
  bay(0,69,81,1,'彩维依','fashion',0xe8d5bd),
  bay(0,38,58,-1,'星巴克','cafe',0x115644),
  bay(0,58,76,-1,'米小姐肉蟹煲','food',0xaa371b),
  bay(1,1,23,1,'巴拉巴拉','kids',0xf8c130),
  bay(1,23,39,1,'童趣玩具','toys',0x2497a8),
  bay(1,45,81,1,'战辰健身','fitness',0x262f3b),
  bay(1,19,42,-1,'小咪熊童装','kids',0xf38865),
  bay(1,42,76,-1,'苏宁易购','appliances',0xffbb18),
  bay(2,1,39,1,'椒王火锅','food',0xa62716),
  bay(2,45,81,1,'贵族牛排','food',0x4e2522),
  bay(2,19,47,-1,'客满堂','food',0x985217),
  bay(2,47,76,-1,'糖水铺','cafe',0x28756e),
  bay(0,19,38,-1,'肯德基','food',0xac1025),
]
export const shopHere=(f:number,x:number,z:number)=>mhShops.find(s=>s.floor===f&&x>s.left&&x<s.right&&(s.z-z)*s.side>0&&(s.z-z)*s.side<=s.d)
export const mhCinema=(x:number,z:number)=>x>81&&z< -9
export const craneRow=[84,86,88,90,92,94,96,98]
export const pit={x:116,z:-29,w:25,d:19}
export const mhArcade=(x:number,z:number)=>x>81&&x<101&&z< -24&&z> -35
// Fits between the two one-way alignments of Beijing East Third Road.
// Leave the two Jinghe junctions and the approach to the bus stop open.
export const medians=[[-34,-19],[2,13],[22,73],[95,100],[115,149]].map(([l,r])=>{
  const x=(l+r)/2
  return {x,z:32.56-.069*x,a:.069,w:r-l,d:4.09}
})
const busX=87
export const curb=(x:number)=>20.34-.066*x
export const mhBus={x:busX,z:curb(busX)-2.7,a:.066}
export const streetTrees=[6,22,38,54,70,101,117,132].map(x=>({x,z:curb(x)-1.85}))
export const bikeBays=[26,58,109].flatMap(u=>Array.from({length:7},(_,k)=>{
  const x=u+k*1.28
  return {x,z:curb(x)-5.14,a:2.75+.08*(k%3)}
}))
// Aerial footage shows short rows of nose-in parking along the shops.
// Keep the avenue's tactile path, the bus stop and both doors clear.
export const mhForecourt=[25,28,31,34,37,40,51,54,57,60,63,66,101,104,128,131].map((x,i)=>({
  x,z:x<35?7.92:x>=57&&x<=66?7.66:curb(x)-7.18,a:.066+(i%4===0?0:Math.PI),parked:i%7!==2,
}))
export const planters=[16,46,72,123].map(x=>({x,z:curb(x)-7.6}))
export const posts=[2,6,10,14,18,22,78,82,92,96].map(x=>({x,z:x<24?6.15:3.45}))
export const mhPaths=[
  [[-2,4],[9,-7],[12,-20],[14,-24],[22,-24],[39,-24],[55,-20],[86,-20],[86,-38]],
  [[17,-16],[86,-16],[101,-16],[101,-9]],
  [[87,9],[87,-19]],
  [[2,4],[53,4],[87,1],[134,1]],
  [[0,15],[22,12],[23,4.32],[72,4.32],[87,7],[99,2],[119,2]],
].map(mhLine)
export const mhWalks=[
  [[-1,7],[6,-4],[12,-11],[12.8,-18],[13.5,-23.42],[19,-23.58],[35,-24],[39,-23],[73,-23],[83,-20],[87,-15],[87,3]],
  [[3,3],[27,3],[68,3],[92,1],[131,1]],
  [[84,9],[85,-15],[87,-28],[96,-29],[102,-29],[102,-17]],
].map(mhLine)

// Display cases, tables and queue barriers share a footprint with their
// rendered counterparts. Leave at least one route through each shop.
export const bayDoor=5.4
type Fixture='case'|'island'|'rail'|'shelf'|'toy'|'trainer'|'desk'|'table'|'kid'|'plant'|'pillar'|'sofa'|'ticket'|'popcorn'|'claw'|'pool'|'counter'|'screen'|'poster'|'pad'|'fridge'|'washer'|'rice'|'banner'|'displayWall'|'chair'|'massage'|'bar'|'host'|'bangles'|'weights'|'locker'|'kiosk'
export type MhFixture={kind:Fixture,floor:number,x:number,z:number,w:number,d:number,h:number,a:number,shop?:MhBay}
export const mhFixtures:MhFixture[]=[]
function fixture(kind:Fixture,floor:number,x:number,z:number,w:number,d:number,h:number,a=0,shop?:MhBay){
  mhFixtures.push({kind,floor,x,z,w,d,h,a,shop})
}
for(const s of mhShops){
  const {x,z,w,d,side,style,floor,a}=s
  const here=(kind:Fixture,u:number,v:number,width:number,depth:number,h:number)=>
    fixture(kind,floor,x+u,z-side*v,width,depth,h,a,s)
  if(s.name==='椒王火锅'){
    here('bar',0,7.53,2.69,4.05,1.21)
    here('host',3.87,1.33,1.9,1.22,1.22)
  }
  if(s.name==='肯德基')for(const dir of [-1,1])here('kiosk',dir*1.526,5.35,.747,.51,2.08)
  if(s.name==='六福珠宝')fixture('bangles',0,25.74,-27.24,3.26,.298,3.94,-.491,s)
  if(style==='fitness')for(const dir of [-1,1]){
    here('weights',dir*13.689,6.38,1.74,9.21,1.145)
    here('locker',dir*10.11,14.96,7.48,1.02,2.58)
  }
  const food=style==='cafe'||style==='food',wide=w>23
  if(style==='appliances'){
    // Keep a clear sightline from the gallery to the refund sign.
    for(const dir of [-1,1]){
      for(const u of [5.3,12.3]){
        here(dir<0?'washer':'rice',dir*u,3.7,5.31,1.33,1.48)
        here('fridge',dir*u,8.73,5.43,1.24,2.359)
      }
    }
    here('desk',0,9.48,3.64,1.22,1.14)
    continue
  }
  if(food||style==='fitness')here('desk',0,d-2,Math.min(10,w*.48),1.16,1.09)
  else here('shelf',0,d-(d<6?.55:.92),w-2,d<6?.78:1.3,2.61)
  for(const dir of [-1,1]){
    const u=dir*w*.27
    if(food){
      for(const v of [3.25,7.45,...(d>13?[11.4]:[])]){
        here('table',u,v,3.06,1.52,1.18)
        if(wide)here('table',dir*w*.12,v,3.06,1.52,1.18)
      }
    }else if(style==='fitness'){
      for(const v of [4,9])for(const k of [0,2.2,4.4,6.6])here('trainer',dir*(4+k),v,1.29,2.6,1.54)
    }else{
      const kind=style==='jewels'?'case':style==='tech'?'island':style==='fashion'?'rail':style==='kids'?'kid':style==='toys'?'toy':'shelf'
      for(const v of d<6?[2.05]:[3.2,d-4.8])here(kind,u,v,Math.min(5.4,w*.31),1.29,kind==='rail'||kind==='shelf'?1.87:kind==='toy'||kind==='kid'?1.42:1.17)
    }
  }
}
for(const f of mhFloors){
  if(f)fixture('banner',f,18.71,-6.5,.43,8.65,4.4)
  for(const x of [5,17,45,56.5,f?76:79]){
    for(const z of [-26.9,-13.1])if(z< -20||x!==5&&(f||x!==17))fixture('pillar',f,x,z,1.01,1.01,6)
  }
  for(const x of [51,69]){
    fixture('sofa',f,x,-20,4.71,1.49,.96)
    for(const dir of [-1,1])fixture('plant',f,x+dir*3.11,-20,1.08,1.08,1.7)
  }
  for(const x of [8,17])fixture('plant',f,x,-24.91,1.18,1.18,1.92)
  if(f){
    fixture('sofa',f,7,-13,1.6,5,.91)
    fixture('plant',f,7,-16.74,1.18,1.18,1.96)
  }
}
// The claw machine is on the lift side of the 3F waiting area.
fixture('claw',2,mhClaw.x,mhClaw.z,1.8,2.04,2.63)
for(const x of [28.88,30.56,32.24,33.92])fixture('massage',2,x,-26.32,1.51,2.17,1.46)
for(const x of [8,9,10,11,12,13,14,15,24,25,26])fixture('chair',2,x,-27.282,.865,.831,1.09)
fixture('displayWall',0,106,-42.89,47.51,1.36,2.631)
for(const x of mhTills)fixture('counter',0,x,-11.8,1.53,3.1,1.25)
for(const x of craneRow)fixture('claw',1,x,-32.55,1.8,2.04,2.63)
for(const x of [83,99.9,130.5])fixture('pad',1,x,-17.3,1.41,1.41,5.61)
fixture('pool',1,pit.x,pit.z,pit.w,pit.d,1.16)
for(const x of [88,97,106,115,124]){
  fixture('sofa',1,x,-7.3,5.95,1.57,1.05)
  fixture('sofa',2,x,-7.3,5.95,1.57,1.05)
  if(x>98)fixture('sofa',1,x,-15,5.44,1.27,.92)
  fixture('plant',1,x+4.4,-7.3,1.12,1.12,2.15)
  fixture('plant',2,x+4.4,-7.3,1.12,1.12,2.15)
}
for(let i=0;i<8;i++)fixture('screen',2,84.52+i*6.3,-42,6.244,3.9,5.64)
fixture('poster',2,86.454,-34.78,10.651,.486,4.2)
fixture('ticket',2,105,-30,18,2.2,1.23)
fixture('popcorn',2,124,-30,9,2.26,1.47)
for(const x of [89,105,121])fixture('sofa',2,x,-16,6.38,1.53,1.17)
