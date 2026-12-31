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
  [['fashion','sport','shoes'],['cosmetics','gifts','digital'],['gold'],['skincare'],
    ['jersey','bags'],['ice'],['jewelry','cafe'],['bakery','snacks'],['coffee'],['outdoor'],['tea'],['denim']],
  [['bags','fashion','denim'],['outdoor','shoes','baby'],['home'],['jersey'],
    ['sport','digital'],['ice'],['book','gifts'],['cosmetics','tea'],['jewelry'],['art'],['coffee'],['gold']],
  [['arcade','kids'],['toys','baby','art'],['gifts'],['home'],
    ['race'],['ice'],['book','fashion'],['bakery','cafe'],['shoes'],['snacks'],['dessert'],['sport']],
  [['buffet','cinema'],['hotpot','cuifish','pizza'],['rice'],['fish'],
    ['grill','meal'],['ice'],['dim','steak'],['coffee','bakery'],['noodles'],['dessert'],['tea'],['banquet']],
]

export type Shop={id:Tenant,floor:number,x:number,z:number,w:number,d:number,side:number,door:number}
export const shops:Shop[]=mix.flatMap((floorMix,floor)=>floorMix.flatMap((list,i)=>{
  const {left,right,z,depth}=bays[i]
  const widths=list[0]==='buffet'?[19,29]:list[0]==='arcade'?[32,16]:list.map(()=>(right-left)/list.length)
  let u=left
  return list.map((id,j)=>{
    const w=widths[j],x=u+w/2
    u+=w
    const open=id==='race'||id==='arcade'||id==='cinema'||id==='buffet'||id==='cuifish'
    const door=open?w-1.5:id==='fish'?5.54:id==='rice'?7.84:Math.min(w-.94,Math.max(4.2,w*.57))
    return {id,floor,x,z,w,d:id==='race'?depth:Math.min(depth,13),side:Math.sign(z),door}
  })
}))
export const shopAt=(p:Point,floor:number)=>shops.find(r=>r.floor===floor&&Math.abs(p.x-r.x)<r.w/2&&
  (p.z-r.z)*r.side>=0&&(p.z-r.z)*r.side<r.d)
export const inRoom=(r:Shop,u:number,depth:number)=>({x:r.x-u*r.side,z:r.z+r.side*depth})
export const room=(id:Tenant,floor:number)=>shops.find(r=>r.id===id&&r.floor===floor)!
export const kartClub=room('race',2),arcadeHall=room('arcade',2)

export type FixtureKind='rail'|'shelf'|'showcase'|'table'|'counter'|'track'|'bleacher'|'machine'|'bank'|'screen'|'bar'|'fashion'|'sport'|'play'|'lounge'|'kiosk'|'tickets'|'curved'|'bench'
export type Fixture={kind:FixtureKind,u:number,t:number,w:number,d:number}
export const eateries:Tenant[]=['meal','grill','noodles','fish','pizza','buffet','cuifish','hotpot','rice','dim','dessert','steak','banquet','tea','coffee','cafe','ice','bakery']
export const apparel:Tenant[]=['sport','fashion','baby','jersey','denim','outdoor']
export const cases:Tenant[]=['gold','jewelry','cosmetics','digital','skincare']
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
  }else if(eateries.includes(id)){
    if(id==='grill'||id==='meal')put('bar',0,d-2.92,w-1.2,5.72)
    else put('counter',0,d-1.1,Math.min(w-.9,10.5),1.65)
    const curved=id==='buffet'||id==='cuifish'
    for(const s of [-1,1]){
      if(curved)put('curved',s*(w/4+.63),1.9,w/2-1.61,3.31)
      if(w>=10){
        const u=s*(w/2-2.63)
        if(floor===3||d>=8)put('table',u,curved?5.62:d>=8?2.86:1.45,3.16,1.72)
        if(d>9&&id!=='grill'&&id!=='meal')put('table',u,d-4.61,3.16,1.72)
      }else if(floor===3)put('table',s*1.93,3.16,1.9,1.72)
    }
  }else{
    const rail=apparel.includes(id),casesOnly=cases.includes(id)
    const feature=floor===1&&(id==='sport'||id==='fashion')
    if(feature)put(id,0,d-2.48,9.8,2.4)
    else put(rail?'rail':casesOnly?'showcase':'shelf',0,d-1.14,w-2.5,1.56)
    if(d>=8)for(const s of [-1,1]){
      const u=s*(w/2-3.25)
      const kind=id==='toys'||id==='kids'?'play':rail?'rail':casesOnly?'showcase':'shelf'
      put(kind,u,3.47,4.24,kind==='play'?3:1.57)
      if(d>=12&&!feature)put(casesOnly?'showcase':'shelf',u,7.5,4.24,1.5)
    }
  }
  return items
}

export const displays=shops.flatMap(r=>fixtures(r).map(f=>({
  ...inRoom(r,f.u,f.t),floor:r.floor,w:f.w,d:f.d,type:f.kind,
})))
export const kartStart=inRoom(kartClub,0,3.24)
export const clawStart=inRoom(arcadeHall,-6.1,1.25)
export function gameAt(p:Point,floor:number):'kart'|'claw'|undefined{
  if(floor!==2)return
  if(shopAt(p,floor)===kartClub)return 'kart'
  if(shopAt(p,floor)===arcadeHall)return 'claw'
}
