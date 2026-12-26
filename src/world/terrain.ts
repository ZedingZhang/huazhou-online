import * as T from 'three'
import { classification,cover } from '../geo/land.ts'
import { texture } from './assets.ts'
import { townLight } from './lighting.ts'

export function pavementAndFields(){
  // Smooth class boundaries, retaining real vector geometry for the water,
  // streets, reserved lawns and parks on top of this land surface.
  const masks=new Uint8Array(cover.length*4)
  for(let i=0;i<cover.length;i++){
    const cl=cover[i]
    masks.set(cl===10?[255,38,0,255]:cl===40?[224,232,193,255]:
      cl===60?[128,254,15,255]:cl===30||cl===90?[255,15,65,255]:
      cl===80?[146,165,0,255]:[0,0,0,255],i*4)
  }
  const map=new T.DataTexture(masks,classification.size,classification.size)
  map.magFilter=map.minFilter=T.LinearFilter
  map.needsUpdate=true
  const ground=new T.MeshLambertMaterial({map:texture('pavement_03'),side:T.DoubleSide,vertexColors:true})
  ground.onBeforeCompile=s=>{
    s.uniforms.coverage={value:map}
    s.uniforms.loam={value:texture('brown_mud_02')}
    s.uniforms.turf={value:texture('grass_ground')}
    s.fragmentShader='uniform sampler2D coverage,loam,turf;\n'+s.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      vec2 p=streetPos.xz;
      vec3 grass=texture2D(turf,p/6.85).rgb;
      vec3 dirt=texture2D(loam,p/5.741).rgb;
      float mottling=texture2D(loam,p/38.74).g;
      vec2 bend=(dirt.rb-.077)*33.;
      vec3 v=texture2D(coverage,(p+bend)/6600.+.5).rgb;
      float edge=smoothstep(.18,.84,v.r);
      float plots=.5+.5*sin(p.x*1.72+p.y*.468);
      vec3 pasture=mix(grass*vec3(.831,1.01,.721),dirt*1.34,clamp(v.g-plots*v.b*.84,.01,.951));
      vec3 stone=mix(diffuseColor.rgb,dirt,.074+.047*sin(p.x*.378));
      diffuseColor.rgb=mix(stone,pasture,edge)*clamp(.79+1.025*mottling,.77,1.26);
    `)
  }
  return townLight(ground)
}
