import * as T from 'three'
import { randomGenerator, TAU } from '../game/math.ts'
import { canvasTexture, shade, type XYZ } from './geometry.ts'
import type { TownBuilder } from './builder.ts'
import { conditions, seconds } from './air.ts'

// Local plant silhouettes, drawn once. Top half: a feather palm frond.
// Bottom half: branches at the clipped edge of a roadside hedge.
export function gardenLeaves(){
  const map=canvasTexture(512,512,c=>{
    const rnd=randomGenerator(7119)
    for(const side of [-1,1]){
      for(let i=0;i<39;i++){
        const u=i/39,x=28+460*u,y=127+side*1.8
        const len=Math.pow(Math.sin(Math.PI*u),.56)
        const tipX=x+(508-x)*(.14+.13*u)*rnd(.84,1.09)
        const tipY=y+side*(7+len*rnd(84,112))
        c.fillStyle=['#afbf87','#bfd094','#9baa78','#d4db9f','#b9c28c'][Math.floor(rnd(0,5))]
        c.beginPath();c.moveTo(x-3.05,y)
        c.quadraticCurveTo(x+7+12*len,y+(tipY-y)*.66,tipX,tipY)
        c.quadraticCurveTo(x+15+12*len,y+(tipY-y)*.68,x+3.19,y)
        c.fill()
      }
    }
    c.fillStyle='#aa9e62';c.beginPath();c.moveTo(0,122);c.lineTo(512,127);c.lineTo(0,132);c.fill()
    c.lineWidth=3
    for(let i=0;i<55;i++){
      const x=rnd(36,476),y=rnd(279,444),root=x+rnd(-33,33)
      c.strokeStyle='#766b38';c.beginPath();c.moveTo(root,508);c.lineTo(x,y);c.stroke()
      for(let j=0;j<15;j++){
        const k=j/15,s=j%2?1:-1
        c.fillStyle=['#91af54','#d1db89','#95a665','#a2b65f','#bec570'][Math.floor(rnd(0,5))]
        c.beginPath()
        c.ellipse(x+(root-x)*k+s*10,y+(496-y)*k,rnd(9,18),rnd(4,9),-s*rnd(.18,1.45),0,TAU)
        c.fill()
      }
    }
  })
  const m=new T.MeshLambertMaterial({map,vertexColors:true,alphaTest:.36,side:T.DoubleSide})
  m.onBeforeCompile=shader=>{
    shader.uniforms.weather=conditions
    shader.uniforms.gameTime=seconds
    shader.vertexShader='uniform vec4 weather;uniform float gameTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float flex = uv.y>.5 ? uv.x*uv.x : .13*uv.y;
      float wind = sin(.9*position.x+position.z*.43+gameTime*1.6);
      transformed.xz += vec2(.081,-.046)*flex*wind*weather.w;
    `)
  }
  return m
}

// Drooping outer fronds and upright new growth share one mesh. Each frond
// bends along its spine and folds down on both sides instead of facing the camera.
export function featherPalm(w:TownBuilder,x:number,z:number,height:number,span:number,seed:number){
  const rnd=randomGenerator(seed),b=w.base,d=w.detail
  const crown=height*.69,r=Math.min(span*.1,.219)
  b.cyl(x,crown/2,z,r*1.16,crown,0x725844,10,.77)
  for(let i=0;i<crown/.142;i++){
    d.cyl(x,.12+i*.142,z,r*(1.13-.27*i*.142/crown),.055,0x967962,9,.88)
  }
  b.rock(x,crown-.134,z,r*1.62,r*2.19,r*1.62,0x674936)
  const leaf=w.layer('leaves')
  for(let i=0;i<29;i++){
    const k=(i+.5)/29,a=i*2.4+rnd(-.19,.19),dx=Math.cos(a),dz=Math.sin(a)
    const extent=span*(.94-.69*k*k*k)*rnd(.83,1.09)
    const lift=height*(.295+.42*k)*rnd(.91,1.08)
    const drop=height*(.709-.235*k)
    const start=crown+rnd(-.13,.06),width=span*rnd(.139,.185),twist=rnd(-.48,.48)
    const color=shade(i<5?0x74816a:i<20?0x53796a:0x709976,rnd(.77,1.13))
    const point=(t:number,side:number):XYZ=>{
      const h=start+t*(lift-t*drop),s=side*width
      return [x+t*extent*dx-s*dz,h+s*twist-Math.abs(s)*.38,z+t*extent*dz+s*dx]
    }
    for(let j=0;j<6;j++)for(const side of [-1,1]){
      const t=j/6,u=(j+1)/6
      leaf.patch(point(t,0),point(u,0),point(u,side),point(t,side),color,t,.751,1/6,side*.236)
    }
  }
}

// A dark, shaded core keeps the hedge legible beyond the leaf detail range.
// Openings are real gaps, including at the ends of the drum tower passage.
export function hedge(w:TownBuilder,x:number,z:number,yaw:number,length:number,width:number,height:number,seed:number){
  const rnd=randomGenerator(seed),n=Math.ceil(length/.82)
  w.local(x,0,z,yaw,()=>{
    const leaves=w.layer('leaves')
    const h=height*.728,v=width*.352
    w.base.box(0,h*.48,0,length,h,.695*width,0x456236)
    for(const s of [-1,1])leaves.plane(s*(length*.5+.01),height*.48,0,width*1.13,height,0x799557,s*Math.PI/2,0,[0,0,1,.484])
    for(let j=0;j<n;j++){
      const a=length*(j/n-.5),b=a+length/n,p=(a+b)*.5,top=height*rnd(.93,1.09)
      const col=shade(0x8da961,rnd(.82,1.23))
      for(const side of [-1,1]){
        const end=side*width*rnd(.47,.59)
        leaves.patch([a-.13,.03,side*v],[b+.13,.03,side*v],[b+.24,top,end],[a-.22,top,end],0x41552e,0,0,1,.484,col)
      }
      leaves.patch([a-.1,h,-v],[b+.15,h,-v],[b+.22,top,v*1.21],[a-.1,top,v*1.21],col,0,0,1,.484)
      leaves.plane(p,h,0,1.03*width,height*.67,col,rnd(0,Math.PI),-.45,[0,0,1,.484])
    }
  })
}
