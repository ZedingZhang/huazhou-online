import * as T from 'three'
import { texture } from './assets.ts'
import { townLight } from './lighting.ts'

// Shared by both road materials. The wet road library, which comes ahead of
// this in the fragment shader, supplies the noise and the world position.
const insert=(source:string,code:string)=>source.replace('void main() {',code+'\nvoid main() {')

// The source tile has one long crack along its edge. Repeated every six
// metres it read as a grid. Sample the sound band beside it by default and
// let the damaged tile through only in a few worn places.
export function asphaltRoad(){
  const m=new T.MeshStandardMaterial({map:texture('asphalt_02'),roughness:.93,vertexColors:true,
    normalMap:texture('asphalt_02_normal'),normalScale:new T.Vector2(.55,.55),side:T.DoubleSide})
  m.onBeforeCompile=s=>{
    s.fragmentShader=insert(s.fragmentShader,`
      vec4 roadTexel(sampler2D t){
        vec2 gx=dFdx(vMapUv),gy=dFdy(vMapUv);
        vec2 sound=vec2(.2+abs(fract(vMapUv.x/.72)*2.-1.)*.36,vMapUv.y);
        float worn=smoothstep(.69,.77,puddleNoise(streetPos.xz*.057+31.));
        return mix(textureGrad(t,sound,gx,gy),textureGrad(t,vMapUv,gx,gy),worn);
      }
    `).replace('#include <map_fragment>',`
      vec4 aggregate=roadTexel(map);
      float laid=puddleNoise(streetPos.xz*.041),dust=puddleNoise(streetPos.xz*.37+9.);
      aggregate.rgb=mix(aggregate.rgb,vec3(dot(aggregate.rgb,vec3(.33))),.42);
      diffuseColor*=aggregate;
      diffuseColor.rgb*=(1.07+.19*(laid-.5)+.09*(dust-.5))*mix(vec3(1.),vec3(1.024,1.,.965),dust);
    `).replace('#include <normal_fragment_maps>',
      T.ShaderChunk.normal_fragment_maps.replaceAll('texture2D( normalMap, vNormalMapUv )','roadTexel(normalMap)'))
  }
  return townLight(m,'road')
}

// Side lanes are poured concrete. The texture coordinates hold metres across
// and along the lane, so the joints turn with it; the grain stays in place.
export const slab=4.6
export function concreteLane(){
  const m=new T.MeshLambertMaterial({map:texture('asphalt_02'),vertexColors:true,side:T.DoubleSide})
  m.onBeforeCompile=s=>{
    s.fragmentShader=insert(s.fragmentShader,`
      float laneJoint(float d,float width,float px){
        return (1.-smoothstep(width,width+px*1.1,d))*min(1.,width*2.6/max(px,.0001));
      }
    `).replace('#include <map_fragment>',`
      vec3 grain=texture2D(map,streetPos.xz*.61).rgb;
      float along=vMapUv.y/${slab.toFixed(1)},row=floor(along);
      vec2 px=fwidth(vMapUv);
      float bay=fract(sin(row*12.9898+step(0.,vMapUv.x)*78.233+floor(streetPos.x*.004)*3.1)*43758.5453);
      float joint=laneJoint(abs(fract(along+.5)-.5)*${slab.toFixed(1)},.013,px.y);
      joint=max(joint,.8*laneJoint(abs(vMapUv.x),.011,px.x));
      float stain=puddleNoise(streetPos.xz*.21+4.);
      float tone=.262+.36*grain.g+.06*puddleNoise(streetPos.xz*1.7);
      tone*=(.9+.16*bay)*(.82+.32*stain);
      // Tyres keep two bands clean. Dirt collects at the edges.
      tone*=1.-.13*smoothstep(1.35,2.9,abs(vMapUv.x));
      tone*=1.-.46*joint;
      diffuseColor.rgb*=tone*vec3(.742,.731,.697);
    `)
  }
  return townLight(m,'road')
}
