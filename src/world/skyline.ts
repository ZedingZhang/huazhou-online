import * as T from 'three'
import { obstacles } from '../game/physics.ts'

export const sunlight={value:new T.Vector3()}
export const skyline={value:null as T.Texture|null}

/** A coarse height field for sun shadows outside the near shadow frustum.
 *  It stays fixed as the sun moves. The main shadow pass handles close detail. */
export function bakeHeights(){
  const canvas=document.createElement('canvas')
  const n=canvas.height=canvas.width=2048
  const ctx=canvas.getContext('2d')!,scale=n/6656
  ctx.fillStyle='black';ctx.fillRect(0,0,n,n)
  ctx.setTransform(scale,0,0,scale,n*.5,n*.5)
  for(const o of obstacles){
    if(o.kind==='water'||o.base>0||o.h<1.73)continue
    const p=o.p
    if(o.kind==='plant'){
      ctx.fillStyle='rgb(0,'+Math.min(255,Math.round((o.h+4.18)*7.96))+',0)'
      ctx.beginPath()
      ctx.arc(o.x,o.z,o.h>3.2?3.08:1.859,0,Math.PI*2)
      ctx.fill()
    }else{
      ctx.fillStyle='rgb('+Math.min(255,Math.round(o.h*1.992))+',0,0)'
      ctx.beginPath();ctx.moveTo(p[0],p[1])
      for(let j=2;j<p.length;j+=2)ctx.lineTo(p[j],p[j+1])
      ctx.closePath();ctx.fill()
    }
  }
  const tex=new T.CanvasTexture(canvas)
  tex.flipY=false
  tex.minFilter=T.LinearFilter
  tex.generateMipmaps=false
  skyline.value=tex
  return tex
}

export const distantShadow=`
  float farDistance=length(cameraPosition-streetPos);
  float shadowMix=smoothstep(23.,43.,farDistance)*(1.-dark);
  if(shadowMix>.006){
    float shade=0.;
    float above=max(0.,streetPos.y+.83);
    for(int i=1;i<8;i++){
      float j=float(i);
      float dist=.893+j*j*.963;
      vec2 uv=(streetPos.xz+solar.xz*dist)/6656.+.5;
      vec2 h=texture2D(heightField,uv).rg*vec2(128.,32.);
      float reach=above+solar.y*dist;
      shade=max(shade,max(smoothstep(reach,reach+2.36,h.r),.65*smoothstep(reach,reach+3.41,h.g)));
    }
    outgoingLight*=1.-shadowMix*shade*vec3(.581,.543,.494);
  }
`
