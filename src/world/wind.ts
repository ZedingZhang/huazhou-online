import * as T from 'three'
import { conditions, seconds } from './air.ts'

// Keep branches attached by driving the mesh and its depth caster with the
// same world-space gust, then add a much smaller flutter to cutout leaves.
export function breeze<TMaterial extends T.Material>(material:TMaterial,leaves:boolean){
  material.customProgramCacheKey=()=>leaves?'canopy':'limbs'
  material.onBeforeCompile=s=>{
    s.uniforms.weather=conditions;s.uniforms.gameTime=seconds
    s.vertexShader='uniform vec4 weather;uniform float gameTime;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      #ifdef USE_INSTANCING
        vec3 branch=mat3(instanceMatrix)*position;
        vec3 root=instanceMatrix[3].xyz;
        float phase=gameTime*1.31+.131*root.x+.072*root.z;
        float bend=.014*max(0.,branch.y-.47)*weather.w;
        float wave=sin(phase+.23*branch.y)+.37*sin(1.47*phase+.36*branch.z);
        vec3 gust=vec3(1.,-.073,-.374)*wave*bend;
        ${leaves?`
          float leaflet=sin(4.917*phase+branch.x*2.427+branch.y*1.751+branch.z*.941);
          gust+=vec3(.014,.017,.011)*leaflet*weather.w;
        `:''}
        transformed+=gust*mat3(instanceMatrix)/max(.0001,dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz));
      #endif
    `)
  }
  return material
}
