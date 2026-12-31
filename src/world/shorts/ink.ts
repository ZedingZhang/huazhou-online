import { clamp, TAU } from '../../game/math.ts'

type Fill=string|CanvasGradient
export const phase=(t:number,start:number,end:number)=>clamp((t-start)/(end-start))
export function ease(t:number,start=0,end=1){
  const k=phase(t,start,end)
  return k*k*(3-2*k)
}

// Draw in local coordinates, keeping every cel independent of frame rate.
// The same linework also appears on the backlit prints by the box office.
export class Ink{
  readonly c:CanvasRenderingContext2D
  constructor(c:CanvasRenderingContext2D){this.c=c}
  at(x:number,y:number,scale:number,angle:number,f:()=>void){
    const c=this.c
    c.save()
    c.translate(x,y);c.rotate(angle);c.scale(scale,scale)
    f()
    c.restore()
  }
  fade(alpha:number,f:()=>void){
    const a=this.c.globalAlpha
    this.c.globalAlpha=a*clamp(alpha)
    f()
    this.c.globalAlpha=a
  }
  gradient(y:number,end:number,...colors:string[]){
    const g=this.c.createLinearGradient(0,y,0,end)
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color))
    return g
  }
  rect(x:number,y:number,w:number,h:number,color:Fill,r=0){
    const c=this.c
    c.fillStyle=color
    if(!r)c.fillRect(x,y,w,h)
    else{c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
  }
  oval(x:number,y:number,w:number,h:number,color:Fill,angle=0){
    const c=this.c
    c.beginPath();c.ellipse(x,y,w,h,angle,0,TAU);c.fillStyle=color;c.fill()
  }
  dot(x:number,y:number,r:number,color:Fill){this.oval(x,y,r,r,color)}
  glow(x:number,y:number,r:number,color:string){
    const g=this.c.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00')
    this.dot(x,y,r,g)
  }
  path(xy:number[]){
    const c=this.c
    c.beginPath()
    for(let i=0;i<xy.length;i+=2)c.lineTo(xy[i],xy[i+1])
  }
  shape(color:Fill,...xy:number[]){
    this.path(xy);this.c.fillStyle=color;this.c.fill()
  }
  line(color:string,w:number,...xy:number[]){
    const c=this.c
    this.path(xy);c.lineWidth=w;c.strokeStyle=color;c.stroke()
  }
  text(str:string,x:number,y:number,size:number,color:string,width=1000,font='"Microsoft YaHei",sans-serif',weight=700){
    const c=this.c
    c.textAlign='center';c.textBaseline='middle';c.font=weight+' '+size+'px '+font
    c.fillStyle=color;c.fillText(str,x,y,width)
  }
}
