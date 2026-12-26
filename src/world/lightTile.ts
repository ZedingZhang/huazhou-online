import * as T from 'three'

// One linear tile follows the camera. R stores direct lamp pools, G contact
// shadows, B the broader falloff of light bouncing off nearby buildings.
export const size=768, range=192
export const center={value:new T.Vector2(-1e5,-1e5)}
export const local=document.createElement('canvas')
local.width=local.height=size
export const map=new T.CanvasTexture(local)
map.generateMipmaps=false
map.minFilter=T.LinearFilter
map.flipY=false
export const afterDark={value:0}

export const lightUniforms={streetLight:{value:map},lightCenter:center,dark:afterDark}
export const lightShader=`
  uniform sampler2D streetLight;
  uniform vec2 lightCenter;
  uniform float dark;
  vec3 localLight(vec2 pos){
    vec2 uv=(pos-lightCenter)/${range}.0+.5;
    float fade=1.-smoothstep(.435,.498,max(abs(uv.x-.5),abs(uv.y-.5)));
    return texture2D(streetLight,clamp(uv,0.,1.)).rgb*fade;
  }
`
