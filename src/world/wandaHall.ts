import { balconies, balconyRadius, basementBank, stairHole } from '../game/mallLevels.ts'
import { retail } from './mallRetail.ts'
import { boardUV, floorUV, type Board } from './mallSigns.ts'
import { escalators } from './escalators.ts'
import { aisle, atria, galleryEscalators, galleryLevel as floor, kiosks, shopFronts } from '../game/wanda.ts'
import { TAU, type Point } from '../game/math.ts'
import type { TownBuilder } from './builder.ts'
import { shade, type XYZ } from './geometry.ts'
import { ink, panel, silver, slab, steel } from './wandaShapes.ts'
import { printUV, tenantUV } from './wandaSigns.ts'

const white=0xfff4e4,rim=0xeee5d8,bronze=0x957858
export const roofLights=atria.map(({x,rx,rz})=>Array.from({length:44},(_,i)=>{
  const a=TAU*i/44
  return {x:x+rx*Math.sin(a),z:rz*Math.cos(a)}
}))

export function domes(w:TownBuilder){
  for(const [i,ring] of roofLights.entries())dome(w,ring,atria[i].x)
}
function dome(w:TownBuilder,ring:Point[],x:number){
  const b=w.base,n=ring.length
  const pos=(i:number,h:number,k=1):XYZ=>[x+(ring[i%n].x-x)*k,h,ring[i%n].z*k]
  for(let i=0;i<n;i++){
    // Collars continue through the thickness of the roof and bind the
    // triangular glass panes to the upper gallery.
    const j=i+1,q=w.layer('gallery')
    q.face(pos(i,23.65),pos(j,23.65),pos(j,26.65),0xdcd8cb,pos(i,26.65))
    b.rod(pos(i,26.66),pos(j,26.66),.189,silver,5)
    w.layer('mallGlow').rod(pos(i,23.57),pos(j,23.57),.105,0xffd398,6)
    const point=(i:number,r:number)=>pos(i,26.65+3.74*(1-(1-r/4)**2),1-r/4)
    for(let k=0;k<4;k++){
      const a=point(i,k),c=point(j,k),d=point(j,k+1),e=point(i,k+1)
      const color=(i+k)%7===0?0x64767c:(i+k)%2?0xc9e4f2:0xe4f1fc
      q.face(a,c,d,color)
      if(k<3)q.face(a,d,e,(i*2+k)%6===0?0x40555f:0xc6dfeb)
      if(k)b.rod(a,c,.058,ink,5)
      b.rod(a,e,.065,ink,5)
      if(k<3)b.rod(a,d,.05,ink,4)
    }
  }
}

function arcades(w:TownBuilder){
  const b=w.base,g=w.layer('gallery'),d=w.detail,glow=w.layer('mallGlow')
  const holes=[...balconies,...galleryEscalators.map(stairHole)]
  slab(w.layer('polished'),aisle,[stairHole(basementBank)],.036,0xe3d7c4)
  for(const y of [floor,2*floor,3*floor]){
    slab(g,aisle,holes,y-.91,0xf8ecda,true)
    slab(w.layer('polished'),aisle,holes,y,0xe0d4c7)
  }
  for(const [k,ring] of balconies.entries()){
    const {x}=atria[k],n=ring.length
    const p=(i:number,y:number,scale=1):XYZ=>[x+(ring[i%n].x-x)*scale,y,ring[i%n].z*scale]
    for(let i=0;i<n;i++){
      const j=i+1
      for(const y of [floor,2*floor,3*floor]){
        const f=y-.931
        g.face(p(j,f),p(i,f),p(i,y+.075),white,p(j,y+.075),rim)
        g.face(p(i,f,1.095),p(j,f,1.095),p(j,f,1),white,p(i,f))
        glow.rod(p(i,f,1.073),p(j,f,1.073),.068,0xffdb95,6)
        d.rod(p(i,y),p(i,y+1.14),.045,steel,4)
        b.rod(p(i,y+1.166),p(j,y+1.166),.069,bronze,5)
        w.layer('glass').face(p(i,y),p(j,y),p(j,y+1.16),0x779da7,p(i,y+1.16))
        if(i%2===0)glow.cyl(p(i,f,1.18)[0],f-.015,p(i,f,1.18)[2],.104,.052,white,7)
      }
    }
    const o=roofLights[k]
    const circle=(i:number,k:number):XYZ=>[x+(o[i%o.length].x-x)*k,.045,o[i%o.length].z*k]
    for(let i=0;i<o.length;i++)for(const [r,width] of [[.763,.047],[.846,.011],[.378,.017]]){
      w.layer('polished').face(circle(i,r),circle(i+1,r),circle(i+1,r+width),0x7e6c5e,circle(i,r+width))
    }
    for(const s of [-1,1])w.lamp(x+8*s,4.71,0,14,.685,.19)
  }
  for(const s of [-1,1]){
    for(let i=0;i<=3;i++)w.local(s*49,i*floor,0,0,()=>{
      const tiles=w.layer('polished')
      for(const r of [-1,1]){
        tiles.plane(0,.043,r*5.69,56,.342,0x67554c,0,-Math.PI/2)
        tiles.plane(0,.044,r*5.31,56,.071,0x887461,0,-Math.PI/2)
        if(i)w.layer('mallGlow').box(0,5.169,r*4.314,59,.077,.162,0xffdb97)
      }
      for(const u of [-14,0,14]){
        g.cyl(u,5.142,0,3.284,.078,0xdcc3a3,32)
        g.cyl(u,5.08,0,2.97,.077,0xfff0d3,32)
        w.layer('mallGlow').hoop(u,5.021,0,3.03,.062,0xffd38d,0,Math.PI/2)
        for(let k=0;k<12;k++)w.layer('mallGlow').cyl(u+2.62*Math.sin(k*TAU/12),5.025,2.62*Math.cos(k*TAU/12),.101,.074,0xffebbf,7)
      }
      if(!i)return
      b.box(8,3.84,0,.22,1.011,5.269,ink)
      for(const side of [-1,1]){
        w.layer('mallSigns').plane(8+side*.119,3.84,0,5.211,.96,0xffffff,side*Math.PI/2,0,floorUV(i))
        d.cyl(8,4.74,side*2.12,.041,1.304,ink,6)
      }
    })
    for(const z of [-3.21,3.21]){
      glow.box(47.75*s,5.182,z,62.68,.082,.12,0xffe6b8)
      for(let i=0;i<12;i++)d.cyl(s*(18.5+i*5.28),5.18,z*1.714,.154,.091,white,8)
    }
    for(const x of [34,65]){
      w.lamp(s*x,4.57,.4,14,.75,.12)
      const u=x*s
      b.box(u,3.92,0,.223,1.03,6.36,ink)
      for(const side of [-1,1]){
        w.layer('plazaSigns').plane(u+side*.12,3.93,0,6.14,.93,0xffffff,side*Math.PI/2,0,printUV(side>0?'left':'right'))
        d.cyl(u,4.811,side*2.58,.048,1.04,ink,6)
      }
    }
  }
}

const tenantTypes=[
  [15,14,6,5,13,14],[0,1,2,3,13,2],[7,4,7,1,7,5],[9,10,11,12,9],
]
const mallTitles:Board[][]=[
  ['gold','cosmetics','bakery','cafe','fashion','cosmetics'],['fashion','sport','shoes','fashion','sport','shoes'],
  ['baby','book','toys','baby','toys','cafe'],['meal','cafe','grill','noodles','food'],
]
function shopWindows(w:TownBuilder){
  for(const [idx,path] of shopFronts.entries()){
    const order=idx?path:path.slice().reverse()
    for(let j=1;j<order.length;j++)panel(w,order[j-1],order[j],width=>{
      const b=w.base,d=w.detail,count=Math.max(1,Math.round(width/8)),step=width/count
      for(let k=0;k<count;k++){
        const x=(k+.5)*step-width/2,m=j*17+k+idx*19
        const jamb=m%2?0x382f2d:0x827167
        b.box(x,11.93,-.28,step+.08,23.97,.39,0x4d4341)
        for(let level=0;level<4;level++){
          const y=level*floor,i=tenantTypes[level][m%tenantTypes[level].length]
          const window=[0,1,2,3,4,5,6,2,4,7,5,6,7,1,3,4][i]
          const prints=w.layer('plazaSigns')
          prints.plane(x,y+2.07,0,step+.015,4.23,0xfff4e7,0,0,tenantUV(window,true))
          b.box(x-step/2,y+2.66,.068,.421,5.34,.37,jamb)
          b.box(x,y+4.71,.052,step+.02,1.128,.27,jamb)
          const label=mallTitles[level][m%mallTitles[level].length]
          w.layer('mallSigns').plane(x,y+4.634,.207,Math.min(step-.525,6.46),.92,0xffffff,0,0,boardUV(label))
          w.layer('mallGlow').box(x,y+4.12,.285,step-.21,.051,.067,0xffda97)
          for(const s of [-1,1])d.box(x+s*step*.283,y+2.09,.069,.048,4.076,.076,0x61594e)
        }
        w.layer('glass').plane(x,2.02,.087,step-.379,4,0x9eb5be)
        d.box(x,.118,.128,step-.18,.205,.246,0x857875)
        if(k%2===0)w.lamp(x,3.91,.92,6.74,.387,.22)
      }
    })
  }
}

function skyGarden(w:TownBuilder){
  const b=w.base,colors=[0xe45467,0xf8b732,0x5a93ce,0xf57098,0x68a78c]
  for(let i=0;i<12;i++){
    const a=TAU*i/12,dx=9.2*Math.sin(a),dz=4.25+4.74*Math.cos(a)
    const h=7.62+12.51*((i*7)%12)/11,s=.68+.27*(i%4),c=colors[i%5]
    b.rod([dx,h,dz],[dx,27.64,dz],.017,0xac9a8e,4)
    w.local(dx,h,dz,-a,()=>{
      const g=w.layer('gallery')
      for(let k=0;k<5;k++){
        const t=TAU*k/5
        g.oval(s*Math.sin(t),s*Math.cos(t),0,.71*s,.765*s,.433*s,shade(c,.94+.035*k),-t)
      }
      g.oval(0,0,0,.72*s,.72*s,.64*s,i%3===1?0xffffff:0xffcf58)
    })
  }
}
export function mallHall(w:TownBuilder){
  arcades(w)
  shopWindows(w)
  escalators(w)
  skyGarden(w)
  retail(w)
  overlooks(w)
  islandCounters(w)
}

// Illuminated island displays sit to the side of the walking line, as in
// the gallery footage. The arches are open on both sides of the cabinet.
function islandCounters(w:TownBuilder){
  const b=w.base,d=w.detail
  for(const [j,{x,z}] of kiosks.entries())w.local(x,0,z,0,()=>{
    const shell=[0x23585d,0xc4602d,0x8c424d][j],light=0xffe1ab
    b.box(0,.142,0,6,.244,2.72,ink)
    b.box(0,1.297,0,5.97,2.09,2.639,shell)
    b.box(0,2.416,0,5.93,.166,1.921,bronze)
    for(const side of [-1,1])w.local(0,0,0,side<0?Math.PI:0,()=>{
      for(const u of [-2,0,2])w.local(u,0,0,0,()=>{
        b.box(0,1.341,1.331,1.81,1.864,.105,0x433938)
        for(let i=0;i<4;i++){
          const y=.602+i*.423
          d.box(0,y,1.412,1.821,.037,.228,0xe5d4b4)
          w.layer('mallGlow').box(0,y-.03,1.532,1.787,.024,.022,light)
          for(let k=0;k<7;k++){
            const r=(k*5+i+u+9+j)%6
            const c=[0xc33346,0xf5c842,0xababef,0x588a89,0xfae4c1,0xf5a27c][r]
            d.box((k-3)*.234,y+.177,1.446,.181,.29,.092,c)
            d.box((k-3)*.234,y+.226,1.506,.113,.067,.015,white)
          }
        }
        for(const s of [-1,1]){
          b.box(s*.966,1.229,1.386,.119,2.106,.131,bronze)
          w.layer('mallGlow').box(s*.946,1.234,1.467,.041,2.084,.042,light)
        }
        const arc=(i:number):XYZ=>[Math.cos(i*Math.PI/16)*.952,2.261+Math.sin(i*Math.PI/16)*.774,1.404]
        for(let i=0;i<16;i++){
          const p=arc(i),q=arc(i+1)
          w.layer('gallery').face([p[0],2.237,p[2]],p,q,shell,[q[0],2.237,q[2]])
          w.layer('mallGlow').rod(p,q,.051,light,6)
        }
        w.layer('plazaSigns').plane(0,2.536,1.462,1.423,.315,0xffffff,0,0,tenantUV([5,1,14][j]))
      })
      w.layer('glass').plane(0,1.392,1.544,5.879,1.795,0x98bbcf)
      w.layer('plazaSigns').plane(3.018,1.283,0,2.38,2.04,0xffffff,Math.PI/2,0,printUV((['treat','fruit','mall'] as const)[j]))
      w.lamp(0,2.11,2.04,5.22,.64,.147)
    })
  })
}

function overlooks(w:TownBuilder){
  const g=w.layer('gallery'),light=w.layer('mallGlow'),r=balconyRadius
  for(const {x,rz} of atria)if(x)for(const y of [floor,2*floor,3*floor]){
    // Bronze curved spandrel, brass reveal and a broad luminous annulus.
    g.cyl(x,y-.498,rz,r+.052,1.094,0x795034,36)
    g.cyl(x,y-1.071,rz,r+.153,.105,0xb69461,36)
    g.cyl(x,y-1.146,rz,r-.029,.076,0x553720,36)
    light.cyl(x,y-1.193,rz,r*.68,.038,0xfff7dc,36)
    g.cyl(x,y-1.224,rz,r*.368,.051,0x674831,32)
    for(const radius of [r*.91,r*.402])light.hoop(x,y-1.255,rz,radius,.031,0xffd487,0,Math.PI/2)
    for(let i=0;i<20;i++){
      const t=Math.PI*(i/19-.5)
      w.detail.cyl(x+r*Math.sin(t),y-.531,rz-r*Math.cos(t),.014,.964,0xc49768,4)
    }
    for(let i=0;i<13;i++){
      const t=(i/12-.5)*1.22
      const c=[0xa82132,0xe55d53,0xfbe8c0][i%3]
      g.oval(x+(r-.11)*Math.sin(t),y+.372+(i%2)*.23,rz-(r-.11)*Math.cos(t),.222,.248,.211,c)
    }
  }
  // A suspended wraparound display over the court, clear of the treads.
  const n=36,cx=93,cz=1.19,h=13.14
  const point=(i:number,y:number):XYZ=>[cx+2.214*Math.sin(i*TAU/n),y,cz+2.214*Math.cos(i*TAU/n)]
  for(let i=0;i<n;i++){
    const [u,v,du,dv]=printUV(i<12?'treat':i<24?'flowers':'mall')
    w.layer('plazaSigns').patch(point(i,h),point(i+1,h),point(i+1,h+4.551),point(i,h+4.551),
      0xffffff,u+(i%12)*du/12,v,du/12,dv)
    if(i%6===0)w.base.rod(point(i,h+4.55),point(i,27.6),.034,0x574136,5)
  }
  for(const top of [h,h+4.55]){
    g.cyl(cx,top,cz,2.23,.116,ink,n)
    light.hoop(cx,top-.064,cz,2.22,.042,0xffca95,0,Math.PI/2)
  }
}
