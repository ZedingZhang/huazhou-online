import * as T from 'three'
import { riverLevel } from '../game/boating.ts'
import { townLight } from './lighting.ts'
import { texture } from './assets.ts'
import type { TownBuilder } from './builder.ts'

// UV.x follows the bank rather than a world axis. Each stone gets its
// own tint, with lichen and streaks extending over the joints.
export function revetment(){
  const m=new T.MeshLambertMaterial({map:texture('concrete_wall_004'),vertexColors:true})
  m.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      vec2 p=vec2(vMapUv.x*4.52,streetPos.y-(${riverLevel}));
      vec2 work=p/vec2(.846,.378);
      work.x+=.5*mod(floor(work.y),2.);
      vec2 stone=floor(work);
      vec2 edge=min(fract(work),1.-fract(work))*vec2(.846,.378);
      float d=min(edge.x,edge.y);
      float aa=max(.003,min(.19,fwidth(p.x)+fwidth(p.y))*.482);
      float joint=1.-smoothstep(.004,.014+aa,d);
      float rim=smoothstep(.006,.021+aa,d)*(1.-smoothstep(.017,.041+aa,d));
      float noise=fract(52.982*fract(dot(stone,vec2(.06711,.005837))));
      vec3 stain=texture2D(map,p*vec2(.329,.089)).rgb;
      float tide=p.y+.116*stain.r+.125*diffuseColor.r;
      float green=1.-smoothstep(.23,.68,tide);
      float damp=1.-smoothstep(.19,1.34,tide+.52*stain.b);
      float drip=(1.-smoothstep(.042,.26,stain.g))*(.15+.365*smoothstep(.43,2.46,p.y));
      vec3 face=diffuseColor.rgb*vec3(.984,.954,.896)*(.676+.632*noise);
      face*=1.+(.177*rim-.704*joint)*(1.-smoothstep(.032,.136,aa));
      face*=1.-.38*damp-.36*drip;
      face*=mix(vec3(1.),vec3(.43,.584,.318),green);
      face*=1.-.42*smoothstep(2.17,2.64,p.y);
      diffuseColor.rgb=face;
    `)
  }
  return townLight(m)
}

export function riverWall(w:TownBuilder,length:number,side:number){
  const b=w.base
  b.box(0,-1.82,0,.79,3.62,length+.75,0x797974)
  w.layer('riverWall').plane(.408*side,-1.51,0,length+.23,3.01,0xfdf9f2,side*Math.PI*.5,0,[0,0,(length+.23)/4.52,3.01/4.52])
  b.box(0,.038,0,.951,.282,length+.36,0xb6b3a7)
  b.box(.438*side,-.173,0,.139,.133,length+.314,0x726f64)
  b.box(.427*side,riverLevel+.081,0,.159,.333,length+.233,0x50564a)

  // Braced piers, storm outlets and recessed maintenance ladders face
  // the water. They stay inside the bank clearance used by boat physics.
  for(let i=7;i<length-1;i+=14.16){
    const z=i-length*.5
    b.box(.423*side,-1.493,z,.199,2.714,.501,0x908e82)
    b.box(.461*side,-.354,z,.204,.311,.704,0xa29b8e)
    b.box(.461*side,riverLevel+.19,z,.247,.436,.704,0x606453)
    if(i+5>=length)continue
    if(i<8||i>130&&i%85<14.16){
      b.box(.433*side,-1.103,z+4,.114,.448,.759,0x524e44)
      b.box(.496*side,-1.103,z+4,.024,.347,.638,0x1c201e)
      for(let j=0;j<5;j++)b.box(.521*side,-1.103,z+3.764+.118*j,.041,.361,.034,0x757365)
    }
    if(i>62&&i%99<14.16){
      const c=0xba7c43
      for(const k of [-1,1]){
        b.box(side*.672,-1.131,z-2+.259*k,.042,3.289,.051,c)
        for(const y of [-2.331,-.346])b.box(side*.54,y,z-2+.259*k,.275,.052,.052,0x727579)
      }
      for(let j=0;j<10;j++)b.box(side*.671,.164-j*.301,z-2,.048,.046,.521,j>1?0x86837a:c)
    }
  }
}
