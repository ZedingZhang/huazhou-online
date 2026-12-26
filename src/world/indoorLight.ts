import * as T from 'three'
import { shops } from '../game/interiors.ts'

export const plans={value:Object.values(shops).map(({x,z,a})=>new T.Vector4(x,z,Math.sin(a),Math.cos(a)))}

// All shops on a street share a batch. Pick the local lighting frame once
// per vertex so a cabinet can catch both the tubes and the open doorway.
export const roomVertex=`
  float nearest=1.e8;
  vec4 basis=plans[0];
  for(int i=0;i<4;i++){
    vec2 d=streetPos.xz-plans[i].xy;
    if(dot(d,d)<nearest){basis=plans[i];nearest=dot(d,d);}
  }
  vec2 d=streetPos.xz-basis.xy;
  room=vec4(mat2(basis.w,basis.z,-basis.z,basis.w)*d,basis.zw);
`

export const roomFragment=`
  mat2 frame=mat2(room.w,room.z,-room.z,room.w);
  vec3 N=inverseTransformDirection(normal,viewMatrix);
  N.xz=frame*N.xz;
  vec3 E=normalize(cameraPosition-streetPos);
  E.xz=frame*E.xz;
  float h=streetPos.y;
  vec3 P=vec3(room.x,h,room.y);
  float width=streetPos.x< -620.?2.355:3.09;
  float edge=min(width-abs(P.x),P.z+5.26);
  float wallFade=smoothstep(-.06,.73,edge);
  float rim=smoothstep(.0,.82,min(h,3.-h));
  float ao=.513+.231*rim+.256*wallFade;
  float entry=1.-smoothstep(.0,4.87,-P.z);
  float spill=entry*(.35+max(0.,N.z))*(1.-dark);
  vec3 box=vec3(sign(P.x)*width*.478,2.79,P.z> -2.415?-1.216:-3.615);
  vec3 ray=box-P;
  ray.x-=clamp(ray.x,-.49,.49);
  float spot=max(0.,dot(N,normalize(ray)))/(1.+.69*dot(ray,ray));
  vec3 warm=vec3(1.,.87,.71);
  vec3 baseLight=outgoingLight*(.41+.38*entry)+diffuseColor.rgb*(
      warm*(.196+1.285*spot+.072*rim)+vec3(.41,.46,.47)*spill);
  vec3 R=reflect(-E,N);
  // Reflected storefront and ceiling lights. The metal taps get tighter
  // highlights. A wider, softer lobe keeps the tiles slightly polished.
  vec3 spec=vec3(0.);
  if(R.y>0.){
    vec2 hit=P.xz+R.xz*(2.81-h)/R.y;
    vec2 uv=vec2(abs(abs(hit.x)-width*.478),abs(abs(hit.y+2.415)-1.2));
    vec2 off=max(uv-vec2(.51,.092),vec2(0.));
    float sheen=.15/(1.+8.*dot(off,off))+.46*(1.-smoothstep(.01,.138,length(off)));
    spec+=vec3(1.,.958,.864)*sheen;
  }
  if(R.z>0.){
    vec2 opening=P.xy-R.xy*P.z/R.z;
    float light=(1.-smoothstep(2.38,3.05,abs(opening.x)))*
      (1.-smoothstep(.78,1.39,abs(opening.y-1.45)));
    spec+=vec3(.48,.51,.57)*light*(1.-.71*dark);
  }
  #ifdef STANDARD
    // Brushed stainless steel, including a grazing edge at the rolled rims.
    float strip=(P.x*.31+h+P.z*.07)*874.;
    float brushed=.81+.115*sin(strip)*(1.-smoothstep(.76,3.,fwidth(strip)));
    float k=clamp(diffuseColor.g*2.43,.08,1.);
    vec3 v=normalize(N+vec3(.12,.05,.0));
    float softRim=pow(1.-abs(dot(E,v)),3.);
    baseLight=baseLight*.782+brushed*k*(spec*.529+vec3(.129*softRim));
  #else
    baseLight+=spec*(.032+.089*pow(1.-max(0.,dot(E,N)),3.));
  #endif
  outgoingLight=baseLight*ao;
`
