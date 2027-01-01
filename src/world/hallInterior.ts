import * as T from 'three'
import { auditorium, available, cinemaName, hallName, type HallPlan, type Seat, type Ticket } from '../game/cinema.ts'
import { GameView } from './gameView.ts'
import { Batch, canvasTexture } from './geometry.ts'
import { Ink } from './shorts/ink.ts'

const velvet=0x24202b,riser=0x342c35,dark=0x171522,brass=0xad864e,amber=0xffc06a
function enclosure(g:Batch,glow:Batch,plan:HallPlan,accent:number){
  const {half,width,height,middle,back,rows,level}=plan
  const roof=height+3.7
  g.box(0,-.15,back/2,2*half,.3,back+2,velvet)
  g.box(0,roof+.1,back/2,2*half,.24,back+2,0x17151f)
  g.box(0,roof*.5,-.42,2*half,roof,.42,dark)
  g.box(0,middle,-.121,width+.61,height+.61,.21,0x070713)
  g.box(0,.422,.32,width+1.2,.844,1.34,0x12121b)
  for(const s of [-1,1]){
    const x=half*s
    g.box(x+s*.12,roof/2,back/2,.24,roof,back+1,velvet)
    for(let i=0;i<16;i++){
      const t=i/16,u=s*(width*.5+.337+t*(half-width*.5-.382))
      g.cyl(u,roof/2,-.035,.167,roof,accent,8)
    }
    // Pleats at the proscenium, then faceted wall panels and side fills.
    glow.box(x-s*.258,roof-.208,back/2,.057,.044,back-.24,0x995941)
    glow.box(s*(width/2+.314),middle,.02,.027,height+.41,.034,0x875234)
    for(let i=0;i<11;i++){
      const d=back/11,z=(i+.5)*d
      g.box(x-s*.143,roof/2,z,.266,roof-.622,d-.048,i%2?0x34303f:0x232031)
      g.box(x-s*.292,5.464,z,.105,5.18,.046,brass,0,i%2?.234:-.234)
      glow.box(x-s*.36,5.49,z,.049,5.05,.034,i%2?0x904c48:0xd49456,0,i%2?.234:-.234)
      if(i%2){
        g.box(x-s*.411,6.44,z,.56,1.102,.768,0x0d0c14,0,0,s*.21)
        for(const h of [6.243,6.653])g.cyl(x-.69*s,h,z,.178,.108,0x29272f,12,1,0,Math.PI/2)
      }
      for(let j=0;j<5;j++){
        const u=s*(j+.52)*half/5
        g.box(u,roof-.036,z,half/5-.043,.083,d-.065,0x201e26)
        if(i%2&&j%2){
          g.cyl(u,roof-.148,z,.197,.136,0x070710,12)
          glow.cyl(u,roof-.223,z,.124,.02,0xffdf98,12)
        }
      }
    }
    for(const rear of [false,true]){
      const z=rear?back-1.414:2.88,y=rear?level(rows):0
      g.box(x-s*.321,y+1.36,z,.148,2.721,2.057,brass)
      for(const k of [-1,1]){
        g.box(x-s*.421,y+1.307,z+k*.488,.124,2.646,.96,0x4a352d)
        g.box(x-s*.512,y+.981,z+k*.483,.085,.068,.794,brass)
      }
      glow.box(x-s*.421,y+3.03,z,.064,.226,.778,0x13916d)
      for(const k of [-1,1])glow.box(x-s*.482,y+3.042,z+k*.176,.022,.086,.165,0xc7fff3)
    }
  }
  g.box(0,roof*.5,back+.095,2*half,roof,.205,0x302533)
  g.box(0,level(rows)+3.17,back-.088,3.53,1.16,.38,0x110f19)
  for(const x of [-1.115,1.115]){
    g.box(x,level(rows)+3.17,back-.315,1.01,.767,.1,0x2b3240)
  }
  g.cyl(0,level(rows)+3.17,back-.458,.296,.405,dark,19,1,Math.PI/2)
  glow.cyl(0,level(rows)+3.17,back-.677,.203,.046,0xf0edff,18,1,Math.PI/2)
}

function terraces(g:Batch,lit:Batch,p:HallPlan,pick:Seat){
  for(let row=1;row<=p.rows;row++){
    const y=p.level(row),z=p.front+(row-1)*p.depth
    const d=row===p.rows?p.back-z:p.depth
    g.box(0,y*.5,z+d/2,2*p.half,y,d,riser)
    for(const s of [-1,1]){
      const selected=pick.row===row&&Math.sign(p.seatPosition(pick.row,pick.seat).x)===s
      const light=selected?0x80e4ce:amber
      for(const [x,w] of [[p.aisle,p.gap],[p.half-1.068,2.113]]){
        g.box(s*x,y-p.rise*.75,z-.319,w,p.rise*.5,.638,0x423344)
        for(let j=0;j<2;j++){
          const h=y-j*p.rise*.5,v=z-j*.627
          g.box(s*x,h-.037,v,w,.093,.062,brass)
          for(const t of [-1,1])lit.box(s*x+t*w*.338,h+.014,v,w*.284,.028,.051,light)
        }
      }
    }
  }
}

function recliner(g:Batch,tint:number){
  g.box(0,.244,0,.911,.419,.974,dark)
  g.soft(0,.477,-.079,.862,.21,.839,tint)
  g.soft(0,.91,.333,.899,.971,.225,tint,0,.146)
  g.soft(0,1.288,.271,.865,.276,.208,tint,0,.073)
  g.box(0,.923,.202,.491,.037,.062,tint)
  for(const s of [-1,1]){
    g.box(s*.457,.528,-.046,.136,.568,.827,dark)
    g.soft(s*.45,.818,-.048,.165,.132,.884,tint)
    g.cyl(s*.457,.896,-.279,.069,.026,0x97765f,10)
    g.cyl(s*.457,.912,-.279,.054,.017,0x0b0b0c,10)
  }
}
function guest(b:Batch,idx:number){
  // Seated silhouettes only in the places marked sold on this ticket.
  const coat=[0x2d394c,0x614340,0x33323f,0x423a55][idx%4],hair=idx%3?0x17141f:0x342227
  b.oval(0,.863,-.041,.241,.364,.154,coat)
  for(const s of [-1,1]){
    b.oval(s*.218,.92,-.07,.088,.189,.118,coat,0,.424)
    b.oval(s*.273,.772,-.202,.082,.066,.202,coat)
    b.oval(s*.128,.633,-.251,.109,.106,.345,dark)
    b.oval(s*.128,.362,-.534,.082,.262,.101,dark)
    b.oval(s*.128,.091,-.603,.077,.079,.17,0x121217)
  }
  b.oval(0,1.266,-.05,.153,.183,.161,0xa0715b)
  b.oval(0,1.309,-.008,.166,.161,.169,hair)
  if(idx%2)b.oval(0,1.162,.047,.176,.216,.119,hair)
}

function hallLabels(p:HallPlan,pick:Ticket){
  const map=canvasTexture(1024,512,c=>{
    const b=new Ink(c)
    b.rect(0,0,1024,512,'#211d27')
    b.text(hallName(pick.hall,pick.venue),512,84,126,'#ffcd86')
    b.text(cinemaName(pick),512,200,51,'#d8ad84')
    for(let j=0;j<16;j++)b.text(String(j+1),64+j%8*128,320+128*Math.floor(j/8),68,'#fce2b2')
  })
  const sign=new T.MeshBasicMaterial({map})
  const b=new Batch()
  b.plane(0,p.level(p.rows)+1.802,p.back-.064,4.37,1.098,0xffffff,Math.PI,0,[0,.5,1,.5])
  const number=(i:number):[number,number,number,number]=>[((i-1)%8)/8,i>8?0:.25,.125,.25]
  for(let row=1;row<=p.rows;row++){
    const {y,z}=p.seatPosition(row,1)
    for(let seat=1;seat<=p.cols;seat++){
      const {x}=p.seatPosition(row,seat)
      b.plane(x,y+1.186,z+.526,.195,.195,0xffffff,0,.146,number(seat))
    }
    for(const s of [-1,1]){
      b.plane(s*(p.centre-.006),y+.507,z-.051,.285,.285,0xffffff,s*Math.PI/2,0,number(row))
      b.plane(s*(p.bank+.006),y+.507,z-.051,.285,.285,0xffffff,s*Math.PI/2,0,number(row))
    }
  }
  return b.mesh(sign,false,false)
}
export function buildHall(view:GameView,p:HallPlan,t:Ticket){
  const g=new Batch(),lit=new Batch(),tint=auditorium(t.hall).color
  enclosure(g,lit,p,tint)
  terraces(g,lit,p,t)
  const chair=new Batch()
  recliner(chair,0xffffff)
  const chairs=new T.InstancedMesh(chair.mesh(view.paint).geometry,view.paint,p.rows*p.cols)
  const matrix=new T.Matrix4()
  const hue=new T.Color(tint)
  let index=0
  for(let row=1;row<=p.rows;row++)for(let seat=1;seat<=p.cols;seat++){
    const {x,y,z}=p.seatPosition(row,seat),selected=t.row===row&&t.seat===seat
    if(t.venue==='zhongyu'&&t.hall===5&&row===p.rows){
      const color=selected?0x429b92:tint
      // Share the back and the seat border. Cup holders only on the
      // outer sides of each pair, without removing a numbered seat.
      const outer=seat%2?-1:1
      g.box(x,y+.246,z,1.113,.448,.991,dark)
      g.soft(x,y+.491,z-.08,1.107,.238,.828,color)
      g.soft(x,y+.945,z+.336,1.119,1.077,.255,color,0,.146)
      g.soft(x,y+1.307,z+.268,.976,.289,.237,color,0,.073)
      g.soft(x+outer*.472,y+.669,z,.161,.429,.951,color)
      g.cyl(x+outer*.472,y+.885,z-.28,.062,.03,dark,9)
    }else{
      chairs.setMatrixAt(index,matrix.makeTranslation(x,y,z))
      chairs.setColorAt(index++,selected?new T.Color(0x429b92):hue)
    }
    if(!available({hall:t.hall,row,seat}))g.at(x,y,z,0,()=>guest(g,row+seat))
  }
  chairs.count=index
  const aisle=lit.mesh(view.neon,false,false)
  view.scene.add(g.mesh(view.paint,false,false),aisle,chairs,hallLabels(p,t))
  return chairs
}
