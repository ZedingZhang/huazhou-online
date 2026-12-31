import { clothingStores, shoeStores } from './wardrobe.ts'
import type { Point } from './math.ts'

// Horizontal bays in mall coordinates. A bay is cut out of the building
// on all four levels. Its individual shop partitions can vary by floor.
const retailBay=(left:number,right:number,z:number,depth:number)=>({left,right,z,depth})
export const bays=[
  retailBay(-73,-25,-8.5,13),retailBay(25,73,-8.5,13),
  retailBay(-73,-52,8.5,12),retailBay(-46,-25,8.5,12),
  retailBay(25,61,8.5,26),retailBay(67,73,8.5,9),
  retailBay(-16,16,17,10),retailBay(-16,16,-17,4.8),
  retailBay(-102,-84,-17,9),retailBay(84,102,-17,4.8),
  retailBay(-99,-84,17,9),retailBay(84,100,17,9),
]

export function shopOutline(path:Point[]){
  const outline:Point[]=[]
  for(const [i,p] of path.entries()){
    outline.push(p)
    const next=path[i+1]
    if(next?.z!==p.z)continue
    for(const {left,right,z,depth} of bays)if(z===p.z&&left>=p.x&&right<=next.x){
      const back=z+Math.sign(z)*depth
      if(left!==p.x)outline.push({x:left,z})
      outline.push({x:left,z:back},{x:right,z:back})
      if(right!==next.x)outline.push({x:right,z})
    }
  }
  return outline
}

export const tenants={
  yishion:'以纯',nike:'耐克',adidas:'阿迪达斯',degrees:'361度',nbllp:'NBLLP',dusto:'大东',
  amonavis:'AMONAVIS',mokin:'mokin',shuijian:'水云间',huawei:'华为',haidilao:'海底捞优选店',
  anta:'安踏',erke:'鸿星尔克',warrior:'回力1927',lining:'李宁',qiaodan:'乔丹运动',
  yoz:'优主义',softjade:'小真',aijing:'爱境',jane:'简潮',lansitu:'兰思图',
  hla:'海澜之家',danny:'丹豪尼',knight:'骆克·骑士',ajug:'AJUG',goldlion:'金利来',efantu:'衣梵图',
  chinaGold:'中国黄金',starbucks:'星巴克',molly:'茉莉奶白',passion:'派森健身',
  xiaomi:'小米',vivo:'vivo',oppo:'OPPO',apple:'苹果手机专柜',honor:'荣耀',
  gold:'永信珠宝',cosmetics:'花间美妆',fashion:'南方服饰',sport:'时光运动',shoes:'轻步',
  cafe:'小城茶饮',bakery:'面包烘焙',baby:'童装童鞋',book:'花城书局',toys:'宝贝王',
  arcade:'1 号机长',race:'卡丁车',cinema:'万达影城',meal:'广府点心',grill:'东和烤肉',
  noodles:'化州牛腩粉',gifts:'创意生活',digital:'数码体验',denim:'牛仔工坊',tea:'喜茶',
  fish:'探鱼',jersey:'运动装备',kids:'童趣乐园',dessert:'化州糖水',pizza:'手作披萨',
  jewelry:'金饰工坊',skincare:'香氛护理',outdoor:'户外旅行',snacks:'零食铺',coffee:'咖啡工坊',
  bags:'箱包皮具',home:'家居生活',hotpot:'湛龙牛庄',dim:'粤式茶点',banquet:'海龙阁酒家',
  cuifish:'萃渔',steak:'铁板烧',ice:'冰淇淋',rice:'大鼓米线',art:'文具美术',buffet:'嗨吃围炉',
} as const
export type Tenant=keyof typeof tenants

// Use mixes seen in the walkthroughs. Dimensions and neighbouring units
// are compressed for the playable floor plate, not a surveyed tenant list.
const mix:Tenant[][][]=[
  [['anta','nike','adidas','nbllp','lining'],['cosmetics','mokin','amonavis','softjade','yoz'],
    ['gold','chinaGold'],['erke','warrior'],['degrees','huawei','shuijian'],['ice'],
    ['qiaodan','molly','xiaomi'],['apple','honor','vivo'],['starbucks','tea'],['oppo','skincare'],['aijing','lansitu'],['jane','gifts']],
  [['goldlion','hla','yishion','fashion'],['ajug','shoes','baby','knight'],['home','book'],['danny','gifts'],
    ['sport','efantu','dusto'],['ice'],['haidilao'],['cosmetics','jewelry','tea'],['outdoor','bags'],['art','snacks'],['coffee','denim'],['passion']],
  [['arcade','kids'],['toys','baby','art'],['gifts'],['home'],
    ['race'],['ice'],['book','fashion'],['bakery','cafe'],['shoes'],['snacks'],['dessert'],['sport']],
  [['buffet','cinema'],['hotpot','cuifish','pizza'],['rice'],['fish'],
    ['grill','meal'],['ice'],['dim','steak'],['coffee','bakery'],['noodles'],['dessert'],['tea'],['banquet']],
]

export type Shop={id:Tenant,floor:number,x:number,z:number,w:number,d:number,side:number,door:number}
export const shops:Shop[]=mix.flatMap((floorMix,floor)=>floorMix.flatMap((list,i)=>{
  const {left,right,z,depth}=bays[i]
  // Offset the entrance of AMONAVIS from the basement escalator landing.
  const widths=list[0]==='buffet'?[19,29]:list[0]==='arcade'?[32,16]:
    list[0]==='sport'?[14,10,12]:floor===0&&i===1?[11,11,10,8,8]:list.map(()=>(right-left)/list.length)
  let u=left
  return list.map((id,j)=>{
    const w=widths[j],x=u+w/2
    u+=w
    const open=id==='haidilao'||id==='dusto'||id==='adidas'||id==='race'||id==='arcade'||id==='cinema'||id==='buffet'||id==='cuifish'
    const door=open?w-1.5:id==='fish'?5.54:id==='rice'?7.84:Math.min(w-.94,Math.max(4.2,w*.57))
    return {id,floor,x,z,w,d:id==='race'?depth:Math.min(depth,13),side:Math.sign(z),door}
  })
}))
export const seatedDining=(r:Shop)=>r.id==='haidilao'||(r.floor===3&&r.id!=='cinema')
export const shopAt=(p:Point,floor:number)=>shops.find(r=>r.floor===floor&&Math.abs(p.x-r.x)<r.w/2&&
  (p.z-r.z)*r.side>=0&&(p.z-r.z)*r.side<r.d)
export const inRoom=(r:Shop,u:number,depth:number)=>({x:r.x-u*r.side,z:r.z+r.side*depth})
export const room=(id:Tenant,floor:number)=>shops.find(r=>r.id===id&&r.floor===floor)!
export const kartClub=room('race',2),arcadeHall=room('arcade',2)

export type FixtureKind='rail'|'shelf'|'showcase'|'table'|'counter'|'track'|'bleacher'|'machine'|'bank'|'screen'|'bar'|'fashion'|'sport'|'play'|'lounge'|'kiosk'|'tickets'|'curved'|'bench'|'queue'|'welcome'|'sauce'|'drinks'|'produce'|'nails'|'post'
  |'window'|'tryOn'|'shoeRack'|'clothingRack'|'till'|'folded'|'ottoman'|'shoeIsland'|'console'|'jog'|'weights'|'sofa'|'bed'
export type Fixture={kind:FixtureKind,u:number,t:number,w:number,d:number}
export const eateries:Tenant[]=['starbucks','molly','haidilao','meal','grill','noodles','fish','pizza','buffet','cuifish','hotpot','rice','dim','dessert','steak','banquet','tea','coffee','cafe','ice','bakery']
export const apparel=clothingStores
export const footwear=shoeStores
export const isBoutique=(id:Tenant)=>apparel.includes(id)||footwear.includes(id)
export const mobile:Tenant[]=['huawei','xiaomi','apple','honor','oppo','vivo','digital']
export const jewellers:Tenant[]=['gold','jewelry','chinaGold']
export const cases:Tenant[]=[...mobile,...jewellers,'cosmetics','skincare']
export function fixtures({id,w,d,floor}:Shop){
  const items:Fixture[]=[]
  function put(kind:FixtureKind,u:number,t:number,w:number,d:number){items.push({kind,u,t,w,d})}
  if(id==='race'){
    put('track',0,16,w-.2,20)
    for(const s of [-1,1])put('bleacher',s*8.7,5.44,12.5,1.05)
    put('counter',13.7,1.55,4.36,1.13)
  }else if(id==='arcade'){
    put('bank',0,d-2.22,14,4)
    for(const s of [-1,1]){
      // Groups of cabinets facing the arcade's central walkway.
      for(const t of [3.24,7.36])for(let j=0;j<4;j++)put('machine',s*(4.2+j*1.9),t,1.65,2.04)
      put('play',s*12.2,10.67,4.2,3.14)
    }
  }else if(id==='cinema'){
    put('screen',-2.02,d-2.29,19.4,4.51)
    put('tickets',11.09,d-1.47,6.22,2.86)
    put('kiosk',-9.18,4.16,4.1,2.06)
    put('bench',3.92,3.51,3.88,2.24)
    for(const t of [2.12,5.62])put('lounge',11.38,t,3.89,2.35)
    put('lounge',-4.27,2.94,3.81,2.35)
  }else if(id==='haidilao'){
    // The waiting area faces the 2F atrium. Leave a central path to the condiments.
    put('welcome',-3.55,1.26,2.45,1.4)
    put('drinks',3.84,1.26,3.22,1.4)
    put('sauce',0,d-1.32,5.46,1.88)
    put('produce',-8.53,d-.72,9.64,1.14)
    put('nails',8.53,d-1.21,4.34,2.08)
    for(const s of [-1,1]){
      put('queue',s*10.41,1.16,8.21,1.36)
      for(const t of [2.55,5.57])put('post',s*8.49,t,.31,.29)
      for(const u of [5.31,11.74])for(const t of [4.02,6.79])put('table',s*u,t,3.16,1.72)
    }
  }else if(id==='passion'){
    put('counter',0,d-1.23,6.65,1.69)
    for(const s of [-1,1]){
      for(let j=0;j<3;j++)put('jog',s*(2.68+j*1.83),3,1.38,2.793)
      put('weights',s*5.167,6.234,4.32,1.313)
    }
  }else if(id==='home'){
    put('console',0,d-.755,w-1.22,1.069)
    for(const s of [-1,1]){
      put('sofa',s*w*.286,3.67,3.08,2.961)
      put('bed',s*w*.285,d-4.194,3.13,3.616)
    }
  }else if(eateries.includes(id)){
    if(id==='grill'||id==='meal')put('bar',0,d-2.92,w-1.2,5.72)
    else put('counter',0,d-1.1,Math.min(w-.9,10.5),1.65)
    const curved=id==='buffet'||id==='cuifish'
    for(const s of [-1,1]){
      if(curved)put('curved',s*(w/4+.63),1.9,w/2-1.61,3.31)
      if(w>=10||id==='starbucks'){
        const u=s*(w/2-(id==='starbucks'?1.98:2.63))
        if(floor===3||d>=8)put('table',u,curved?5.62:d>=8?2.86:1.45,3.16,1.72)
        if(d>9&&id!=='grill'&&id!=='meal')put('table',u,d-4.61,3.16,1.72)
      }else if(floor===3)put('table',s*1.93,3.16,1.9,1.72)
    }
  }else if(isBoutique(id)&&floor<=1){
    const shoes=!apparel.includes(id),mixed=footwear.includes(id),feature=floor===1&&(id==='sport'||id==='fashion')
    const displayWidth=Math.min(3.68,w*.254)
    for(const s of [-1,1]){
      const shoeSide=shoes||mixed&&s===1
      const length=d-(feature?5.71:d>6?4.58:2.7)
      put(shoeSide?'shoeRack':'clothingRack',s*(w/2-.72),1.94+length/2,.98,length)
      if(d>6){
        put(shoeSide?'shoeIsland':'window',s*(w*.31),1.18,displayWidth,1.38)
        const narrow=w<9
        const u=s*(narrow?1.564:w*.239),width=narrow?1.547:Math.min(3.38,w*.237)
        const depth=narrow&&s>0?(d>=12?7.23:5.394):4.43
        put(shoeSide?'ottoman':s<0?'rail':'folded',u,depth,width,1.56)
        if(d>=12&&!feature&&!narrow)put(shoeSide?'shoeIsland':s>0?'rail':'folded',u,7.81,width,1.51)
      }
    }
    if(feature)put(id,0,d-2.48,9.8,2.4)
    else if(d>6){
      put(shoes?'shoeIsland':'tryOn',-w/2+1.92,d-1.42,2.74,2.38)
      put('till',w/2-1.96,d-1.73,3.06,1.04)
      if(w>=10.45)put(shoes?'shoeIsland':'rail',0,d-1.02,w-8.51,1.32)
    }else put('rail',0,d-.92,w-3.52,1.36)
  }else if(cases.includes(id)){
    // The short phone units still have two islands and a clear centre.
    const phones=mobile.includes(id)
    const width=phones?w*.229:Math.min(3.915,w*.284)
    const edge=phones?.279:.271
    put('console',0,d-.694,w-.96,.991)
    for(const s of [-1,1]){
      put('showcase',s*edge*w,d<6?1.812:3.24,width,d<6?1.393:1.625)
      if(d>=9)put('showcase',s*edge*w,d>=12?7.24:6.033,width,1.52)
    }
  }else{
    const rail=apparel.includes(id)
    put(rail?'rail':'shelf',0,d-1.14,w-2.5,1.56)
    if(d>=8)for(const s of [-1,1]){
      const width=Math.min(4.24,(w-5.52)/2),u=s*(w/2-1.08-width/2)
      const kind=id==='toys'||id==='kids'?'play':rail?'rail':'shelf'
      put(kind,u,3.47,width,kind==='play'?3:1.57)
      if(d>=12)put('shelf',u,7.5,width,1.5)
    }
  }
  return items
}

// Yellow cosmetics island in the concourse by 361°. The open end
// faces the atrium, so a player can walk between the counters.
export const island={x:34.63,z:3.88}
export const cosmeticsIsland:Fixture[]=[
  {kind:'console',u:0,t:1.51,w:6.096,d:.778},
  ...[-1,1].map(s=>({kind:'showcase' as const,u:2.068*s,t:-.484,w:1.977,d:1.503})),
]
export const displays=shops.flatMap(r=>fixtures(r).map(f=>({
  ...inRoom(r,f.u,f.t),floor:r.floor,w:f.w,d:f.d,type:f.kind,
})))
for(const {u,t,w,d,kind} of cosmeticsIsland)displays.push({x:island.x+u,z:island.z+t,w,d,floor:0,type:kind})
export const kartStart=inRoom(kartClub,0,3.24)
export const clawStart=inRoom(arcadeHall,-6.1,1.25)
export function gameAt(p:Point,floor:number):'kart'|'claw'|undefined{
  if(floor!==2)return
  if(shopAt(p,floor)===kartClub)return 'kart'
  if(shopAt(p,floor)===arcadeHall)return 'claw'
}
