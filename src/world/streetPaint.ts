import { Chain, crossedBy, laneArrows, outside, surveyRoads, type Approach, type Layout, type Pose, type Span, type Turns } from '../game/junctions.ts'
import { edgeLine, laneLayout, medianLine } from '../game/lanes.ts'
import { pairedWay } from '../game/jucheng.ts'
import { randomGenerator, type Point } from '../game/math.ts'
import type { Surface } from './builder.ts'

const white=0xc7c6bb,yellow=0xeac45c,amber=0xd9bd79,road=0xf5f6fc,stone=0xd6d5cf
// Distances back from the edge of the crossing carriageway, in metres.
const crossing=[4.4,7.8],stopLine=9.3,solid=39
export type Layers={asphalt:Surface,paint:Surface,walk:Surface}

function stations(chain:Chain,from:number,to:number,extra:number[]=[]){
  const at=[from,...chain.marks,...extra,to].filter(s=>s>=from&&s<=to).sort((a,b)=>a-b)
  const rows:(Point&{nx:number,nz:number,s:number})[]=[]
  for(const s of at){
    if(rows.length&&s-rows[rows.length-1].s<.04)continue
    const i=chain.marks.findIndex((m,i)=>i>0&&i<chain.marks.length-1&&Math.abs(m-s)<.02)
    const {x,z,dx,dz}=chain.at(s)
    let nx=dz,nz=-dx
    if(i>0){
      const next=chain.at(s+.03)
      const mx=nx+next.dz,mz=nz-next.dx,m=mx*mx+mz*mz
      // Mitre bends. Very sharp ones keep a bounded corner.
      const k=Math.min(2/Math.max(m,.001),1.35/Math.sqrt(Math.max(m,.001)))
      nx=mx*k;nz=mz*k
    }
    rows.push({x,z,nx,nz,s})
  }
  return rows
}
const within=(s:number,list:Span[])=>list.some(([a,b])=>s>=a&&s<=b)

export function paintStreets({asphalt,paint,walk}:Layers){
  const {layouts,corners}=surveyRoads()
  asphalt.height=paint.height=walk.height=undefined
  for(const l of layouts)street(l,{asphalt,paint,walk})
  for(const c of corners){
    asphalt.polygon([c.x,c.z,...c.arc.flatMap(p=>[p.x,p.z])],-.001,road,5.9)
    // The curved kerb stands on the pavement, on the side of the centre.
    const mid=c.arc[Math.floor(c.arc.length/2)],dx=mid.x-c.x,dz=mid.z-c.z
    const rows=c.arc.map((p,i)=>{
      const a=c.arc[Math.max(0,i-1)],b=c.arc[Math.min(c.arc.length-1,i+1)]
      let nx=b.z-a.z,nz=a.x-b.x
      const n=Math.hypot(nx,nz)*(nx*dx+nz*dz<0?-1:1)
      return {x:p.x,z:p.z,nx:nx/n,nz:nz/n}
    })
    kerb(walk,rows,0,1)
  }
}
// Granite edging with a worn upper arris, a hand's breadth above the gutter.
function kerb(walk:Surface,rows:{x:number,z:number,nx:number,nz:number}[],offset:number,side:number){
  const tone=[.7,.94,1.12,1.05,.72]
  walk.strip(rows,[[0,-.004],[.022,.062],[.05,.079],[.185,.079],[.205,-.012]].map(([o,y],j)=>
    ({o:offset+o*side,y,k:()=>tone[j]})),stone,2.36)
}

function street(l:Layout,{asphalt,paint,walk}:Layers){
  const {road:way,length,radius,junctions,open}=l,[id,,rank,,one,,line]=way
  const chain=new Chain(line),{centres,dividers}=laneLayout(way)
  const rnd=randomGenerator(id%100003+17)
  const main=rank===3
  const level=-(id%5)*.0007
  const closed:Span[]=[...junctions,...open].sort((a,b)=>a[0]-b[0])

  // Wheels polish two bands in each lane, oil darkens the strip between.
  const lanes=one?centres.map(c=>-c):centres.flatMap(c=>[-c,c]).sort((a,b)=>a-b)
  const half=lanes.length>1?(lanes[1]-lanes[0])*.5:radius*.8
  const profile:[number,number][]=[[-radius,.9],[-radius+.42,.965]]
  for(const c of lanes)profile.push([c-half*.53,1.055],[c,.918],[c+half*.53,1.055])
  profile.push([radius-.42,.965],[radius,.9])
  profile.sort((a,b)=>a[0]-b[0])
  const fades=closed.flatMap(([a,b])=>[a-7,a-.5,b+.5,b+7]).filter(s=>s>0&&s<length)
  const rows=stations(chain,0,length,fades)
  const wear=rows.map(({s})=>{
    let k=1
    for(const [a,b] of closed)k=Math.min(k,Math.max(0,(Math.max(a-s,s-b)-.5)/6.5))
    return Math.min(k,s/4,(length-s)/4)
  })
  asphalt.strip(rows,profile.map(([o,t])=>({o,y:level,k:i=>1+(t-1)*Math.max(0,wear[i])})),road,5.9)
  for(const s of [0,length]){
    const p=chain.at(s)
    asphalt.disc(p.x,p.z,radius,-.0045,road,5.9)
  }
  for(const {from,to,width} of l.flush)
    asphalt.strip(stations(chain,from,to),[radius-.1,radius+width+.1].map(o=>({o,y:-.004,k:()=>.97})),road,5.9)

  // Lines run between the junctions, in straight pieces per mapped segment.
  const mark=(s:number,t:number,o:number,w:number,y:number,col:number)=>{
    if(t-s<.05)return
    const pts=stations(chain,s,t)
    for(let i=0;i+1<pts.length;i++){
      const a=pts[i],b=pts[i+1]
      paint.quad(a.x+a.nx*o,a.z+a.nz*o,b.x+b.nx*o,b.z+b.nz*o,w,y,col,1,0)
    }
  }
  // Keep the central strip of Jucheng Avenue: it is painted across both ways.
  const shared:Span[]=[]
  for(let j=0;j+3<line.length;j+=2)if(pairedWay(id,j))shared.push([chain.marks[j/2],chain.marks[j/2+1]])
  const free=outside(0,length,closed)
  const clear=free.filter(([a,b])=>b-a>21||a<.1&&b>length-.1)
  const stops=l.approaches.map(a=>({...a,line:a.at-a.dir*stopLine}))
  const guarded=(a:Approach)=>a.major&&a.room>24
  for(const [a,b] of clear){
    const first=stops.find(p=>p.dir<0&&Math.abs(p.at-a)<.2&&guarded(p))
    const last=stops.find(p=>p.dir>0&&Math.abs(p.at-b)<.2&&guarded(p))
    // The opposite kerb of a one-way road has neither a crossing nor a stop.
    const near=junctions.some(j=>Math.abs(j[1]-a)<.2)?first||one&&main&&b-a>24?crossing[1]+1.5:2.2:0
    const far=junctions.some(j=>Math.abs(j[0]-b)<.2)?last?stopLine:2.2:0
    const from=a+near,to=b-far
    if(!one){
      if(main)for(const o of [-medianLine,medianLine])mark(from,to,o,.067,.023,yellow)
      else for(let s=from;s<to;s+=7.2)mark(s,Math.min(to,s+3.38),0,.069,.021,0xd4b360)
    }
    if(main)for(const d of dividers)for(const o of one?[-d]:[-d,d]){
      // Lanes may not be changed on the way up to the stop line.
      const stop=o<0?last:first,edge=o<0?to:from
      const hold=stop&&stop.room>70?solid-stopLine:0
      const s0=o<0?from:from+hold,s1=o<0?to-hold:to
      if(hold)mark(Math.min(edge,edge-hold*Math.sign(-o)),Math.max(edge,edge-hold*Math.sign(-o)),o,.072,.022,white)
      for(let s=s0+2;s<s1-1;s+=7.48)mark(s,Math.min(s1,s+3.33),o,.069,.022,white)
    }
  }
  for(const [i,k] of [[0,1],[1,-1]])for(const [a,b] of l.edges[i])
    for(const [s,t] of outside(a,b,k>0?shared:[]))
      mark(s,t,k*(radius-edgeLine),.061,.019,one&&k>0?0xd4ad54:0xb5b6b0)
  for(const [i,k] of [[0,1],[1,-1]])for(const [a,b] of l.kerbs[i]){
    mark(a,b,k*(radius-.111),.103,.012,0x54565b)
    // Wheelchair ramps interrupt the kerb at every marked crossing.
    const ramps=stops.filter(p=>guarded(p)&&main).map(p=>
      p.dir>0?[p.at-crossing[1],p.at-crossing[0]]:[p.at+crossing[0],p.at+crossing[1]]) as Span[]
    for(const [s,t] of outside(a,b,ramps.sort((p,q)=>p[0]-q[0])))
      if(t-s>.6)kerb(walk,stations(chain,s,t),k*radius,k)
  }

  for(const p of stops){
    if(!guarded(p))continue
    const at=(back:number)=>p.at-p.dir*back
    // Right of the driver, whichever way they travel.
    const right=(s:number,o:number)=>chain.at(s,-o*p.dir)
    const inner=one?-(radius-edgeLine):.3,outer=radius-edgeLine-.05
    const bar=(s:number,a:number,b:number,w:number,col=white)=>{
      const u=right(s,a),v=right(s,b)
      paint.quad(u.x,u.z,v.x,v.z,w,.027,col,1,0)
    }
    if(within(at(stopLine),open))continue
    bar(at(stopLine),inner,outer,.16)
    if(!main)continue
    for(let o=-radius+.62;o<radius-.5;o+=1.02){
      const a=chain.at(at(crossing[0]),o),b=chain.at(at(crossing[1]),o)
      paint.quad(a.x,a.z,b.x,b.z,.215,.03,0xd0d0c4,1,0)
    }
    const use=laneArrows(centres.length,p.turns)
    for(const [i,c] of centres.entries()){
      const place=(back:number)=>{
        const s=at(back),d=right(s,c)
        return {...d,dx:d.dx*p.dir,dz:d.dz*p.dir}
      }
      const turns=use[i],useful=turns&&(p.turns.left||p.turns.right)
      if(useful&&p.room>34)arrow(paint,place(stopLine+9.2),turns)
      if(useful&&p.room>72)arrow(paint,place(stopLine+30),turns)
      if(p.room>108)for(const back of [54,69])diamond(paint,place(back))
      if(p.room>210&&!one&&radius>7)digits(paint,place(98))
    }
  }
  repairs(l,chain,lanes,asphalt,paint,closed,rnd)
  boxes(l,chain,paint)
}

const world=(p:Pose,u:number,v:number)=>[p.x+p.dx*v-p.dz*u,p.z+p.dz*v+p.dx*u]
const shape=(paint:Surface,p:Pose,points:number[][],col:number,holes:number[][][]=[])=>
  paint.polygon(points.flatMap(([u,v])=>world(p,u,v)),.0255,col,1,holes.map(h=>h.flatMap(([u,v])=>world(p,u,v))))

function arrow(paint:Surface,p:Pose,{left,straight,right}:Turns){
  const col=0xc3c2b7,foot=-2.25
  shape(paint,p,[[-.085,foot],[-.085,straight?.95:.42],[.085,straight?.95:.42],[.085,foot]],col)
  if(straight)shape(paint,p,[[-.34,.75],[0,2.25],[.34,.75]],col)
  for(const s of [...left?[-1]:[],...right?[1]:[]]){
    // The turning branch leaves the shaft lower down on a combined arrow.
    const y=straight?-1.12:-.35
    const pts=[[.06,y-.08],[.06,y+.31],[.66,y+1.2],[.66,y+.79]].map(([u,v])=>[u*s,v])
    shape(paint,p,s<0?pts:pts.reverse(),col)
    const tip=[[.63,y+.2],[.63,y+1.79],[1.16,y+1.18]].map(([u,v])=>[u*s,v])
    shape(paint,p,s<0?tip:tip.reverse(),col)
  }
}
function diamond(paint:Surface,p:Pose){
  const ring=(w:number,h:number)=>[[-w,0],[0,h],[w,0],[0,-h]]
  shape(paint,p,ring(.75,1.5),0xc2c1b6,[ring(.56,1.13)])
}
// The limit painted in the lanes of Jucheng West Road.
function digits(paint:Surface,p:Pose){
  const q=(u:number,v:number,w:number,h:number)=>shape(paint,p,[[u,v],[u,v+h],[u+w,v+h],[u+w,v]],amber)
  q(-.38,-1.6,.15,3.2);q(-1.02,-.72,.82,.34)
  shape(paint,p,[[-1.02,-.42],[-.52,1.6],[-.36,1.6],[-.84,-.42]],amber)
  const oval=(w:number,h:number)=>Array.from({length:14},(_,i)=>
    [.62+Math.sin(i*Math.PI/7)*w,Math.cos(i*Math.PI/7)*h])
  shape(paint,p,oval(.42,1.6),amber,[oval(.26,1.27)])
}

// Utility trenches and resurfaced squares are darker than the old wearing
// course, with a sealed joint around them.
function repairs(l:Layout,chain:Chain,lanes:number[],asphalt:Surface,paint:Surface,closed:Span[],rnd:()=>number){
  const {length,radius}=l
  const patch=(s:number,t:number,o:number,w:number,tone:number)=>{
    if(s<2||t>length-2||closed.some(([a,b])=>t>a-1&&s<b+1))return
    if(chain.marks.some(m=>m>s-.3&&m<t+.3))return
    const a=chain.at(s,o),b=chain.at(t,o)
    asphalt.strip([a,b].map(p=>({x:p.x,z:p.z,nx:p.dz,nz:-p.dx})),[-w,w].map(o=>({o,y:.0045,k:()=>tone})),road,5.9)
    for(const k of [-1,1]){
      const u=chain.at(s,o+k*w),v=chain.at(t,o+k*w)
      paint.quad(u.x,u.z,v.x,v.z,.021,.008,0x3b3d40,1,0)
      const e=chain.at(k<0?s:t,o-w),f=chain.at(k<0?s:t,o+w)
      paint.quad(e.x,e.z,f.x,f.z,.021,.008,0x3b3d40,1,0)
    }
  }
  for(let s=12+rnd()*50;s<length;s+=34+rnd()*88){
    const kind=rnd(),tone=.7+rnd()*.2
    if(kind<.2)patch(s,s+.75+rnd()*.5,0,radius-.25,tone)
    else{
      const lane=lanes[Math.floor(rnd()*lanes.length)]
      patch(s,s+1.6+rnd()*rnd()*11,lane+(rnd()-.5)*.6,.55+rnd()*.85,kind>.88?1.13:tone)
    }
  }
}

// Hatch the crossing of two main roads, as at the lights on Jucheng Middle Road.
const hatched:Point[]=[]
function boxes({road:way,radius,junctions,approaches}:Layout,chain:Chain,paint:Surface){
  if(way[2]!==3)return
  for(const [from,to] of junctions){
    if(to-from<12||to-from>34)continue
    const here=approaches.filter(a=>a.at===from||a.at===to)
    if(!here.length||!here.every(a=>a.turns.left&&a.turns.straight&&a.turns.right))continue
    const mid=chain.at((from+to)*.5)
    if(hatched.some(p=>Math.hypot(p.x-mid.x,p.z-mid.z)<38))continue
    const w=radius-.5,h=(to-from)*.5-.5
    // Skip staggered junctions, where the box would cover a kerb.
    const square=[-.8,0,.8].every(u=>[-.8,0,.8].every(v=>{
      const [x,z]=world(mid,u*w,v*h)
      return crossedBy({x,z},way[0],o=>o.rank===3&&Math.abs(o.dx*mid.dz-o.dz*mid.dx)*Math.sqrt(o.q)>.93)
    }))
    if(!square)continue
    hatched.push(mid)
    const line=(a:number,b:number,c:number,d:number)=>{
      const [x,z]=world(mid,a,b),[u,v]=world(mid,c,d)
      paint.quad(x,z,u,v,.075,.0265,0xcfc08e,1,0)
    }
    line(-w,-h,w,-h);line(-w,h,w,h);line(-w,-h,-w,h);line(w,-h,w,h)
    for(const s of [-1,1])for(let k=-(w+h)+1.8;k<w+h;k+=2.6){
      // u*s+v=k, clipped to the box.
      const a=Math.max(-w,s>0?k-h:-k-h),b=Math.min(w,s>0?k+h:h-k)
      if(b-a>.3)line(a,k-s*a,b,k-s*b)
    }
  }
}
