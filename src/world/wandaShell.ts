import { flank, frontage, gates, mallHeight, opening, threshold, type Gate } from '../game/wanda.ts'
import { clamp, type Point } from '../game/math.ts'
import type { TownBuilder } from './builder.ts'
import { type XYZ, shade } from './geometry.ts'
import { civicUV } from './signs.ts'
import { printUV, tenantUV } from './wandaSigns.ts'
import { ink, panel, silver, slab, steel } from './wandaShapes.ts'

// Sample the rolled white screen independently of the recessed storefronts.
// The bottom edge dips almost to the pavement between the two entrances.
const wrap=33,top=mallHeight+1.5
const frontZ=(x:number)=>48.5-6.5*clamp((x+18)/60)
function fascia(){
  const path:Point[]=[]
  const corner=(g:Gate)=>{
    for(let i=0;i<=20;i++){
      const a=(i/20+(g.s-1)/2)*Math.PI*.5
      path.push({x:g.x+Math.sin(a)*wrap,z:g.z+Math.cos(a)*wrap})
    }
  }
  for(let i=0;i<22;i++)path.push({x:-135,z:-47+i*62.5/22})
  corner(gates[0])
  for(let i=-100;i<102;i+=2)path.push({x:i,z:frontZ(i)})
  corner(gates[1])
  for(let i=1;i<=14;i++)path.push({x:135,z:9-i*32/14})
  return path
}
const roofLine=fascia()
const rim=[...roofLine,{x:-19,z:-23},{x:-19,z:-47}]
function hem({x,z}:Point){
  if(z>34){
    const k=clamp((Math.abs(x)-9)/92)
    return 5.16+18.58*k*k*(3-2*k)
  }
  const t=clamp((z+(x<0?46:21))/(x<0?48:23))
  return 9.12+14.62*t*t*(3-2*t)
}
function canopy(w:TownBuilder,lights:Point[][]){
  const b=w.base,screen=w.layer('aluminium'),glow=w.layer('trim')
  const vec=(p:Point,h:number):XYZ=>[p.x,h,p.z]
  let run=0
  for(let i=0;i<rim.length;i++){
    const a=rim[i],d=rim[(i+1)%rim.length]
    const step=Math.hypot(d.x-a.x,d.z-a.z)
    if(i>=roofLine.length-1){
      b.face(vec(a,0),vec(d,0),vec(d,top),0xb1b6b6,vec(a,top),0xe3e1da)
      continue
    }
    const y=hem(a),h=hem(d),height=top-Math.min(y,h)
    screen.patch(vec(a,y),vec(d,h),vec(d,top),vec(a,top),0xfffdfa,run/6,0,step/6,height/3)
    const lip=(p:Point):Point=>{
      const x=Math.max(-102,Math.min(102,p.x)),z=Math.min(p.z,frontZ(x)-wrap)
      return {x:p.x+(x-p.x)*.115,z:p.z+(z-p.z)*.115}
    }
    const m=lip(a),n=lip(d)
    // Warm recessed light behind the folded return under the aluminium.
    b.face(vec(a,y),vec(d,h),vec(n,h),0xb2b4b0,vec(m,y))
    glow.rod(vec(a,y+.02),vec(d,h+.02),.105,0xffead7,6)
    b.rod(vec(a,top),vec(d,top),.12,silver,5)
    if(i%2===0)w.detail.rod(vec(a,y),vec(a,top),.019,0xb1b4b7,5)
    run+=step
  }
  // Return the ends of the metal cladding to the recessed side wall.
  for(const p of [roofLine[0],roofLine[roofLine.length-1]]){
    const x=Math.sign(p.x)*133.5,h=hem(p)
    b.box(x,(h+top)/2,p.z,3.08,top-h,.28,0xb1b6b6)
    b.box(x,h,p.z,3.08,.26,.34,silver)
  }
  slab(b,rim,lights,top-.038,0xa9aca9)
  // Raised skylight links, pipe runs, service doors and expansion joints
  // break up the long roof on the diagonal approach from the lake.
  for(const s of [-1,1]){
    const mid=s*48.5
    b.box(mid,26.58,0,56,.77,9.7,0x8f979e)
    for(const side of [-1,1]){
      b.box(mid,27.21,2.17*side,55,.31,4.64,0xb9cdd3,0,.22*side)
      b.box(mid,26.7,4.52*side,56,.34,.18,silver)
      b.box(mid,26.87,side*13.65,62,.65,.64,0x858e90)
    }
    for(let i=-26;i<=26;i+=2.6)for(const side of [-1,1])
      b.box(mid+i,27.42,side*2.21,.11,.123,4.58,silver,0,.22*side)
    for(const u of [22,78,112]){
      const x=s*u
      b.box(x,28.11,17.6,7.48,3.91,6.71,0xbfc2bf)
      b.box(x,30.11,17.6,7.92,.17,7.11,0xdcdad5)
      b.box(x,27.7,21.04,2.19,2.812,.29,0x737c7b)
    }
  }
  for(let i=0;i<rim.length;i++){
    const p=rim[i],q=rim[(i+1)%rim.length]
    b.face(vec(p,top),vec(q,top),vec(q,top+.79),0xc1c7cd,vec(p,top+.79))
    b.face(vec(q,top),vec(p,top),vec(p,top+.79),0x8e9699,vec(q,top+.79))
    b.rod(vec(p,top+.83),vec(q,top+.83),.17,silver,4)
  }
  for(let x=-123;x<126;x+=8.3){
    const end=x< -20?-45:-21
    for(const s of [-1,1]){
      const z=s>0?frontZ(x)-11:end
      b.box(x,26.294,(s*12+z)/2,.125,.084,Math.abs(z-s*12),0x828583)
    }
  }
  slab(b,rim,lights,23.76,0xb0b2b3,true)
  // Broad maintenance parapet, roof plant and screened cooling fans.
  for(const [x,z,dx,dz] of [[-54,-33,55,14],[16,29,47,10],[62,-16,38,9],[65,28,22,9],[-48,30,34,14]]){
    b.box(x,27.87,z,dx,3.25,dz,0xc2c1b9)
    b.box(x,29.55,z,dx+.6,.33,dz+.65,0xe2e1dc)
    b.box(x,28.06,z+dz/2,dx-.66,1.66,.16,0x696f72)
    for(let j=-dx/2+3;j<dx/2-1;j+=5.1){
      b.box(x+j,30.24,z,4.4,1.35,4.4,0xacb5b8)
      b.cyl(x+j,31.01,z,1.68,.29,0x555e63,12)
      b.cyl(x+j,31.18,z,.38,.16,0x909598,8)
      for(const a of [0,1.57])b.box(x+j,31.19,z,3.4,.09,.17,0xa4aaab,a)
    }
  }
}

// Green-grey curtain wall, crimson fins and the bronze corner over the
// restaurant. The lake-facing end has two open, silver-edged balconies.
function elevations(w:TownBuilder){
  const b=w.base
  function bay(p:Point,q:Point,side:boolean){
    const x=(p.x+q.x)/2,z=(p.z+q.z)/2
    const terrace=side&&x<0,corner=!side&&x< -65
    const cut=x===132&&z===-13?4.5:0
    panel(w,p,q,len=>{
      const n=Math.max(1,Math.round(len/2.43)),step=len/n,r=len/2
      const glass=w.layer('curtainWall'),metal=w.layer('steel')
      const [u,v,du,dv]=civicUV(6)
      for(let i=0;i<n;i++){
        const mid=(i+.5)*step-r
        const tone=shade(terrace?0x92c3d6:0x7398a2,1+.095*Math.sin(i*3.91+z))
        glass.plane(mid,11.9+cut/2,-.024,step+.025,23.88-cut,tone,0,0,[u+du*(i%6)/6,v,du/6,dv])
        b.box(mid-step/2,11.9+cut/2,.066,.098,23.84-cut,.224,ink)
        if(!terrace){
          const red=[0xa83239,0xba2a3a,0xd16156,0x862633,0xcb5351,0x842336]
          for(let k=0;k<4;k++){
            const tint=red[(i*3+k+6)%6]
            b.box(mid+step*(k/4-.375),20.11,.27,.41,8.23,.16,tint)
          }
          if(corner){
            const tone=[0xc46d45,0x8a5340,0xaa624f,0xc78f6d][i%4]
            metal.box(mid,10.62,.288,step-.035,10.16,.57,tone)
            metal.box(mid-step/2,10.62,.59,.37,10.22,.36,0xe1b597)
            w.layer('trim').box(mid-step/2,10.62,.81,.087,10.04,.054,0xf9e4ca)
          }else{
            b.box(mid,10.5,.148,step-.14,10.18,.19,side?0x629a92:0x747e63)
            b.box(mid-step/2,10.53,.341,.13,10.48,.52,0x384547)
            for(let k=0;k<3;k++)w.detail.box(mid+step*(k-1)*.25,10.52,.27,.05,10.14,.21,0x575e50)
          }
        }
        if(terrace&&i%2===0){
          metal.cyl(mid,11.84,.553,.284,23.68,0xb6bdba,10)
        }
      }
      for(const h of [5.28,15.93,...(terrace?[10.59]:[])]){
        const depth=terrace?2.55:1.29
        b.box(0,h,depth*.37,len+.092,terrace?.694:.37,depth,terrace?silver:steel)
        w.layer('trim').box(0,h-.137,depth*.872,len+.08,.069,.043,0xffe1b4)
        if(terrace){
          w.layer('glass').plane(0,h+.85,2.17,len,1.05,0xc5e5ed)
          metal.box(0,h+1.397,2.17,len,.09,.069,silver)
          for(let j=0;j<=n;j++)b.box(-r+step*j,h+.87,2.16,.064,1.04,.065,ink)
        }
      }
      if(terrace||corner){
        const count=Math.max(1,Math.round(len/7))
        for(let j=0;j<count;j++){
          const mid=(j+.5)*len/count-r
          w.layer('plazaSigns').plane(mid,1.85,.147,len/count-.012,3.79,0xeee1db,0,0,tenantUV(4+j%3,true))
          b.box(mid-len/count/2,2.39,.232,.24,4.82,.33,ink)
        }
        b.box(0,4.37,.288,len+.052,1.26,.459,ink)
      }
    })
  }
  for(let i=1;i<frontage.length;i++)bay(frontage[i-1],frontage[i],false)
  for(const g of gates){
    const points=flank(g)
    if(g.s<0)points.reverse()
    else points.splice(points.length-1,0,{x:132,z:-7},{x:132,z:-19})
    for(let i=1;i<points.length;i++)bay(points[i-1],points[i],true)
  }
  const signs=w.layer('plazaSigns')
  signs.plane(-89,4.35,46.07,12,1.14,0xffffff,0,0,printUV('chicken'))
  signs.plane(-132.58,4.36,1.8,9.9,1.168,0xffffff,-Math.PI/2,0,printUV('tea'))
  signs.plane(-132.58,4.36,-10.3,11,1.168,0xffffff,-Math.PI/2,0,printUV('coffee'))
  b.box(-82,10.62,46.67,18.34,9.47,.61,ink)
  signs.plane(-82,10.62,47.01,17.99,9.12,0xffffff,0,0,printUV('screen'))
  const a=Math.atan2(6.5,60)
  w.local(8,0,frontZ(8),a,()=>{
    for(const [i,k] of (['mall','movie','fruit','treat'] as const).entries()){
      const x=(i-1.5)*11.95
      b.box(x,16.37,.35,11.83,13.93,.77,0x737e85)
      b.box(x,16.37,.742,11.48,13.61,.104,0xf3f1e7)
      w.layer('plazaSigns').plane(x,16.37,.83,11.24,13.39,0xffffff,0,0,printUV(k))
    }
  })
}

function foyer(w:TownBuilder,g:Gate){
  const b=w.base
  w.local(g.x,0,g.z,g.a,()=>{
    const metal=w.layer('steel'),signs=w.layer('plazaSigns')
    // Truss stands just behind the outer radius. Keep the Chinese and
    // English lines cut out against the sky from the street.
    const rack=30.68
    for(let i=-5;i<=5;i++){
      const x=i*2.1
      b.box(x,28.28,rack,.111,4.3,.12,ink)
      if(i!==5)b.rod([x,26.26,rack],[x+2.1,27.69,rack],.066,ink,5)
      b.rod([x,26.3,rack-2.6],[x,29.63,rack],.074,ink,5)
    }
    for(const y of [26.83,27.79,29.29])b.box(0,y,rack,21.57,.127,.143,ink)
    signs.plane(0,29.57,rack+.24,23.05,4.64,0xffffff,0,0,printUV('roof'))
    const glass=w.layer('curtainWall'),d=threshold
    // Wide central opening with a row of narrow glass doors on either side.
    for(const s of [-1,1]){
      metal.cyl(11.8*s,11.89,27.3,.67,23.8,0xdce0e2,24)
      metal.cyl(11.8*s,.24,27.3,.754,.51,0x838991,20)
      const width=14-opening
      glass.plane(s*(14+opening)/2,2.48,d-.038,width,5.05,0x72919b,0,0,civicUV(1))
      for(let k=0;k<=6;k++)b.box(s*(opening+k*width/6),2.498,d+.063,.112,5.023,.22,0x263338)
      for(let k=1;k<6;k+=2)for(const side of [-1,1]){
        w.detail.box(s*(opening+k*width/6+side*.172),1.14,d+.239,.048,1.44,.069,0xbbb9ab)
      }
      b.box(s*(opening+14)/2,3.35,d+.145,width,.174,.22,ink)
      b.box(s*(opening+14)/2,1.139,d+.173,width,.129,.03,0xd6dadd)
      for(const h of [3.82,4.74])w.layer('trim').box(s*2.43,h,d-.38,3.64,.045,.069,0xfff4d5)
    }
    glass.plane(0,14.38,d-.042,28,18.86,0x94b6c5,0,0,civicUV(6))
    w.layer('gallery').plane(0,14.38,d-.105,28,18.86,0x233438,Math.PI)
    for(let i=-7;i<=7;i++)b.box(i*2,14.39,d+.04,.071,18.83,.169,ink)
    for(let i=0;i<9;i++)b.box(0,5+i*2.15,d+.059,28,.064,.112,ink)
    for(const h of [5.18,10.13]){
      b.box(0,h,d+.146,28.04,h===5.18?.69:.38,1.1,ink)
      metal.box(0,h+.156,d+.691,28.07,.09,.101,steel)
      w.layer('trim').box(0,h-.178,d+.663,27.65,.033,.052,0xffda99)
    }
    w.layer('plazaSigns').plane(0,7.27,d+.517,3.1,3.1,0xffffff,0,0,printUV(g.no===1?'one':'two'))
    if(g.s<0)w.layer('plazaSigns').plane(0,15.8,d+.27,16.38,10.9,0xffffff,0,0,printUV('flowers'))
    for(let x=-9;x<11;x+=3)for(const z of [23.4,27.67]){
      w.layer('trim').cyl(x,23.724,z,.225,.079,0xffebc2,8)
    }
    w.lamp(0,4.8,d+1.34,14,.85,1.33)
    w.lamp(0,19,29,26,.56,0)
  })
}
export function mallShell(w:TownBuilder,lights:Point[][]){
  canopy(w,lights)
  elevations(w)
  for(const g of gates)foyer(w,g)
}
