import { heightOf, nearMall } from '../game/mallLevels.ts'
import { cases, fixtures, inRoom, isBoutique, kartClub, seatedDining, shops, type Fixture, type Shop } from '../game/shops.ts'
import { onTrack } from '../game/kart.ts'
import { type Point } from '../game/math.ts'
import { mallPoint, plazaPoint, wanda } from '../game/wanda.ts'
import { TownBuilder, type World } from './builder.ts'
import { black, course, kartBody, yellow } from './kartTrack.ts'
import { booth, curvedBar, restaurant } from './restaurant.ts'
import { boxOffice, entry, foyer, lounge, waitingBench, yellowKiosk } from './foyer.ts'
import { hotpotFront, hotpotRoom, reception } from './haidilao.ts'
import { beautyIsland, displayStock, studio } from './showrooms.ts'
import { boutique, fronts, stock } from './boutique.ts'
import { arcade, claw, dining, fashion } from './mallRetail.ts'
import { boardUV, type Board } from './mallSigns.ts'
import { menuUV } from './menuPrint.ts'
import { artUV, promotion } from './mallArt.ts'
import { Batch, footShadow } from './geometry.ts'
import { ink, steel } from './wandaShapes.ts'

const cream=0xffefd5,gold=0xb6864d,night=0x282136
const fabrics=[0xd98e75,0x8f3239,0x274659,0x609f93,0xe2c59b,0xf6d0c5,0x526789,0x355755,0xf3eee4]
function title(w:TownBuilder,name:Board,x:number,y:number,z:number,width:number,h:number){
  w.layer('mallSigns').plane(x,y,z,width,h,0xffffff,0,0,boardUV(name))
}
function inShop(w:TownBuilder,r:Shop,build:()=>void){
  w.local(r.x,heightOf(r.floor),r.z,r.side>0?Math.PI:0,build)
}
function finish(r:Shop){
  const id=r.id
  if(id==='race')return yellow
  if(id==='arcade')return 0x427c13
  if(r.floor<=1&&fronts[id]!==undefined)return fronts[id]
  if(id==='cinema')return 0x221c1c
  if(id==='buffet')return 0x7c2223
  if(id==='banquet')return 0x782e1a
  if(id==='fish')return 0x19191d
  if(id==='rice'||id==='cuifish')return 0xac261d
  if(id==='gold'||id==='jewelry')return 0x9b251f
  if(id==='gifts')return 0x4e994a
  if(id==='digital'||id==='jersey')return 0x282735
  if(id==='cosmetics'||id==='skincare')return 0xc2777b
  if(id==='kids'||id==='baby'||id==='toys')return 0xef7664
  return [0x2a4249,0x382822,0xa45641,0x704832,0xb69478,0x215e54][(Math.round(Math.abs(r.x))+r.floor)%6]
}

export function shopShells(w:TownBuilder){
  const g=w.layer('gallery'),glow=w.layer('mallGlow'),glass=w.layer('glass')
  for(const r of shops)inShop(w,r,()=>{
    const {w:span,d,door,id}=r,c=finish(r),edge=(span-door)/2
    const dark=id==='arcade'||id==='cinema'||id==='digital'||id==='nike'||id==='passion'
    const wear=r.floor<=1&&isBoutique(id)
    const wall=id==='cinema'?0x1b1818:id==='buffet'?0x752623:id==='fish'?0x261b1d:dark?night:id==='race'?yellow:r.floor===3?0xd4b185:0xf2e2d0
    g.box(0,2.58,-d,span,5.35,.226,wall)
    g.box(0,5.116,-d/2,span,.168,d,id==='nike'||id==='anta'||id==='haidilao'?0x211f20:dark?0x15142b:0xf3ecdf)
    w.layer('polished').plane(0,.046,-d/2,span,d,id==='cinema'?0x282321:id==='fish'?0x4b3731:id==='haidilao'?0xbb9877:wear?id==='anta'?0xb9b6b2:id==='nike'?0x81796e:id==='adidas'?0xb1a89a:0xe4d6c2:dark?0x6a546a:r.floor===3?0xae896a:0xd6c4a7,0,-Math.PI/2)
    g.box(0,4.598,0,span,1.27,.414,c)
    const len=Math.min(span-1.46,id==='race'||id==='arcade'?8.91:6.58)
    if(id==='haidilao')hotpotFront(w,span)
    else if(id!=='cinema')title(w,id,0,4.568,.218,len,1.024)
    glow.box(0,3.99,.213,span-.33,.054,.048,id==='arcade'?0xc0ff40:0xffe7be)
    g.box(0,.093,-.416,door,.063,.42,steel)
    for(const s of [-1,1]){
      // Put each party wall inside its own unit so different finishes
      // meet cleanly, without overlapping brickwork at shared boundaries.
      g.box(s*(span/2-.049),2.62,-d/2,.102,5.32,d,wall)
      g.box(s*(span/2-.148),.187,-d/2,.12,.27,d,c)
      g.box(s*(span/2-.121),2.056,0,.23,4.12,.345,c)
      const x=s*door/2
      g.box(x,2.068,0,.14,4.136,.218,c)
      if(edge>.9){
        const u=s*(span+door)/4
        glass.plane(u,2,0,edge-.18,3.86,0x92bbc2)
        g.box(u,.171,0,edge,.24,.237,c)
        glow.box(x+.043*s,2.03,.12,.037,3.843,.023,cream)
        if(edge>2.2&&id!=='fish'&&id!=='rice')g.box(u,2,0,.039,3.951,.078,steel)
      }
      if(id==='race'){
        g.box(x,2.06,0,1.32,4.099,.664,yellow)
        for(let j=0;j<10;j++)for(let i=0;i<3;i++)if((i+j)%2)
          g.box(x+(i-1)*.337,.428+j*.338,.347,.337,.338,.019,black)
      }
      if(id==='arcade'){
        for(let j=0;j<3;j++)glow.box(s*10.013,4.21+j*.334,.244,10.63,.059,.072,j===1?0xfaffee:0xb7fa44)
        // Columns rise through the machine banks, within their footprints.
        for(const z of [-3.68,-7.78]){
          const u=s*8
          g.box(u,3.51,z,1.51,2.8,1.12,0x6bba27)
          for(let i=-1;i<=1;i++)for(const k of [-1,1]){
            glow.box(u+i*.4,3.29+k*.135,z+.574,.123,.347,.029,0xd4ff4f,0,0,k*s*.721)
          }
        }
        g.box(s*(span/2-.383),1.972,-.11,.668,4.08,.601,c)
        glow.box(s*(span/2-.383),2.043,.213,.224,3.736,.062,0x95ed3c)
      }
      if(wear||id==='haidilao')continue
      if(d>6&&id!=='cinema'){
        const yaw=-s*Math.PI/2
        // Wall-mounted displays leave the same floor clearance as the
        // skirting. Position a poster over each end of the back counter.
        const art=r.floor===3?menuUV(id,s===1?0:1,true):artUV(promotion(id))
        const posters=w.layer(r.floor===3?'foyer':'mallArt')
        const size=id==='race'?2.91:2.19
        for(const z of (d>10?[-2.28,-d*.61]:[-d*.44])){
          if(id==='race'&&z< -5)continue
          g.box(s*(span/2-.167),2.143,z,.128,size+.21,size+.206,c)
          posters.plane(s*(span/2-.239),2.143,z,size,size,0xffffff,yaw,0,art)
        }
        if(span>9&&id!=='arcade'&&!cases.includes(id)&&id!=='passion'&&id!=='home'){
          const u=s*(span/2-1.663),h=id==='race'?2.91:1.89
          g.box(u,2.914,-d+.166,h+.16,h+.16,.12,c)
          posters.plane(u,2.914,-d+.237,h,h,0xffffff,0,0,art)
        }
        g.box(s*(span/2-.19),3.326,-d*.55,.27,.362,d*.8,c)
        glow.box(s*(span/2-.37),3.166,-d*.55,.19,.069,d*.8,cream)
      }
    }
    for(let x=1.78-span/2;x<span/2-.9;x+=3.22){
      for(let z=1.67;z<d;z+=3.81){
        g.cyl(x,4.981,-z,.15,.15,black,7)
        glow.cyl(x,4.896,-z,.112,.038,cream,7)
      }
    }
    if(id==='arcade'){
      for(let i=-7;i<=7;i++)glow.box(i*2,4.677,-6.56,.033,.052,12.73,i%3?0xf53583:0x51dafa)
      for(let i=1;i<7;i++)glow.box(0,4.672,-i*2,31.5,.061,.035,0x5954db)
    }
    if(!wear&&!['arcade','cinema','race','grill','meal','haidilao'].includes(id)){
      const width=Math.min(span*.64,5.72)
      g.box(0,3.537,-d+.147,width+.36,1.18,.13,c)
      title(w,id,0,3.537,-d+.218,width,1.07)
    }
    w.lamp(0,3.52,-Math.min(d/2,3),8.4,.5,.163)
  })
}

function products(w:TownBuilder,r:Shop,f:Fixture){
  const b=w.layer('gallery'),d=w.detail,c=finish(r)
  const n=Math.ceil(f.w/5.97),width=f.w/n
  for(let j=0;j<n;j++)w.local((j-(n-1)*.5)*width,0,0,0,()=>{
    const tint=(i:number)=>fabrics[(i+j+Math.round(Math.abs(r.x))+r.floor)%fabrics.length]
    b.box(0,.178,0,width-.07,.244,1.33,c)
    if(f.kind==='rail'){
      for(const s of [-1,1])d.cyl(s*(width*.5-.22),1.146,0,.046,1.935,gold,7)
      b.box(0,2.111,0,width-.215,.071,.065,gold)
      for(let k=0;k<13;k++){
        const x=(k-6)*(width-.76)/13,cloth=tint(Math.floor(k/3))
        d.box(x,2.011,0,.034,.246,.051,gold)
        d.box(x,1.83,0,.111,.156,.822,cloth,0,0,.19)
        b.box(x,1.33,.014,.193,1.012,.673,cloth,.061)
        d.box(x,1.65,.408,.165,.234,.161,cloth)
      }
    }else{
      const book=r.id==='book'||r.id==='art',footwear=r.id==='shoes'||r.id==='sport'
      b.box(0,1.019,0,width-.18,1.697,.139,c)
      for(const s of [-1,1])b.box(s*(width/2-.092),1.02,0,.077,1.686,1.307,c)
      for(let j=0;j<=3;j++){
        const y=.315+j*.516
        b.box(0,y,0,width-.054,.067,1.348,0xe4d5be)
        if(j===3)break
        for(const s of [-1,1])for(let k=-3;k<=3;k++){
          const x=k*(width-.39)/7,z=s*.397,t=tint(k+3+j*4)
          if(footwear){
            d.box(x,y+.117,z,.461,.144,.241,t)
            d.box(x,y+.068,z,.491,.066,.263,cream)
            d.box(x-.114,y+.196,z,.185,.132,.228,t)
          }else if(book){
            for(let q=-1;q<=1;q++){
              const u=width/26
              d.box(x+q*u,y+.206,z,u*.855,.316+.067*Math.abs(q),.356,tint(k+j+q+6))
            }
          }else{
            d.box(x,y+.199,z,.356,.322,.335,t)
            d.box(x,y+.223,z+s*.171,.24,.111,.014,cream)
            if(r.id==='bags')d.hoop(x,y+.35,z,.106,.023,c)
          }
        }
      }
    }
  })
}

function table(w:TownBuilder,c:number){
  const b=w.layer('gallery'),d=w.detail
  b.box(0,.836,0,1.271,.112,1.36,0xba8957)
  d.cyl(0,.439,0,.099,.762,ink,8)
  for(const s of [-1,1]){
    b.box(s*1.089,.506,0,.67,.134,1.252,c)
    b.box(s*1.445,.817,0,.132,.881,1.261,c,0,0,-s*.103)
    for(const u of [-1,1])b.box(s*1.114,.277,u*.55,.625,.486,.09,ink)
    d.cyl(s*.283,.93,0,.234,.112,cream,9,1.215)
    d.cyl(s*.293,1,.037,.167,.074,0xc26027,8)
    d.cyl(s*.264,.997,s*.458,.091,.24,cream,9)
  }
  d.cyl(0,2.95,0,.024,3.963,ink,6)
  b.cyl(0,2.446,0,.396,.417,c,12,.55)
  w.layer('mallGlow').cyl(0,2.236,0,.307,.043,cream,11)
}

function counter(w:TownBuilder,r:Shop,f:Fixture){
  const b=w.layer('gallery'),d=w.detail,c=finish(r)
  b.box(0,.582,0,f.w,1.044,f.d-.19,c)
  b.box(0,1.138,0,f.w,.079,f.d,cream)
  b.box(f.w*.33,1.36,.13,.064,.411,.071,steel)
  b.box(f.w*.33,1.53,.13,.57,.367,.055,black,0,-.08)
  b.box(f.w*.33,1.53,.171,.504,.296,.019,0x6296a5)
  w.layer('mallGlow').box(0,.232,f.d/2-.074,f.w-.29,.041,.039,cream)
  if(r.id==='race'||r.id==='cinema'){
    title(w,r.id==='race'?'goKart':'concessions',0,.62,f.d/2-.076,f.w-.42,.613)
  }else{
    for(let j=0;j<4;j++){
      const x=(j-1.5)*(f.w-.57)/4,print=r.id==='passion'?j%2?'tea':'fruit':j===0?'tea':j===3?'fruit':promotion(r.id)
      b.box(x,2.523,-.33,(f.w-.59)/4,1.117,.178,ink)
      const fourth=r.floor===3
      w.layer(fourth?'foyer':'mallArt').plane(x,2.521,-.223,(f.w-.775)/4,1.014,cream,0,0,fourth?menuUV(r.id,j):artUV(print))
    }
    for(let k=0;k<6;k++){
      const x=f.w*(k-3)/9
      d.cyl(x,1.297,.079,.127,.238,k%2?0xb85538:0xeda454,8,1.17)
      d.cyl(x,1.432,.079,.15,.052,cream,8)
      d.box(x,1.567,.081,.032,.262,.029,0x65825e)
    }
  }
}

function furniture(w:TownBuilder,r:Shop,f:Fixture,i:number){
  const g=w.layer('gallery'),d=w.detail
  if(f.kind!=='track'){
    w.layer('contact').plane(0,.069,0,f.w*1.42+.85,f.d*1.5+.74,cream,0,-Math.PI/2)
  }
  if(r.floor<=1&&isBoutique(r.id)&&f.kind!=='fashion'&&f.kind!=='sport')return stock(w,r,f)
  switch(f.kind){
    case 'showcase':case 'console':case 'jog':case 'weights':case 'bed':case 'sofa':
      displayStock(w,r,f,finish(r));break
    case 'post':case 'drinks':case 'produce':case 'nails':
    case 'welcome':case 'queue':case 'sauce':reception(w,f);break
    case 'machine':
      claw(w,i)
      title(w,'claw',0,2.4,.957,1.534,.29)
      break
    case 'track':
      course(g,w.layer('mallGlow'))
      title(w,'goKart',0,3.03,-9.837,9.67,2.074)
      for(const s of [-1,1]){
        for(let i=-1;i<=1;i++)for(let j=0;j<10;j++)if((i+j)%2){
          g.box(9.263*s+.492*i,.488+j*.487,-9.82,.491,.486,.091,black)
        }
        for(let i=-2;i<=2;i++)for(let j=0;j<2;j++)if((i+j)%2){
          g.box(12.689*s+.55*i,1.122+j*.55,-9.82,.549,.55,.091,black)
        }
        for(let j=-4;j<=4;j++)for(const v of [-1,1])
          d.box(s*17.75,2.521+v*.379,1.47*j,.092,1.01,.288,black,0,s*v*.58)
      }
      g.box(0,.579,9.664,35.61,.95,.129,black)
      g.box(0,1.065,9.662,35.63,.095,.146,yellow)
      break
    case 'bleacher':
      g.box(0,1.132,-.29,12.47,.112,.563,black)
      for(let k=-4;k<=4;k++){
        const x=k*1.362
        g.cyl(x,.763,.174,.256,.072,black,10)
        g.cyl(x,.421,.174,.071,.659,cream,6)
        g.cyl(x,.11,.174,.235,.066,cream)
        d.box(x,.592,-.29,.112,1.043,.121,cream)
      }
      break
    case 'screen':boxOffice(w);break
    case 'kiosk':yellowKiosk(w);break
    case 'lounge':lounge(w);break
    case 'bench':waitingBench(w);break
    case 'tickets':entry(w);break
    case 'curved':curvedBar(w,f,r.id==='buffet');break
    case 'bank':arcade(w);break
    case 'bar':dining(w,r.id==='grill');break
    case 'sport':case 'fashion':fashion(w,f.kind==='sport');break
    case 'table':
      if(seatedDining(r))booth(w,r,f,finish(r))
      else table(w,finish(r))
      break
    case 'counter':counter(w,r,f);break
    case 'play':
      g.box(0,.261,0,4.12,.417,2.96,0x46bfc4)
      for(let i=0;i<4;i++){
        const color=[0xffac1f,0xee8176,0x47b1ad,0x8b60d4][i]
        const x=(i-1.5)*.98,z=i%2?.62:-.62
        g.oval(x,.898,z,.448,.461,.434,color)
        g.oval(x,1.367,z,.478,.379,.431,color)
        for(const s of [-1,1]){
          d.oval(x+s*.33,1.649,z,.129,.174,.137,color)
          d.oval(x+s*.157,1.452,z+.387,.051,.07,.055,black)
        }
        d.oval(x,1.309,z+.381,.149,.108,.114,cream)
      }
      break
    default:products(w,r,f)
  }
}

// Separate upper and lower merchandise meshes. Keep signs and the shop
// shells visible across the atrium while culling the hidden stock.
export function buildStock(world:World){
  // Group stock by stretch of corridor. The far end still has its glass and
  // fascia, but tiny hangers, clasps and laces can leave the draw list.
  const groups=[0,1,2,3].flatMap(floor=>[-2,-1,0,1,2].map(zone=>{
    const centre=plazaPoint(zone*49,0)
    const meshes=world.capture(()=>{
      const w=new TownBuilder(world)
      w.local(wanda.x,0,wanda.z,wanda.a,()=>{
        if(floor===0&&zone===1)beautyIsland(w)
        for(const r of shops)if(r.floor===floor&&Math.round(r.x/49)===zone)inShop(w,r,()=>{
          if(r.id==='cinema')foyer(w)
          else if(r.id==='haidilao')hotpotRoom(w)
          else if(r.id==='passion')studio(w)
          else if(floor===3)restaurant(w,r)
          else if(floor<=1&&isBoutique(r.id))boutique(w,r)
          for(const [i,f] of fixtures(r).entries())w.local(f.u,0,-f.t,0,()=>furniture(w,r,f,i))
        })
      })
      w.flush(centre.x,centre.z,121,61,0)
    })
    for(const mesh of meshes)mesh.userData.noCast=true
    return {floor,meshes,details:meshes.filter(m=>m.name==='detail')}
  }))
  const track=fixtures(kartClub).find(f=>f.kind==='track')!
  const origin=inRoom(kartClub,track.u,track.t)
  const cars=[0xf4362c,0x00b4cb].map(color=>{
    const b=new Batch()
    kartBody(b,color)
    const mesh=b.mesh(world.m.gallery,false,false),shadow=footShadow(2.55,3.76)
    shadow.position.y=.043
    mesh.add(shadow)
    world.scene.add(mesh)
    return mesh
  })
  return (p:Point,t:number)=>{
    const pos=nearMall(p)?mallPoint(p):undefined
    for(const [i,car] of cars.entries()){
      car.visible=!!pos&&Math.abs(heightOf(2)-(p.y??0))<5.9&&Math.abs(pos.x-kartClub.x)<69
      if(!car.visible)continue
      const q=onTrack(t*6.2+4+i*27,Math.sin(t*.96+1.25*i)*.69)
      const at=plazaPoint(origin.x-q.x,origin.z-q.z)
      car.position.set(at.x,heightOf(2)+.148,at.z)
      car.rotation.y=wanda.a+Math.PI*1.5-q.angle
    }
    for(const {floor,meshes,details} of groups){
      const dy=Math.abs(heightOf(floor)-(p.y??0))
      // From another floor only the fronts and large displays are visible
      // past the balcony. Show the small stock on the escalator landing.
      if(!pos||Math.abs(pos.x)>153||Math.abs(pos.z)>65||dy>7.21){
        for(const mesh of meshes)mesh.visible=false
      }else if(dy>4.57){
        for(const mesh of details)mesh.visible=false
      }
    }
  }
}
