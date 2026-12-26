import { allPlates, plateSizes, sheetHeight, sheetWidth, type Plate } from './plateLayout.ts'

// Original centre lines on a 45 by 90 grid. The condensed strokes keep
// their width on every platform, including phones without a CJK font.
const dies:Record<string,string>={
  '0':'M5 23Q5 5 22.5 5T40 23V67Q40 85 22.5 85T5 67Z',
  '1':'M6 22L23 5H26V85M9 85H43',
  '2':'M5 27V22Q5 5 22 5Q40 5 40 22V27Q40 34 34 42L9 74Q5 79 5 85H41',
  '3':'M5 22Q5 5 22 5Q39 5 39 21V27Q39 44 24 44H15M24 44Q40 44 40 61V68Q40 85 22 85Q5 85 5 68',
  '4':'M31 90V5H29L5 57V62H45',
  '5':'M41 5H8L6 42Q13 35 23 35Q40 35 40 51V68Q40 85 22 85Q5 85 5 68',
  '6':'M39 20Q38 5 23 5Q5 5 5 25V67Q5 85 22 85Q40 85 40 67V56Q40 40 24 40Q12 40 5 50',
  '7':'M3 5H40V10L14 90',
  '8':'M22.5 44Q6 44 6 28V21Q6 5 22.5 5T39 21V28Q39 44 22.5 44ZM22.5 44Q5 44 5 61V68Q5 85 22.5 85T40 68V61Q40 44 22.5 44Z',
  '9':'M6 70Q7 85 22 85Q40 85 40 65V23Q40 5 23 5Q5 5 5 23V34Q5 50 21 50Q33 50 40 40',
  A:'M4.5 90L20 5H25L40.5 90M10 63H35',
  B:'M5 85V5H23Q39 5 39 21V28Q39 44 23 44H5M23 44Q40 44 40 61V68Q40 85 23 85H5',
  D:'M5 85V5H21Q40 5 40 25V65Q40 85 21 85Z',
  F:'M6 90V5H44M6 43H37',
  H:'M5 0V90M40 0V90M5 44H40',
  K:'M5 0V90M41 2L5 52M19 33L41 88',
  L:'M6 0V85H44',
  P:'M5 90V5H23Q40 5 40 22V32Q40 49 23 49H5',
  T:'M0 5H45M22.5 5V90',
  X:'M5 1L40 89M40 1L5 89',
  粤:'M22 1L17 10M5 53V11H40V53M12 17L16 25M33 17L29 25M10 31H35M22.5 15V51M21 32L10 48M24 32L35 48M0 59H45M15 59L10 71H38L36 82Q35 87 31 87H22',
}

type Canvas=CanvasRenderingContext2D

function fastener(c:Canvas,x:number,y:number){
  c.save()
  c.translate(x,y)
  c.fillStyle='#0c162493'
  c.beginPath();c.arc(.6,1.6,8.7,0,Math.PI*2);c.fill()
  const metal=c.createLinearGradient(-2,-8,2,8)
  metal.addColorStop(0,'#eeeeeb')
  metal.addColorStop(.39,'#a9b3bb')
  metal.addColorStop(.7,'#515f6b')
  metal.addColorStop(1,'#c5c6bc')
  c.fillStyle=metal
  c.beginPath();c.arc(0,0,7.7,0,Math.PI*2);c.fill()
  c.strokeStyle='#344258';c.lineWidth=1.1
  c.beginPath();c.arc(0,0,5.4,0,Math.PI*2);c.stroke()
  c.fillStyle='#465365';c.fillRect(-1.2,-1.2,2.4,2.4)
  c.restore()
}

function paint(c:Canvas,p:Plate,paths:Record<string,Path2D>){
  const [w,h]=plateSizes[p.style]
  const blue=p.style==='blue',motor=p.style==='motor'
  const ink=blue?'#f8fbf9':'#111413'
  c.save()
  c.translate(p.x,p.y);c.scale(p.w/w,p.h/h)
  const base=c.createLinearGradient(0,0,0,h)
  base.addColorStop(0,blue?'#052371':'#c88a0b')
  base.addColorStop(.19,blue?'#0947c2':'#ffc833')
  base.addColorStop(.62,blue?'#0639af':'#fcb914')
  base.addColorStop(1,blue?'#072680':'#e7980c')
  c.fillStyle=base;c.fillRect(-3,-3,w+6,h+6)
  // The narrow rolled edge and its shadow sit inside the metal backing.
  c.lineJoin='round'
  const edge=new Path2D()
  edge.roundRect(5,5,w-10,h-10,motor?4:6)
  c.strokeStyle='#00052b77';c.lineWidth=5.5;c.stroke(edge)
  c.strokeStyle=ink;c.lineWidth=motor?2.6:3.5;c.stroke(edge)

  function stamp(text:string,x:number,y:number,width:number,height:number,gap=0){
    for(const ch of text){
      const path=paths[ch]
      c.save()
      c.translate(x,y);c.scale(width/45,height/90)
      const weight=ch==='粤'?5.35:10.35
      c.lineWidth=weight+1.6
      c.translate(.7,1.85);c.strokeStyle=blue?'#00123fc4':'#fff2aeab';c.stroke(path)
      c.translate(-.7,-1.85);c.lineWidth=weight;c.strokeStyle=ink;c.stroke(path)
      c.restore()
      x+=width+gap
    }
  }
  function dot(x:number,y:number,r:number){
    c.fillStyle=ink;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()
  }
  if(motor){
    stamp('粤',64,10,33,46)
    dot(110,33,4.5)
    stamp('K',123,10,33,46)
    stamp(p.serial,15,65,30,62,10)
  }else if(p.style==='double'){
    stamp('粤',135,15,55,60)
    dot(220,45,5)
    stamp('K',250,15,55,60)
    stamp(p.serial,27.5,90,65,110,15)
  }else{
    stamp('粤K',15.5,25,45,90,12)
    dot(134.5,70,5.7)
    stamp(p.serial,151.5,25,45,90,12)
  }
  for(const x of motor?[33,187]:[110,330]){
    fastener(c,x,13)
    if(!motor)fastener(c,x,h-13)
  }
  c.restore()
}

export function drawPlates(c:Canvas){
  const paths=Object.fromEntries(Object.entries(dies).map(([ch,d])=>[ch,new Path2D(d)]))
  c.fillStyle='#161c23'
  c.fillRect(0,0,sheetWidth,sheetHeight)
  for(const p of allPlates)paint(c,p,paths)
}
