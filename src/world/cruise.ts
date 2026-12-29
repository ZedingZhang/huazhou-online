import * as T from 'three'
import { bridgeRoom, cameraReach, riverLevel } from '../game/boating.ts'
import type { Cruise } from '../game/cruise.ts'
import { damp, distance, type Point } from '../game/math.ts'
import { Batch, canvasTexture, shade, type XYZ } from './geometry.ts'
import { Wake } from './wake.ts'
import { Person } from './people.ts'
import { seconds } from './air.ts'

const lacquer=0x7e321e,dark=0x401b19,brass=0xe1a763,slate=0x394654,edge=0x81939c,blue=0x153dff
const stations=[[-8.66,1.29],[-8.44,1.62],[-7.6,1.85],[-5.56,1.96],[5.56,1.96],[7.6,1.85],[8.44,1.62],[8.66,1.29]]

// Bent gunwales and rubbing strakes. Local +Z points towards the bow.
function hull(b:Batch,light:Batch){
  for(let i=1;i<stations.length;i++){
    const [z,w]=stations[i],[a,r]=stations[i-1]
    b.face([-r,.61,a],[-w,.61,z],[w,.61,z],0x9b4c2d,[r,.61,a])
    for(const s of [-1,1]){
      b.face([s*r*.87,-.25,a],[s*w*.87,-.25,z],[s*w,.6,z],dark,[s*r,.6,a],lacquer)
      for(const [y,k,c] of [[.097,.927,dark],[.49,1,0x16191f],[.564,1,brass]]){
        b.rod([s*r*k,y,a],[s*w*k,y,z],y===.564?.015:.048,c)
      }
      light.rod([s*(r+.008),.61,a],[s*(w+.008),.61,z],.025,blue)
    }
  }
  for(const s of [-1,1]){
    b.box(0,.27,s*8.65,2.57,.68,.08,dark)
    b.box(0,.556,s*8.69,2.63,.061,.06,brass)
    light.box(0,.61,s*8.69,2.65,.058,.052,blue)
    for(let j=-8;j<=8;j++)b.box(j*.161,.609,s*7.14,.155,.018,2.99,shade(0x95402b,.8+(j*71%5)*.05))
    for(const z of [-4.81,4.81]){
      b.hoop(s*1.986,.315,z,.239,.078,0x202026,Math.PI/2)
      b.rod([s*2,.56,z],[s*1.82,.86,z],.017,0xd9b88a)
    }
  }
}

function railing(b:Batch,x:number,y:number,z:number,width:number,yaw:number,count:number){
  b.at(x,y,z,yaw,()=>{
    for(const h of [.14,.427,.786])b.box(0,h,0,width,.045,.041,lacquer)
    const step=width/count
    for(let i=0;i<=count;i++){
      const u=i*step-width*.5
      b.box(u,.43,0,.077,.86,.077,lacquer)
      b.box(u,.804,0,.084,.023,.084,brass)
      if(i===count)continue
      const cx=u+step*.5
      for(const s of [-1,1]){
        b.box(cx+s*step*.26,.565,0,.035,.277,.028,lacquer)
        b.box(cx+s*step*.13,.29,0,.031,.275,.032,lacquer)
      }
      b.box(cx,.69,0,step*.55,.032,.033,lacquer)
    }
  })
}

// Five glazed bays, fretwork below each sill, sliding shutters and open
// landings at both ends. The three middle bays carry a railed sun deck.
function cabin(b:Batch,light:Batch,led:Batch){
  b.box(0,2.735,0,3.54,.139,11.49,0x7a391f)
  for(const s of [-1,1]){
    const x=s*1.72
    b.box(x,1.002,0,.125,.792,11.37,lacquer)
    b.box(x,2.542,0,.142,.34,11.37,dark)
    for(const y of [.793,1.262,2.419,2.635])b.box(s*1.799,y,0,.04,.03,11.41,brass)
    for(let i=0;i<=5;i++){
      const z=(i-2.5)*2.26
      b.box(x,1.655,z,.197,2.095,.163,dark)
      led.box(s*1.837,1.645,z,.036,2.043,.051,0xffffff)
      if(i===5)continue
      const mid=z+1.13
      b.box(s*1.798,1.034,mid,.035,.416,1.996,dark)
      for(let j=-4;j<=4;j++){
        b.box(s*1.82,1.028,mid+.205*j,.022,.224,.224,brass,0,.785)
        b.box(s*1.829,1.028,mid+.205*j,.023,.174,.174,dark,0,.785)
        b.box(s*1.801,2.532,mid+.207*j,.024,.079,.079,brass,0,.785)
      }
      for(const y of [1.38,2.361])b.box(x,y,mid,.171,.072,2.26,lacquer)
      const pane=mid+(i%2?.381:-.498)
      for(const dz of [-.52,.52])b.box(x,1.879,pane+dz,.097,.964,.062,0xb7562d)
      b.box(x,2.309,mid,.13,.099,2.071,0xbd8849)
      light.box(s*1.224,2.656,mid,.434,.037,.154,0xffd28f)
    }
    for(const x of [-1.093,1.093]){
      b.box(x,1.007,s*5.65,1.248,.784,.144,lacquer)
      b.box(x,2.544,s*5.65,1.248,.355,.137,dark)
      b.box(x,1.029,s*5.73,1.02,.303,.024,brass)
      b.box(x,1.029,s*5.744,.953,.251,.024,dark)
      b.box(x,1.871,s*5.65,.052,1.04,.09,lacquer)
    }
    for(const dx of [-1,1]){
      b.box(dx*.453,1.665,s*5.65,.13,2.081,.161,lacquer)
      railing(b,dx*.948,.61,s*8.41,.994,0,1)
      railing(b,dx*1.566,.61,s*7.128,2.57,Math.PI/2+dx*s*.081,2)
      const x=dx*1.751,z=s*5.954
      b.cyl(x,2.592,z,.021,.323,brass)
      light.oval(x,2.35,z,.129,.176,.129,0xff2413)
      for(const y of [2.19,2.51])b.cyl(x,y,z,.066,.044,brass)
      b.cyl(x,2.11,z,.025,.131,0xc11f14)
    }
    b.rod([-.451,1.311,s*8.407],[0,1.199,s*8.407],.009,brass)
    b.rod([0,1.199,s*8.407],[.451,1.311,s*8.407],.009,brass)
    b.box(0,2.575,s*5.66,1.037,.251,.164,lacquer)
    b.hoop(s*1.102,1.051,s*5.834,.331,.083,0xda401c)
    for(const sign of [-1,1])b.box(s*1.102+sign*.331,1.051,s*5.834,.161,.121,.163,0xe8dec3)
  }
  // Wheelhouse, instrument box and brass wheel just behind the end lights.
  b.box(-1.013,1.019,5.22,.783,.85,.403,0x672719)
  b.box(-1.013,1.468,5.22,.818,.127,.439,0x292226)
  b.rod([-1.013,1.635,4.945],[-1.013,1.4,5.22],.026,dark)
}

function roofs(b:Batch,light:Batch){
  b.box(0,2.842,0,3.14,.156,7.16,slate)
  for(const s of [-1,1]){
    b.box(s*1.739,2.763,0,.678,.132,6.724,slate,0,0,-s*.317)
    for(let j=-18;j<=18;j++){
      const z=j*.178
      b.rod([s*1.457,2.918,z],[s*2.078,2.711,z],.036,edge,6)
    }
    light.box(s*2.074,2.667,0,.045,.042,6.723,blue)
    railing(b,s*1.433,2.877,0,6.396,Math.PI/2,6)
    railing(b,0,2.877,s*3.19,2.885,0,3)

    // Sweep up at all four corners and carry the blue line round the gables.
    const roof=(u:number,v:number):XYZ=>[
      u*2.064,2.766+.581*(1-Math.abs(v))**1.74+.178*(u*v)**4,s*4.723+v*1.521,
    ]
    b.box(0,2.73,s*4.723,4.051,.112,3.018,slate)
    for(let i=-12;i<12;i++)for(let j=-5;j<5;j++){
      const u=i/12,v=j/5
      const a=roof(u,v),c=roof(u,v+.2),d=roof(u+1/12,v+.2),e=roof(u+1/12,v)
      b.face(a,c,d,slate,e)
      b.rod(a,c,.03,i%3?0x566477:0x455668,5)
      if(!j)b.rod(a,e,.075,edge,7)
      if(i===-12||i===11){
        const p=i===-12?a:e,q=i===-12?c:d
        b.face(p,q,[q[0],2.673,q[2]],slate,[p[0],2.673,p[2]])
        light.rod(p,q,.042,blue)
      }
      if(j===-5||j===4){
        const p=j<0?a:c,q=j<0?e:d
        b.face(p,q,[q[0],2.667,q[2]],slate,[p[0],2.667,p[2]])
        light.rod(p,q,.031,blue)
      }
    }
  }
}

function reflectedLight(color:T.Color){
  const glow=new T.Mesh(new T.PlaneGeometry(24,31),new T.ShaderMaterial({
    uniforms:{clock:seconds,strip:{value:color}},
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`varying vec2 v;
      void main(){
        v=position.xy;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`varying vec2 v;
      uniform float clock;
      uniform vec3 strip;
      float noise(vec2 a){
        vec3 p=fract(a.xyx*.1031);
        p+=dot(p,p.yzx+33.33);
        return fract((p.x+p.y)*p.z);
      }
      void main(){
        vec2 p=abs(v);
        float wash=sin(v.x*6.+v.y*11.+clock*2.8)*sin(v.y*18.-v.x*4.-clock*1.843);
        float wave=noise(floor(v*vec2(21.,10.)+vec2(wash-clock*2.,wash)));
        wave=smoothstep(.15,.92,wave+.15*wash);
        float d=length(max(vec2(.0),p-vec2(1.87,7.68)));
        float rim=1.-smoothstep(.04,2.4,d);
        float fall=exp(-d*.37)*(1.-smoothstep(5.,9.4,d));
        float post=(1.-smoothstep(.0,1.08,abs(mod(v.y+wash*.43,2.26)-1.13)))*(1.-smoothstep(5.47,7.64,p.y));
        vec3 c=strip*(.11+.37*post)+vec3(.016,.104,.76)*rim;
        gl_FragColor=vec4(c,fall*(.057+.42*wave*wave));
        #include <colorspace_fragment>
      }`,
  }))
  glow.rotation.x=-Math.PI/2
  glow.position.y=riverLevel+.023
  return glow
}

function launch(){
  const root=new T.Group()
  root.name='鉴江一号'
  const b=new Batch(),light=new Batch(),led=new Batch(),letters=new Batch()
  hull(b,light);cabin(b,light,led);roofs(b,light)
  const paint=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  // Cabin lighting stays fixed to the local frame as the boat turns.
  paint.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 deck;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      deck=position;
    `)
    s.fragmentShader='varying vec3 deck;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      float inside=(1.-smoothstep(1.49,1.82,abs(deck.x)))*(1.-smoothstep(5.6,6.,abs(deck.z)));
      float roof=smoothstep(2.49,2.88,deck.y);
      float lantern=1.-smoothstep(.06,1.85,length(vec3(abs(deck.x)-1.75,deck.y-2.35,abs(deck.z)-5.95)));
      vec3 glow=mix(vec3(.29,.19,.14)+inside*vec3(.74,.51,.37),vec3(.17,.22,.34),roof);
      float lamp=cos(deck.z*2.78)*.5+.5;
      float grain=.947+.057*sin(deck.y*126.+4.*sin(1.7*deck.z+deck.x*8.))+.052*sin(deck.x*167.+deck.z*2.);
      float floorLight=1.-smoothstep(.618,.694,deck.y);
      float slat=cos(deck.x*255.+5.12*sin(deck.x*87.+deck.z*2.339)+1.13*sin(deck.z*6.));
      grain+=inside*floorLight*(.103*slat+.084*cos(deck.z*11.+deck.x*28.));
      float ao=mix(.54,1.,smoothstep(.61,1.18,deck.y))*(.68+.32*lamp);
      float chair=1.-smoothstep(.21,.6,abs(mod(deck.z+.607,1.214)-.607));
      float aisle=1.-smoothstep(.3,.55,abs(deck.x));
      ao*=1.-.56*chair*inside*(1.-aisle)*floorLight;
      outgoingLight+=inside*floorLight*aisle*vec3(.096,.054,.025)*(.57+.43*lamp);
      outgoingLight+=diffuseColor.rgb*(glow+lantern*vec3(1.71,.62,.19));
      outgoingLight*=grain*mix(ao,1.,roof);
      #include <opaque_fragment>
    `)
  }
  const strips=new T.MeshBasicMaterial({color:0x40ff94})
  root.add(b.mesh(paint,false),light.mesh(new T.MeshBasicMaterial({vertexColors:true,color:new T.Color(4,4,4)}),false,false),
    led.mesh(strips,false,false))
  const map=canvasTexture(512,96,ctx=>{
    ctx.font='bold 84px "Microsoft YaHei",sans-serif'
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#fce7be'
    for(const [i,c] of Array.from(root.name).entries())ctx.fillText(c,64+128*i,48)
  })
  for(const s of [-1,1])for(const z of [-3.33,3.33])letters.plane(s*1.968,.311,z,1.364,.244,0xffffff,s*Math.PI/2)
  root.add(letters.mesh(new T.MeshBasicMaterial({map,alphaTest:.38}),false,false))
  return {root,strips,paint,glow:reflectedLight(strips.color)}
}

// Build the timber floor, blinds and carved chair backs only on approach.
function interior(model:ReturnType<typeof launch>){
  const b=new Batch(),board=new Batch(),rim=new Batch(),panes=new Batch()
  for(let i=-10;i<=10;i++)for(let j=-2;j<=2;j++){
    b.box(i*.157,.61,j*2.229,.154,.019,2.218,shade(0x9c4b26,.96+.194*Math.cos(i*41+j*7)))
  }
  for(const s of [-1,1]){
    b.box(s*.437,.634,0,.05,.033,10.87,brass)
    for(let i=-2;i<=2;i++){
      const z=i*2.26,n=5+(i+2)%3*3
      for(let j=0;j<n;j++)
        b.box(s*1.607,2.347-j*.025,z,.032,.021,1.933,j%2?0xb88d56:0xd4a365)
      for(const side of [-1,1])b.box(s*1.587,2.358-n*.012,z+side*.617,.026,n*.026,.02,0x70543d)
      panes.plane(s*1.72,1.864,z+(i%2?.381:-.498),1.04,.936,0xffffff,s*Math.PI/2)
    }
    for(let i=-3;i<=3;i++){
      board.plane(s*1.042,1.325,i*1.214-.268,.264,.264,0xffffff,Math.PI)
      b.at(s*1.042,.624,i*1.214,0,()=>{
        b.box(0,.39,0,1.062,.098,.463,lacquer)
        b.box(0,.657,-.237,.711,.071,.059,lacquer)
        b.box(0,.619,-.237,.337,.544,.048,0x752914)
        b.box(0,.922,-.237,1.035,.087,.074,dark)
        for(const side of [-1,1]){
          const x=side*.478
          b.box(x,.635,-.237,.065,.622,.061,dark)
          b.box(side*.184,.646,-.237,.033,.548,.061,dark)
          b.box(side*.334,.657,-.237,.026,.528,.056,lacquer)
          for(const y of [.522,.815]){
            b.box(side*.334,y,-.237,.274,.026,.039,lacquer)
            b.box(side*.334,y,-.237,.107,.107,.044,dark,0,0,Math.PI/4)
          }
          for(const z of [-.196,.192])b.box(x,.184,z,.064,.365,.077,dark)
          b.box(x,.485,.194,.059,.273,.059,dark)
          b.box(x,.626,0,.066,.068,.475,dark)
        }
      })
    }
  }
  const map=canvasTexture(192,192,c=>{
    c.beginPath();c.arc(96,96,88,0,Math.PI*2)
    c.lineWidth=8;c.strokeStyle='#5f2014';c.stroke()
    c.font='bold 137px "KaiTi","Microsoft YaHei",sans-serif'
    c.textAlign='center';c.textBaseline='middle'
    c.fillStyle='#552016';c.fillText('福',96,100)
    c.fillStyle='#b96a3e';c.fillText('福',96,96)
  })
  rim.hoop(0,0,0,.19,.021,brass)
  for(let i=0;i<4;i++)rim.rod([0,0,0],[.19*Math.cos(i*1.571),.19*Math.sin(i*1.571),0],.014,brass)
  const wheel=rim.mesh(new T.MeshLambertMaterial({vertexColors:true,emissive:0x774010}),false)
  wheel.position.set(-1.013,1.635,4.945)
  const glass=new T.MeshStandardMaterial({color:0x7396be,roughness:.17,metalness:.48,
    opacity:.233,transparent:true,side:T.DoubleSide,depthWrite:false})
  const group=new T.Group()
  group.add(b.mesh(model.paint,false),board.mesh(new T.MeshBasicMaterial({map,alphaTest:.37}),false,false),
    wheel,panes.mesh(glass,false,false))
  model.root.add(group)
  return {group,wheel}
}

export class PaintedBoat{
  private wake=new Wake(8.56,1.836,8.71)
  private model?:ReturnType<typeof launch>
  private furnishings?:ReturnType<typeof interior>
  private posed=0
  private people:Person[]=[]
  private scene:T.Scene
  private arm=21
  private eye=new T.Vector3()
  constructor(scene:T.Scene){
    this.scene=scene
    scene.add(this.wake.mesh)
  }
  update(t:number,c:Cruise,eye:Point){
    const near=distance(c.position,eye)
    if(!c.active||near>460){
      if(this.model)this.model.root.visible=this.model.glow.visible=false
      this.wake.clear()
      return
    }
    if(!this.model){
      this.model=launch()
      this.scene.add(this.model.root,this.model.glow)
    }
    const {root,strips,glow}=this.model
    root.visible=glow.visible=true
    glow.position.x=c.position.x;glow.position.z=c.position.z
    glow.rotation.set(-Math.PI/2,c.heading,0,'YXZ')
    root.position.set(c.position.x,riverLevel+.023*Math.sin(t*1.37),c.position.z)
    root.rotation.set(.003*Math.sin(t*1.83),c.heading,.006*Math.cos(t*1.4),'YXZ')
    const k=.5+.5*Math.cos(.467*t)
    strips.color.setRGB(3.4*(1-k)**3+.027,3.7*k**3+.023,.069+.211*k)
    this.wake.update(t,c)
    if(near<92&&!this.people.length){
      this.furnishings=interior(this.model)
      for(const [style,x,z] of [[0,-1.013,4.543],[3,1.19,2.42],[5,-1.16,1.21],[1,1.15,-1.21],[4,-1.17,-2.43]]){
        const person=new Person(style,1,3,style)
        person.root.position.set(x,.62,z)
        this.people.push(person)
        root.add(person.root)
      }
    }
    if(!this.furnishings)return
    this.furnishings.group.visible=near<105
    this.furnishings.wheel.rotation.z=c.rudder*1.76
    this.eye.set(eye.x,1,eye.z)
    const dt=t-this.posed,animate=!this.posed||near<=28&&dt>.05
    for(const [i,person] of this.people.entries()){
      person.root.visible=near<105
      if(!person.root.visible)continue
      person.setDetail(this.eye,1,root.position)
      if(animate){
        person.animate(t,Math.min(.12,dt),{speed:0})
        if(i)person.sitOnBench(Math.sign(person.root.position.x)*(.8+.38*Math.sin(t*.65+i*1.69)))
        else person.poseHelm(c.rudder)
      }
    }
    if(animate)this.posed=t
  }
  frameCamera(cam:T.PerspectiveCamera,c:Cruise,dt:number){
    const {position:p,heading,view,yaw,pitch}=c
    const a=heading-yaw,dx=Math.sin(a),dz=Math.cos(a)
    if(view==='follow'){
      const d=cam.aspect<1?26:20
      const free=cameraReach(p,-dx*d,-dz*d)*d
      this.arm=Math.min(free,damp(this.arm,d,4,dt))
      const x=p.x-dx*this.arm,z=p.z-dz*this.arm
      const limit=Math.min(bridgeRoom({x,z}),bridgeRoom(p),bridgeRoom({x:(x+p.x)/2,z:(z+p.z)/2}))
      cam.position.set(x,riverLevel+Math.min(2.24+Math.tan(pitch)*this.arm,limit-.12),z)
      cam.lookAt(p.x,riverLevel+1.64,p.z)
    }else{
      cam.position.set(0,2.166,view==='cabin'?-4.72:6.488)
      this.model!.root.localToWorld(cam.position)
      cam.lookAt(cam.position.x+dx,cam.position.y-Math.tan(pitch),cam.position.z+dz)
    }
    cam.updateMatrixWorld()
  }
}
