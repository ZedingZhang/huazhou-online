import { apron, arena, concourse, deckEdge, dividers, southStair, squareBeds, squareLights, stairDepth } from '../game/kangjing.ts'
import { randomGenerator, TAU } from '../game/math.ts'
import { TownBuilder, type World } from './builder.ts'
import { shade, type XYZ } from './geometry.ts'
import { inscription } from './lettering.ts'
import { civicUV } from './signs.ts'
import { hedge } from './subtropical.ts'

const pearl=0xe2e3e1,silver=0xb2bcc3,metal=0x87929a,joint=0x656f78,glass=0x457591
const {radius:r,front,rx,rz}=arena
const roofHeight=(x:number,z:number)=>29.12-13.39*(x/rx)**2+1.34*(z/rz)**2

// Continuous bowed roof, with a separate soffit and rolled perimeter.
function canopy(w:TownBuilder){
  const b=w.base,d=w.detail
  const at=(i:number,j:number,dy=0):XYZ=>{
    const a=i*TAU/128,x=Math.sin(a)*rx,z=Math.cos(a)*rz*j/10
    return [x,roofHeight(x,z)+dy,z]
  }
  for(let i=-32;i<32;i++){
    for(let j=-10;j<10;j++){
      const panel=i%3===0?0xc2cbd0:0xc8d1d6,soffit=j%2?0x8d959c:0x91999f
      if(i===-32)b.face(at(i,j),at(i+1,j+1),at(i+1,j),panel)
      else b.face(at(i,j),at(i,j+1),at(i+1,j+1),panel,i===31?undefined:at(i+1,j))
      if(i===31)b.face(at(i+1,j,-.61),at(i,j+1,-.61),at(i,j,-.61),soffit)
      else b.face(at(i+1,j,-.61),at(i+1,j+1,-.61),at(i,j+1,-.61),soffit,i===-32?undefined:at(i,j,-.61))
      if(i%2===0&&i>-32)d.rod(at(i,j,.016),at(i,j+1,.016),.035,0x9ca8ae,4)
    }
    for(const side of [-1,1]){
      const u=side>0?i:i+1,v=side>0?i+1:i,j=side*10
      b.face(at(u,j,-.61),at(v,j,-.61),at(v,j),silver,at(u,j))
      b.rod(at(u,j,-.026),at(v,j,-.026),.103,pearl)
      w.layer('trim').rod(at(u,j,-.578),at(v,j,-.578),.043,0xb3dbea,5)
    }
  }
  // The white end frames rise from the outer walkway. A round window
  // sits above the opening under each shoulder of the roof.
  for(const a of [0,Math.PI])w.local(0,0,0,a,()=>{
    b.box(38.97,13.753,0,9.54,5.79,4.21,pearl)
    b.box(42.01,8.25,0,1.56,5.75,4.47,pearl)
    for(let j=0;j<8;j++){
      const a=j/8,c=(j+1)/8
      const x=(k:number)=>41.97+1.19*Math.sin(k*2.39)
      const y=(k:number)=>concourse+k*10.621
      b.box((x(a)+x(c))*.5,(y(a)+y(c))*.5,0,1.57,1.57,4.466,pearl,0,0,-Math.atan2(x(c)-x(a),y(c)-y(a)))
    }
    for(const s of [-1,1]){
      b.cyl(41.355,14.57,2.171*s,1.282,.127,joint,32,1,Math.PI/2)
      w.layer('steel').cyl(41.355,14.57,2.257*s,1.207,.054,glass,32,1,Math.PI/2)
      d.box(41.355,14.57,2.301*s,2.42,.062,.056,silver)
      d.box(41.355,14.57,2.301*s,.062,2.42,.056,silver)
    }
  })
}

function facade(w:TownBuilder){
  const b=w.base,d=w.detail,windows=w.layer('curtainWall')
  const [u,v,du,dv]=civicUV(10)
  const n=128,step=TAU/n
  const arch=(a:number)=>concourse+16.35*Math.max(0,1-2*Math.sin(a)**2)**.72
  const rim=(a:number)=>roofHeight(r*Math.sin(a),r*Math.cos(a))-2.68
  const pt=(a:number,h:number,off=0):XYZ=>[(r+off)*Math.sin(a),h,(r+off)*Math.cos(a)]
  for(let i=0;i<n;i++){
    const a=i*step,c=(i+1)*step
    const lo=arch(a),hi=arch(c),top=rim(a),end=rim(c)
    const glazed=(i+16)%64<32
    if(glazed){
      const tint=shade(0xbce5ff,.958+.059*Math.cos(i*2.193))
      // Carry the reflection across sixteen panes. The top corners of
      // the recessed glass fit behind the curved white spandrel.
      const high=Math.max(lo,hi)+.02
      windows.patch(pt(a,concourse,-.034),pt(c,concourse,-.034),pt(c,high,-.034),pt(a,high,-.034),
        tint,u+du*(i%16)/16,v,du/16,dv*(high-concourse)/16.4)
      b.rod(pt(a,lo,.04),pt(c,hi,.04),.126,0x27383f,6)
      if(lo>concourse+.001)d.rod(pt(a,concourse),pt(a,lo),.047,0x323d43,4)
      for(const [k,h] of [4.63,6.76,8.91,11.06,13.21].entries()){
        const y=h+concourse
        if(Math.max(lo,hi)<=y)continue
        const from=lo>=y?a:a+step*(y-lo)/(hi-lo)
        const to=hi>=y?c:c-step*(y-hi)/(lo-hi)
        b.rod(pt(from,y,.123),pt(to,y,.123),k===0?.32:.126,silver,9)
      }
    }
    b.face(pt(a,lo),pt(c,hi),pt(c,end),pearl,pt(a,top))
    d.rod(pt(a,lo,.019),pt(a,top,.019),.021,0xacb1b5,4)
    for(let y=concourse+1.55;y<top;y+=1.552){
      if(y>Math.max(lo,hi)&&y<end)d.rod(pt(a,y,.019),pt(c,y,.019),.021,0xacb1b5,4)
    }
    windows.patch(pt(a,top),pt(c,end),pt(c,end+2.32),pt(a,top+2.32),0xc7e9ff,u+du*(i%8)/8,v+dv*.17,du/8,dv*.48)
    if(i%4===0)b.rod(pt(a,top-.056,.21),pt(a,top+2.127,.21),.328,pearl,4,1.78)
    else d.rod(pt(a,top),pt(a,top+2.087),.043,joint,4)
  }
  // Mount five individual gold characters along the curved glass.
  for(const [i,ch] of Array.from('康景体育馆').entries()){
    const a=(i-2)*.119
    w.local(0,0,0,a,()=>{
      const z=r+.217
      inscription(w,ch,0,concourse+7.838,z+.289,2.518,2.318,'#edbb54',0,false,'KaiTi')
      for(const k of [-1,1])d.box(k*.537,concourse+7.848,z,.056,1.986,.421,0x464444)
      w.lamp(0,concourse+7.303,z+1.2,5.87,.696,1.037)
    })
  }
  for(let i=-3;i<=3;i++)w.local(0,concourse,0,i*.111,()=>{
    b.box(0,1.963,r+.081,3.694,3.918,.177,0x2d3e46)
    w.layer('curtainWall').plane(0,1.922,r+.18,3.58,3.804,0xd4e7f2,0,0,[.087,.756,.161,.236])
    for(const s of [-1,1])d.box(s*.276,1.495,r+.255,.071,.777,.121,0xc8c7b2)
    b.box(0,4.234,r+.863,4.189,.373,2.21,silver)
    w.layer('bulbs').box(0,4.038,r+.904,2.154,.041,.082,0xffe9c7)
    if(i%2===0)w.lamp(0,3.947,r+1.395,7.36,.832,1.327)
  })
}

// The front chord of the elevated walk is left open for all three flights.
function podium(w:TownBuilder){
  const b=w.base,d=w.detail,y=concourse
  const [u,v,du,dv]=civicUV(10)
  for(let i=0;i<deckEdge.length;i++){
    const p=deckEdge[i],q=deckEdge[(i+1)%deckEdge.length]
    const ax=p.x-arena.x,az=p.z-arena.z,bx=q.x-arena.x,bz=q.z-arena.z
    b.face([0,y,0],[ax,y,az],[bx,y,bz],0xb4b2ab)
    if(i===deckEdge.length-1){
      b.face([ax,0,az],[bx,0,bz],[bx,y,bz],pearl,[ax,y,az])
      continue
    }
    const midx=(ax+bx)/2,midz=(az+bz)/2,size=Math.hypot(bx-ax,bz-az)
    w.local(midx,0,midz,Math.atan2(midx,midz),()=>{
      const glass=w.layer('curtainWall')
      glass.plane(0,2.266,-.868,size+.02,4.57,i%3?0x8caeaa:0x84a5a2,0,0,
        [u+du*(i%4)*.25,v,du*.25,dv*.72])
      for(const s of [-1,1])d.box(s*size*.251,2.266,-.823,.061,4.57,.074,0x344349)
      b.box(0,2.263,-.783,.302,4.57,.286,0xa5aaab,0,0,.102)
      b.box(0,y-.485,-.53,size+.07,.948,1.146,silver)
      b.box(0,y-.096,-.097,size+.062,.182,.397,pearl)
      for(const h of [.54,1.055])b.box(0,y+h,0,size+.032,.052,.066,metal)
      for(let j=-1;j<=1;j++)d.box(j*size/3,y+.53,0,.053,1.06,.063,metal)
    })
  }
}

// Layer small sprigs around the clipped crown. The inner volume remains
// visible when individual leaves are culled at the far end of the square.
function topiary(w:TownBuilder,x:number,y:number,z:number,seed:number){
  const leaves=w.layer('leaves'),rnd=randomGenerator(seed)
  const r=rnd(.565,.619)
  w.base.oval(x,y,z,r,.94*r,r,0x49652c)
  for(let i=0;i<70;i++){
    const a=seed+i*2.4,t=i/70*1.76-.767,span=Math.sqrt(1-t*t)
    const len=r*rnd(.922,1.025)
    const col=shade(0x99b862,(.893+.301*t)*rnd(.712,1.174))
    leaves.plane(x+len*span*Math.sin(a),y+len*t,z+len*span*Math.cos(a),
      .541,.369,col,a,-Math.asin(t)+rnd(-.222,.222),[0,0,1,.484])
  }
}

function stairs(w:TownBuilder){
  const {rise,run,count}=southStair
  const depth=stairDepth,b=w.base,d=w.detail
  for(let i=0;i<count;i++){
    const z=front+depth-(i+.5)*run,h=(i+.74)*rise+.004
    b.box(0,h/2,z,arena.stair*2,h,run,0xc3b5aa)
    d.box(0,h-.025,z+run*.5,arena.stair*2,.048,.036,0x9d8e80)
    for(let x=-15.4+(i%2)*.52;x<15.6;x+=1.1)d.box(x,h-.08,z+.01,.012,.17,run+.005,0x998b7e)
  }
  for(const [k,x] of dividers.entries()){
    for(const s of [-1,1]){
      b.box(x+.424*s,concourse*.5+.149,front+depth*.5,.128,.438,Math.hypot(depth,concourse),pearl,0,Math.atan2(concourse,depth))
    }
    for(let i=0;i<8;i++){
      const z=front+depth-(i+.5)*depth/8,y=concourse*(i+.5)/8
      w.local(x,y+.036,z,0,()=>hedge(w,0,0,Math.PI/2,1.56,.8,.984,1180+k*25+i))
      if(i%2===1)topiary(w,x,y+1.109,z,1960+k*25+i)
    }
    if(k===0||k===3)for(const s of [-1,1]){
      b.rod([x+s*.21,concourse+1.16,front],[x+s*.21,1.16,front+depth],.033,silver)
    }
  }
  // Broad pools from the forecourt floodlights on the three stair flights.
  for(const x of [-10.65,0,10.65])w.lamp(x,concourse*.55,front+depth*.45,12.5,.594,0)
}

function forecourt(w:TownBuilder){
  const b=w.base,d=w.detail
  const middle=apron.z-arena.z
  w.layer('pavement').plane(0,.012,middle,apron.width,apron.depth,0xd9d6d1,0,-Math.PI/2,[0,0,10,13])
  for(const {x,z,length,s} of squareBeds){
    for(const stripe of [17.292,30.785])b.box(s*stripe,.009,middle,.45,.016,apron.depth,0x8e8884)
    hedge(w,x-arena.x,z-arena.z,Math.PI/2,length,1.09,.808,1396+s)
  }
  for(const p of squareLights)w.local(p.x-arena.x,0,p.z-arena.z,0,()=>{
    b.cyl(0,12.2,0,.309,24.4,pearl,10,.407)
    b.cyl(0,1.37,0,.415,2.74,0x535e64,12,.731)
    d.hoop(0,24.388,0,1.533,.049,metal,0,Math.PI/2)
    for(let i=0;i<8;i++)w.local(0,24.4,0,i*TAU/8,()=>{
      b.rod([0,-1.253,0],[0,0,1.55],.047,silver)
      b.box(0,0,1.455,.764,.355,.594,joint,0,.679)
      w.layer('bulbs').box(0,-.128,1.592,.631,.199,.446,0xfff3da,0,.679)
    })
    b.cyl(0,25.15,0,.062,1.66,metal)
    w.lamp(0,24.4,0,34.28,1.172,1.542)
  })
}

export function kangjing(world:World){
  const w=new TownBuilder(world)
  w.local(arena.x,0,arena.z,0,()=>{
    canopy(w)
    facade(w)
    podium(w)
    stairs(w)
    forecourt(w)
  })
  w.flush(arena.x,arena.z,860,164)
}
