import * as T from 'three'
import { profiles } from '../game/bridges.ts'
import { riverLevel, type Launch } from '../game/boating.ts'
import { randomGenerator } from '../game/math.ts'
import { TownBuilder, type World } from './builder.ts'
import { Batch, type XYZ } from './geometry.ts'
import { hedge } from './subtropical.ts'
import { afterDark } from './lighting.ts'
import { seconds } from './air.ts'

const vessels={value:new T.Vector4(1e4,1e4,1e4,1e4)}
export function bridgeTraffic(boat:Launch){
  const p=boat.position,c=boat.cruise
  vessels.value.set(p.x,p.z,c.active?c.position.x:1e4,c.active?c.position.z:1e4)
}
type Bridge=typeof profiles[number]

// One folded strip per side. Above the water the jets stretch as they fall.
// Below the fold, their colours spread into the spray and broken highlights.
function curtain(world:World,b:Bridge,side:number) {
  const {span,angle,centre,width,height}=b
  const length=span-4
  const g=new T.PlaneGeometry(length,1,72,2)
  const {position:p,uv}=g.attributes
  for(let i=0;i<p.count;i++){
    const z=p.getX(i),v=uv.getY(i)
    const off=v===1?.12:v===0?47:.76
    p.setXYZ(i,side*(width*.5+off),v===1?height(z)-.694:riverLevel+.014,z)
  }
  const material=new T.ShaderMaterial({
    transparent:true,side:T.DoubleSide,depthWrite:false,forceSinglePass:true,
    uniforms:{clock:seconds,night:afterDark,len:{value:length},vessels,rail:{value:side*(width*.5+.76)}},
    vertexShader:`varying vec2 vUv,nozzle; varying float range;
      uniform float rail;
      void main(){
        vUv=uv;
        nozzle=(modelMatrix*vec4(rail,0.,position.z,1.)).xz;
        vec4 view=modelViewMatrix*vec4(position,1.);
        range=length(view.xyz);
        gl_Position=projectionMatrix*view;
      }`,
    fragmentShader:`uniform float clock,night,len;
      uniform vec4 vessels;
      varying vec2 vUv,nozzle; varying float range;
      float hash(float x){x=fract(x*.1031);x*=x+33.33;return fract(x*(x+x));}
      void main(){
        if(night<.02)discard;
        float m=vUv.x*len,h=vUv.y*2.-1.;
        float fade=smoothstep(.02,.96,night)*(1.-smoothstep(330.,590.,range));
        fade*=smoothstep(0.,3.,min(m,len-m));
        fade*=smoothstep(4.,8.,distance(nozzle,vessels.xy))*smoothstep(10.,16.,distance(nozzle,vessels.zw));
        vec3 hue=.5+.5*cos(.047*m-.31*clock+vec3(.3,2.3,4.5));
        vec3 c=hue*hue*hue+vec3(.004,.011,.015);
        // Blend unresolved individual streams to their average intensity.
        float blur=smoothstep(.235,.984,fwidth(m*5.85));
        float power;
        if(h>0.){
          float fall=sqrt(1.015-h);
          float u=m*5.85+.13*fall*sin(3.6*clock-19.*fall+m);
          float f=hash(floor(u));
          float stream=1.-smoothstep(.105,.427,abs(fract(u)-.5));
          float pulse=.61+.39*sin(37.*fall-clock*36.4+f*7.);
          float sheet=mix(stream*(.28+.65*f+.26*pulse),.2+.125*f,max(blur,smoothstep(61.,179.,range)));
          float spray=exp(-14.*h)*(1.+.22*pulse);
          float source=smoothstep(.874,1.,h);
          power=sheet*(.155+.266*h)+spray*.735+source;
          c+=vec3(.15,.19,.24)*(sheet*.21+spray+source*1.6);
        }else{
          float d=-h*46.24;
          float ripple=sin(d*12.+m*.7-clock*4.)*sin(m*4.-d*4.6+clock*1.7);
          float sparkle=hash(floor(m*3.7+ripple)+floor(d*11.+ripple)*67.1);
          float fleck=smoothstep(.16,.82,sparkle+.38*ripple);
          power=.766*exp(-d*1.67)+(.158+.69*fleck)*exp(-d*.062)*(1.+.36*ripple);
          power*=1.-smoothstep(31.,46.,d);
        }
        gl_FragColor=vec4(c*1.46,fade*clamp(power,0.,1.));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  const m=new T.Mesh(g,material)
  m.userData.noCast=true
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

// The three pale-yellow ribs share a thin transverse beam at each of the
// higher hangers. On the banks the outer rib separates walkers from traffic.
function beijing(w:TownBuilder,b:Bridge,n:number){
  const a=b.arches!,q=w.base,d=w.detail,lights=new Batch()
  lights.transform=q.transform
  const ochre=0xe5d193,sun=0xf1e5af,shadow=0xb8a26b,edge=0xffa955
  const tones=[0x1fb46c,0x4966ef,0x7452dc,0xea3531]
  for(const x of a.ribs){
    const width=x?a.kerb:b.median
    const step=b.span/n
    for(let i=0;i<n;i++){
      const z=(i+.5)*step-b.span/2,y=b.height(z)
      const rise=b.height(z+step/2)-b.height(z-step/2)
      const tilt=-Math.atan2(rise,step),length=Math.hypot(step,rise)
      q.box(x,y+.316,z,width,.68,length+.024,0xb8ad91,0,tilt)
      q.box(x,y+.707,z,width+.033,.116,length+.029,0xe4d09a,0,tilt)
      for(const s of [-1,1]){
        d.box(x+s*width/2,y+.163,z,.038,.263,length+.012,0x9e9175,0,tilt)
        if(i%2===0)d.box(x+s*(width/2+.024),y+.486,z,.041,.096,.274,0xf9bb4c,0,tilt)
      }
    }
    for(const z of a.feet){
      const h=b.height(z)
      q.box(x,h+.773,z,width+.06,.734,1.857,ochre)
      d.box(x,h+1.139,z,width+.089,.084,1.942,shadow)
    }
    for(const {mid,arch,posts} of a.bays){
      // Adjacent sections share their end coordinates. Recess the web
      // between wider flanges to keep the arch legible against a bright sky.
      const sections=40
      for(let i=0;i<sections;i++){
        const start=mid+a.half*(i*2/sections-1),end=start+2*a.half/sections
        const y=arch(start),h=arch(end)
        const section=(offset:number,dy:number):[XYZ,XYZ]=>[[x+offset,y+dy,start],[x+offset,h+dy,end]]
        const [l0,l1]=section(-.346,.4),[r0,r1]=section(.346,.4)
        const [u0,u1]=section(-.346,-.4),[v0,v1]=section(.346,-.4)
        q.face(l0,l1,r1,sun,r0)
        q.face(u0,v0,v1,shadow,u1)
        q.face(u0,u1,l1,ochre,l0)
        q.face(v0,r0,r1,ochre,v1)
        for(const side of [-1,1]){
          const [p,t]=section(side*.373,.286)
          const [f,g]=section(side*.373,.049)
          const [k,m]=section(side*.364,-.228)
          const [j,l]=section(side*.364,-.343)
          if(side>0){
            lights.face(f,p,t,edge,g)
            d.face(j,k,m,shadow,l)
          }else{
            lights.face(f,g,t,edge,p)
            d.face(j,l,m,shadow,k)
          }
        }
      }
      for(const [i,{z,top,base,tie}] of posts.entries()){
        const h=top-base-.78,c=base+.74+h/2
        q.box(x,c,z,.468,h,.43,ochre)
        q.box(x,base+.925,z,.608,.35,.64,sun)
        for(const side of [-1,1]){
          const u=x+side*.245
          d.box(u,c,z,.036,h-.296,.218,shadow)
          lights.box(u+side*.023,c,z,.052,h-.371,.128,tones[(i+2)%4])
        }
        if(!tie||x)continue
        q.box(0,top-.045,z,a.outer*2,.538,.445,sun)
        for(const side of [-1,1]){
          if(i%3===1){
            const u=side*a.outer/2
            q.box(u,top-.351,z,1.52,.158,.39,0x554e40)
            lights.box(u,top-.441,z,1.38,.049,.304,0xffe2a1)
            w.lamp(u,top-.504,z,14.1,.86,1.86)
          }
          // Small haunches below the joint, visible from the carriageway.
          for(const u of [side*.61,side*(a.outer-.61)])
            q.box(u,top-.361,z,1.02,.314,.414,ochre,0,0,Math.sign(u)*(Math.abs(u)<1?.27:-.27))
        }
      }
    }
  }
  // Unlit LED channels read as metal in daylight, including on the approach.
  const strips=new T.MeshBasicMaterial({vertexColors:true})
  strips.onBeforeCompile=shader=>{
    shader.uniforms.night=afterDark
    shader.fragmentShader='uniform float night;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      diffuseColor.rgb=mix(vec3(.241,.235,.173),2.83*diffuseColor.rgb,night);
    `)
  }
  const glow=lights.mesh(strips,false,false)
  glow.userData.noCast=true
  w.world.add(glow,b.centre.x,b.centre.z,650)
}

// The 404 bus crosses between the planted centre strip and a pale parapet.
// All elevations are local to the arched deck, including the bases of the lamps.
function medianGarden(w:TownBuilder,b:Bridge,n:number){
  const {span,height,median}=b,step=span/n,q=w.base
  const rnd=randomGenerator(7622)
  const slots=Math.round(span/32)
  for(let i=0;i<n;i++){
    const a=i*step-span/2,z=a+step/2
    const h=height(z),rise=height(a+step)-height(a)
    const rx=-Math.atan2(rise,step),l=Math.hypot(step,rise)
    q.box(0,h+.231,z,median-.044,.514,l+.026,0x928474,0,rx)
    q.box(0,h+.512,z,median-.49,.166,l+.024,0x485637,0,rx)
    for(const side of [-1,1]){
      const x=side*(median/2-.342)
      q.box(x,h+.364,z,.679,.612,l+.018,0xc0af99,0,rx)
      q.box(x,h+.682,z,.718,.088,l-.018,0xcdc0ae,0,rx)
      w.detail.box(x+side*.337,h+.146,z,.018,.118,l+.012,0x877b65,0,rx)
      // Rain streaks soften the joint below the concrete cap.
      const end=side*(median/2+.007)
      for(let k=0;k<5;k++){
        const t=rnd(-1.42,1.42),y=h+rise*t/step
        const r=side*rnd(.017,.161),dy=rnd(.042,.389)
        w.detail.face([end,y+.644,z+t-r],[end,y+.636,z+t+r],
          [end,y+.635-dy,z+t+r*.21],0x908373,[end,y+.622-dy,z+t-r*.23],0xc0af99)
      }
      if(i%4===2)w.detail.box(x+side*.345,h+.524,z,.022,.085,.193,0xe7b747,0,rx)
    }
    const rndHeight=rnd(1.047,1.15)
    // Individual clipped crowns over a shorter, continuous underplanting.
    w.local(0,h+.511,z,Math.PI/2,()=>{
      hedge(w,0,0,0,step*.68,1.76,rndHeight,78553+i)
    })
    if(i>0){
      w.local(0,height(a)+.497,a,Math.PI/2,()=>hedge(w,0,0,0,1.45,1.73,rnd(.434,.689),6529+i))
    }
  }
  for(let i=0;i<slots;i++){
    const z=span*((i+.5)/slots-.5),h=height(z)
    const metal=0x7b8080
    q.cyl(0,h+5.53,z,.111,10.1,metal,8,.73)
    q.cyl(0,h+10.125,z,.173,.174,0x596267,8)
    q.rod([0,h+10.413,z],[0,h+11.578,z],.061,metal,7,.28)
    for(const side of [-1,1]){
      q.rod([0,h+10.132,z],[3.844*side,h+11.119,z],.073,metal,6,.58)
      q.box(3.615*side,h+11.11,z,.985,.149,.333,0x5d6669,0,0,.142*side)
      w.layer('bulbs').box(3.68*side,h+11.036,z,.818,.038,.296,0xffefcb,0,0,.142*side)
      w.lamp(3.68*side,h+10.953,z,17.4,.907,3.63)
      w.detail.rod([.276*side,h+7.577,z],[.276*side,h+9.924,z],.036,0xb7bab4,6)
      w.detail.rod([.276*side,h+7.577,z],[0,h+7.495,z],.036,metal,5)
    }
  }
  // The eastbound lane board and cameras hang from the end of the planter.
  const gantry=span/2-4.33
  w.local(0,height(gantry),gantry,0,()=>{
    const steel=0xa0a6a3,d=w.detail
    q.cyl(0,3.747,0,.158,7.495,steel,10,.791)
    q.box(-6.674,7.129,0,13.527,.216,.263,steel)
    d.rod([0,7.473,0],[-3.41,7.157,0],.052,0x7d8483,6)
    for(const x of [-2.14,-3.57,-8.149,-10.079,-11.976]){
      d.cyl(x,7.267,0,.052,.377,steel,6)
      d.box(x,7.458,-.028,.219,.188,.456,0xc7c9bc,0,-.292)
      d.box(x,7.4,-.25,.167,.154,.024,0x292f31,0,-.292)
    }
    q.box(-6.23,7.101,-.206,2.218,1.321,.113,0xb9bcbc)
    q.box(-6.23,7.101,-.272,2.158,1.265,.022,0x224987)
    for(let j=-1;j<=1;j++){
      const x=-6.23+j*.667
      d.box(x,7.01,-.287,.076,.748,.016,0xf4f0df)
      for(const side of [-1,1])d.box(x+side*.1,7.303,-.289,.064,.335,.016,0xf4f0df,0,0,side*.656)
      if(j===1)d.box(x+.136,7.036,-.29,.316,.064,.016,0xf4f0df,0,0,.604)
      if(j<1)for(const t of [-.37,0,.37])d.box(x+.331,7.101+t,-.29,.028,.203,.016,0xf4f0df)
    }
  })
  for(const side of [-1,1]){
    const z=side*(span/2+.003)
    for(let i=-4;i<=4;i++)q.box(i*.39,.358,z,.39,.576,.034,i%2?0xcab470:0x403e38)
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
      if(b.arches)beijing(w,b,n)
      else if(b.median)medianGarden(w,b,n)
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
          if(b.arches){
            q.box(side,h+1.096,z,.201,.134,l+.025,0xe6d3a6,0,rx)
            for(let k=0;k<9;k++){
              const u=a+k*step/9
              q.box(side,height(u)+.624,u,.137,.873,k?.105:.221,0xdac498)
            }
          }else if(b.median){
            q.box(side,h+.627,z,.139,.814,l-.091,0xc5bcb2,0,rx)
            q.box(side,h+1.086,z,.248,.146,l+.027,0xe0d6c4,0,rx)
            for(let k=0;k<3;k++){
              const at=a+k*step/3
              q.box(side,height(at)+.659,at,.216,.933,.164,0xd6cbbc)
            }
          }else{
            q.box(side,h+1.163,z,.13,.092,l+.02,0x737e7b,0,rx)
            for(const y of [.33,.57,.884])q.box(side,h+y,z,.067,.066,l+.009,0x808b89,0,rx)
          }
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
        if(!b.median)for(let z=-span/2;z<=span/2;z+=2.118)q.box(side,height(z)+.676,z,.133,.97,.142,0x969d99)
        if(rail)continue
        if(steel)arches(w,b,s)
        if(name==='北京桥'||name==='化州大桥'&&s>0)curtain(world,b,s)
        if(!b.median)for(let i=9;i<span-7;i+=28.7){
          const z=i-span*.5,x=side-s*(steel?1.57:.49)
          w.prop('city-street-lamp',x,z,-s*Math.PI*.5,1,187,height(z))
          w.lamp(x-s*2.75,height(z)+8.998,z,15,.91,3.2)
        }
        const z=s*span*.479,x=b.arches?s*b.arches.outer:side-s*1.09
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
    w.flush(centre.x,centre.z,667,b.median?195:153)
  }
}
