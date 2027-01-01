import { banks, extent, inside, islands, ponds, local, parks, lawns, pitches, plazas, segments, streets, water } from '../geo/city.ts'
import { drum,jetty,temple,orchard,street,pagoda,pavilion } from '../game/town.ts'
import { squareLawns } from '../game/civicGarden.ts'
import { mhCut } from '../game/mhGarage.ts'
import { mhYard } from '../game/maohe.ts'
import { plazaYards } from '../game/plazas.ts'
import { entryCut, wellCut } from '../game/mallLevels.ts'
import { estateYard, mallYard } from '../game/wanda.ts'
import { furnishings } from '../game/furnishings.ts'
import { riverWall, stoneParapet, riversideBeds } from './embankment.ts'
import { byWater, westPromenade } from '../game/riverside.ts'
import { lanternTrees } from '../game/greenery.ts'
import { dockSize } from '../game/boating.ts'
import { crossingOn, pairedWay, waitingBox } from '../game/jucheng.ts'
import { edgeLine, laneLayout, medianLine } from '../game/lanes.ts'
import { avenueSignals, avenueSurface } from './jucheng.ts'
import { buildBridges } from './bridges.ts'
import { deckHeight } from '../game/bridges.ts'
import { cuts, streetParts, throughTunnel, tunnelFloor } from '../game/underpass.ts'
import { underpassSurface } from './underpass.ts'
import { randomGenerator } from '../game/math.ts'
import { streetSigns } from './streetSigns.ts'
import { eligible } from '../game/junctions.ts'
import { paintStreets } from './streetPaint.ts'
import { Surface, TownBuilder, type World } from './builder.ts'

const oldTown=934685649
export function ground(world:World){
  const land=new Surface(),walk=new Surface(),asphalt=new Surface(),aged=new Surface(),paint=new Surface(),park=new Surface(),track=new Surface()
  land.polygon([-3800,-3800,3800,-3800,3800,3800,-3800,3800],-.068,0xf1f9ff,6.35,[...water,...ponds,...cuts,entryCut,wellCut,mhCut])
  for(const island of islands)park.polygon(island,-.141,0x9fc484,5.47)
  for(const p of [...parks,...lawns])park.polygon(p,squareLawns.includes(p)?-.009:-.052,0xb6ebad,5.76)
  for(const p of pitches)park.polygon(p,-.046,0x8cdaaf,7.5)
  for(const way of streets){
    const [id,name,type,r,one,bridge,line]=way
    const tunnel=throughTunnel(id)
    // Zhongshan Road keeps the hand-placed markings of the old town.
    const surveyed=eligible(way)&&id!==oldTown
    asphalt.height=aged.height=walk.height=bridge?deckHeight:undefined
    paint.height=tunnel?tunnelFloor:asphalt.height
    const foot=type===0||type===4
    const rail=type===5
    const wide=type>=2
    const major=wide&&!foot&&!rail
    const {radius,dividers}=laneLayout(way)
    const side=bridge?1.53:wide?2.41:.81
    const main=type===3
    const pathCol=0xe8eced
    const white=0xc7c6bb
    let acc=0
    segments(line,(x,z,u,v,len,j)=>{
      const dx=(u-x)/len,dz=(v-z)/len
      const gap=one?crossingOn(id,{x,z},dx,dz,len):undefined
      const mark=(s:number,t:number,o:number,w:number,y:number,col:number)=>{
        if(t>s)paint.quad(x+dx*s+dz*o,z+dz*s-dx*o,x+dx*t+dz*o,z+dz*t-dx*o,w,y,col,1,0)
      }
      const crossing=gap?(s:number,t:number,o:number,w:number,y:number,col:number)=>{
        mark(s,Math.min(t,gap.from),o,w,y,col)
        mark(Math.max(s,gap.to),t,o,w,y,col)
      }:mark
      if(rail){
        track.quad(x,z,u,v,2.71,-.024,0xada9a9,3.42)
        for(const s of [-1,1])crossing(0,len,s*.75,.072,.029,0x645d51)
        for(let k=.5;k<len;k+=.72)paint.quad(x+k*dx-1.26*dz,z+k*dz+1.26*dx,x+k*dx+1.26*dz,z+k*dz-1.26*dx,.117,-.004,0x615a4a,1)
        return
      }
      if(tunnel){
        // The ramps and the roofed stretch are laid along with the walls.
        for(const [s,t] of streetParts(id,j,len)){
          const a=x+dx*s,b=z+dz*s,c=x+dx*t,d=z+dz*t
          walk.quad(a,b,c,d,r+side,-.017,pathCol,4.72)
          asphalt.quad(a,b,c,d,radius,0,0xf5f6fc,5.9)
          if(!s)walk.disc(a,b,r+side,-.017,pathCol,4.72)
          if(!s)asphalt.disc(a,b,radius,0,0xf5f6fc,5.9)
        }
      }else walk.quad(x,z,u,v,r+side,-.017,pathCol,4.72)
      if(!tunnel)walk.disc(x,z,r+side,-.017,pathCol,4.72)
      if(!tunnel&&j===line.length-4)walk.disc(u,v,r+side,-.017,pathCol,4.72)
      if(foot||surveyed)return
      const minor=type===1
      const road=asphalt,y=0
      if(minor){
        // Overlapping bends sit a hair apart, so their joints never flicker.
        const y=-.006-(j/2%2)*.0014,s=acc
        aged.frame=(a,b)=>[(a-x)*dz-(b-z)*dx,s+(a-x)*dx+(b-z)*dz]
        aged.quad(x,z,u,v,radius,y,0xffffff,1)
        aged.disc(x,z,radius,y-.001,0xffffff,1)
        if(j===line.length-4)aged.disc(u,v,radius,y-.001,0xffffff,1)
        aged.frame=undefined
        acc+=len
        return
      }
      if(!tunnel){
        road.quad(x,z,u,v,radius,y,0xf5f6fc,5.9)
        road.disc(x,z,radius,y,0xf5f6fc,5.9)
        if(j===line.length-4)road.disc(u,v,radius,y,0xf5f6fc,5.9)
      }
      if(!major)return
      const isRound=id===1396734522
      const start=j===0&&!bridge&&!tunnel?.start?Math.min(.41*len,7):0
      const end=len-(j===line.length-4&&!bridge&&!tunnel?.end?Math.min(.41*len,7):0)
      if(!one&&!isRound){
        if(main){
          crossing(start,end,-medianLine,.067,.023,0xeac45c)
          crossing(start,end,medianLine,.067,.023,0xeac45c)
        }else if(name==='中山路'&&!(id===934685649&&j===0))crossing(start,end,0,.084,.021,0xdab45b)
        else for(let s=-(acc%7.2);s<end;s+=7.2)crossing(Math.max(start,s),Math.min(end,s+3.38),0,.069,.021,0xd4b360)
      }
      if(isRound){
        for(let s=-(acc%6.64);s<len;s+=6.64)crossing(Math.max(0,s),Math.min(len,s+2.72),0,.062,.025,white)
      }
      if(main){
        const col=name==='化州大桥'?0xb5b3ab:white
        // The dashes end where the two-wheel waiting box begins.
        const box=gap&&gap.from-(gap.arm.bikeBox?waitingBox:0)
        const dash=(s:number,t:number,o:number)=>{
          mark(s,Math.min(t,box??t),o,.069,.022,col)
          if(gap)mark(Math.max(s,gap.to),t,o,.069,.022,col)
        }
        for(const d of dividers)for(const off of one?[-d]:[-d,d])
          for(let s=-(acc%7.48);s<end;s+=7.48)dash(Math.max(start,s),Math.min(end,s+3.33),off)
      }
      const paired=pairedWay(id,j)
      for(const s of [-1,1]){
        if(paired&&s>0)continue
        if(name!=='化州大桥'||s<0)crossing(start,end,s*(radius-edgeLine),.061,.019,one&&s===1&&!isRound?0xd4ad54:0xb5b6b0)
        crossing(start,end,s*(radius-.111),.103,.012,0x43454b)
      }
      const zebra=(d:number)=>{
        for(let off=-r+.72;off<r-.46;off+=.73)crossing(d,d+3.35,off,.202,.033,0xd8d8cb)
      }
      if(id===934685649&&j===0){
        // Inbound traffic turns right to join the drum tower roundabout.
        // The white diamond marks the crossing in the opposite lane.
        const point=(off:number,t:number)=>[x+dx*t+dz*off,z+dz*t-dx*off]
        const p=(u:number,v:number)=>point(2.09+u,7.534+v)
        paint.polygon([...p(-.277,3.17),...p(-.277,-.24),...p(.55,-.24),...p(.55,-1.02),
          ...p(1.726,0),...p(.55,1.026),...p(.55,.26),...p(.116,.26),...p(.116,3.17)],.026,white,1)
        const diamond=(w:number,h:number)=>[...point(-2.18-w,9.3),...point(-2.18,9.3+h),
          ...point(-2.18+w,9.3),...point(-2.18,9.3-h)]
        paint.polygon(diamond(.786,1.773),.026,white,1,[diamond(.595,1.374)])
        zebra(15.41);zebra(len-8)
      }
      else if(len>31&&!bridge&&!gap&&!paired&&!tunnel?.start&&j===0&&main)zebra(8.56)
      acc+=len
    })
  }
  paintStreets({asphalt,paint,walk})
  avenueSurface(asphalt,paint)
  walk.height=undefined
  underpassSurface(walk,asphalt)
  // Larger stone-paved plazas and riverside footpaths.
  for(const path of byWater)segments(path,(x,z,u,v)=>{
    walk.quad(x,z,u,v,1.897,-.008,0xe1e1db,4.72)
    walk.disc(x,z,1.897,-.008,0xe1e1db,4.72)
  })
  walk.polygon(mallYard,.007,0xf1edeb,5.36,[entryCut,wellCut])
  walk.polygon(estateYard,.006,0xe8e2dc,5.28)
  walk.polygon(mhYard,-.005,0xeceae7,4.37,[mhCut])
  for(const p of plazaYards)walk.polygon(p,-.005,0xeeeef1,4.37)
  for(const area of plazas)walk.polygon(area,-.016,0xe3e3df,4.72)
  walk.disc(drum.x,drum.z,13.62,.027,0xf0f0ee,4.1,38)
  const a=local(temple,temple.a,0,-61),b=local(temple,temple.a,0,61)
  walk.quad(a.x,a.z,b.x,b.z,34.5,-.009,0xf3f4f4,4.1)
  walk.disc(pagoda.x,pagoda.z,33.12,-.006,0xfdf9f4,4.1,46)
  walk.quad(pagoda.x,pagoda.z,pavilion.x,pavilion.z,2.98,-.007,0xf3f1ea,4.1)
  walk.quad(pagoda.x,pagoda.z,1290,1341,3.61,-.008,0xf3f1ea,4)
  walk.disc(pavilion.x,pavilion.z,10.12,-.004,0xe3e5e8,4.1)
  walk.quad(jetty.x,jetty.z,115,jetty.z,2.38,-.009,0xe9e9ec,4.1)
  walk.quad(orchard.x+20,orchard.z,orchard.x+21,535,2.21,-.007,0xd4c9ae,4.3)
  walk.quad(-2019,535,-2034,606,2.21,-.007,0xd4c9ae,4.3)
  for(const s of [-1,1]){
    const a=local(street,street.a,s*6.94,-26.1),b=local(street,street.a,s*6.94,26.1)
    walk.quad(a.x,a.z,b.x,b.z,2.23,.036,0xf0f6fe,4.12)
  }
  land.done(world.m.ground,world.scene)
  park.done(world.m.park,world.scene)
  world.surface(walk.done(world.m.pavement,world.scene))
  world.surface(track.done(world.m.slabs,world.scene))
  world.surface(asphalt.done(world.m.asphalt,world.scene))
  world.surface(aged.done(world.m.aged,world.scene))
  world.surface(paint.done(world.m.markings,world.scene))
}

export function riverfront(world:World){
  const edge=new TownBuilder(world)
  for(const bank of banks){
    segments(bank,(x,z,u,v,len)=>{
      const a=Math.atan2(u-x,v-z)
      const centre={x:(x+u)*.5,z:(z+v)*.5}
      const test=local(centre,a,1,0)
      const side=water.some(p=>inside(test.x,test.z,p))?1:-1
      edge.local(centre.x,0,centre.z,a,()=>{
        const promenade=westPromenade(centre.x,centre.z)
        const central=promenade||centre.z> -469&&centre.z<186&&centre.x> -110&&centre.x<225
        riverWall(edge,len,side,central)
        if(central)stoneParapet(edge,len)
        else{
          edge.base.box(0,1.114,0,.125,.108,len+.12,0x6f797b)
          for(let i=0;i<len;i+=3.54)edge.base.box(0,.617,i-len*.5,.126,1.02,.124,0x768084)
          for(const y of [.456,.77])edge.base.box(0,y,0,.049,.048,len+.06,0x65706c)
        }
        if(z<1510&&z>-1110){
          // Concealed tape in the lower fascia lights the walk at night.
          edge.layer('trim').box(0,.123,0,.584,.055,len+.058,0xa7a186)
          for(let j=0;j<len;j+=10.578)edge.lamp(0,.297,j-len*.5,6.13,.473,1.27)
        }
      })
    })
  }
  for(const x of [88.3,91.501]){
    const z=x<89?-395.782:-362.915
    edge.prop('city-street-lamp',x,z,.795,.87,140)
    edge.lamp(x+1.54,7.674,z+1.272,17,.968,3)
  }
  edge.flush(0,0,9999)
  riversideBeds(world)
  buildBridges(world)
  const rnd=randomGenerator(6002)
  for(const area of [...ponds,...islands]){
    const {x,z,x1,x2,z1,z2}=extent(area)
    const soil=new TownBuilder(world)
    segments(area,(u,v,a,b,len)=>{
      soil.base.box((u+a)/2,-1.559,(v+b)/2,.353,2.916,len+.242,0x605c46,Math.atan2(a-u,b-v))
    },true)
    if(islands.includes(area)){
      for(let i=0;i<201;i++){
        const u=rnd(x1,x2),v=rnd(z1,z2)
        if(!inside(u,v,area))continue
        if(rnd()>.42)soil.prop('plane-tree',u,v,rnd(0,6.28),rnd(.27,.48),273,-.187,0xc5dba1)
        else soil.prop('hazel-shrub',u,v,rnd(0,6.28),rnd(.41,1.1),241,-.179,0xb4bf88)
      }
    }
    soil.flush(x,z,456+Math.hypot(x1-x2,z1-z2)/2)
  }
  const w=new TownBuilder(world),q=w.base
  w.local(jetty.x,0,jetty.z,0,()=>{
    q.box(0,-.221,0,dockSize.w,.426,dockSize.d,0x8a857b)
    for(let i=0;i<62;i++)q.box(0,.018,-6.41+i*.21,17.992,.04,.202,i%3===0?0x887465:0x96816f)
    for(const s of [-1,1]){
      q.box(.07,1.035,s*6,.113, .076,.083,0x586264)
      q.box(0,1.067,s*6,17,.115,.099,0x656c6a)
      for(let i=-8;i<=8;i+=2)q.box(i,.502,s*6,.109,1.078,.109,0x586264)
      for(let x=-7;x<8;x+=7)q.cyl(x,-1.815,s*5,.27,3.74,0x717272,12)
    }
    pierGear(w)
    w.prop('park-bench',3,3.5,-1.57,1,90,.042)
    w.prop('low-plastic-stool',-5,-3,0,1,76,.042)
    w.prop('city-bicycle',4.19,-4,1.9)
    w.lamp(3,3.5,.19,8,.79,1.97)
  })
  w.flush(jetty.x,jetty.z,440)
}
// Keep the central opening clear for the cast, the fish and the walk up
// to the angler. The equipment bays share the land collision footprints.
function pierGear(w:TownBuilder){
  const b=w.detail
  for(const s of [-1,1]){
    for(let i=-8;i<7;i+=4)b.rod([i,-.343,s*5],[i+2.71,-2.529,s*5],.118,0x616965,8)
    for(let i=0;i<4;i++)b.box(-7.655,.31+i*.206,s*5.998,1.19,.028,.047,0x6d7976)
    for(let i=0;i<62;i++)b.cyl(-8.64,.0381,-6.41+i*.21,.019,.003,0x625a4e,6)
    // Cast bollard and an old tyre fender secured over the lip.
    const z=s*3.68
    b.box(-8.67,.08,z,.339,.066,.392,0x4d5556)
    b.cyl(-8.67,.203,z,.087,.254,0x333e3e,10,1.09)
    b.cyl(-8.67,.334,z,.139,.056,0x434a46,10)
    b.hoop(-9.09,-.475,z,.344,.089,0x272b29,Math.PI/2)
    b.rod([-9.095,-.201,z],[-8.993,.062,z],.024,0xa49c80)
    b.rod([-8.993,.062,z],[-8.677,.193,z],.024,0xbaad86)
    // High-visibility rings at either end of the safety rail.
    b.hoop(-7.599,.678,s*5.87,.346,.078,0xe46227)
    for(const k of [-1,1]){
      b.soft(-7.599+k*.346,.678,s*5.87,.165,.122,.16,0xfff4db)
      b.soft(-7.599,.678+k*.346,s*5.87,.122,.161,.16,0xfff4db)
    }
  }
  for(let i=0;i<3;i++){
    const x=-7.946+.349*i,z=4.564+(i%2)*.33
    b.cyl(x,.412,z,.128,.699,0x46535b,12,1.12)
    for(let j=0;j<7;j++)b.hoop(x,.129+j*.092,z,.145,.009,0x849386,0,1.571)
    for(let j=0;j<13;j++){
      const a=j*.484,dx=.143*Math.cos(a),dz=.143*Math.sin(a)
      b.rod([x+dx,.096,z+dz],[x+dx,.709,z+dz],.007,0x778a7a,5)
    }
    b.hoop(x,.742,z,.151,.015,0xe56b1c,0,1.571)
    b.cyl(x,.774,z,.129,.028,0x172a30,12)
  }
  // Bait buckets, catch box, telescopic spare rods and landing net.
  for(const [x,z,c] of [[-6.749,4.372,0x29687e],[-7.845,-4.57,0xc24d24]]){
    b.cyl(x,.257,z,.189,.426,c,16,1.12)
    b.hoop(x,.477,z,.215,.012,0xc6c4ad,0,1.571)
    b.cyl(x,.477,z,.197,.004,0x373e39,16)
    b.hoop(x,.375,z,.197,.011,0x82887e)
  }
  b.soft(-7.135,.248,-4.935,.672,.398,.43,0x3b6b83)
  b.soft(-7.135,.469,-4.935,.684,.064,.444,0xeee6d4)
  b.box(-7.135,.406,-4.713,.123,.128,.033,0x292f2f)
  for(let i=0;i<3;i++){
    const z=-5.35+i*.074
    b.rod([-7.866,.052,z],[-8.153,.376,z],.028,0x805434,7)
    b.rod([-8.153,.376,z],[-10.147,1.932-i*.277,z],.016,0x222e31,6,.27)
  }
  b.rod([-7.721,.095,5.207],[-7.137,1.166,6.009],.023,0x627b87)
  b.hoop(-7.068,1.388,5.938,.241,.018,0x507989)
  for(let j=-4;j<=4;j++){
    const d=Math.sqrt(.236**2-(j*.05)**2)
    b.rod([-7.068+.05*j,1.388-d,5.938],[-7.068+.05*j,1.388+d,5.938],.004,0x36586c,4)
  }
}

// Strings of red silk lanterns below the crowns, as on the drive east from
// Huazhou Bridge towards the station.
function lanterns(world:World){
  const tiles=new Map<string,TownBuilder>()
  for(const {x,z,a,k} of lanternTrees){
    const i=Math.floor(x/120),j=Math.floor(z/120),key=i+','+j
    if(!tiles.has(key))tiles.set(key,new TownBuilder(world))
    const w=tiles.get(key)!,d=w.detail,rnd=randomGenerator(Math.abs(Math.round(x*7+z*13))+5)
    w.local(x,0,z,a,()=>{
      const n=4+Math.floor(rnd()*4)
      for(let q=0;q<n;q++){
        const t=(q+rnd()*.6)*Math.PI*2/n,reach=(2.6+rnd()*2.1)*k*2.1
        const u=Math.sin(t)*reach,v=Math.cos(t)*reach,top=6.6*k*1.9+rnd()*.5,size=.15+rnd()*.035
        for(let m=0;m<(rnd()<.4?2:1);m++){
          const y=top-.42-m*.62
          w.layer('bulbs').oval(u,y,v,size,size*.86,size,0xb3180f)
          d.cyl(u,y+size*.86,v,size*.5,.035,0xd2a243,6)
          d.cyl(u,y-size*.86,v,size*.5,.035,0xd2a243,6)
          d.cyl(u,y-size*.86-.13,v,.022,.22,0xc02a18,4)
        }
        d.cyl(u,top,v,.008,.95,0x3a2f24,4)
      }
    })
  }
  for(const [key,w] of tiles){
    const [i,j]=key.split(',').map(Number)
    w.flush((i+.5)*120,(j+.5)*120,210,190)
  }
}

export function streetFurniture(world:World){
  lanterns(world)
  avenueSignals(world)
  streetSigns(world)
  for(const p of furnishings){
    if(p.road)continue
    world.props.add(p.name,p.x,p.z,p.a,p.k,p.r,-.012,p.tint)
    if(p.name==='city-street-lamp'){
      const light=local(p,p.a,0,2.854*p.k)
      world.lamps.source(new Vector3(light.x,9.016*p.k,light.z),13.72,.898,3.231)
    }
  }
}
import { Vector3 } from 'three'
