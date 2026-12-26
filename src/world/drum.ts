import { drumIsland } from '../game/town.ts'
import { randomGenerator } from '../game/math.ts'
import { type TownBuilder } from './builder.ts'
import { shade, type XYZ } from './geometry.ts'
import { featherPalm, hedge } from './subtropical.ts'

const red=0xb53939,plaster=0xe2decc,green=0x386f52,brass=0xc7a14e
const {depth,passage,spring,parapet,wall,radius}=drumIsland

// The arch continues through the entire plinth. Build the curved intrados
// and its two spandrels together so there is no box across the passage.
export function drumVault(w:TownBuilder){
  const b=w.base,d=w.detail
  for(const s of [-1,1]){
    b.box(s*(wall+passage)/2,parapet/2,0,wall-passage,parapet,2*depth,red)
    d.box(s*passage,.12,0,.032,.19,depth*2,0x85857b)
    // Two small recessed side windows with iron bars.
    w.local(0,0,0,s*Math.PI*.5,()=>{
      for(const x of [-2.41,2.41]){
        b.box(x,2.01,wall,.93,1.86,.035,0x542521)
        d.box(x,2.01,wall+.025,.74,1.67,.013,0x322824)
        for(let j=-2;j<=2;j++)d.box(x+.145*j,2.02,wall+.05,.025,1.67,.03,0x6f6657)
        d.box(x,1.064,wall+.066,.982,.075,.18,0x887167)
      }
    })
  }
  const point=(i:number,z:number,r=passage):XYZ=>{
    const t=(i/28-.5)*Math.PI
    return [Math.sin(t)*r,spring+Math.cos(t)*r,z]
  }
  // Diffuse skylight falls off from each portal. Shade the curved ceiling,
  // jambs and floor together, even at the lowest real-time shadow setting.
  for(let k=-3;k<3;k++){
    const a=depth*k/3,z=depth*(k+1)/3
    const exposure=(v:number)=>.372+.628*(v/depth)**2
    const from=shade(plaster,exposure(a)),to=shade(plaster,exposure(z))
    for(let i=0;i<28;i++){
      b.face(point(i,a),point(i+1,a),point(i+1,z),from,point(i,z),to)
    }
    for(const s of [-1,1]){
      const x=s*(passage-.004),u=s<0?spring:0,v=s<0?0:spring
      b.face([x,v,a],[x,u,a],[x,u,z],from,[x,v,z],to)
    }
  }
  for(const angle of [0,Math.PI])w.local(0,0,0,angle,()=>{
    for(let i=0;i<28;i++){
      const a=point(i,depth),c=point(i+1,depth)
      b.face(a,c,[c[0],parapet,depth],red,[a[0],parapet,depth])
      const rim=depth+.012
      d.face(point(i,rim),point(i+1,rim),point(i+1,rim,passage+.057),0xc3b2a4,point(i,rim,passage+.057))
    }
    for(const s of [-1,1])d.box(s*(passage+.026),spring/2,depth,.062,spring,.025,0xc3b2a4)
    w.lamp(0,3.83,depth-.8,5,.64,.68)
  })
  b.box(0,parapet+.057,0,16.44,.119,11.54,0xb8b6ac)
  for(let j=-7;j<=7;j++){
    d.box(0,.027,j*.752,passage*2,.021,.743,shade(j%2?0x99988d:0x9c9d92,.486+.495*(j/7)**2))
  }
}

// Repeated blue-green painted beams, small gold finials and pale post-and-rail
// balustrades. The two central red columns frame the tunnel instead of dividing it.
export function drumGallery(w:TownBuilder,z:number,half:number,posts:number,front:boolean){
  const b=w.base,d=w.detail,stone=0xe1ded2,teal=0x22605e
  const step=2*half/posts
  for(let j=0;j<=posts;j++){
    const x=j*step-half
    b.box(x,5.312,z,.192,.889,.203,stone)
    d.cyl(x,5.809,z,.129,.144,0xb29a73,8,.82)
    d.rock(x,5.938,z,.091,.109,.089,0xb49662,0,true)
    if(j<posts){
      b.box(x+step/2,5.083,z,step,.327,.14,0xd7d0c4)
      b.box(x+step/2,5.496,z,step,.124,.167,stone)
      d.box(x+step/2,5.092,z+.069,step-.274,.159,.028,0xbcb4a8)
    }
  }
  const y=8.091
  b.box(0,y,z-.21,2*half+.24,.539,.441,teal)
  for(const dy of [-.253,.253])b.box(0,y+dy,z-.21,2*half+.35,.044,.491,0xe4ce96)
  const n=posts*2
  for(let j=-n;j<=n;j++){
    const x=half*j/n
    d.box(x,y,z+.026,.223,.223,.029,0xb3cbbc,0,0,.785)
    d.box(x,y,z+.047,.134,.134,.022,0x315052,0,0,.785)
    if(j%2===0){
      d.box(x,y,z+.062,.078,.078,.014,0xc2ac74)
      d.box(x,y+.419,z-.131,.162,.223,.633,teal)
      for(const s of [-1,1])d.rod([x,y+.309,z+.078],[x+s*.246,y+.58,z+.165],.068,0x3a816e,5)
      d.box(x,y+.567,z+.148,.579,.104,.226,0x559679)
      d.box(x,y+.711,z+.111,.372,.187,.71,0x743331)
    }
  }
  if(front){
    b.box(0,5.302,z+.118,1.619,.81,.137,0x857151)
    w.sign('鼓楼',0,5.307,z+.195,1.49,.691,0,false)
  }
}

export function dragonCrest(w:TownBuilder,y:number){
  const b=w.base,d=w.detail
  b.box(0,y,0,8.34,.268,.281,green)
  b.cyl(0,y+.354,0,.112,.523,brass,8)
  b.oval(0,y+.759,0,.208,.219,.209,0xb42f2b)
  for(const side of [-1,1]){
    for(let j=0;j<3;j++){
      const x=side*(3.76+j*.237)
      b.rod([x,y+.063,0],[x+side*.074,y+.99-.21*j,0],.16,green,6,.58)
      d.rock(x+.091*side,y+1.04-.21*j,0,.147,.194,.116,0x478261)
    }
    const at=(j:number):XYZ=>[side*(.818+j*.101),y+.401+.127*Math.cos(j*.611)+.178*Math.max(0,1-j/6),.074*Math.sin(j*.43)]
    for(let i=0;i<19;i++){
      const [x,h,z]=at(i)
      const col=i%3===0?0x8a643a:brass
      b.rod([x,h,z],at(i+1),.123-i*.0029,col,6,.94)
      d.rock(x,h+.097,z,.055,.107,.059,0xc88137,0,true)
      if(i%5===2)d.rod([x,h,z],[x-side*.227,y+.091,0],.046,0x977440,5,.54)
    }
    b.rock(.812*side,y+.713,0,.246,.151,.166,0xbe8740)
    d.rock(.596*side,y+.683,0,.152,.067,.104,brass)
    for(const sign of [-1,1]){
      d.rod([.872*side,y+.779,0],[1.064*side,y+1.001,sign*.114],.045,0xdabc62,5,.32)
      d.rock(.713*side,y+.769,.138*sign,.039,.04,.039,0x3b2c22,0,true)
    }
    d.rod(at(19),[2.719*side,y+.737,0],.077,0xb9823e,6,.263)
    for(const e of [-1,1])for(let i=0;i<5;i++){
      const x=10.155-.289*i,z=7.34-.331*i,h=9.776+.027*i
      d.rock(x*side,h,z*e,.101,.198,.124,0x437659,i,true)
      d.rock((x+.075)*side,h+.143,z*e,.081,.098,.079,brass,0,true)
    }
  }
}

function islandSign(w:TownBuilder,x:number,z:number,ring:boolean){
  const b=w.base,d=w.detail,y=2.382,white=0xf8f6e8
  const post=0x88908d
  b.cyl(x,y/2,z,.044,y,post,8)
  b.cyl(x,y,z+.062,.471,.041,post,28,1,Math.PI/2)
  b.cyl(x,y,z+.086,.456,.021,ring?white:0xc93234,28,1,Math.PI/2)
  b.cyl(x,y,z+.103,ring?.428:.376,.018,0x225cae,28,1,Math.PI/2)
  if(!ring){
    for(const s of [-1,1])b.box(x,y,z+.122,.071,.778,.017,0xc93234,0,0,s*Math.PI/4)
    w.sign('全路段禁停',x,1.709,z+.107,1.023,.309)
    return
  }
  const p=(a:number,r:number):XYZ=>[x+r*Math.cos(a),y+r*Math.sin(a),z+.117]
  for(let j=0;j<3;j++){
    const a=j*2*Math.PI/3+.08
    for(let i=0;i<6;i++){
      const t=a+i*.213,u=t+.213
      d.face(p(t,.251),p(t,.305),p(u,.305),white,p(u,.251))
    }
    const t=a+1.278
    d.face(p(t,.174),p(t,.383),p(t+.491,.28),white)
  }
}

function gardenScreen(w:TownBuilder,side:number){
  const b=w.base,d=w.detail
  w.local(10.8*side,0,0,side*Math.PI/2,()=>{
    b.box(0,.906,0,10.652,1.72,.389,red)
    b.box(0,2.459,0,10.652,.189,.401,red)
    for(let i=0;i<5;i++){
      b.box(-5.18+i*2.59,2.015,0,.269,.91,.419,red)
      if(i!==4)for(let j=0;j<12;j++)d.cyl(-4.952+i*2.59+.193*j,2.048,0,.045,.716,0xc07a33,6)
    }
    b.rod([-5.4,2.833,0],[5.4,2.833,0],.085,green,8)
    for(const e of [-1,1]){
      b.box(0,2.645,e*.232,10.839,.096,.548,0x2e5641,0,e*.523)
      for(let i=-25;i<=25;i++)d.rod([i*.213,2.815,0],[i*.213,2.531,e*.479],.061,0x427a54,6)
    }
  })
}

export function drumGarden(w:TownBuilder){
  const b=w.base,d=w.detail,rnd=randomGenerator(347),r=radius-.85
  const n=22,arc=Math.acos((passage+.067)/r),step=2*arc/n
  for(const side of [-1,1]){
    const flat=(i:number,y:number):XYZ=>{
      const a=step*i-arc
      return [side*(radius-.094)*Math.cos(a),y,(radius-.094)*Math.sin(a)]
    }
    for(let i=0;i<n;i++){
      const t=step*(i+.5)-arc
      const left=side===1?i:i+1,right=side===1?i+1:i
      b.face([side*passage,.123,0],flat(right,.123),flat(left,.123),0x4b662e)
      b.rod(flat(i,.093),flat(i+1,.093),.089,0xb4b1a4,6)
      hedge(w,side*r*Math.cos(t),r*Math.sin(t),side*(Math.PI*.5-t),r*step+.065,1.024,rnd(.637,.897),i+(side+1)*22)
    }
    for(const s of [-1,1]){
      hedge(w,side*2.256,s*9.316,Math.PI/2,6.936,.58,.633,11)
      for(let i=0;i<5;i++){
        const x=(3.37+rnd(0,.7)+1.141*i)*side
        w.prop('hazel-shrub',x,s*rnd(8.18,Math.min(10.22,Math.sqrt(138-x*x))),rnd(0,6),rnd(.231,.318),91,.122,0xc2df9b)
      }
    }
    gardenScreen(w,side)
    featherPalm(w,side*6.92,7.53,4.386,2.208,229+side)
    featherPalm(w,side*6.56,-7.644,4.174,2.081,309+side)
    w.prop('hazel-shrub',side*3.546,9.396,side,.418,95,.12,0xc7efb7)
    w.prop('plane-tree',side*10.977,-4.86,side,.425,179,.11)
    w.prop('hazel-shrub',side*9.812,6.67,side,.572,98,.113,0xadb385)
    for(const z of [-5.6,5.6])w.layer('contact').plane(5*side,.133,z,10.5,4.85,0xbcbcbc,0,-Math.PI/2)
  }
  w.prop('plane-tree',-11.316,3.916,1.027,.597,165,.1)
  for(let j=0;j<3;j++)featherPalm(w,10.193+.5*j,6.129-j*.511,6.591-j*.875,1.949,815+j)
  islandSign(w,2.048,12.975,true)
  w.local(9.451,0,8.646,.59,()=>islandSign(w,0,0,false))
  b.cyl(8.939,1.57,8.26,.048,3.097,brass,8)
  for(const s of [-1,1]){
    d.rod([8.939,3.081,8.26],[8.939+s*.39,2.993,8.26],.037,brass)
    d.cyl(8.939+s*.39,2.919,8.26,.066,.149,brass)
    w.layer('trim').oval(8.939+s*.39,2.714,8.26,.156,.194,.156,0xf3dfaa)
  }
  w.lamp(8.939,2.715,8.26,6,.71,1.09)
}
