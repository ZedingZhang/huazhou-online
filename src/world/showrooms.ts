import { cosmeticsIsland, island, jewellers, mobile, type Fixture, type Shop, type Tenant } from '../game/shops.ts'
import type { TownBuilder } from './builder.ts'
import { boardUV, type Board } from './mallSigns.ts'
import { artUV } from './mallArt.ts'

const white=0xfff7e8,oak=0xd8ac7c,bronze=0xb68750,gold=0xffc344,ink=0x272429,blue=0x234ab9,steel=0x827f78
const lacquer=[0xaf2532,0xe87773,0xefa56d,0xe5a7a5,0xbb5967,0x7c465b]
const screens=[0x0475bc,0xf56824,0x34815d,0x7961ba,0x287278,0xc03152]
function sign(w:TownBuilder,key:Board,x:number,y:number,z:number,len:number,h:number){
  w.layer('mallSigns').plane(x,y,z,len,h,white,0,0,boardUV(key))
}

function phone(w:TownBuilder,i:number,tablet=false){
  const d=w.detail,c=screens[i%screens.length]
  const width=tablet?.423:.207,h=tablet?.32:.389
  d.box(0,.025,0,.264,.044,.309,0xbab8b4)
  d.box(0,.122,-.072,.107,.196,.061,steel,0,.274)
  d.box(0,.217,0,width,h,.04,ink,0,-.29)
  d.box(0,.217,.023,width-.026,h-.034,.013,c,0,-.29)
  d.box(0,.293,.005,width*.596,.031,.008,white,0,-.29)
  d.box(0,.112,.062,width*.704,.017,.008,white,0,-.29)
  d.box(0,.217+h*.408,-.019,.037,.014,.011,ink)
  for(let j=-1;j<=1;j++)d.box(j*.042,.168,.049,.029,.028,.008,screens[(i+4+j)%6],0,-.29)
  d.rod([0,.154,-.073],[.16,.024,-.111],.009,0x8c8a80,5)
  d.box(.177,.014,.103,.093,.021,.147,white)
  d.box(.177,.026,.071,.066,.004,.013,c)
}
function technology(w:TownBuilder,id:Tenant,f:Fixture){
  const g=w.layer('gallery'),lit=w.layer('mallGlow'),d=w.detail
  const key=mobile.indexOf(id),width=f.w,wood=key%2?oak:0xd4b288
  const back=f.kind==='console'
  if(back){
    g.box(0,1.61,-.354,width,3.128,.186,0xe0d8cc)
    const count=Math.max(2,Math.round(width/2.48)),unit=width/count
    for(let i=0;i<count;i++){
      const x=(i-(count-1)/2)*unit
      g.box(x,2.086,-.225,unit-.088,1.985,.059,0xbbbab5)
      if(i%2===key%2){
        // Backlit campaign panel, flanked by cases and boxed accessories.
        w.layer('mallArt').plane(x,2.108,-.187,unit-.158,1.867,0xffffff,0,0,artUV('digital'))
      }else{
        for(let j=0;j<3;j++){
          const y=1.166+j*.593
          g.box(x,y,.012,unit-.136,.063,.578,white)
          lit.box(x,y-.04,.248,unit-.231,.027,.043,white)
          for(let k=-3;k<=3;k++){
            const u=x+(unit-.271)*k/7
            d.box(u,y+.258,-.065,.207,.435,.139,white)
            d.box(u,y+.256,.014,.162,.367,.027,screens[(k+3+key+j)%6])
            d.box(u-.041,y+.351,.032,.059,.119,.014,ink)
          }
        }
      }
    }
    g.box(0,.521,0,width,.919,.857,0xe1dacf)
    g.box(0,1.019,0,width,.088,.935,wood)
    return
  }
  for(const s of [-1,1])g.box(s*(width/2-.132),.548,0,.183,.993,f.d-.156,wood)
  g.box(0,.984,0,width,.112,f.d,wood)
  g.box(0,1.05,0,width+.024,.027,f.d-.056,0xede9df)
  const count=Math.max(2,Math.floor(width/.483))
  for(const s of [-1,1])for(let j=0;j<count;j++){
    const x=(j-(count-1)/2)*width/count
    w.local(x,1.065,s*.321,s===1?0:Math.PI,()=>phone(w,key+j+(s>0?2:0),j===0&&f.t>5))
  }
}

function bust(w:TownBuilder,x:number,y:number,z:number,c:number){
  const d=w.detail
  d.loft(x,y,z,[[0,.169,.106],[.111,.225,.137],[.266,.283,.126],[.319,.137,.085],[.393,.106,.079]],c,10)
  for(const s of [-1,1]){
    d.rod([x+s*.125,y+.321,z+.081],[x+s*.093,y+.217,z+.123],.009,gold,5)
    d.rod([x+s*.093,y+.217,z+.123],[x,y+.126,z+.148],.009,gold,5)
  }
  d.oval(x,y+.12,z+.152,.021,.035,.014,gold)
}
function cosmetics(w:TownBuilder,x:number,y:number,z:number,i:number){
  const d=w.detail,c=lacquer[i%lacquer.length]
  if(i%2){
    d.cyl(x,y+.106,z,.066,.214,c,7)
    d.cyl(x,y+.216,z,.068,.036,gold,7)
    d.cyl(x,y+.284,z,.046,.111,0x88243c,7,.78)
  }else{
    d.box(x,y+.118,z,.169,.229,.128,c)
    d.box(x,y+.134,z+.067,.116,.088,.016,white)
    d.box(x,y+.278,z,.099,.085,.097,bronze)
  }
}

function cabinet(w:TownBuilder,id:Tenant,f:Fixture,tint:number){
  const g=w.layer('gallery'),lit=w.layer('mallGlow'),d=w.detail
  const jewel=jewellers.includes(id),width=f.w,back=f.kind==='console'
  const levels=back?3:1,count=Math.max(2,Math.floor(width/(jewel?.707:.267)))
  g.box(0,.49,0,width-.041,.862,f.d-.083,tint)
  lit.box(0,.16,f.d/2-.033,width-.149,.037,.056,white)
  if(back){
    g.box(0,1.955,-.383,width,2.337,.153,jewel?0x703023:0xe9c7ab)
    g.box(0,2.96,.006,width,.175,.939,tint)
  }
  for(let j=0;j<levels;j++){
    const y=.985+j*.613
    g.box(0,y,0,width,.084,f.d,white)
    if(jewel){
      for(let i=0;i<count;i++){
        const x=(i-(count-1)/2)*width/count
        if(back||i%2===0)bust(w,x,y+.045,back?.033:-.151,(i+j)%2?ink:0xeee2c6)
        if(back)continue
        d.box(x,y+.103,.333,.609,.115,.431,i%2?0x821625:0xeee3c7)
        if(i%2){
          d.box(x,y+.116,-.214,.58,.141,.461,0x561628)
          d.hoop(x,y+.195,-.214,.147,.019,gold,0,Math.PI/2)
        }
        for(let k=-1;k<=1;k++){
          d.hoop(x+.157*k,y+.202,.343,.056,.011,gold,0,.27)
          d.rock(x+.157*k,y+.266,.361,.024,.024,.024,k?0xadeae1:0xbf222f)
        }
      }
    }else{
      for(let k=0;k<(back?1:3);k++){
        const z=back?.042:(1-k)*.414
        g.box(0,y+.088+k*.057,z,width-.13,.141+k*.114,.359,k%2?tint:0xf4d2b8)
        for(let i=0;i<count;i++)cosmetics(w,(i-(count-1)/2)*(width-.12)/count,y+.161+k*.114,z,i+3*j+k)
      }
    }
    if(back)lit.box(0,y+.513,.374,width-.08,.032,.079,white)
  }
  if(back){
    for(const s of [-1,1])g.box(s*(width/2-.103),1.92,0,.097,1.889,.95,bronze)
  }else if(jewel){
    w.layer('glass').box(0,1.299,0,width-.052,.552,f.d-.027,0xa1bbb7)
    for(const s of [-1,1])for(const k of [-1,1])g.box(s*(width/2-.037),1.292,k*(f.d/2-.042),.043,.581,.044,bronze)
    g.box(0,1.586,0,width,.07,f.d,bronze)
    lit.box(0,1.527,f.d/2-.045,width-.053,.048,.053,white)
  }else if(f.u>0){
    d.cyl(0,1.728,-.559,.023,1.124,bronze,7)
    d.cyl(0,1.988,-.535,.377,.061,0x9fc4cf,20,1,Math.PI/2)
    lit.hoop(0,1.988,-.496,.368,.034,white)
  }
}

export function beautyIsland(w:TownBuilder){
  const g=w.layer('gallery'),lit=w.layer('mallGlow'),yellow=0xffdb48
  w.local(island.x,0,island.z,Math.PI,()=>{
    for(const f of cosmeticsIsland)w.local(-f.u,0,-f.t,0,()=>cabinet(w,'cosmetics',f,yellow))
    for(const s of [-1,1]){
      const x=s*2.971
      g.box(x,1.786,.464,.179,3.481,1.45,yellow)
      lit.box(x,1.814,1.189,.066,3.539,.043,white)
      g.box(x,1.816,-1.472,.179,3.576,.791,yellow)
      g.box(x,3.627,-.304,.192,.27,3.101,yellow)
      for(let i=0;i<3;i++)lit.box(s*(.596+i*.832),3.562,-.232,.073,.064,2.969,white)
    }
    for(const z of [-1.694,1.21]){
      g.box(0,3.557,z,6.122,.466,.203,yellow)
      lit.box(0,3.804,z,6.116,.047,.212,white)
      w.local(0,3.75,z,z<0?Math.PI:0,()=>{
        g.box(0,0,0,2.816,.889,.325,white)
        sign(w,'beautyBar',0,0,.179,2.741,.763)
      })
    }
  })
}

function homewares(w:TownBuilder,f:Fixture){
  const g=w.layer('gallery'),d=w.detail,tone=f.u>0?0x98a0a4:0xb78664
  if(f.kind==='console'){
    g.box(0,1.716,-.347,f.w,3.259,.131,0x5c4c3a)
    for(let j=0;j<5;j++){
      const h=.279+j*.745
      g.box(0,h,0,f.w,.097,.944,oak)
      for(let i=-3;i<=3;i++){
        const x=i*f.w/7
        g.box(x-f.w/14,h+.361,0,.058,.747,.949,oak)
        if(j===4)continue
        if((i+j)%2===0)d.loft(x,h+.05,0,[[0,.152,.152],[.133,.228,.228],[.29,.153,.153],[.38,.097,.097],[.464,.112,.112]],i===0?bronze:white,10)
        else for(let k=0;k<3;k++)d.soft(x,h+.113+.125*k,.05,.77,.133,.572,k%2?white:0xd8b494)
      }
    }
    return
  }
  if(f.kind==='bed'){
    g.box(0,.281,0,2.896,.418,3.439,0x614633)
    g.soft(0,.611,0,2.904,.379,3.394,white)
    g.soft(0,.96,-1.586,3.069,1.697,.29,tone)
    for(const s of [-1,1]){
      g.soft(s*.724,1.018,-.923,1.26,.314,.934,0xf2e5ce,0,-.302)
      g.box(s*1.246,1.266,-1.435,.061,.917,.041,bronze)
    }
    g.soft(0,.818,.289,2.991,.176,2.831,f.u<0?0x2d6769:0x244571)
    g.box(0,.912,1.18,2.971,.031,.578,0xe9d2a3)
    return
  }
  for(let j=-1;j<=1;j++){
    const x=j*.856
    g.soft(x,.456,-.735,.906,.815,1.36,tone)
    g.soft(x,1.138,-1.119,.862,.83,.463,tone,0,-.252)
    g.soft(x,1.541,-1.258,.879,.391,.418,tone)
  }
  for(const s of [-1,1]){
    g.soft(s*1.401,.613,-.725,.239,1.069,1.432,tone)
    d.box(s*.677,.359,.944,.092,.612,.665,bronze)
  }
  g.box(0,.676,.944,1.982,.071,.847,oak)
  d.cyl(.447,.806,.97,.125,.207,white,9)
  d.box(-.46,.743,.97,.521,.082,.414,ink,.259)
}

function fitness(w:TownBuilder,f:Fixture){
  const g=w.layer('gallery'),d=w.detail,lit=w.layer('mallGlow')
  if(f.kind==='weights'){
    for(const s of [-1,1])g.box(s*1.658,.635,0,.115,1.193,.771,ink)
    for(let j=0;j<2;j++){
      const y=.488+j*.621
      g.box(0,y,0,4.281,.112,.977,steel)
      for(let k=-2;k<=2;k++)for(const t of [-1,1]){
        const x=k*.83,z=t*.215
        d.cyl(x,y+.178,z,.031,.574,steel,7,1,0,Math.PI/2)
        for(const s of [-1,1]){
          d.cyl(x+s*.236,y+.178,z,.146,.161,ink,8,1,0,Math.PI/2)
          d.cyl(x+s*.327,y+.178,z,.089,.018,blue,8,1,0,Math.PI/2)
        }
      }
    }
    return
  }
  g.box(0,.174,0,1.232,.223,2.717,0x55525a)
  g.box(0,.301,0,1.012,.076,2.459,ink)
  for(let i=0;i<17;i++)d.box(0,.343,1.112-i*.14,.942,.009,.022,steel)
  for(const s of [-1,1]){
    g.box(s*.566,.974,.95,.091,1.437,.136,ink,0,.147)
    g.box(s*.566,1.421,.607,.085,.092,1.022,ink,0,-.116)
    lit.box(s*.579,.328,0,.042,.036,2.353,0x4064ff)
  }
  g.box(0,1.649,.888,1.146,.524,.172,ink,0,.38)
  d.box(0,1.678,.801,.753,.395,.027,blue,0,.38)
  d.box(0,1.742,.804,.498,.042,.027,white,0,.38)
}

export function displayStock(w:TownBuilder,r:Shop,f:Fixture,tint:number){
  if(r.id==='home')homewares(w,f)
  else if(r.id==='passion')fitness(w,f)
  else if(mobile.includes(r.id))technology(w,r.id,f)
  else cabinet(w,r.id,f,tint)
}

export function studio(w:TownBuilder){
  const g=w.layer('gallery'),lit=w.layer('mallGlow')
  for(let i=-4;i<=4;i++){
    const x=i*1.688
    g.box(x,4.574,-4.68,.222,.265,8.114,ink)
    lit.box(x,4.438,-4.68,.114,.056,8.072,i%2?0x417fff:white)
  }
  for(const s of [-1,1]){
    g.box(s*5.522,2.322,-8.725,3.827,4.559,.215,0x141726)
    for(let i=0;i<5;i++)lit.box(s*5.522,1.47+i*.473,-8.582,2.664,.059,.036,i%2?blue:white,0,0,.496*s)
  }
  sign(w,'cafe',0,2.928,-8.321,3.686,.638)
}
