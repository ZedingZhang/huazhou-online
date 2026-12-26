import * as T from 'three'
import { riverLevel } from '../game/boating.ts'
import { townLight } from './lighting.ts'
import { texture } from './assets.ts'
import { TownBuilder, type World } from './builder.ts'
import { borders } from '../game/riverside.ts'
import { hedge } from './subtropical.ts'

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

export function riverWall(w:TownBuilder,length:number,side:number,green=false){
  const b=w.base
  b.box(0,-1.82,0,.79,3.62,length+.75,0x797974)
  w.layer('riverWall').plane(.408*side,-1.51,0,length+.23,3.01,0xfdf9f2,side*Math.PI*.5,0,[0,0,(length+.23)/4.52,3.01/4.52])
  b.box(0,.038,0,.951,.282,length+.36,0xb6b3a7)
  b.box(.438*side,-.173,0,.139,.133,length+.314,0x726f64)
  b.box(.427*side,riverLevel+.081,0,.159,.333,length+.233,0x50564a)

  if(green){
    // The sloping grassy foot of the wall fits inside the boat's existing
    // bank margin of 1.26 m. It ends with each segment at the bridge gaps.
    const a=side*(length*.5+.139)
    const foot=side*1.134,lip=side*.416
    w.layer('park').patch([foot,riverLevel-.097,a],[foot,riverLevel-.097,-a],
      [lip,-1.646,-a],[lip,-1.646,a],0x768641,0,0,length/3,.41,0xc7e583)
  }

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

// Recessed apron, twin openings and projecting square posts on the urban bank.
export function stoneParapet(w:TownBuilder,length:number){
  const b=w.base,n=Math.max(1,Math.round(length/2.85)),d=length/n
  b.box(0,.459,0,.151,.619,length+.031,0xb8b6a8)
  b.box(0,1.073,0,.206,.147,length+.064,0xd2cec1)
  b.box(0,.769,0,.186,.064,length+.029,0x9b988c)
  for(let i=0;i<n;i++){
    const z=-length*.5+i*d
    b.box(0,.611,z,.254,1.19,.235,0xb8b6af)
    b.box(0,1.235,z,.277,.091,.274,0xd6d2c6)
    b.box(0,.898,z+d/2,.15,.238,.15,0xb8b6a8)
    if(d>.52)for(const s of [-1,1])b.box(.081*s,.453,z+d/2,.02,.379,d-.484,0xcac6bb)
  }
}

export function riversideBeds(world:World){
  for(const row of borders){
    // Split the long bend into local batches for leaf and shadow culling.
    for(let i=0;i<row.length;i+=7){
      const group=row.slice(i,i+7),center=group[Math.floor(group.length/2)]
      const w=new TownBuilder(world),b=w.base,d=w.detail
      for(const [index,p] of group.entries()){
        w.local(p.x,0,p.z,p.a,()=>{
          if(p.hedge){
            b.box(0,.093,0,.83,.226,7.992,0xb3ac9e)
            b.box(0,.217,0,.681,.047,7.86,0x503c2c)
            w.local(0,.216,0,0,()=>hedge(w,0,0,Math.PI/2,7.86,.711,.589,93272+i+index))
          }
          if(p.lamp){
            b.cyl(0,3.386,0,.104,6.772,0xb0b4b4,9,.712)
            b.cyl(0,.829,0,.16,1.676,0x285383,9,.927)
            b.rod([0,6.464,0],[1.941,6.89,0],.059,0x858d8f,6)
            b.box(1.913,6.826,0,.78,.141,.321,0x878b89)
            w.layer('bulbs').box(1.932,6.738,0,.726,.044,.276,0xffe4b1)
            w.lamp(1.92,6.711,0,13,.854,2.97)
          }else{
            w.prop('plane-tree',0,0,1.79*index,.433+(index%3)*.026,189,-.047,0xeafbdf)
            for(const s of [-1,1]){
              const z=s*(1.528+.213*(index%3))
              d.rod([0,3.514,0],[.578,3.793,z],.019,0x6f5038,5)
              d.cyl(.578,3.531,z,.012,.539,0x423e2a,5)
              w.layer('bulbs').oval(.578,3.159,z,.139,.169,.139,0x9c2718)
              d.cyl(.578,2.942,z,.028,.163,0xb68840,6,1.37)
            }
          }
        })
      }
      w.flush(center.x,center.z,346,118)
    }
  }
}
