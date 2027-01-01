import * as T from 'three'
import { baySide, bypass, bypassZ, chargers, crossings, garageDepth, garageWidth, parkingRows, perimeterWalls, pillars, rampWalls, zoneAt, zones } from '../game/garage.ts'
import { basementBank, deck, entryLane, exitLane, heightOf, nearMall, rampLength, ramps, rampWidth, rect, stairHole } from '../game/mallLevels.ts'
import { type Point, randomGenerator } from '../game/math.ts'
import { garage, mallPoint, wanda } from '../game/wanda.ts'
import { model } from './assets.ts'
import { TownBuilder, type World } from './builder.ts'
import { distantMesh } from './detail.ts'
import { type XYZ } from './geometry.ts'
import { boardUV, glyphUV, zoneUV, type Board } from './mallSigns.ts'
import { lifts } from './mallRetail.ts'
import { supermarket } from './supermarket.ts'
import { ink, silver, slab } from './wandaShapes.ts'

const white=0xf9f6ee,yellow=0xffc431,black=0x222328,concrete=0x969e9c
const tint=(floor:number)=>floor===-1?0x12887c:0x2464ab
const ceiling=deck-.57
function overhead(w:TownBuilder,x:number,y:number,z:number,label:Board,dir=1){
  w.local(x,y,z,dir*Math.PI/2,()=>{
    w.base.box(0,0,0,4.43,.92,.154,ink)
    w.layer('mallSigns').plane(0,0,.086,4.36,.876,0xffffff,0,0,boardUV(label))
    for(const s of [-1,1])w.base.cyl(1.73*s,.68,0,.027,.619,ink,6)
  })
}

export function arrow(w:TownBuilder,x:number,y:number,z:number,dir:number,slope=0){
  const b=w.layer('concrete')
  // Use the sloping road plane for all three strokes of each arrow.
  const q=(u:number,v:number):XYZ=>[x+u*dir,y+u*dir*slope,z+v]
  b.face(q(-1.86,-.18),q(.39,-.18),q(.39,.18),white,q(-1.86,.18))
  b.face(q(.18,-.76),q(1.91,0),q(.18,.76),white)
}

function rampsAndPortal(w:TownBuilder){
  const b=w.layer('concrete'),slope=deck/rampLength
  for(const {x,z,w:width,d,bottom,top} of rampWalls){
    b.box(x,(bottom+top)/2,z,width,top-bottom,d,concrete)
  }
  for(const {x,floor} of ramps){
    const y=heightOf(floor),z=garage.z,end=x-rampLength
    const line=(u:number,v:number,h=0):XYZ=>[u,y+(u-x)*slope+h,v]
    const strip=(u:number,v:number,d:number,length:number,c:number,h:number)=>{
      b.face(line(u,v-d/2,h),line(u-length,v-d/2,h),line(u-length,v+d/2,h),c,line(u,v+d/2,h))
    }
    strip(x+.002,z,rampWidth,rampLength+.01,0x68716e,.022)
    for(const s of [-1,1]){
      strip(x,z+s*5.311,.146,rampLength,white,.041)
      strip(x,z+s*.116,.104,rampLength,yellow,.041)
      const v=z+s*5.783
      for(let u=end;u<x;u+=2){
        const c=(u-end)%4?yellow:black
        b.face(line(u,v,.028),line(u+2,v,.028),line(u+2,v,.391),c,line(u,v,.391))
        b.face(line(u,v,.385),line(u+2,v,.385),line(u+2,v-s*.221,.385),c,line(u,v-s*.221,.385))
      }
      const top=floor?heightOf(-1)+1.27:3.793
      for(const u of [end,x-12]){
        const h=Math.min(top,u===end?y-.69:top)
        b.face(line(u,v,.381),line(u+12,v,.381),[u+12,h,v],0xe1e1d7,[u,h,v])
      }
      b.face(line(end+12,v,.381),line(x-12,v,.381),[x-12,y+.24,v],0xe1e1d7,[end+12,y-.52,v])
      for(let u=end;u<x;u+=2.4){
        const t=Math.min(x,u+2.4)
        b.face(line(u,v-s*.026,1.09),line(t,v-s*.026,1.09),line(t,v-s*.026,1.86),tint(floor-1),line(u,v-s*.026,1.86))
        for(const dy of [-1,1]){
          const dir=s*dy
          w.layer('gallery').rod(line(u+.57,v-s*.055,1.483),line(u+.57-dir*.368,v-s*.055,1.483+dy*.284),.054,white,5)
        }
      }
    }
    for(let j=0;j<4;j++){
      const u=x-4-j*9
      for(const s of [-1,1])arrow(w,u,y+slope*(u-x)+.052,z+s*2.812,s,slope)
      for(let k=0;k<5;k++)for(const side of [-1,1])strip(u-2.13-k*.384,z+side*2.88,4.12,.128,0xd6cf92,.053)
    }
  }
  // Sloped soffit joins the outside fascia to the level B1 ceiling.
  for(let i=0;i<12;i++){
    const x=132-i*2,h=3.94-i*.375
    b.face([x,h,-19],[x,h,-7],[x-2,h-.375,-7],0x565b5c,[x-2,h-.375,-19])
    if(i%2===0)w.layer('mallGlow').box(x,h-.085,-13,.163,.063,8.616,white)
    for(const z of [-19,-7]){
      b.face([x,h,z],[x-2,h-.375,z],[x-2,h-4.1,z],0xc5c5bc,[x,h-4.1,z])
    }
  }
  b.box(11.87,-4.952,-13,.42,1.979,12,concrete)
  b.box(48.14,-8.42,-13,.427,4.76,12,concrete)
  for(const [x,y,dir] of [[11.642,-4.567,-1],[48.359,-8.913,1]]){
    for(let i=-7;i<=7;i++)b.box(x,y,-13+i*.762,.045,.631,.421,i%2?yellow:black,0,dir*.53)
  }
  for(const z of [entryLane,exitLane]){
    const dir=z===entryLane?1:-1
    overhead(w,129,2.985,z,dir>0?'entry':'out',dir)
    arrow(w,140,.053,z,-dir)
  }
}


function deckShell(w:TownBuilder,floor:number){
  const b=w.layer('concrete'),color=tint(floor)
  const box=rect(0,0,garageWidth,garageDepth)
  const well=stairHole(basementBank),pit=rect(30,-13,rampLength,rampWidth)
  const upper=floor===-1
  const cap=upper?[box[0],box[1],{x:125,z:-19},{x:108,z:-19},{x:108,z:-7},{x:125,z:-7},box[2],box[3]]:box
  slab(b,box,upper?[pit,well]:[],.006,0x8c9994)
  slab(b,cap,upper?[well]:[well,pit],ceiling,0x7e8282,true)
  for(const {x,z,w:width,d} of perimeterWalls(floor)){
    b.box(x,ceiling/2,z,width,ceiling+.04,d,0xd1d2c6)
    b.box(x,1.463,z,width+.034,.643,d+.036,color)
    b.box(x,.278,z,width+.052,.56,d+.052,black)
  }
  for(const {x,z} of pillars(floor)){
    b.box(x,2.342,z,.862,4.896,.862,0xd0d4ca)
    const zone=zoneAt(x,floor),band=sector(zone)
    b.box(x,1.872,z,.874,1.624,.874,band)
    for(const s of [-1,1]){
      for(const v of [-1,1])for(let j=0;j<5;j++)b.box(x+s*.415,.111+j*.217,z+v*.415,.153,.216,.152,j%2?black:yellow)
      // Both faces of a column can be read from the driving aisle.
      w.layer('mallSigns').plane(x,2.31,z+s*.444,.844,.273,white,s===1?0:Math.PI,0,zoneUV(zone))
      w.layer('mallSigns').plane(x,1.684,z+s*.445,.673,.694,white,s===1?0:Math.PI,0,glyphUV(zone))
      w.layer('mallSigns').plane(x+s*.445,1.848,z,.718,.756,white,s*Math.PI/2,0,glyphUV(zone))
    }
  }
  for(const z of [-29.47,-13,10.82,26.55]){
    // Split conduits so they stop at the shaft, ramp edges and shop walls.
    const runs=z===-13?(upper?[[-124,108]]:[[-124,11.86],[48.14,124]]):[[-124,124]]
    for(const [a,end] of runs){
      for(const [i,d] of [-2.5,-2.21,2.7].entries())b.box((a+end)/2,4.437,z+d,end-a,.122,i===2?.454:.141,i===2?silver:0xae352c)
      for(let x=a+4;x<end;x+=9){
        b.box(x,4.552,z,.39,.54,8.543,0x969b94)
        for(const d of [-1.36,1.36])w.layer('mallGlow').box(x,4.26,z+d,.176,.064,2.422,0xf1faff)
      }
    }
  }
  for(const x of (upper?[92,72,54,-15,-49,-90]:[6,-29,-49,-69,-98])){
    const next=upper?x<50?'b1':'second':'b2'
    overhead(w,x,3.642,entryLane,next)
    overhead(w,x,3.642,exitLane,upper?(x===-15?'right':'out'):'first',-1)
    for(const s of [-1,1])w.layer('mallSigns').plane(x+s*.087,3.642,s>0?exitLane:entryLane,4.36,.876,white,s*Math.PI/2,0,zoneUV(zoneAt(x,floor)))
  }
  // At the blind ends of the second ramp, sign the cross aisle past
  // the lift shafts all the way back to the uphill lane.
  const [start,end]=bypass(floor),dir=upper?1:-1
  if(!upper)overhead(w,98,3.642,entryLane,'left')
  overhead(w,start,3.642,bypassZ-7,upper?'left':'right',2)
  overhead(w,end-dir*7,3.642,bypassZ,upper?'left':'right',-dir)
  overhead(w,end,3.642,-4,'right',0)
  for(const x of [18,41,65])arrow(w,x,.043,bypassZ,dir)
  for(const x of [-49,64])for(const s of [-1,1]){
    if(s===1&&x===64)continue
    overhead(w,x,3.666,1.68,'mall',s)
  }
  for(let x=-121;x<124;x+=4){
    if((upper?x>95:x>10&&x<50)||upper&&x>11&&x<50)continue
    b.plane(x,.043,-13,2.148,.136,yellow,0,-Math.PI/2)
    if((x+121)%24===0)for(const side of [-1,1])arrow(w,x,.048,-13+side*2.81,side)
  }
  for(const z of [-19.04,-6.96])for(const [a,end] of (upper?[[-124,11],[48,96]]:[[-124,12],[48,124]])){
    b.plane((a+end)/2,.032,z,end-a,.117,white,0,-Math.PI/2)
  }
  // Stripe pedestrian crossings towards both lifts and across the drive aisle.
  for(const x of crossings(floor)){
    for(let i=0;i<16;i++)b.plane(x,.049,-18.65+i*.748,3.1,.393,0xf4f1d3,0,-Math.PI/2)
    for(const z of [-22.37,-3.221]){
      const band=sector(zoneAt(x,floor))
      b.plane(x,.035,z,3.11,6.18,band,0,-Math.PI/2)
      for(const s of [-1,1])b.plane(x+s*1.49,.043,z,.092,6.18,white,0,-Math.PI/2)
    }
    if(x===-79||x===-37||x===-49||x===64){
      const label=x===-79||x===-37?'marketExit':'mall'
      // A straight walking strip through the cleared row leads to each
      // supermarket entrance and to the vestibules of the two lifts.
      b.plane(x,.035,2.41,3.11,5.68,sector(zoneAt(x,floor)),0,-Math.PI/2)
      for(const s of [-1,1])b.plane(x+s*1.49,.043,2.41,.092,5.68,white,0,-Math.PI/2)
      overhead(w,x,3.63,-5.68,label,2)
      for(const z of [-4.23,2.61])w.local(x,.048,z,-Math.PI/2,()=>arrow(w,0,0,0,1))
    }
  }
  // Low wheel stops and the hatched lift forecourts leave the transverse
  // bypass and walking lines clear, including at its two turning pockets.
  for(const x of [-49,64]){
    b.plane(x,.052,6.42,7.16,2.78,0xb9874c,0,-Math.PI/2)
    for(const s of [-1,1])for(let j=0;j<4;j++)b.plane(x+s*(2.012+j*.42),.062,6.42,.14,2.74,0xffdd81,.24,-Math.PI/2)
    w.layer('mallSigns').plane(x,.063,6.44,3.036,.82,white,Math.PI,-Math.PI/2,boardUV('mall'))
  }
  b.plane(0,.024,6.282,235,2.72,color,0,-Math.PI/2)
  for(const s of [-1,1])b.plane(0,.029,6.282+s*1.296,235,.077,white,0,-Math.PI/2)
}
const sector=(zone:string)=>[0xbf6047,0xa27731,0x32838d,0x7376ad,0x128775,0x515dac,0x2d83a9,0x724988,0x975170,0x327884,0xc07235][zones.indexOf(zone)]
function stripeStalls(w:TownBuilder,slots:typeof parkingRows[number]['slots']){
  const b=w.layer('concrete')
  for(const {x,z,charge,parked,code,access,zone} of slots){
    const tone=charge?0x1c9470:access?0x3665a2:0x74817f
    b.plane(x,.017,z,2.96,5.447,tone,0,-Math.PI/2)
    for(const s of [-1,1]){
      b.plane(x+s*1.457,.024,z,.084,5.51,white,0,-Math.PI/2)
      b.plane(x,.029,z+s*2.673,2.93,.093,white,0,-Math.PI/2)
    }
    const face=baySide(z)
    w.local(x,0,z,face>0?0:Math.PI,()=>{
      b.plane(0,.032,2.203,2.78,.722,sector(zone),0,-Math.PI/2)
      for(const [i,digit] of [...code].entries()){
        w.layer('mallSigns').plane((i-1.5)*.456,.046,2.2,.457,.595,white,0,-Math.PI/2,glyphUV(digit))
      }
      if(!parked&&!charge)for(const s of [-1,1]){
        b.box(s*.777,.105,-1.88,.637,.179,.162,black)
        b.box(s*.777,.113,-1.88,.268,.183,.174,yellow)
      }
      if(access)w.layer('mallSigns').plane(0,.048,.061,2.671,.72,white,0,-Math.PI/2,boardUV('family'))
    })
    if(parked)b.plane(x,.034,z,2.116,4.727,0x505651,0,-Math.PI/2)
    if(charge){
      b.box(x,.093,3.614,1.722,.185,.22,yellow)
      const glow=w.layer('mallGlow')
      // A white lightning bolt on each of the three green bays.
      glow.face([x-.48,.046,1.64],[x+.19,.046,2.993],[x+.12,.046,1.64],0xd5ffd1)
      glow.face([x+.48,.046,1.94],[x-.19,.046,.59],[x-.12,.046,1.94],0xd5ffd1)
      glow.box(x,.046,1.79,.626,.012,.32,0xd5ffd1)
    }
  }
}

function charging(w:TownBuilder){
  const b=w.layer('gallery'),d=w.detail
  for(const x of chargers)w.local(x,0,4.142,Math.PI,()=>{
    b.box(0,.128,0,1.098,.251,.567,ink)
    b.box(0,1.078,0,.732,1.564,.24,0xc42631)
    for(const s of [-1,1])b.box(s*.393,1.047,0,.178,1.753,.468,white)
    b.box(0,1.876,0,.899,.177,.494,white)
    b.box(0,.522,0,.882,.71,.425,white)
    b.box(0,1.243,.118,.442,.67,.218,black)
    d.box(0,1.288,.232,.331,.282,.012,0x5faabb)
    w.layer('mallGlow').box(0,1.479,.233,.255,.038,.013,0x63f892)
    for(let i=0;i<12;i++){
      const f=(t:number):XYZ=>[.46+.119*Math.sin(t*Math.PI/6),.978+.652*Math.cos(t*Math.PI/6),.261]
      b.rod(f(i),f(i+1),.027,black,5)
    }
  })
  for(const s of [-1,1]){
    b.box(72,3.53,4.462,8.812,1.146,.124,ink)
    w.layer('mallSigns').plane(72,3.527,4.463+s*.069,7.97,1.097,white,s>0?0:Math.PI,0,boardUV('charge'))
    b.cyl(72+s*3.482,4.4,4.45,.032,.932,ink,6)
  }
}

export function parkedFleet(world:World,cars:{x:number,z:number,dir:number}[],random:ReturnType<typeof randomGenerator>){
  const sedan=model('family-sedan')
  const colors=[0xf3efdc,0x242b30,0xffffff,0x734345,0x293849,0x5b6168,0xc6c4bf]
  const group=new T.Group()
  for(const obj of sedan.children){
    const src=obj as T.Mesh
    const batch=new T.InstancedMesh(distantMesh(src.geometry),src.material,cars.length)
    for(const [i,{x,z,dir}] of cars.entries()){
      const m=new T.Matrix4().makeRotationY(dir>0?0:Math.PI)
      m.scale(new T.Vector3(.96,.96,.96)).setPosition(x,.045,z)
      batch.setMatrixAt(i,m)
      if(src.name==='coating')batch.setColorAt(i,new T.Color(colors[Math.floor(random(0,colors.length))]))
    }
    group.add(batch)
  }
  world.scene.add(group)
  return group
}

// The public road's parked-vehicle pool is horizontal. Keep these static
// cars in separate instanced batches, with matching deck-specific colliders.
function parkedCars(world:World){
  const random=randomGenerator(6060)
  const groups=parkingRows.flatMap(({floor,slots})=>[-90,-30,30,90].map(mid=>{
    const cars=slots.filter(s=>s.parked&&s.x>=mid-30&&s.x<mid+30)
    const group=parkedFleet(world,cars,random)
    group.position.set(wanda.x,heightOf(floor),wanda.z)
    group.rotation.y=wanda.a
    return {group,floor,mid}
  }))
  return (p:Point)=>{
    const pos=nearMall(p)?mallPoint(p):undefined
    for(const {group,floor,mid} of groups){
      const h=(p.y??0)-heightOf(floor)
      // From the level above, only cars visible through the stairwell
      // or past the foot of the descending ramp need to be submitted.
      const mouth=floor===-1?96:12
      const visible=pos&&Math.abs(mid-pos.x)<85&&(
        (Math.abs(pos.x-mouth)<58&&Math.abs(pos.z-garage.z)<17)||
        (Math.abs(pos.x-basementBank.x)<15&&Math.abs(pos.z-basementBank.z)<10))
      group.visible=!!pos&&h>=-1.1&&(h<4.65||h<6.9&&!!visible)
    }
  }
}

export function buildGarage(world:World){
  const parts=parkingRows.map(({floor,slots})=>{
    const meshes=world.capture(()=>{
      const w=new TownBuilder(world)
      w.local(wanda.x,0,wanda.z,wanda.a,()=>{
        if(floor===-1)rampsAndPortal(w)
        lifts(w,floor)
        w.local(0,heightOf(floor),0,0,()=>{
          deckShell(w,floor)
          stripeStalls(w,slots)
          if(floor===-1){charging(w);supermarket(w)}
        })
      })
      w.flush(wanda.x,wanda.z,257,227,0)
    })
    for(const mesh of meshes)mesh.userData.noCast=true
    return {floor,meshes}
  })
  const updateCars=parkedCars(world)
  return (p:Point)=>{
    updateCars(p)
    const q=nearMall(p)?mallPoint(p):undefined,y=p.y??0
    for(const {floor,meshes} of parts){
      // Retain the next deck when looking down an open stair or ramp.
      const visible=q&&(floor===-1
        ?y<0||y<7&&(q.x>88||Math.abs(q.x-47)<32)
        :y< -deck||y< -3.4&&q.x<75&&q.x> -19)
      if(!visible)for(const m of meshes)m.visible=false
    }
  }
}
