import * as T from 'three'
import { randomGenerator, TAU } from '../game/math.ts'
import { Batch, part, shade, type XYZ } from './geometry.ts'
import { afterDark, townLight } from './lighting.ts'

const ivory=0xefe7cc,teal=0x1d5e60,black=0x252d2e,steel=0xa7b3b3,cedar=0x9b6745
// Half breadth, sheer and chine height measured at the moulding stations.
// Local +Z is forward, Y zero is the design waterline.
const form=[
  [-2.53,.798,.496,-.232],[-2.33,.858,.484,-.262],[-1.92,.907,.467,-.296],
  [-1.47,.929,.463,-.303],[-.92,.95,.473,-.309],[-.28,.952,.499,-.311],
  [.32,.936,.52,-.303],[.86,.882,.552,-.282],[1.24,.829,.603,-.25],
  [1.59,.747,.643,-.216],[1.92,.632,.694,-.187],[2.22,.492,.738,-.131],
  [2.47,.346,.773,-.072],[2.69,.16,.806,.017],[2.802,.023,.81,.084],
]

function shell(b:Batch){
  const colors=[0x223b3b,0x224447,teal,0x427f7c,0xf2d6a2,0x2a716e,black,0x494f4a,ivory,0xcec5ac,0x899185]
  for(const s of [-1,1]){
    let last:XYZ[]=[]
    for(const [z,w,y,low] of form){
      const keel=z-Math.max(0,z-2)*.23
      const rib:XYZ[]=[
        [0,low-.088,keel],[s*w*.79,low,keel],[s*w*.854,.042,z],
        [s*w*.937,y-.202,z],[s*w*.948,y-.15,z],[s*w*.956,y-.125,z],
        [s*w,y-.052,z],[s*(w+.015),y-.037,z],[s*w,y,z],[s*Math.max(.008,w-.085),y+.006,z],
        [s*w*.79,.109,z],[0,.061,z],
      ]
      if(last.length)for(let j=0;j<colors.length;j++){
        b.face(last[j],last[j+1],rib[j+1],colors[j],rib[j])
      }
      last=rib
    }
    b.rod([s*.835,.453,-1.35],[s*.888,.471,-.356],.035,ivory)
    for(let i=7;i<form.length;i++){
      const [z,w,y]=form[i],[u,r,v]=form[i-1]
      b.rod([s*(w-.036),y+.218,z],[s*(r-.036),v+.218,u],.016,steel)
      if(i%2===0||i===7)b.rod([s*(w-.036),y,z],[s*(w-.036),y+.22,z],.013,steel)
    }
    for(const z of [-1.89,-.98,.375,1.142]){
      const w=z>1?.78:.868
      b.rod([s*w,.46,z],[s*w*.865,.097,z],.026,0x717e72)
    }
    for(const z of [-1.87,.238]){
      b.rod([s*.884,.45,z],[s*.978,.276,z+.048],.01,0xc9ab7f)
      b.hoop(s*.977,.209,z,.117,.037,0x262928,Math.PI/2)
    }
  }
  b.box(0,.108,-2.489,1.566,.722,.097,0x447a73)
  b.box(0,.462,-2.489,1.666,.077,.146,ivory)
  const rnd=randomGenerator(194)
  for(let i=-7;i<=7;i++){
    const d=3.879-(Math.abs(i)/7)**7*.643
    b.box(i*.095,.098,d*.5-2.4,.091,.051,d,shade(cedar,rnd(.76,1.22)))
  }
  for(let i=8;i<form.length;i++){
    const [z,w,y]=form[i],[u,r,v]=form[i-1]
    b.face([-r,v-.05,u],[r,v-.05,u],[w,y-.05,z],shade(cedar,i%2?.91:1.04),[-w,y-.05,z])
  }
  b.box(0,.31,.868,1.616,.383,.079,0x9c825d)
  b.soft(0,.51,1.35,1.036,.099,.53,0xbf8c5d)
  b.box(0,.575,1.357,.865,.028,.461,0x687772)
  for(const x of [-.27,.27])b.box(x,.595,1.564,.08,.027,.063,steel)
  b.rod([-.095,.838,2.43],[.095,.838,2.43],.022,steel)
  b.cyl(0,.799,2.43,.036,.084,black)
  for(let i=0;i<7;i++){
    b.hoop(.018+Math.sin(i)*.023,.694+.016*i,1.903,.211-.007*i,.013,0xd4b081,0,Math.PI*.5)
  }
}

function gear(b:Batch){
  // Helm, recessed instruments, throttle lever and a bench over the tank.
  b.box(0,.597,.419,.764,.928,.521,0xd8d7c5)
  b.box(0,1.049,.457,.827,.177,.666,0x56574e)
  b.box(0,1.13,.351,.714,.123,.428,black,0,-.171)
  for(const x of [-.208,0,.208]){
    b.cyl(x,1.2,.316,.075,.018,steel,16,1,-.32)
    b.cyl(x,1.21,.311,.063,.018,black,16,1,-.32)
    b.box(x,1.223,.297,.009,.008,.082,ivory,.23,-.32)
  }
  b.rod([.396,.911,.178],[.429,1.099,.066],.017,steel)
  b.oval(.43,1.11,.061,.032,.041,.053,0x8b3321)
  b.rod([0,1.014,.29],[0,1.157,.015],.048,black)
  b.box(0,.256,-1.463,1.47,.279,.398,0x56726b)
  for(let i=-1;i<=1;i++)b.box(0,.444,-1.46+i*.14,1.72,.071,.132,shade(cedar,1-i*.076))
  // A sealed keep-cool box, a coiled line and a banded lifebuoy.
  b.soft(-.424,.683,-1.47,.462,.417,.363,0x385e7d)
  b.soft(-.424,.886,-1.47,.477,.068,.385,ivory)
  b.box(-.428,.808,-1.268,.075,.129,.026,black)
  b.hoop(.304,.536,-1.521,.244,.07,0xed5526,0,1.571)
  for(let j=0;j<4;j++)b.at(.304,.536,-1.521,j*TAU/4,()=>{
    b.soft(0,0,.246,.093,.144,.137,0xf6e9cd)
  })
  for(const s of [-1,1]){
    b.rod([s*.698,.438,-2.161],[s*.721,.711,-2.117],.018,steel)
    b.rod([s*.721,.711,-2.117],[s*.721,.711,-1.691],.018,steel)
    b.rod([s*.721,.711,-1.691],[s*.736,.414,-1.683],.018,steel)
  }
  b.rod([-.634,.412,-2.32],[-.603,1.632,-2.37],.016,steel)
  b.cyl(-.603,1.629,-2.37,.051,.043,black)
  b.cyl(-.603,1.743,-2.37,.046,.03,black)
  // A paddle strapped along the port gunwale.
  b.rod([.793,.554,.46],[.789,.511,-1.48],.018,0xb48e61)
  b.soft(.793,.51,-1.687,.117,.032,.432,0x8f5b3f)
}

function vest(){
  const m=new T.MeshLambertMaterial({vertexColors:true})
  const jacket=new T.Group()
  part(jacket,0,0,0,b=>{
    const orange=0xd56129
    b.soft(0,1.299,-.104,.434,.427,.122,orange)
    for(const s of [-1,1]){
      b.soft(s*.107,1.294,.137,.191,.429,.101,orange,0,.084,-s*.082)
      b.soft(s*.145,1.484,.016,.116,.087,.302,orange)
      b.box(s*.134,1.411,.197,.105,.057,.012,ivory)
      b.box(s*.105,1.407,-.171,.136,.057,.011,ivory)
    }
    for(const y of [1.184,1.293]){
      b.box(0,y,-.17,.421,.037,.012,black)
      b.box(0,y,.196,.416,.033,.017,black)
      b.box(0,y,.208,.061,.048,.025,0x3a3832)
    }
  },m)
  return jacket
}

export function skiff(){
  const root=new T.Group()
  root.name='鉴江小艇'
  const enamel=townLight(new T.MeshStandardMaterial({
    side:T.DoubleSide,vertexColors:true,roughness:.538,metalness:.177,
  }))
  // Fine rubbed paint near the waterline and a shielded deck light at
  // the stern. Work in boat space so the patina follows the moving hull.
  const hull=enamel.clone()
  hull.customProgramCacheKey=()=> 'skiff-paint'
  hull.onBeforeCompile=s=>{
    s.uniforms.evening=afterDark
    s.vertexShader='varying vec3 deck;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      deck=position;
    `)
    s.fragmentShader='varying vec3 deck;uniform float evening;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 grain=fract(floor(deck*vec3(249.,113.,73.))*.1031);
      grain+=dot(grain,grain.yzx+31.32);
      float wear=fract((grain.x+grain.y)*grain.z);
      float wetline=smoothstep(-.012,.163+wear*.071,deck.y+.024*sin(deck.z*7.33));
      vec3 lamp=deck-vec3(-.53,1.29,-1.98);
      float lit=max(0.,1.-length(lamp*vec3(.42,.49,.26)));
      float dash=1.-smoothstep(.07,.762,length(deck-vec3(.07,1.23,.26)));
      outgoingLight*=mix(.658,1.,wetline)*(.911+.151*wear);
      outgoingLight+=diffuseColor.rgb*evening*(lit*lit*vec3(1.12,.82,.52)+dash*vec3(.37,.89,.78)+.12);
      #include <opaque_fragment>
    `)
  }
  part(root,0,0,0,b=>{shell(b);gear(b)},hull)
  const motor=part(root,0,.44,-2.614,b=>{
    b.soft(0,.108,-.134,.41,.516,.512,0x253544)
    b.box(0,.139,-.138,.421,.063,.513,0x913c31)
    b.box(0,.205,-.141,.424,.026,.515,ivory)
    for(let i=0;i<3;i++)b.box(0,.252+.025*i,-.393,.19,.014,.02,black)
    b.box(0,-.239,-.107,.223,.461,.211,black)
  },enamel)
  const shaft=new T.Group()
  shaft.position.set(0,1.151,.016);shaft.rotation.x=.337
  root.add(shaft)
  const wheel=part(shaft,0,0,0,b=>{
    b.hoop(0,0,0,.19,.018,black)
    b.cyl(0,0,0,.063,.092,steel,12,1,1.571)
    for(let i=0;i<3;i++){
      const angle=i*TAU/3
      b.rod([0,0,0],[.181*Math.sin(angle),.181*Math.cos(angle),0],.012,steel)
    }
  },enamel)
  const lights=new T.MeshBasicMaterial({vertexColors:true})
  part(root,0,0,0,b=>{
    b.cyl(-.603,1.685,-2.37,.046,.081,0xffecc8,12)
    for(const s of [-1,1])b.oval(s*.618,.698,1.925,.058,.045,.126,s>0?0xd02311:0x09966b)
  },lights)
  const jacket=vest()
  root.add(jacket)
  return {root,motor,wheel,lights,jacket}
}
