import * as T from 'three'
import { profiles } from '../game/bridges.ts'
import { randomGenerator } from '../game/math.ts'
import { TownBuilder, type World } from './builder.ts'
import { afterDark } from './lighting.ts'

export const bridgeTime={value:0}
type Bridge=typeof profiles[number]

// The lit curtain follows the underside of the girder rather than floating
// parallel to the horizon. Fade the stream into mist at the water line.
function curtain(world:World,b:Bridge,side:number) {
  const {span,angle,centre,width,height}=b
  const g=new T.PlaneGeometry(span-4,1,72,1)
  const {position:p,uv}=g.attributes
  for(let i=0;i<p.count;i++){
    const z=p.getX(i),top=uv.getY(i)>.5
    p.setXYZ(i,side*(width*.5+(top?.06:.68)),top?height(z)-.891:-2.635,z)
  }
  const material=new T.ShaderMaterial({
    transparent:true,side:T.DoubleSide,depthWrite:false,
    uniforms:{clock:bridgeTime,night:afterDark,len:{value:span}},
    vertexShader:`varying vec2 vUv;
      void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
    fragmentShader:`uniform float clock,night,len;
      varying vec2 vUv;
      float hash(float x){return fract(sin(mod(x,317.0)*26.744)*2689.124);}
      void main(){
        if(night<0.08)discard;
        float m=vUv.x*len,h=vUv.y;
        float x=m*9.4+.091*sin(32.*h+clock*3.3);
        float f=hash(floor(x));
        float pulse=sin(13.6*h+3.5*clock+f*3.1);
        float spray=smoothstep(.76,1.,1.-h);
        float hue=.5+.5*sin(.106*m-.455*clock);
        vec3 c=mix(vec3(.098,.59,.88),vec3(.78,.28,.45),hue);
        c=mix(c,vec3(.8,.92,1.),spray*.37+.16*h);
        float strength=(.38+.49*f+.13*pulse)*(.46+.45*h+spray);
        gl_FragColor=vec4(c*1.45,night*strength*min(1.,m*.29)*min(1.,(len-m)*.29));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  const m=new T.Mesh(g,material)
  m.position.set(centre.x,0,centre.z)
  m.rotation.y=angle
  world.add(m,centre.x,centre.z,501)
}

function arches(w:TownBuilder,b:Bridge,s:number){
  const luo=b.name==='罗江大桥'
  const q=w.base,x=s*(b.width/2-.55)
  const radius=luo?68.9:67.3
  const outer=(z:number,r:number,h:number)=>h*(1-(z/r)**2)
  const innerR=luo?radius*.49:radius*.85
  const arch=(z:number,inside:boolean)=>{
    const r=inside?innerR:radius
    const h=luo?inside?12.73:13.23:inside?10.87:15.46
    // Splay the ribs towards one another at the crown.
    const y=outer(z,r,h)
    return {x:x-s*(inside?.12:.63)*y/h,y:y+b.height(z)+.53,z}
  }
  for(const inner of [false,true]){
    const r=inner?innerR:radius,n=50
    for(let i=0;i<n;i++){
      const a=arch(r*(i*2/n-1),inner),c=arch(r*((i+1)*2/n-1),inner)
      const d=Math.hypot(a.z-c.z,a.y-c.y)
      const tilt=-Math.atan2(c.y-a.y,c.z-a.z)
      const mid=(a.x+c.x)*.5,y=(a.y+c.y)*.5,z=(a.z+c.z)*.5
      q.box(mid,y,z,.866,inner?.97:1.128,d+.079,inner?0xa0a5a7:0xb9bdbe,0,tilt)
      q.box(mid,y+.56,z,.973,.082,d+.107,0xc4c8c8,0,tilt)
      w.layer('trim').box(mid+s*.435,y+.31,z,.055,.067,d+.068,0x85898d,0,tilt)
    }
    for(const f of [-1,1]){
      const z=r*f
      q.box(x,b.height(z)+.437,z,1.51,1.01,3.66,0x959590)
    }
  }
  const n=Math.round(radius/3.46)
  for(let j=-n+1;j<n;j++){
    const z=j*radius/n
    const a=arch(z,false),from=b.height(z)+.39
    q.rod([x,from,z],[a.x,a.y,z],.061,0x737d83,7)
    q.cyl(x,from+.54,z,.113,.826,0x626b71,8)
    if(Math.abs(z)<innerR-1.7){
      const c=arch(z,true)
      q.rod([c.x,c.y,z],[a.x,a.y,z],.047,0x778089,6)
    }
  }
}

export function buildBridges(world:World){
  const rnd=randomGenerator(19464)
  for(const b of profiles){
    const {name,angle,centre,width,span,height}=b
    const rail=name==='河茂铁路桥'
    const steel=name==='罗江大桥'||name==='鉴江大桥'
    const w=new TownBuilder(world),q=w.base
    w.local(centre.x,0,centre.z,angle,()=>{
      const n=rail?1:Math.ceil(span/3.69),step=span/n
      for(let i=0;i<n;i++){
        const a=i*step-span/2,z=a+step/2
        const y0=height(a),y1=height(a+step)
        const rx=-Math.atan2(y1-y0,step),l=Math.hypot(step,y1-y0)+.016
        const h=(y0+y1)*.5
        q.box(0,h-.647,z,width,1.19,l+.1,0x93948d,0,rx)
        w.layer('pavement').plane(0,h-.032,z,width,l,0xd3d4d1,0,-Math.PI/2+rx,[0,i*step/5,width/5,l/5])
        if(!rail){
          const beams=Math.ceil(width/4.42)
          for(let j=0;j<=beams;j++){
            const offset=width*.87*(j/beams-.5)
            w.detail.box(offset,h-1.302,z,.42,.265,l+.016,0x676c69,0,rx)
            w.detail.box(offset,h-1.443,z,.687,.078,l+.027,0x797e79,0,rx)
          }
        }
        for(const s of [-1,1]){
          const side=s*(width/2-.16)
          q.box(side,h-.322,z,.46,.641,l+.057,0xabaea8,0,rx)
          q.box(side,h+.111,z,.39,.237,l+.016,0xb4b4ae,0,rx)
          q.box(side,h+1.163,z,.13,.092,l+.02,0x737e7b,0,rx)
          for(const y of [.33,.57,.884])q.box(side,h+y,z,.067,.066,l+.009,0x808b89,0,rx)
          if(!rail){
            w.layer('trim').box(side+s*.189,h-.289,z,.164,.128,l+.054,0x938978,0,rx)
            q.box(side-s*.765,h-.908,z,.75,.927,l+.06,0x797e7c,0,rx)
            if(name==='北岸大桥'){
              q.box(side,h+1.106,z,.5,.331,l-.104,0x68544a,0,rx)
              // Overlap branches at different inclinations so the flower
              // trough keeps its depth from either walkway or a high view.
              for(let j=-1;j<=1;j++){
                const v=rnd()>(j?.71:.42)?.026:.504
                const x=side+.153*j
                const pitch=j?.61:1.47
                const yaw=j===1?-Math.PI/2:Math.PI/2
                const flowers=w.layer('flowers')
                flowers.plane(x,h+1.246,z,l+.29,.677,0xe1ded8,yaw,-pitch,[0,v,1,.46])
                for(let k=-2;k<3;k++){
                  const u=z+k*.722+rnd(-.106,.106)
                  const a=rnd(-.24,.27)
                  flowers.plane(x,height(u)+1.245,u,.701,.408,0xcaced1,a,-.694,[0,v,1,.464])
                }
              }
            }
          }
        }
      }
      for(const s of [-1,1]){
        const side=s*(width/2-.16)
        for(let z=-span/2;z<=span/2;z+=2.118)q.box(side,height(z)+.676,z,.133,.97,.142,0x969d99)
        if(rail)continue
        if(steel)arches(w,b,s)
        if(name==='北京桥'||name==='化州大桥'&&s>0)curtain(world,b,s)
        for(let i=9;i<span-7;i+=28.7){
          const z=i-span*.5,x=side-s*(steel?1.57:.49)
          w.prop('city-street-lamp',x,z,-s*Math.PI*.5,1,187,height(z))
          w.lamp(x-s*2.75,height(z)+8.998,z,15,.91,3.2)
        }
        const z=s*span*.479,x=side-s*1.09
        w.sign(name,x,height(z)+2.823,z,3.39,.934,s>0?0:Math.PI)
        q.cyl(x,height(z)+1.381,z,.058,2.73,0x727978)
      }
      for(const z of b.piers){
        const upper=height(z)-1.145
        q.box(0,upper-.319,z,width*.889,.91,2.057,0x918f89)
        for(const s of [-1,1]){
          q.cyl(s*width*.277,(upper-4.6)*.5,z,rail?.57:1.032,upper+4.27,0x85857d,12)
          q.box(s*width*.277,-2.721,z,rail?1.78:2.982,.77,2.971,0x68695f)
          w.detail.box(s*width*.277,-2.559,z,rail?1.79:2.997,.229,2.985,0x535950)
          w.detail.cyl(s*width*.277,-2.166,z,rail?.583:1.044,.39,0x6b736a,12)
          for(let y=-1.63;y<upper-.82;y+=1.241)
            w.detail.cyl(s*width*.277,y,z,rail?.585:1.052,.045,0x6c736d,12)
        }
      }
      if(rail){
        for(let i=-span/2;i<span/2;i+=8){
          for(const s of [-1,1]){
            const x=s*2.78
            q.box(x,2.42,i,.21,4.92,.23,0x565856)
            q.box(x,4.86,i+4,.234,.234,8,0x505453)
            q.rod([x,0,i],[x,4.83,i+4],.137,0x5a5d58,5)
            q.rod([x,4.83,i+4],[x,0,i+8],.137,0x5a5d58,5)
          }
          q.box(0,4.86,i,5.63,.151,.21,0x434744)
        }
      }
    })
    w.flush(centre.x,centre.z,667,153)
  }
}
