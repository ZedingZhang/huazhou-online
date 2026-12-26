import { type TownBuilder } from './builder.ts'
import { type Paint, type XYZ, shade } from './geometry.ts'

// Injection-moulded stool. The gaps between the splayed legs and the upper
// handholds are open, so they read correctly under shop lights and in silhouette.
export function lowStool(w:TownBuilder,x:number,z:number,yaw:number,col:Paint,ground=.032){
  w.local(x,ground,z,yaw,()=>{
    const b=w.base,d=w.detail
    b.box(0,.383,0,.316,.054,.316,col)
    d.box(0,.408,0,.277,.009,.276,shade(col,1.147))
    for(const j of [-1,1])for(const k of [-1,1]){
      b.box(.137*j,.204,.137*k,.057,.381,.056,col,0,-.155*k,.154*j)
      d.box(.164*j,.024,.164*k,.058,.031,.06,shade(col,.79))
    }
    for(let j=0;j<4;j++)w.local(0,0,0,j*Math.PI*.5,()=>{
      b.box(0,.206,.133,.247,.073,.034,col,0,-.144)
      for(const side of [-1,1])d.box(.091*side,.296,.126,.059,.147,.029,col,0,-.125)
      d.box(0,.34,.138,.27,.021,.026,shade(col,.873))
    })
  })
}

export function chairStack(w:TownBuilder,x:number,z:number,a:number,count:number,col:Paint){
  const b=w.base,d=w.detail
  w.local(x,.036,z,a,()=>{
    for(let j=0;j<count;j++){
      const h=j*.058,c=shade(col,.796+.055*j),back=-.186-j*.023
      b.box(0,.419+h,-.02*j,.481,.06,.442,c)
      for(const s of [-1,1]){
        for(const k of [-1,1]){
          b.box(s*.214,h+.218,k*.19-j*.02,.056,.401,.057,c,0,-k*.105,s*.142)
        }
        b.box(s*.218,.658+h,back-.024,.049,.466,.058,c,0,-.122)
        d.box(s*.235,.541+h,back+.23,.038,.199,.042,c)
        d.box(s*.226,.636+h,back+.08,.068,.035,.373,c,0,.052)
      }
      b.box(0,.847+h,back-.054,.474,.11,.062,c)
      for(let k=-2;k<=2;k++)d.box(k*.078,.647+h,back-.031,.049,.327,.026,c,0,-.121)
    }
    w.layer('contact').plane(0,.007,0,1.18,1.134,0xa6a6a6,0,-Math.PI/2)
  })
}

// Each slab and grille follows the same shallow bowed profile, which is
// also visible from the sides when walking along Zhongshan Rd.
export function balcony(w:TownBuilder,x:number,y:number,wall:Paint){
  const b=w.base,d=w.detail,aluminium=0xa7aaa4
  w.local(x,y,0,0,()=>{
    const at=(i:number,h:number,off=0):XYZ=>{
      const t=i/24-1
      return [t*1.562,h,.426+.888*Math.sqrt(Math.max(0,1-t**4))+off]
    }
    for(let i=0;i<48;i+=4){
      const j=i+4
      const band=(base:number,h:number,col:Paint,off:number)=>{
        b.face(at(i,base,off),at(j,base,off),at(j,h,off),col,at(i,h,off))
      }
      band(0,.581,wall,.028)
      band(2.907,3.23,wall,.028)
      band(.546,.629,0xc7c7be,.047)
      band(2.827,2.907,0xb4b3a9,.036)
      const c=at(i,.015),p=at(j,.015)
      b.face([c[0],.015,.393],[p[0],.015,.393],p,shade(wall,.768),c)
      b.face([c[0],.609,.393],at(i,.609),at(j,.609),0x827f76,[p[0],.609,.393])
      for(const h of [.738,1.529,2.458,2.818]){
        d.rod(at(i,h),at(j,h),.016,aluminium,4)
      }
    }
    for(let i=0;i<=48;i+=2){
      const [u,,z]=at(i,0)
      d.box(u,1.715,z,.021,2.302,.024,aluminium)
      if(i%8===0)d.box(u,1.711,z,.034,2.319,.038,0x7e8686)
    }
    for(let i=0;i<3;i++){
      d.cyl(-.817+.38*i,.712,.826,.107,.247,i===1?0x9b5a36:0xdbcebd,8,1.286)
      for(let j=0;j<7;j++)d.rock(-.817+.38*i+.065*Math.sin(j),.948+.057*Math.cos(j*2.73),.81+.065*Math.cos(j),.071,.162,.084,j%2?0x637740:0x435e32,j,true)
    }
  })
}

export function doorPaper(w:TownBuilder){
  for(const s of [-1,1]){
    const x=s*3.102
    w.verticalSign(s>0?'生意兴隆通四海':'财源广进达三江',x,1.502,.455,.162,1.749)
    const q=w.detail
    q.box(x,2.554,.436,.139,.139,.011,0xad2420,0,0,.785)
    q.box(x,2.555,.448,.073,.073,.01,0xe8ae53,0,0,.785)
  }
}
