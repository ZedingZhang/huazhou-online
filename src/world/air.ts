import * as T from 'three'
import { groundHeight } from '../game/town.ts'
import type { Point } from '../game/math.ts'
import { obstaclesNear } from '../game/physics.ts'
import type { Weather } from '../game/weather.ts'

export const conditions={value:new T.Vector4()}
export const seconds={value:0}
export const coverOrigin={value:new T.Vector2(-1e4,-1e4)}
const size=384,span=64
const mask=document.createElement('canvas')
mask.width=mask.height=size
const canvas=mask.getContext('2d')!
export const rainCover={value:new T.CanvasTexture(mask)}
rainCover.value.flipY=false
rainCover.value.generateMipmaps=false
rainCover.value.minFilter=T.LinearFilter

// Local rain map. Red is the height at which a drop stops (8 cm units,
// starting below the floor of the underpass),
// green is sky exposure. The blue channel distinguishes open water.
// A single map is shared by falling drops, splashes and reflective asphalt.
function cover(p:Point){
  const at=coverOrigin.value
  if(Math.abs(p.x-at.x)<6&&Math.abs(p.z-at.y)<6)return
  at.set(Math.round(p.x),Math.round(p.z))
  const scale=size/span,c=canvas
  c.setTransform(scale,0,0,scale,size*.5-at.x*scale,size*.5-at.y*scale)
  c.fillStyle='rgb(72,255,0)'
  c.fillRect(at.x-32,at.y-32,span,span)
  const ground={x:0,z:0}
  for(let j=-32;j<32;j+=2)for(let i=-32;i<32;i+=2){
    ground.x=at.x+i+1;ground.z=at.y+j+1
    const h=groundHeight(ground)
    if(Math.abs(h)>.074){
      c.fillStyle='rgb('+Math.round(72+12*h)+',255,0)'
      c.fillRect(ground.x-1,ground.z-1,2,2)
    }
  }
  const items=Array.from(obstaclesNear(p,40)).filter(o=>o.kind==='water'||o.h>1.35)
  items.sort((a,b)=>(a.kind==='water'?0:a.h)-(b.kind==='water'?0:b.h))
  for(const o of items){
    const line=o.p
    c.beginPath();c.moveTo(line[0],line[1])
    for(let i=2;i<line.length;i+=2)c.lineTo(line[i],line[i+1])
    c.closePath()
    const h=Math.min(255,Math.round(72+12*o.h))
    c.fillStyle=o.kind==='water'?'rgb(40,255,255)':o.kind==='plant'?'rgb(72,203,0)':'rgb('+h+',0,0)'
    c.fill()
  }
  rainCover.value.needsUpdate=true
}

export function air(t:number,p:Point,w:Weather){
  seconds.value=t
  conditions.value.set(w.cloud,w.rain,w.wet,w.wind)
  if(w.rain>0||w.wet>0)cover(p)
}

export const airShader=`
uniform vec4 weather;
uniform float gameTime;
uniform vec2 coverOrigin;
uniform sampler2D rainCover;
vec3 rainSurface(vec2 at){
  vec2 uv=(at-coverOrigin)/64.+.5;
  float margin=max(abs(uv.x-.5),abs(uv.y-.5));
  if(margin>.499)return vec3(72./255.,1.,0.);
  return texture2D(rainCover,uv).rgb;
}
`

export function climateUniforms(){
  return {weather:conditions,gameTime:seconds,rainCover,coverOrigin}
}
