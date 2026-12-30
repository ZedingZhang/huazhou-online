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
    w.layer('trim').rod(pos(i,23.57),pos(j,23.57),.105,0xffd398,6)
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
  const b=w.base,g=w.layer('gallery'),d=w.detail,glow=w.layer('trim')
  slab(w.layer('polished'),aisle,[],.036,0xe3d7c4)
  for(const y of [floor,2*floor,3*floor]){
    slab(g,aisle,roofLights,y-.91,0xf8ecda,true)
    slab(b,aisle,roofLights,y,0xcfbcaa)
  }
  for(const [k,ring] of roofLights.entries()){
    const {x}=atria[k],n=ring.length
    const p=(i:number,y:number,scale=1):XYZ=>[x+(ring[i%n].x-x)*scale,y,ring[i%n].z*scale]
    for(let i=0;i<n;i++){
      const j=i+1
      for(const [r,width] of [[.763,.047],[.846,.011],[.378,.017]]){
        w.layer('polished').face(p(i,.043,r),p(j,.043,r),p(j,.043,r+width),0x7e6c5e,p(i,.043,r+width))
      }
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
    for(const s of [-1,1])w.lamp(x+8*s,4.71,0,14,.685,.19)
  }
  for(const s of [-1,1]){
    const strip=w.layer('polished')
    for(const z of [-6.3,6.3])strip.plane(49*s,.042,z,61,.562,0x66594e,0,-Math.PI/2)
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
          const y=level*floor,i=level===3?8+(m%5):[1,4,6,2,7,14,0,13,15,3,5,12][(m+level*5)%12]
          const window=[0,1,2,3,4,5,6,2,4,7,5,6,7,1,3,4][i]
          const prints=w.layer('plazaSigns')
          prints.plane(x,y+2.07,0,step+.015,4.23,0xfff4e7,0,0,tenantUV(window,true))
          b.box(x-step/2,y+2.66,.068,.421,5.34,.37,jamb)
          b.box(x,y+4.71,.052,step+.02,1.128,.27,jamb)
          prints.plane(x,y+4.634,.207,Math.min(step-.525,6.46),.92,0xffffff,0,0,tenantUV(i))
          w.layer('trim').box(x,y+4.12,.285,step-.21,.051,.067,0xffda97)
          for(const s of [-1,1])d.box(x+s*step*.283,y+2.09,.069,.048,4.076,.076,0x61594e)
        }
        w.layer('glass').plane(x,2.02,.087,step-.379,4,0x9eb5be)
        d.box(x,.118,.128,step-.18,.205,.246,0x857875)
        if(k%2===0)w.lamp(x,3.91,.92,6.74,.387,.22)
      }
    })
  }
}

function escalators(w:TownBuilder){
  const b=w.base,d=w.detail
  const run=10.88,len=Math.hypot(run,floor),angle=Math.atan2(floor,run)
  for(const {x,z} of galleryEscalators)w.local(x,0,z,0,()=>{
    for(let i=0;i<3;i++){
      const y=floor*i
      const high=y+floor
      // Twin inclined flights, with staggered treads between the return
      // belts. Landings keep the public ground-floor aisle clear.
      b.box(0,high-.347,-3.38,13.34,.707,4.41,rim)
      for(const s of [-1,1]){
        b.box(s*6.103,high-.354,-1.083,1.49,.72,5.63,rim)
      }
      // Project the landing into the outer concourse, with a glazed
      // balustrade above the rounded fascia.
      for(const s of [-1,1]){
        w.layer('glass').box(s*6.768,high+.532,-1.073,.076,1.083,5.53,0x899d9d)
        b.box(s*6.812,high+1.099,-1.073,.087,.107,5.67,bronze)
        b.box(s*6.812,high-.349,-1.073,.135,.742,5.67,white)
        w.layer('trim').box(s*6.812,high-.687,-1.073,.149,.051,5.73,0xffda9b)
        b.box(s*6.078,high+.057,1.629,1.58,.196,.172,bronze)
        b.box(s*6.078,high+1.079,1.629,1.58,.137,.112,bronze)
        w.layer('glass').plane(s*6.078,high+.551,1.617,1.442,1.04,0x748786)
      }
      b.box(0,y+floor/2-.5,0,len,1.034,3.16,0x938677,0,0,angle)
      b.box(0,y+floor/2+.02,0,len,.182,3.09,0x292a2a,0,0,angle)
      b.box(-5.98,y+.1,0,1.22,.242,3.16,steel)
      for(let k=0;k<34;k++){
        const t=(k+.5)/34
        d.box((t-.5)*run,y+floor*t+.12,0,.32,.262,2.97,k%2?0x494943:0x5c5e58)
        d.box((t-.5)*run-.138,y+floor*t+.249,0,.026,.019,2.94,0xe1bc61)
      }
      for(let k=-1;k<=1;k++){
        const v=k*1.51
        b.box(0,y+floor/2+.209,v,len,.34,.156,ink,0,0,angle)
        w.layer('glass').box(0,y+floor/2+.67,v,len,.91,.089,0x708999,0,0,angle)
        b.box(0,y+floor/2+1.157,v,len,.153,.166,ink,0,0,angle)
        w.layer('bulbs').box(0,y+floor/2+1.05,v,len,.039,.158,0xf6d5a3,0,0,angle)
        for(const s of [-1,1]){
          const a=s>0?high:y
          b.box(5.883*s,a+1.152,v,1.03,.158,.166,ink)
          b.cyl(6.281*s,a+.746,v,.464,.143,ink,14,1,Math.PI/2)
        }
      }
    }
  })
}

function skyGarden(w:TownBuilder){
  const b=w.base,colors=[0xe45467,0xf8b732,0x5a93ce,0xf57098,0x68a78c]
  for(let i=0;i<12;i++){
    const a=TAU*i/12,dx=9.2*Math.sin(a),dz=6.87*Math.cos(a)
    const h=10.62+9.51*((i*7)%12)/11,s=.68+.27*(i%4),c=colors[i%5]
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
          w.layer('bulbs').box(0,y-.03,1.532,1.787,.024,.022,light)
          for(let k=0;k<7;k++){
            const r=(k*5+i+u+9+j)%6
            const c=[0xc33346,0xf5c842,0xababef,0x588a89,0xfae4c1,0xf5a27c][r]
            d.box((k-3)*.234,y+.177,1.446,.181,.29,.092,c)
            d.box((k-3)*.234,y+.226,1.506,.113,.067,.015,white)
          }
        }
        for(const s of [-1,1]){
          b.box(s*.966,1.229,1.386,.119,2.106,.131,bronze)
          w.layer('bulbs').box(s*.946,1.234,1.467,.041,2.084,.042,light)
        }
        const arc=(i:number):XYZ=>[Math.cos(i*Math.PI/16)*.952,2.261+Math.sin(i*Math.PI/16)*.774,1.404]
        for(let i=0;i<16;i++){
          const p=arc(i),q=arc(i+1)
          w.layer('gallery').face([p[0],2.237,p[2]],p,q,shell,[q[0],2.237,q[2]])
          w.layer('bulbs').rod(p,q,.051,light,6)
        }
        w.layer('plazaSigns').plane(0,2.536,1.462,1.423,.315,0xffffff,0,0,tenantUV([5,1,14][j]))
      })
      w.layer('glass').plane(0,1.392,1.544,5.879,1.795,0x98bbcf)
      w.layer('plazaSigns').plane(3.018,1.283,0,2.38,2.04,0xffffff,Math.PI/2,0,printUV((['treat','fruit','mall'] as const)[j]))
      w.lamp(0,2.11,2.04,5.22,.64,.147)
    })
  })
}
