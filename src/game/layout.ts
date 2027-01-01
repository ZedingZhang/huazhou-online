import { shops, shopBySign, shopWalls, vendorPosition } from './interiors.ts'
import { arcadeRows, displays, displaySize, gateColumns, minzhu } from './minzhu.ts'
import { dacheng, gardenBeds, lingxing } from './academy.ts'
import { marketWalk, pitches, sellerSites } from './marketplaces.ts'
import { parterres } from './civicGarden.ts'
import { furniture, interiors, onPlaza, plazaShells, skyline, storeWalls } from './plazas.ts'
import { maoheLayout } from './maoheLayout.ts'
import { wandaLayout } from './wandaLayout.ts'
import { furnish } from './furnishings.ts'
import { academyPools, civicSquare, drum, drumIsland, jetty, market, onStreet, orchard, pagoda, pavilion, street, temple, trees } from './town.ts'
import { hill, hillTop, monument, terrace, stairZ, stairStart, stairEnd, stairSlope, station, pavilions, eastSquare, platform, platformBoards, platformWall, stationTrees, stationTreesZ, stationParking } from './sites.ts'
import { memorialWall, shadeTrees, stairLights, stoneRails } from './baoshan.ts'
import { borders } from './riverside.ts'
import { arms } from './jucheng.ts'
import { profiles } from './bridges.ts'
import { arena, arenaPlot, canopyPlot, concourse, deckEdge, dividers, squareBeds, squareLights, southStair, stairDepth } from './kangjing.ts'
import { local, rectangle } from '../geo/city.ts'
import type { Point } from './math.ts'
import { inner, outer, outline, soffit, tunnels, depth } from './underpass.ts'
import { overhang, polygon, prop, resetTown, wall } from './physics.ts'

export const rowLeft=[27,11,0,12,17,6,7,28]
export const rowRight=[8,5,25,31,1,14,3,2]
export const signHeights=[[3,4,5,4,4,6,5,5],[4,4,3,5,6,4,5,3]]
export const utilityPoles=[[5.22,10.86],[5.25,-22.4],[-5.25,-3.9]] as const
// The posts block wheels, but the elevated boards only obstruct the camera.
export const streetBoards=[
  ...[-1,1].map(s=>({name:'中山路',x:s*5.26,z:-25.81,offset:s*.123,y:3.11,w:1.653,h:.596,r:.052,top:3.51,color:0x798483})),
  {name:'文仙路',x:-5.05,z:24.6,offset:-.129,y:3.47,w:1.84,h:.642,r:.066,top:3.83,color:0x858c8d},
]
export const streetProps:[string,number,number,number,number,number,number,number?,number?][]=[
  // local x,z, heading, width, depth, height, optional scale and tint
  ['motor-scooter',-5.57,1.4,1.07,.76,1.82,1.23],
  ['city-bicycle',-5.65,-.42,1.31,.67,1.85,1.16],
  ['motor-scooter',5.7,-7.8,-1.23,.76,1.8,1.23,1,0xbad1dd],
  ['motor-scooter',5.78,-9.1,-1.33,.76,1.8,1.23,.99,0x839195],
  ['city-bicycle',5.96,-10.25,-1.27,.62,1.86,1.2],
  ['motor-scooter',-5.76,-16,1.56,.72,1.85,1.28,1,0x667f82],
  ['motor-scooter',-5.81,-17.35,1.42,.72,1.82,1.29,.97,0xebbc91],
  ...utilityPoles.map(([x,z]):[string,number,number,number,number,number,number]=>
    ['concrete-utility-pole',x,z,Math.sign(x)*Math.PI*.5,.46,.46,12.1]),
  ['street-recycling-bin',-5.64,-4.65,.9,.65,.65,.91],
  ['round-steel-street-table',-6.12,-12.53,.1,.92,.92,.72],
  ['low-plastic-stool',-5.47,-12.46,.14,.34,.34,.42],
  ['low-plastic-stool',-6.23,-11.88,0,.34,.34,.42],
  ['round-steel-street-table',6.56,-18.35,.1,.92,.92,.74],
  ['low-plastic-stool',5.92,-18.36,0,.35,.35,.4],
  ['low-plastic-stool',6.57,-19.02,.27,.35,.35,.4],
  ['street-food-counter',6.95,-14.45,-1.57,.89,.65,1.1,.75],
  ['city-bicycle',-6.4,19.6,.35,.74,1.89,1.23],
  ['motor-scooter',5.91,20.1,-.352,.75,1.83,1.25],
  ['street-recycling-bin',5.23,11.74,-1.57,.65,.65,1.06],
]
export const stackedChairs=[
  [-7.604,-7.898,1.426,4,0x1681c4],
  [7.618,-17.937,-1.231,3,0x146fa3],
  [-7.601,1.527,1.824,3,0xb44132],
]
export const streetTrees=[[5.23,-3.41,.365],[-5.23,11.84,.392],[-5.24,-21.33,.372],[5.24,23,.384]]
export const shopPeople={
  dessert:vendorPosition(shops.dessert),cakes:vendorPosition(shops.cakes),noodles:vendorPosition(shops.noodles),
  pier:{x:92,z:-494.15},market:vendorPosition(shops.market),
  grove:{x:orchard.x+14.38,z:orchard.z},park:{x:pavilion.x-1.6,z:pavilion.z+.6},
}

// The retaining walls carry a parapet beside the open ramps and end at the
// deck in between. A header closes off each portal above the traffic.
function underpass(){
  for(const t of tunnels){
    const marks=t.stations.filter((p,i,row)=>i%2===0||p.s===t.open||p.s===t.close||i===row.length-1)
    for(let i=1;i<marks.length;i++){
      const a=marks[i-1].s,b=marks[i].s,roofed=a>=t.open&&b<=t.close
      for(const s of [-1,1])
        polygon(outline(t,a,b,s*outer,s*inner),roofed?soffit:1,'wall',-depth-1)
      if(roofed)polygon(outline(t,a,b,outer,-outer),-.02,'ceiling',soffit)
    }
    for(const s of [t.open,t.close]){
      const p=t.at(s)
      polygon(rectangle(p,outer*2,.4,p.a),1,'wall',soffit)
    }
  }
}

function rotated(o:Point,a:number,dx:number,dz:number,w:number,d:number,h:number,kind:'wall'|'prop'|'plant'='wall'){
  const p=local(o,a,dx,dz)
  wall(p.x,p.z,w,d,h,kind,a)
}
export function layout(){
  resetTown()
  wandaLayout()
  maoheLayout()
  for(const [i,r] of interiors.entries()){
    for(const p of storeWalls(r))polygon(p,5.36)
    polygon(plazaShells[i],i===0?21:23.8,'ceiling',i===0?19.85:5.36)
    const over=onPlaza(r.site,r.door,2.1)
    overhang(over.x,over.z,i===0?25:87,4.2,i===0?9.65:5.28,i===0?10.1:5.72,r.site.a)
  }
  for(const b of skyline)polygon(b.p,b.h,'wall',b.start)
  for(const f of furniture){
    const {site,u,v,w,d,h,a,kind}=f
    if(kind==='basin'||kind==='doorPost'||kind==='bollard'){
      // Match the round mesh so a glancing step can slide off either
      // shoulder of a post even when another walker has nudged us aside.
      const path:number[]=[],sides=kind==='basin'?32:12
      for(let i=0;i<sides;i++){
        const t=i*Math.PI*2/sides,p=onPlaza(site,u+Math.sin(t)*w/2,v+Math.cos(t)*d/2)
        path.push(p.x,p.z)
      }
      const item=polygon(path,h,'prop')
      if(kind==='doorPost')item.pathMargin=.59
    }else{
      const p=onPlaza(site,u,v)
      prop(p.x,p.z,w,d,h,site.a+a)
    }
  }
  underpass()
  for(const row of borders)for(const {x,z,a,hedge,lamp} of row){
    wall(x,z,.536,.536,lamp?6.82:4.11,lamp?'prop':'plant',a)
    if(hedge)wall(x,z,.768,7.991,.74,'prop',a)
  }
  for(const {mast} of arms)prop(mast.x,mast.z,.375,.375,6.53)
  for(const {treeX,treeZ,x,z,s,width} of parterres){
    wall(treeX,treeZ,.56,.56,5.46,'plant')
    prop(x-s*(width/2+1.093),z,.58,1.74,.941)
    prop(x-s*(width/2+1.184),z-4.722,.25,.25,6.86)
  }
  wall(339.4,-1494.5,115,27,34,'wall',.009)
  prop(339.56,-1467,21,6,5.46,.009)
  for(const s of [-1,1]){
    for(let j=0;j<5;j++)for(let i=0;i<4;i++)if((i+j)%3!==1){
      const x=s*(23+i*16.5),z=39+j*12.3
      prop(339.4+x+z*.009,-1494.5+z-x*.009,.47,.47,5.53)
    }
    for(let i=0;i<4;i++){
      prop(-121+s*(15.68+i*5.91),-694+60.24,1.891,4.722,1.503,Math.PI*.916)
      prop(-121+s*(15.68+i*5.91),-694+48.292,.693,.694,5.307)
    }
    for(let i=-2;i<=2;i++){
      const p=local(civicSquare,civicSquare.a,(43+i*5.4)*s,22.418)
      prop(p.x,p.z,1.898,4.653,1.47,civicSquare.a+.478+s*1.57)
    }
  }
  // Exclude the railway bridge from routing even on its dry approaches.
  // Bridge rails also keep the player inside the carriageway at abutments.
  for(const {centre,angle,width,length,span,median,name,height,arches} of profiles){
    if(name==='河茂铁路桥'){
      prop(centre.x,centre.z,width,length*.66,4.9,angle)
      continue
    }
    const steel=width>34
    for(const s of [-1,1]){
      const rim=local(centre,angle,s*(width/2-(steel?.664:.16)),0)
      prop(rim.x,rim.z,steel?1.29:.235,span,steel?3.6:1.18,angle)
    }
    if(arches){
      // Each side walk is outside the arch. Keep the centre and outer
      // kerbs solid even in the gaps between the vertical hangers.
      for(const x of arches.ribs){
        const w=x?arches.kerb:median
        const step=arches.half/5
        for(let i=-20;i<20;i++){
          const z=(i+.5)*step
          rotated(centre,angle,x,z,w,step+.01,height(z)+.78,'prop')
        }
        // Cameras can look between the uprights. Use short overhead
        // pieces along the curved rib instead of filling the whole bay.
        for(const {mid,arch,posts} of arches.bays){
          for(const {z,top} of posts)rotated(centre,angle,x,z,.5,.46,top,'prop')
          for(let i=-10;i<10;i++){
            const z=mid+(i+.5)*step/2,p=local(centre,angle,x,z)
            const a=arch(z-step/4),b=arch(z+step/4)
            overhang(p.x,p.z,.7,step/2,Math.min(a,b)-.4,Math.max(a,b)+.4,angle)
          }
        }
      }
      for(const {posts} of arches.bays)for(const {z,top,tie} of posts)if(tie){
        const p=local(centre,angle,0,z)
        overhang(p.x,p.z,arches.outer*2,.46,top-.36,top+.25,angle)
      }
    }else if(median){
      // Separate short sections keep camera occlusion near the rising deck.
      const n=Math.ceil(span/16),step=span/n
      for(let i=0;i<n;i++){
        const d=(i+.5)*step-span/2,p=local(centre,angle,0,d)
        prop(p.x,p.z,median,step+.01,height(d)+1.43,angle)
      }
    }
  }
  for(const s of [-1,1]){
    for(let i=0;i<8;i++){
      const height=3.91+(signHeights[s===-1?0:1][i]-1)*3.23
      const shop=shopBySign[(s===-1?rowLeft:rowRight)[i]]
      if(shop)shopWalls(shop,height,15.04)
      else rotated(street,street.a,s*16.02,i*6.5-22.75,15.04,6.5,height)
    }
    const m=onStreet(s*7.65,0)
    overhang(m.x,m.z,1.83,52,2.47,4.13,street.a)
    const {wall,passage,depth,radius}=drumIsland
    rotated(drum,drum.a,(wall+passage)*.5*s,0,wall-passage,depth*2,6.8)
    const border:number[]=[],angle=Math.acos(passage/(radius-.28))
    for(let i=0;i<=22;i++){
      const t=(i/11-1)*angle
      const p=local(drum,drum.a,s*(radius-.28)*Math.cos(t),(radius-.28)*Math.sin(t))
      border.push(p.x,p.z)
    }
    polygon(border,.76,'plant')
    rotated(drum,drum.a,s*10.8,0,.42,10.65,2.53)
    rotated(drum,drum.a,s*4.75,6.94,1.3,1.3,1.94,'prop')
    rotated(drum,drum.a,s*6.92,7.53,.5,.5,3.65,'plant')
  }
  overhang(drum.x,drum.z,16.56,11.73,3.74,15.08,drum.a)
  for(const s of [-1,1]){
    const p=local(drum,drum.a,s*1.66,0)
    overhang(p.x,p.z,.57,drumIsland.depth*2,3.14,3.76,drum.a)
  }
  for(const {x,z,offset,y,w,h,r,top} of streetBoards){
    rotated(street,street.a,x,z,r*2,r*2,top,'prop')
    const p=onStreet(x,z+offset-Math.sign(offset)*.055)
    overhang(p.x,p.z,w+.045,.11,y-h*.5-.023,y+h*.5+.023,street.a)
  }
  for(const [,x,z,a,w,d,h] of streetProps){
    const p=onStreet(x,z);prop(p.x,p.z,w,d,h,a+street.a)
  }
  for(const [x,z,a,n] of stackedChairs){
    const p=onStreet(x,z)
    prop(p.x,p.z,.5,.58,.911+n*.057,a+street.a)
  }
  for(const [x,z] of streetTrees)rotated(street,street.a,x,z,.67,.67,4,'plant')
  // The academy courtyard has passable gate bays on its north/south axis.
  for(const side of [-1,1]){
    rotated(temple,temple.a,side*34.4,0,1.3,123,3.1)
    rotated(temple,temple.a,side*21.55,lingxing.z,25.71,.76,3.72)
    rotated(temple,temple.a,side*21.53,dacheng.z,26.71,.75,3.5)
    rotated(temple,temple.a,side*24,3,9.89,28.51,5.7)
    const {inner,outer,end,depth,z:gate}=dacheng
    rotated(temple,temple.a,side*(inner+outer)/2,gate,outer-inner,2*depth,6.4)
    rotated(temple,temple.a,side*(end+9.84)/2,gate,9.84-end,2*depth,6.4)
    for(const s of [-1,1])rotated(temple,temple.a,side*(end+.271),gate+s*4.31,.193,2.57,.96,'prop')
    for(const z of [13,-2,38])rotated(temple,temple.a,side*(z===38?6.726:12.013),z,2.4,2.4,4.5,'plant')
    rotated(temple,temple.a,side*17.1,35,7.21,15,5.29)
    rotated(temple,temple.a,side*6.23,-11.42,6.39,4.02,1.713,'prop')
    rotated(temple,temple.a,side*5.935,-7.414,1.47,1.41,1.33,'prop')
    rotated(temple,temple.a,side*3.241,-8.77,.24,2.5,1.48,'prop')
    rotated(temple,temple.a,side*7.773,29.583,1.4,1.4,2.17,'prop')
    rotated(temple,temple.a,side*2,48.18,.22,11.24,1.31,'prop')
    const [a,b]=lingxing.columns
    for(const x of lingxing.columns)rotated(temple,temple.a,x*side,lingxing.z,.711,2.36,x===a?7.82:6.86)
    rotated(temple,temple.a,side*(a+b)/2,lingxing.z,b-a,.651,4.1)
  }
  for(const pool of academyPools)polygon(pool,1.16,'prop')
  for(const {x,z,width,depth} of gardenBeds){
    rotated(temple,temple.a,x,z,width,depth,.69,'prop')
    rotated(temple,temple.a,x,z,.64,.64,4.3,'plant')
  }
  for(const x of [0,-2.834,2.834])rotated(temple,temple.a,x,35.416,x?1.17:1.812,x?1.17:1.753,x?2.81:2.46,x?'plant':'prop')
  rotated(temple,temple.a,0,-20,25,14,13.12)
  rotated(temple,temple.a,0,-46,21,13,11.96)
  rotated(temple,temple.a,0,-61,69,1.35,3.5)
  const hall=local(temple,temple.a,0,dacheng.z)
  overhang(hall.x,hall.z,21.23,8.01,4.59,8.54,temple.a)
  for(const x of [0,-6.58,6.58]){
    const p=local(temple,temple.a,x,lingxing.z)
    overhang(p.x,p.z,x?4.2:5.06,.61,x?4.18:4.638,x?5.96:6.45,temple.a)
  }
  prop(pagoda.x,pagoda.z,27.85,27.85,47.67)
  prop(pavilion.x+.08,pavilion.z-.76,.91,.91,.77)
  for(let i=0;i<6;i++)prop(pavilion.x+4*Math.cos(i*Math.PI/3),pavilion.z+4*Math.sin(i*Math.PI/3),.37,.37,3.7)
  overhang(pavilion.x,pavilion.z,9,9,3.64,6.2)
  shopWalls(shops.market,6.31,8.62)
  for(const side of [-1,1])rotated(market,market.a,side*7.462,-4.6,10.076,8.68,6.31)
  const awning=local(market,market.a,0,1.281)
  overhang(awning.x,awning.z,24.98,3.243,2.579,3.018,market.a)
  for(const i of [-1,1])rotated(market,market.a,i*11,3,2.6,6,3.05)
  // Keep the square and hillside navigable, including underneath the pavilion roofs.
  prop(monument.x,monument.z,terrace.plinth,terrace.plinth,hillTop+14)
  prop(memorialWall.x,memorialWall.z,.64,memorialWall.length,hillTop+2.47)
  for(const r of stoneRails)prop(r.x,r.z,r.length+.24,.32,hillTop+terrace.rise+1.16,r.a)
  for(const {x,z} of shadeTrees)wall(x,z,.546,.546,hill(x,z)+4.82,'plant')
  for(const {x,z} of stairLights)prop(x,z,.144,.144,hill(x,z)+4.78)
  polygon(arenaPlot,31)
  polygon(canopyPlot,30.6,'ceiling',15.11)
  for(let i=1;i<deckEdge.length;i++){
    const a=deckEdge[i-1],b=deckEdge[i]
    prop((a.x+b.x)*.5,(a.z+b.z)*.5,.25,Math.hypot(a.x-b.x,a.z-b.z)+.09,concourse+1.116,Math.atan2(b.x-a.x,b.z-a.z))
  }
  for(const x of dividers)for(let j=0;j<4;j++){
    prop(arena.x+x,southStair.start-(j+.5)*stairDepth/4,.92,stairDepth/4+.01,concourse*(j+1)/4+1.1)
  }
  for(const {x,z} of squareLights)prop(x,z,.92,.92,26.2)
  for(const {x,z,length} of squareBeds)prop(x,z,.96,length,.84)
  for(const s of [-1,1])prop(arena.x+s*42,arena.z,1.56,4.48,17.3)
  for(const g of pavilions){
    const y=hill(g.x,g.z)
    overhang(g.x,g.z,8.5,8.5,y+3.3,y+5.1)
    for(const i of [-1,1])for(const j of [-1,1])prop(g.x+2.4*i,g.z+2.4*j,.28,.28,y+3.27)
  }
  for(const side of [-1,1]){
    rotated(station,station.a,7.93*side,13.01,.52,.52,5.5,'prop')
    rotated(station,station.a,10.53*side,14.04,.1,2.54,1.58,'prop')
    rotated(station,station.a,18.67*side,14.15,2.04,.68,1.1,'prop')
    rotated(station,station.a,14*side,-12.26,2.63,.864,.89,'plant')
    for(let x=stairEnd;x<stairStart;x+=5)prop(x+2.5,stairZ+side*3.89,5,.297,stairSlope(x)+1.17)
    prop(-489,stairZ+side*5.6,1.03,1.03,5)
    prop(eastSquare.x-8.72,eastSquare.z+side*5.25,3.13,2,2.4)
  }
  const canopy=local(station,station.a,0,12.84)
  overhang(canopy.x,canopy.z,23.28,4.27,4.74,5.615,station.a)
  for(const x of stationTrees)rotated(station,station.a,x,stationTreesZ,1.25,1.25,4.67,'plant')
  for(const {x,z,a,empty} of stationParking)if(!empty){
    const p=local(station,station.a,x,z)
    prop(p.x,p.z,1.892,4.64,1.491,station.a+a)
  }
  rotated(station,station.a,-30.82,7.62,2.04,4.919,2.3,'prop')
  rotated(station,station.a,27.78,11.83,1.92,4.592,1.5,'prop')
  rotated(station,station.a,23.59,17.11,2.32,1.961,1.29,'prop')
  for(const s of [-1,1])rotated(station,station.a,s*10.53,-14.04,.1,2.54,1.58,'prop')
  rotated(platform,platform.a,platformWall.x,platformWall.z,platformWall.width,.332,3.11)
  for(const s of [-1,1]){
    for(const x of platformBoards)rotated(platform,platform.a,x,s*10.91,1.896,.2,3.13,'prop')
    for(let i=-5;i<=5;i++)rotated(platform,platform.a,i*10,8.411*s,.37,.37,5.11,'prop')
    const e=local(platform,platform.a,0,s*8.411)
    overhang(e.x,e.z,118,10.94,4.943,5.402,platform.a)
  }
  prop(eastSquare.x,eastSquare.z,6.8,2.48,3.43)
  prop(eastSquare.x-.346,eastSquare.z+13.52,3.31,.26,1.75,.087)
  for(const t of trees)wall(t.x,t.z,.43,.43,2.45,'plant')
  for(let x=-44;x<=44;x+=8)for(let z=-24;z<=24;z+=8){
    if(x>=-12&&x<=4&&Math.abs(z)<=8||x>11&&x<26)continue
    wall(orchard.x+x,orchard.z+z,.41,.41,2.76,'plant')
  }
  prop(orchard.x+16.81,orchard.z-4.766,5.6,3.36,3.55)
  prop(orchard.x+21.46,orchard.z-5.28,.66,1.82,1.18,1.28)
  prop(orchard.x+18.15,orchard.z+5.27,.74,1.82,1.23,1.29)
  prop(jetty.x-7.34,jetty.z+4.634,1.717,1.354,.811)
  prop(jetty.x-7.416,jetty.z-4.851,1.222,.94,1.14)
  prop(jetty.x-1,jetty.z-5.93,15,.28,1.1)
  prop(jetty.x-1,jetty.z+5.93,15,.28,1.1)
  for(const t of Object.values(shopPeople))prop(t.x,t.z,.45,.4,1.51)
  for(const s of [-1,1]){
    for(const x of gateColumns)rotated(minzhu,minzhu.a,s*x,0,.651,.652,5.81,'prop')
    for(const z of arcadeRows)rotated(minzhu,minzhu.a,s*6.166,z,.533,.521,4.29,'prop')
    const side=local(minzhu,minzhu.a,s*6.61,-27.05)
    overhang(side.x,side.z,1.832,48.27,3.556,4.32,minzhu.a)
  }
  overhang(minzhu.x,minzhu.z,13.893,2.697,4.211,8.328,minzhu.a)
  for(const [kind,x,z,yaw] of displays){
    const [width,depth,height]=displaySize[kind]
    const p=local(minzhu,minzhu.a,x,z)
    prop(p.x,p.z,width,depth,height,minzhu.a+yaw)
    if(kind==='stall')overhang(p.x,p.z,2.89,2.89,2.219,2.96,minzhu.a)
  }
  for(const vendors of sellerSites)for(const p of vendors)prop(p.x,p.z,.454,.446,1.707,p.a)
  for(const {z} of pitches){
    const {a}=marketWalk
    const canopy=local(marketWalk,a,3.23,z)
    overhang(canopy.x,canopy.z,3.26,3.316,2.29,3.391,a)
    rotated(marketWalk,a,2.64,z,.821,2.228,1.27,'prop')
    for(const s of [-1,1]){
      for(const k of [-1,1])rotated(marketWalk,a,3.23+s*1.479,z+k*1.493,.066,.066,2.559,'prop')
      rotated(marketWalk,a,1.482,z+s*.819,.353,.353,.43,'prop')
    }
  }
  for(let i=0;i<2;i++)rotated(marketWalk,marketWalk.a,-2.945,22.21+i*16.1,.244,13.91,1.123,'prop')
  furnish()
}
