import { shops, shopBySign, shopWalls, vendorPosition } from './interiors.ts'
import { furnish } from './furnishings.ts'
import { drum, jetty, market, onStreet, orchard, pagoda, pavilion, places, street, temple, trees } from './town.ts'
import { hill, monument, station, pavilions, eastSquare, platform } from './sites.ts'
import { bridgeInset, decks, local } from '../geo/city.ts'
import type { Point } from './math.ts'
import { overhang, prop, resetTown, wall } from './physics.ts'

export const rowLeft=[27,11,0,12,17,6,7,28]
export const rowRight=[8,5,25,31,1,14,3,2]
export const signHeights=[[3,4,5,4,4,6,5,5],[4,4,3,5,6,4,5,3]]
export const streetProps:[string,number,number,number,number,number,number,number?,number?][]=[
  // local x,z, heading, width, depth, height, optional scale and tint
  ['motor-scooter',-5.57,1.4,1.07,.76,1.82,1.23],
  ['city-bicycle',-5.65,-.42,1.31,.67,1.85,1.16],
  ['motor-scooter',5.7,-7.8,-1.23,.76,1.8,1.23,1,0xbad1dd],
  ['motor-scooter',5.78,-9.1,-1.33,.76,1.8,1.23,.99,0x839195],
  ['city-bicycle',5.96,-10.25,-1.27,.62,1.86,1.2],
  ['motor-scooter',-5.76,-16,1.56,.72,1.85,1.28,1,0x667f82],
  ['motor-scooter',-5.81,-17.35,1.42,.72,1.82,1.29,.97,0xebbc91],
  ['concrete-utility-pole',5.22,10.86,1.57,.43,.43,11],
  ['concrete-utility-pole',5.25,-22.4,1.57,.43,.43,11],
  ['concrete-utility-pole',-5.25,-3.9,-1.57,.46,.46,11],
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
export const streetTrees=[[5.23,-3.41,.365],[-5.23,11.84,.392],[-5.24,-21.33,.372],[5.24,23,.384]]
export const shopPeople={
  dessert:vendorPosition(shops.dessert),cakes:vendorPosition(shops.cakes),noodles:vendorPosition(shops.noodles),
  pier:{x:92,z:-494.15},market:vendorPosition(shops.market),
  grove:{x:orchard.x+14.38,z:orchard.z},park:{x:pavilion.x-1.6,z:pavilion.z+.6},
}

function rotated(o:Point,a:number,dx:number,dz:number,w:number,d:number,h:number,kind:'wall'|'prop'|'plant'='wall'){
  const p=local(o,a,dx,dz)
  wall(p.x,p.z,w,d,h,kind,a)
}
export function layout(){
  resetTown()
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
    for(let i=-2;i<=2;i++)prop(339.4+(43+i*5.4)*s,-1494.5+22.418,1.898,4.653,1.47,.478+s*1.57)
  }
  // Exclude the railway bridge from routing even on its dry approaches.
  // Bridge rails also keep the player inside the carriageway at abutments.
  for(const [x,z,u,v,width,name] of decks){
    const a=Math.atan2(u-x,v-z),len=Math.hypot(u-x,v-z)
    if(name==='河茂铁路桥')prop((x+u)*.5,(z+v)*.5,width,len*.66,4.9,a)
    else for(const s of [-1,1]){
      const p=local({x,z},a,s*(width/2-.16),len*.5)
      const structure=width>34
      const rim=structure?local(p,a,-s*.504,0):p
      prop(rim.x,rim.z,structure?1.29:.235,len-2*bridgeInset(name),structure?3.6:1.18,a)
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
    rotated(drum,drum.a,4.96*s,0,6.18,11.4,6.8)
    rotated(drum,drum.a,s*4.75,6.9,1.1,1.1,1.9,'prop')
  }
  overhang(drum.x,drum.z,17,11.73,3.6,13.1,drum.a)
  for(const [,x,z,a,w,d,h] of streetProps){
    const p=onStreet(x,z);prop(p.x,p.z,w,d,h,a+street.a)
  }
  for(const [x,z] of streetTrees)rotated(street,street.a,x,z,.67,.67,4,'plant')
  // The academy courtyard has passable gate bays on its north/south axis.
  for(const side of [-1,1]){
    rotated(temple,temple.a,side*34.4,0,1.3,123,3.1)
    rotated(temple,temple.a,side*20,59.5,28,.65,3.3)
    rotated(temple,temple.a,side*20,24,28,.75,3.5)
    rotated(temple,temple.a,side*24,3,9.89,28.51,5.7)
    rotated(temple,temple.a,side*3.44,24,1.36,6.3,6.1)
    rotated(temple,temple.a,side*8,24,4.3,6,6.1)
    for(const z of [13,-2,38])rotated(temple,temple.a,side*(z===38?6.726:12.013),z,2.4,2.4,4.5,'plant')
    rotated(temple,temple.a,side*17.1,35,7.21,15,5.29)
    rotated(temple,temple.a,side*6.23,-11.42,6.39,4.02,1.713,'prop')
    rotated(temple,temple.a,side*5.935,-7.414,1.47,1.41,1.33,'prop')
    rotated(temple,temple.a,side*3.241,-8.77,.24,2.5,1.48,'prop')
    rotated(temple,temple.a,side*5.65,28.585,1.4,1.4,2.17,'prop')
    rotated(temple,temple.a,side*2,48.18,.22,11.24,1.31,'prop')
    for(let i=0;i<10;i++){
      const w=9.46*Math.sqrt(1-(i/10)**2)
      rotated(temple,temple.a,side*(2.121+w*.5),44.14+i*.986,w,1.012,.36,'prop')
    }
    for(const x of [3.496,8.34])rotated(temple,temple.a,x*side,59.5,.78,.78,6.46)
  }
  rotated(temple,temple.a,0,-20,25,14,13.12)
  rotated(temple,temple.a,0,-46,21,13,11.96)
  rotated(temple,temple.a,0,-61,69,1.35,3.5)
  for(const z of [24,59.5]){
    const p=local(temple,temple.a,0,z)
    overhang(p.x,p.z,22,7,3.65,7.1,temple.a)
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
  prop(monument.x,monument.z,5.6,5.6,30)
  for(const g of pavilions){
    const y=hill(g.x,g.z)
    overhang(g.x,g.z,8.5,8.5,y+3.3,y+5.1)
    for(const i of [-1,1])for(const j of [-1,1])prop(g.x+2.4*i,g.z+2.4*j,.28,.28,y+3.27)
  }
  for(const side of [-1,1]){
    rotated(station,station.a,7.93*side,13.01,.52,.52,5.5,'prop')
    rotated(station,station.a,16*side,15.41,2.21,2.21,4.67,'plant')
    rotated(station,station.a,22*side,14.91,6,1.71,1.1,'prop')
    prop(-521,183.53+side*3.89,63,.27,19)
    prop(-489,183.53+side*5.6,1.03,1.03,5)
    prop(eastSquare.x-8.72,eastSquare.z+side*5.25,3.13,2,2.4)
  }
  for(const s of [-1,1]){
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
  for(const s of [-1,1])prop(places.arch.x-.76+6*s,places.arch.z-8,.55,.6,5.64)
  furnish()
}
