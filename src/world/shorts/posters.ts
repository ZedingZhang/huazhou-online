import { movies } from '../../game/cinema.ts'
import { randomGenerator } from '../../game/math.ts'
import { Ink } from './ink.ts'
import { bird, blossom, express, paperBoat, star } from './subjects.ts'

const covers:string[]=[]
export function cover(id:number){
  if(!covers[id]){
    const canvas=document.createElement('canvas')
    canvas.width=384;canvas.height=512
    poster(new Ink(canvas.getContext('2d')!),id)
    covers[id]=canvas.toDataURL('image/jpeg',.94)
  }
  return covers[id]
}

// 3:4 portrait art, shared by the ticket office and the lobby displays.
export function poster(b:Ink,id:number){
  const rng=randomGenerator(61),m=movies[id]
  const {c}=b
  c.save();c.beginPath();c.rect(0,0,384,512);c.clip()
  if(!id){
    b.rect(0,0,384,512,b.gradient(0,506,'#324455','#ee865c','#ffdc8d','#2f7778','#10394d'))
    b.glow(211,190,183,'#ffdc92')
    b.dot(211,190,99,'#fff0b7')
    for(let j=0;j<3;j++)for(let x=-60;x<449;x+=34){
      const h=137+j*35+55*Math.sin(x*.021-2)+rng(0,85)
      b.oval(x,h+120,65,130,['#a96f60','#674f51','#284b59'][j])
    }
    b.rect(0,287,384,240,b.gradient(288,502,'#67b2aa','#155877','#0d2536'))
    for(let i=0;i<125;i++)b.rect(rng(-25,384),rng(291,497),rng(4,58),rng(.7,3),'#ffdaa45f')
    for(let i=0;i<5;i++){
      const x=57+i*13,y=141-i*12
      b.line('#182f3c',2,x-11,y-4,x,y+3,x+11,y-8)
    }
    b.at(205,343,1,.035,()=>paperBoat(b,.76))
  }else if(id===1){
    b.rect(0,0,384,512,b.gradient(0,512,'#143f45','#6eae7b','#fff0ac','#ffbb53','#184941'))
    b.dot(162,216,122,'#fff1b9')
    for(let i=0;i<33;i++){
      const x=(i%2?386:0)+rng(-48,40),y=rng(-32,550)
      b.oval(x,y,67,27,i%3?'#155448':'#097365',rng(-1,1))
    }
    for(const [x,y] of [[36,121],[349,64],[95,412],[358,358],[0,325]]){
      b.dot(x,y,51,b.gradient(y-49,y+44,'#ffc248','#f3671a'))
      b.oval(x+19,y-49,34,11,'#298760',-.3)
      b.at(x+43,y+23,1.18,.52,()=>blossom(b))
    }
    b.at(189,224,1.06,-.2,()=>bird(b,.1))
    for(let i=0;i<24;i++)b.oval(rng(10,377),rng(40,460),rng(2,14),4,'#fffdd8b3',rng(-2,3))
  }else{
    b.rect(0,0,384,512,b.gradient(0,512,'#151642','#7542a5','#f67c90','#3b3085','#10102f'))
    for(let i=0;i<153;i++)b.dot(rng(0,384),rng(0,483),rng(.35,2.1),'#fffcdb')
    b.dot(80,208,98,b.gradient(110,310,'#69f6ef','#236bba','#2b2575'))
    c.beginPath();c.ellipse(80,208,160,30,-.49,0,Math.PI*2);c.lineWidth=8;c.strokeStyle='#ffdeb4c9';c.stroke()
    b.at(268,265,.86,-.35,()=>express(b,1))
    b.at(257,143,.82,.3,()=>star(b,1))
  }
  b.rect(0,347,384,165,b.gradient(347,503,'#17172b00','#101726ec'))
  b.text('橘  城  短  片    /    0'+(id+1),192,34,16,'#fff7dc')
  b.text(m.title,192,410,54,'#fff7dc',318,'STSong, SimSun, serif',900)
  b.text('—    '+m.code.split('').join('  ')+'    —',192,467,18,'#ffdb9d',324)
  c.restore()
}
