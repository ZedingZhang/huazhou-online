import * as T from 'three'
import { conditions, seconds } from './air.ts'
import { lightUniforms, lightShader } from './lightTile.ts'

// Keep branches attached by driving the mesh and its depth caster with the
// same world-space gust, then add a much smaller flutter to cutout leaves.
export function breeze<TMaterial extends T.Material>(material:TMaterial,leaves:boolean,bark=false){
  material.customProgramCacheKey=()=>leaves?'canopy':bark?'plane-bark':'limbs'
  material.onBeforeCompile=s=>{
    s.uniforms.weather=conditions;s.uniforms.gameTime=seconds
    if(!(material instanceof T.MeshDepthMaterial)){
      // Evaluate the broad pool once per vertex, before the leaf alpha test.
      // Non-instanced trees are used for the unlit distant atlas.
      Object.assign(s.uniforms,lightUniforms)
      const light='varying float streetGlow;\n'
      s.vertexShader=light+lightShader+s.vertexShader.replace('#include <project_vertex>',`
        #include <project_vertex>
        streetGlow=0.;
        #ifdef USE_INSTANCING
          if(dark>.001){
            vec3 p=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
            vec3 pool=localLight(p.xz);
            streetGlow=(.646*pool.r+.187*pool.b)*dark*(1.-smoothstep(4.,10.,p.y));
          }
        #endif
      `)
      s.fragmentShader=light+s.fragmentShader.replace('#include <opaque_fragment>',`
        outgoingLight+=vec3(1.,.724,.432)*diffuseColor.rgb*streetGlow;
        #include <opaque_fragment>
      `)
    }
    if(bark){
      // Use metres, independently of the small UV islands in the mesh, to
      // keep the bark legible all around a trunk. Moss collects at the foot.
      const source='varying vec3 trunk;\n'
      s.vertexShader=source+s.vertexShader.replace('#include <uv_vertex>',`
        #include <uv_vertex>
        trunk=position*.394;
        #ifdef USE_INSTANCING
          trunk*=length(instanceMatrix[0].xyz)/.394;
        #endif
      `)
      s.fragmentShader=source+s.fragmentShader.replace('#include <map_fragment>',`
        vec3 slope=abs(normalize(cross(dFdx(trunk),dFdy(trunk))));
        float along=smoothstep(-.22,.22,slope.x-slope.z);
        vec3 bark=mix(texture2D(map,trunk.xy*1.08).rgb,texture2D(map,trunk.zy*1.08).rgb,along);
        float stain=texture2D(map,trunk.xy*.37+trunk.zy*.224).r;
        float foot=1.-smoothstep(.0,.95,trunk.y-stain);
        vec3 fibre=clamp((bark-.08)*1.293+.099,vec3(.018),vec3(.64));
        fibre=mix(fibre,vec3(.105,.129,.068),.566*foot);
        diffuseColor.rgb*=fibre*mix(.58,1.,smoothstep(.05,.415,trunk.y));
      `)
    }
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
