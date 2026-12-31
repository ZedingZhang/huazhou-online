import { apparel, footwear, type Fixture, type Shop, type Tenant } from '../game/shops.ts'
import type { TownBuilder } from './builder.ts'
import { boardUV, type Board } from './mallSigns.ts'
import { artUV, promotion } from './mallArt.ts'
import { garment, mannequin, onHanger, pair, shoe } from './merchandise.ts'

const brass=0xb68a51,black=0x232326,cream=0xfff9ed,wood=0xb7906a,warm=0xfff0cb
export const fronts:Partial<Record<Tenant,number>>={
  anta:0x82796d,erke:0x153766,warrior:0x9c1b20,lining:0x282828,qiaodan:0x312f32,
  yoz:0xb78967,softjade:0x83695c,aijing:0x717b70,jane:0x5f526c,lansitu:0x415369,
  hla:0x202b46,danny:0x393335,knight:0x605347,ajug:0x171717,goldlion:0x312523,efantu:0xa18c71,
  chinaGold:0x921d20,starbucks:0x015541,molly:0xb56975,passion:0x2143a4,
  xiaomi:0xea5f15,vivo:0x2446be,oppo:0x125445,apple:0x414249,honor:0x182840,
  yishion:0xece8df,nike:0x141415,adidas:0x45423e,nbllp:0xf6f4f2,degrees:0x303338,
  fashion:0xc78169,amonavis:0x8b8476,mokin:0xb59884,shuijian:0xebe5dc,huawei:0x535254,
  dusto:0x811b29,shoes:0x203852,outdoor:0x364b3a,jersey:0x242634,sport:0x23392f,
  denim:0x263c52,baby:0xe98c63,haidilao:0x921a18,
}
function label(w:TownBuilder,id:Board,x:number,y:number,z:number,width:number,height:number){
  w.layer('mallSigns').plane(x,y,z,width,height,0xffffff,0,0,boardUV(id))
}
const classic=(r:Shop)=>['fashion','amonavis','mokin','shuijian','dusto','softjade','yoz','aijing','efantu','lansitu'].includes(r.id)
const menswear=(r:Shop)=>['hla','goldlion','knight','danny'].includes(r.id)
const metal=(r:Shop)=>classic(r)||menswear(r)||r.id==='yishion'?brass:black
const accent=(r:Shop)=>fronts[r.id]??wood

export function boutique(w:TownBuilder,r:Shop){
  const {id,w:span,d}=r,g=w.layer('gallery'),glow=w.layer('mallGlow')
  const tint=accent(r),dark=['nike','adidas','jersey','erke','lining','qiaodan','ajug'].includes(id),soft=classic(r)
  // Inset tracks in the sports stores and two continuous lit cornices
  // above the glazed fronts. All lights are set back from the corridor.
  for(const s of [-1,1]){
    const x=s*(span/2-.299)
    g.box(x,2.014,-.15,.52,3.984,.61,tint)
    if(id==='dusto'||id==='mokin'||id==='nbllp'||id==='nike'){
      g.box(x,1.986,.153,.54,3.25,.13,black)
      for(const y of [.825,1.978,3.131]){
        w.layer('mallArt').plane(x,y,.224,.475,.978,0xffffff,0,0,artUV(promotion(id)))
      }
    }else for(let j=-1;j<=1;j++)g.box(x+.139*j,2.023,.157,.026,3.95,.026,metal(r))
    g.box(s*(span/2-.312),3.524,-d/2,.43,.346,d-.38,soft?0xdcc9ac:tint)
    glow.box(s*(span/2-.545),3.389,-d/2,.054,.065,d-.5,soft?warm:cream)
    if(soft||id==='yishion'||menswear(r)){
      g.box(s*span*.29,4.735,-d/2,.267,.337,d-.55,0xecdfcb)
      glow.box(s*span*.29,4.559,-d/2,.104,.038,d-.61,warm)
    }
    if(dark){
      for(let i=0;i<2;i++){
        const pos=s*(1.08+i*(span/2-1.91))
        g.box(pos,4.442,-d*.5,.073,.088,d-.72,black)
        for(let j=1.58;j<d;j+=2.73){
          const dir=i?-s:s
          g.cyl(pos,4.259,-j,.059,.342,black,7)
          g.cyl(pos+dir*.047,4.125,-j,.144,.289,black,10,1,0,dir*.54)
          glow.cyl(pos+dir*.124,4.001,-j,.115,.018,cream,10,1,0,dir*.54)
        }
      }
    }
  }
  if(id==='anta'){
    // The filmed 1F unit has a bright checker of LEDs below a black grid,
    // cool grey tile and a central hanging promotion just behind the fascia.
    const unit=(span-1.02)/5
    for(let j=0;j<11;j++){
      const x=(j-5)*unit*.5
      g.box(x,4.8,-d/2,.053,.186,d-.16,black)
      if(j%2===0)glow.box(x,4.491,-d/2,.077,.078,d-.912,0xf6fdff)
    }
    for(let j=0;j<15;j++){
      const z=-.456-j*(d-.912)/14
      g.box(0,4.86,z,span-.304,.094,.064,black)
      if(j%2===0)glow.box(0,4.49,z,span-.969,.078,.079,0xf6fdff)
    }
    for(const s of [-1,1]){
      g.box(s*1.026,4.073,-1.259,.018,1.507,.018,black)
      g.box(s*(span/2-.144),3.776,-d/2,.105,.359,d-.8,cream)
    }
    g.box(0,3.149,-1.254,2.704,.973,.045,0xb7161d)
    label(w,'freshStyles',0,3.15,-1.22,2.65,.696)
    for(let i=-2;i<=2;i++)g.box(i*1.799,.052,-d/2,.009,.006,d-.26,0x8d8a84)
    for(let t=1;t<d;t+=1.8)g.box(0,.052,-t,span-.39,.006,.009,0x8d8a84)
  }
  if(menswear(r)){
    // Walnut panels and brass-edged ceiling coffers over the formalwear.
    for(let j=0;j<6;j++){
      const z=-1.33-j*(d-2.462)/5
      g.box(0,4.597,z,span-.724,.256,.374,0x624234)
      glow.box(0,4.469,z,span-.932,.032,.064,warm)
    }
    for(const s of [-1,1])for(let j=0;j<6;j++){
      const x=s*(span/2-.491-j*.283)
      g.box(x,2.214,-d+.246,.229,4.282,.164,0x865238)
    }
  }
  if(soft){
    const width=Math.min(span-1.8,9.4)
    g.box(0,4.734,-d*.42,width,.34,1.86,0xdfcaa9)
    glow.box(0,4.553,-d*.42,width-.154,.04,1.683,0xfff4de)
    g.box(0,4.532,-d*.42,width-.302,.044,1.538,0xf2e7d4)
    for(let j=-2;j<=2;j++){
      const x=j*width*.156,y=3.297+.26*Math.abs(j)
      g.cyl(x,(4.535+y)/2,-d*.42,.016,4.535-y,brass,6)
      glow.oval(x,y,-d*.42,.137,.18,.137,0xfff4dc)
    }
  }
  if(d>6&&!(r.floor===1&&(id==='sport'||id==='fashion'))){
    g.box(0,3.037,-d+.153,span-.66,.869,.093,tint)
    label(w,id,0,3.042,-d+.214,Math.min(span*.55,4.6),.803)
    glow.box(0,2.586,-d+.35,span-.81,.038,.115,warm)
  }
}

function rack(w:TownBuilder,r:Shop,width:number,wall=false){
  const g=w.layer('gallery'),d=w.detail,frame=metal(r)
  g.box(0,.174,0,width-.032,.236,wall?.886:1.083,wall?wood:frame)
  g.box(0,.31,0,width-.066,.053,wall?.891:1.095,cream)
  for(const side of [-1,1])g.cyl(side*(width/2-.057),1.213,0,.036,1.899,frame,7)
  g.box(0,2.118,0,width,.057,.069,frame)
  const n=Math.max(3,Math.floor((width-.424)/.217))
  for(let i=0;i<n;i++){
    const x=(i-(n-1)/2)*(width-.573)/n
    const item=garment(r,(i/3|0)+Math.round(width*27))
    d.at(x,0,0,-1.38,()=>onHanger(d,item,i===0||i===n-1))
  }
  for(let j=-1;j<=1;j++){
    const shift=j*(width-.67)/3
    d.box(shift,.452,.036,.465,.199,.573,j===0?wood:accent(r))
    d.box(shift,.546,.039,.491,.062,.586,0xdcaf83)
    d.box(shift,.448,.327,.176,.065,.018,cream)
  }
}

function folded(w:TownBuilder,r:Shop,f:Fixture){
  const g=w.layer('gallery'),d=w.detail
  const width=f.w-.05
  for(const s of [-1,1])g.box(s*(width/2-.13),.503,0,.15,.874,1.195,metal(r))
  for(const y of [.22,.94]){
    g.box(0,y,0,width,.076,1.343,wood)
    const n=Math.floor(width/.62)
    for(let i=0;i<n;i++)for(const s of [-1,1]){
      const x=(i-(n-1)/2)*width/n,count=2+(i+(s>0?0:1))%3
      const {color,trim}=garment(r,i+(s>0?1:3)+(y>.5?0:1))
      for(let j=0;j<count;j++){
        d.box(x,y+.087+j*.095,.319*s,.556,.092,.539,color,.028*j*s)
        d.box(x,y+.086+j*.095,.578*s,.392,.031,.046,trim)
      }
      d.box(x,y+.134+.095*(count-1),s*.269,.13,.012,.16,cream)
    }
  }
}

function wallDisplay(w:TownBuilder,r:Shop,length:number,shoes:boolean){
  const g=w.layer('gallery'),d=w.detail,glow=w.layer('mallGlow')
  const n=Math.max(1,Math.round(length/2.42)),width=length/n
  const dark=['nike','sport','jersey','lining','qiaodan'].includes(r.id)
  const base=dark?0x2c2b30:menswear(r)?0x8b5d41:r.id==='anta'?0xe9e4dc:0xebdfc9
  g.box(0,1.672,-.378,length,3.17,.194,base)
  g.box(0,3.199,.012,length,.175,.93,base)
  glow.box(0,3.092,.394,length-.065,.025,.081,cream)
  for(let j=0;j<=n;j++)g.box(j*width-length/2,1.659,.02,.077,3.138,.951,metal(r))
  for(let i=0;i<n;i++)w.local((i-(n-1)/2)*width,0,0,0,()=>{
    if(shoes){
      g.box(0,.254,0,width-.087,.374,.94,base)
      const cols=Math.max(2,Math.floor((width-.038)/.605))
      for(let j=0;j<5;j++){
        const y=.469+.499*j
        g.box(0,y,.036,width-.081,.062,.754,dark?0x524f4a:cream)
        glow.box(0,y-.032,.372,width-.176,.019,.052,0xffe3ad)
        for(let k=0;k<cols;k++){
          const x=(k-(cols-1)/2)*(width-.118)/cols
          const item=pair(r,i*3+j+Math.floor(k/2))
          d.at(x,y+.034,.117,.12*(k-1),()=>shoe(d,item,j<3&&i===1),1.12)
          d.box(x,y,.418,.153,.053,.017,k===0?0xbc2520:cream)
        }
      }
      if(i===Math.floor(n/2))label(w,r.id,0,2.892,-.267,width-.231,.37)
      else for(let k=-1;k<=1;k++){
        const x=k*width*.284
        d.box(x,2.877,-.044,.481,.292,.383,k===1?wood:accent(r))
        d.box(x,2.998,-.044,.487,.067,.398,metal(r))
        d.box(x,2.868,.15,.161,.067,.017,cream)
      }
    }else{
      if(i%2===0){
        for(const s of [-1,1])d.at(s*.253*width,.237,.158,0,()=>onHanger(d,garment(r,i+(s<0?1:0)),true))
        g.box(0,2.324,.11,width-.128,.057,.077,brass)
        for(let j=0;j<2;j++){
          const y=.358+j*.41
          g.box(0,y,0,width-.096,.054,.809,wood)
          for(let k=-1;k<=1;k++){
            const x=k*(width-.2)/3,c=garment(r,i+j+k+4).color
            d.box(x,y+.154,.052,.486,.222,.568,c)
            d.box(x,y+.155,.339,.192,.063,.016,cream)
          }
        }
      }else rack(w,r,width-.137,true)
      g.box(0,2.523,.013,width-.12,.064,.902,wood)
      for(let j=-1;j<=1;j++){
        const x=j*(width-.121)/3
        d.box(x,2.726,.04,.476,.337,.47,j?accent(r):wood)
        d.box(x,2.79,.284,.202,.07,.025,cream)
      }
    }
  })
}

function shoeIsland(w:TownBuilder,r:Shop,f:Fixture){
  const g=w.layer('gallery'),d=w.detail,glow=w.layer('mallGlow'),size=f.w-.1
  const front=f.t<2,base=classic(r)?0xf3e9da:0x292c2d
  g.box(0,.278,0,size,.428,1.009,base)
  glow.box(0,.205,0,size+.011,.046,1.022,warm)
  const n=Math.max(2,Math.floor(size/.643))
  for(let i=0;i<(front?2:3);i++){
    const tier=size*(1-.146*i),depth=1.186-.172*i,y=.538+i*.436
    g.box(0,y,0,tier,.094,depth,i===0?0xc39867:cream)
    g.box(0,y+.224,0,tier-.087,.39,.082,base)
    for(const s of [-1,1])for(let j=0;j<n-i;j++){
      const item=pair(r,i+j+(s===1?1:0)+(f.u>0?1:3))
      const x=(j-(n-i-1)/2)*tier/(n-i)
      d.at(x,y+.045,s*depth*.239,s>0?.13:3.24,()=>shoe(d,item,true),front?1.23:1)
      d.box(x,y,s*depth*.505,.22,.088,.018,0xf5e1b3)
    }
  }
  const top=front?1.409:1.849
  g.box(0,top,0,size*.746,.076,.441,base)
  if(front){
    const c=pair(r,2).color
    for(const s of [-1,1]){
      d.box(s*size*.226,1.692,.016,.398,.484,.216,s>0?c:wood)
      d.hoop(s*size*.226,1.942,0,.109,.017,brass)
      d.box(s*size*.226,1.694,.127,.112,.097,.014,brass)
    }
    g.box(0,1.8,-.112,.756,.765,.06,black)
    w.layer('mallArt').plane(0,1.802,-.074,.709,.709,0xffffff,0,0,artUV('shoes'))
  }
}

function fittingBooth(w:TownBuilder,r:Shop){
  const g=w.layer('gallery'),glow=w.layer('mallGlow'),d=w.detail,c=accent(r)
  g.box(0,1.646,0,2.676,3.172,2.217,c)
  g.box(.385,1.451,1.109,1.671,2.693,.119,0x382d28)
  for(let i=0;i<14;i++){
    const x=-.37+i*.112
    g.cyl(x,1.493,1.177,.076,2.555,i%2?0x9e7968:0xb5977f,8)
    d.cyl(x,2.794,1.177,.023,.136,brass,6)
  }
  g.box(.398,2.847,1.196,1.766,.07,.067,brass)
  label(w,'fitting',.399,3.048,1.129,1.72,.328)
  // Narrow, full-height mirrored side panel beside the pleated curtain.
  g.box(-.91,1.514,1.136,.761,2.798,.083,brass)
  g.box(-.91,1.514,1.187,.702,2.739,.035,0x88a6af)
  for(const x of [-1.245,-.578])glow.box(x,1.51,1.212,.026,2.719,.019,cream)
  for(const y of [.51,1.86,2.21])d.box(-.91,y,1.214,.732,.078,.012,0xc5d8dc,0,0,.425)
}
function salesDesk(w:TownBuilder,r:Shop,f:Fixture){
  const g=w.layer('gallery'),d=w.detail,c=metal(r)
  g.box(0,.558,0,f.w-.092,.974,.961,accent(r))
  g.box(0,1.092,0,f.w,.107,1.022,cream)
  for(let i=0;i<15;i++)d.box((i-7)*.189,.538,.49,.031,.944,.029,c)
  label(w,'checkout',0,.614,.511,1.82,.354)
  g.box(.44,1.328,0,.124,.44,.099,black)
  g.box(.44,1.532,0,.656,.432,.052,black,0,-.16)
  d.box(.44,1.532,.036,.592,.371,.02,0x538d95,0,-.16)
  d.box(1.056,1.271,.096,.284,.261,.25,black)
  for(let i=0;i<2;i++){
    const x=-1.062+i*.526
    g.box(x,1.466,0,.471,.628,.223,i?0xe1bd91:cream)
    d.hoop(x,1.798,0,.123,.016,brass)
    label(w,r.id,x,1.49,.118,.418,.098)
  }
}

export function stock(w:TownBuilder,r:Shop,f:Fixture){
  const g=w.layer('gallery'),d=w.detail
  switch(f.kind){
    case 'window':{
      const small=r.id==='baby'
      const sports=footwear.includes(r.id)&&!small
      const dresses=classic(r)||small
      const trim=metal(r)
      g.box(0,.146,0,f.w,.204,1.249,trim)
      for(const s of [-1,1]){
        const x=s*.226*f.w,rise=s<0?.08:.237
        g.box(x,.244+rise*.5,0,f.w*.494,rise,1.239,sports?wood:cream)
        const pick=s>0?1:0
        d.at(x,.244+rise,0,s*.256,()=>mannequin(d,garment(r,pick+(f.u>0?2:0)),s,dresses),small?.784:1.066)
      }
      break
    }
    case 'rail':rack(w,r,f.w);break
    case 'folded':folded(w,r,f);break
    case 'tryOn':fittingBooth(w,r);break
    case 'shoeRack':case 'clothingRack':
      w.local(0,0,0,-Math.sign(f.u)*Math.PI/2,()=>wallDisplay(w,r,f.d,f.kind==='shoeRack'))
      break
    case 'shoeIsland':shoeIsland(w,r,f);break
    case 'till':salesDesk(w,r,f);break
    case 'ottoman':{
      for(const s of [-1,1])for(const v of [-1,1])g.box(s*(f.w*.5-.218),.23,.49*v,.088,.312,.086,brass)
      g.box(0,.338,0,f.w-.13,.237,1.104,black)
      g.soft(0,.492,0,f.w,.303,1.224,classic(r)?0x9d3642:0x40706b)
      for(let j=-1;j<=1;j++)d.box(j*f.w*.239,.646,0,.016,.012,1.128,black)
      if(!apparel.includes(r.id))for(let i=-1;i<=1;i++)d.at(i*.494,.062,.555,i*.24,()=>shoe(d,pair(r,i+1),true))
    }
  }
}
