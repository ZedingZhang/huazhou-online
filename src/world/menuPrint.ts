import { courses, drinks, type Dish } from '../game/dining.ts'
import { seatedDining, shops, type Tenant } from '../game/shops.ts'
import { TAU } from '../game/math.ts'
import { Ink } from './shorts/ink.ts'

// The ordering cards and the illuminated panels above each counter share
// one drawing per dish. A serving is 100 units across, centred on zero.
function plate(b:Ink,d:Dish){
  const fill='#'+d.color.toString(16).padStart(6,'0')
  const milk='#fff7dc',red='#e4371f',green='#418338',char='#603222'
  const circle=(n:number,r:number,f:(i:number)=>void)=>{
    for(let i=0;i<n;i++){
      const a=i*TAU/n+.557
      b.at(r*Math.cos(a),r*Math.sin(a),1,a,()=>f(i))
    }
  }
  const sprig=()=>{for(let i=-1;i<=1;i++)b.oval(3,i*3,8,3,i?green:'#9fc654',i*.56)}
  b.dot(0,0,49,'#e3ba75')
  b.dot(0,0,47,milk)
  b.dot(0,0,40,'#f2dfc1')
  switch(d.plate){
    case 'fish':
      b.oval(0,0,36,31,'#863a21')
      b.shape(fill,15,0,35,-13,35,12)
      b.oval(-4,0,28,14,fill)
      for(let j=-1;j<=1;j++)b.line(char,2.6,j*8+4,-10,j*8-3,9)
      b.dot(-23,-2,3.8,milk);b.dot(-23,-2,2,char)
      b.at(0,-22,1,.2,sprig);b.at(3,22,1,3,sprig)
      break
    case 'tea':
      b.oval(0,32,20,4,'#d4ad87')
      b.line(green,5,4,-4,11,-35,24,-40)
      b.shape(fill,-21,-22,21,-22,17,32,-17,32)
      b.rect(-24,-24,48,6,milk,2)
      b.dot(-4,5,13,'#ffcc71')
      b.at(-4,5,1,0,()=>circle(6,0,()=>b.line(milk,1.5,0,0,11,0)))
      b.at(-19,-15,1,-2,sprig)
      break
    case 'grill':
      for(let i=-1;i<=1;i++)b.at(i*18,0,1,.24,()=>{
        b.rect(-8,-23,17,46,fill,6)
        for(let j=-1;j<=1;j++)b.line(char,3,-7,j*11+3,7,j*11-3)
      })
      b.at(3,26,1,3,sprig)
      break
    case 'platter':
      circle(4,23,i=>{
        b.at(-2,12,.74,.6,sprig)
        if(i%2&&d.recipe!=='trotter'){
          b.line(char,6,4,0,17,0);b.dot(16,0,4,milk);b.oval(0,0,14,10,fill)
        }else for(let j=-1;j<=1;j++){
          b.rect(-11,j*8-4,25,8,char,2);b.rect(-11,j*8-4,23,6,fill,2)
        }
        b.dot(0,1,2,green)
      })
      b.dot(0,0,9,char);b.dot(1,1,6,'#ffc24a')
      break
    case 'ice':case 'dim':case 'bun':
      circle(3,18,i=>{
        const color=d.plate==='ice'&&i===1?milk:fill
        b.dot(1,2,17,char);b.dot(0,0,17,color)
        b.oval(-4,-5,8,4,'#ffffff99',-.6);b.dot(2,4,4,d.plate==='dim'?red:char)
      })
      break
    case 'pizza':
      b.dot(0,0,38,'#cf6826');b.dot(0,0,33,'#ffc455')
      circle(6,21,()=>{b.dot(0,0,7,fill);b.line(milk,2,-21,0,11,15)})
      sprig()
      break
    default:
      b.dot(0,0,41,char);b.dot(0,0,37,d.recipe==='chilled'?milk:fill)
      if(d.recipe==='quarters'||d.recipe==='duo'){
        const stock=d.recipe==='duo'?['#b12515','#f77439','#f77439','#b12515']:['#ae2412','#f76834','#f4c97b','#fff3cf']
        stock.forEach((tone,i)=>{
          b.c.beginPath()
          b.c.moveTo(0,0)
          b.c.arc(0,0,37,i*TAU/4,(i+1)*TAU/4)
          b.c.fillStyle=tone;b.c.fill()
        })
        b.line(milk,3,0,-38,0,38)
        if(d.recipe==='quarters')b.line(milk,3,-38,0,38,0)
        b.at(-14,-16,1,0,sprig)
        b.at(14,14,1,0,sprig)
        for(let j=-1;j<=1;j++){
          b.dot(15+j*7,-15,5,milk);b.dot(15+j*7,-15,3,red)
          b.oval(-14,15+j*7,8,3,'#92301d',.27)
        }
        break
      }
      if(d.plate==='noodles')for(let i=-2;i<=2;i++)b.line('#fff3a9',3,-24,i*8+3,-8,i*8-3,8,i*8+3,23,i*8-2)
      circle(4,22,i=>{
        if(d.recipe==='chilled'||d.recipe==='beans'){
          for(let j=-1;j<=1;j++)b.dot(0,j*9,5,d.recipe==='beans'?char:j?red:'#ffc73d')
        }else if(d.recipe==='seafood'){
          if(i%2)for(let j=-3;j<=3;j++)b.dot(Math.cos(j*.64)*9,Math.sin(j*.64)*9,6,j%2?milk:'#ff9642')
          else{b.oval(1,0,10,17,'#194041');b.oval(1,0,6,10,'#fca32a')}
        }else if(d.recipe==='mushrooms'){
          b.dot(0,0,13,char)
          for(let j=0;j<3;j++)b.oval(0,0,2,10,milk,j*1.047)
        }else if(i%2)b.rect(-11,-10,22,20,char,5)
        else for(let j=-1;j<=1;j++)b.dot(0,j*11,7,milk)
      })
      b.at(-1,-1,1,.81,sprig)
  }
}

const icons=new Map<Dish,string>()
export function dishIcon(d:Dish){
  if(!icons.has(d)){
    const canvas=document.createElement('canvas')
    canvas.width=canvas.height=128
    const b=new Ink(canvas.getContext('2d')!)
    b.at(64,64,1.27,0,()=>plate(b,d))
    icons.set(d,canvas.toDataURL())
  }
  return icons.get(d)!
}

// Share the cinema print texture. Each row holds six 256 × 112 panels.
const sides=drinks.slice(1).map(d=>({...d,plate:'tea' as const,detail:'随餐饮品',recipe:undefined}))
const items=shops.filter(seatedDining).flatMap(r=>courses(r.id)).concat(sides)
export const menuBase=1216
export const printHeight=menuBase+112*Math.ceil(items.length/6)
export function paintMenu(b:Ink){
  for(const [i,d] of items.entries())b.at((i%6)*256,menuBase+Math.floor(i/6)*112,1,0,()=>{
    const colors=['#7d2215','#56402e','#144443','#63304a']
    b.rect(0,0,256,112,b.gradient(0,112,colors[i%4],'#201a18'))
    b.rect(5,5,246,2,'#e2a76a');b.rect(5,105,246,2,'#e2a76a')
    b.at(55,56,.93,0,()=>plate(b,d))
    b.text(d.name,174,38,23,'#fff9df',139)
    b.text(d.price+' 金币',174,78,19,'#ffc577',128)
  })
}
export function menuUV(id:Tenant,index:number,icon=false):[number,number,number,number]{
  const options=courses(id)
  const d=options[index]??sides[(index-options.length)%2]
  const i=items.indexOf(d)
  return [(i%6*256+7)/1536,1-(menuBase+Math.floor(i/6)*112+104)/printHeight,(icon?96:242)/1536,96/printHeight]
}
