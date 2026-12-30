import * as T from 'three'
import { projectedLight, projectors } from './headlights.ts'
import { wetUniforms, wetLibrary, wetAsphalt } from './wet.ts'
import { plans, roomVertex, roomFragment } from './indoorLight.ts'
import { skyline,sunlight,distantShadow } from './skyline.ts'
import { facadeFragment,windowLight } from './facade.ts'
import { texture } from './assets.ts'
import { obstaclesNear } from '../game/physics.ts'
import { type Point } from '../game/math.ts'

import { size, range, local, map, center, afterDark, lightUniforms, lightShader } from './lightTile.ts'
export { afterDark } from './lightTile.ts'

const headlight={value:new T.Vector4()}
const lampAim={value:new T.Vector4()}
export function riderLight(p:Point,floor:number,heading:number,slope:number,braking:boolean,enabled:boolean,vehicle:'scooter'|'bicycle'|'car'='scooter'){
  // Hold the same shader when the rider mounts. The projector is shared by
  // asphalt, markings, curbs, walls and characters, including on bridges.
  const car=vehicle==='car',offset=car?2.35:vehicle==='bicycle'?.693:0
  headlight.value.set(p.x+Math.sin(heading)*offset,floor+(offset?.752:1.095)+slope*offset,p.z+Math.cos(heading)*offset,enabled?(car?2:1):0)
  lampAim.value.set(Math.sin(heading),slope,Math.cos(heading),braking?1:0)
}

export function townLight<M extends T.MeshStandardMaterial|T.MeshLambertMaterial>(m:M,lit:'normal'|'windows'|'block'|'store'|'stone'|'historic'|'glass'|'road'|'interior'|'actor'|'plate'|'polished'|'garage'='normal'){
  const before=m.onBeforeCompile
  m.onBeforeCompile=(s,r)=>{
    before.call(m,s,r)
    Object.assign(s.uniforms,lightUniforms,projectors)
    s.uniforms.heightField=skyline;s.uniforms.solar=sunlight
    if(lit==='stone'||lit==='historic'||lit==='interior'){
      s.uniforms.masonry={value:texture('concrete_wall_004')}
      s.fragmentShader='uniform sampler2D masonry;\n'+s.fragmentShader.replace('#include <map_fragment>',`
        #include <map_fragment>
        vec3 p=streetPos*.27;
        vec3 g=abs(normalize(cross(dFdx(p),dFdy(p))));
        g/=max(.0001,g.x+g.y+g.z);
        float dust=dot(g,vec3(texture2D(masonry,p.zy).g,texture2D(masonry,p.xz).g,texture2D(masonry,p.xy).g));
        float aggregate=texture2D(masonry,(p.xy+p.zz)*4.77).r;
        diffuseColor.rgb*=mix(vec3(1.),vec3(clamp(.334+1.87*dust+.724*aggregate,.336,1.287)),${lit==='interior'?'.193':'1.'});
      `)
    }
    if(lit==='plate'){
      // Use the same geometry for every parked vehicle, with a different
      // sampling rectangle for each instance. The lamp follows the rear mount.
      s.vertexShader=`attribute float lamp;
        varying float plateLamp;
        #ifdef USE_INSTANCING
          attribute vec4 plateTile;
        #endif
      `+s.vertexShader.replace('#include <uv_vertex>',`
        #include <uv_vertex>
        plateLamp=lamp;
        #ifdef USE_INSTANCING
          vMapUv=plateTile.xy+uv*plateTile.zw;
        #endif
      `)
      s.fragmentShader='varying float plateLamp;\n'+s.fragmentShader
    }
    if(lit==='block'){
      s.uniforms.residences={value:texture('apartments')}
      s.uniforms.roofTex={value:texture('concrete_wall_004')}
      s.vertexShader='attribute float building;varying float roof,vBuilding;\n'+s.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        roof=normal.y;vBuilding=building;
      `)
      s.fragmentShader='varying float roof,vBuilding;uniform sampler2D roofTex,residences;\n'+
        s.fragmentShader.replace('#include <map_fragment>',facadeFragment)
    }
    s.uniforms.headlight=headlight;s.uniforms.lampAim=lampAim
    s.vertexShader='varying vec3 streetPos;\n'+s.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      vec4 localPosition=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        localPosition=instanceMatrix*localPosition;
      #endif
      streetPos=(modelMatrix*localPosition).xyz;
    `)
    if(lit==='road'||lit==='polished'){
      Object.assign(s.uniforms,wetUniforms())
      s.fragmentShader=wetLibrary+s.fragmentShader
    }
    if(lit==='interior'){
      s.uniforms.plans=plans
      s.vertexShader='uniform vec4 plans[4];varying vec4 room;\n'+s.vertexShader.replace(
        'streetPos=(modelMatrix*localPosition).xyz;',
        'streetPos=(modelMatrix*localPosition).xyz;'+roomVertex)
      s.fragmentShader='varying vec4 room;\n'+s.fragmentShader
    }
    s.fragmentShader=projectedLight+lightShader+'varying vec3 streetPos;uniform sampler2D heightField;uniform vec3 solar;uniform vec4 headlight,lampAim;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      ${distantShadow}
      vec3 info=localLight(streetPos.xz);
      outgoingLight*=1.-.64*info.g*(1.-smoothstep(.02,1.85,streetPos.y));
      float falloff=1.-smoothstep(1.55,8.,streetPos.y);
      outgoingLight+=(info.r*vec3(.96,.621,.325)+info.b*vec3(.086,.061,.041))*dark*falloff*diffuseColor.rgb;
      ${lit==='road'?wetAsphalt:lit==='polished'?`
      // The atrium shares the street's planar reflection, but its sealed
      // tile floor stays dry. Fade to the polished stone at the image edge.
      outgoingLight+=diffuseColor.rgb*vec3(.45,.392,.321)*(.87+.3*dark);
      vec2 cell = abs(fract(mat2(.8315,.5556,-.5556,.8315)*streetPos.xz*.83333)-.5);
      outgoingLight*=1.-.095*smoothstep(.485,.5,max(cell.x,cell.y))*(1.-smoothstep(9.,24.,farDistance));
      if(useMirror>.5&&abs(streetPos.y-mirrorFloor)<.11){
        vec4 proj=mirrorMatrix*vec4(streetPos,1.);
        vec2 uv=proj.xy/max(.001,proj.w)*.5+.5;
        float fade=1.-smoothstep(.402,.496,max(abs(uv.x-.5),abs(uv.y-.5)));
        vec3 reflection=textureLod(reflectedRoad,clamp(uv,.005,.995),1.13).rgb;
        outgoingLight=mix(outgoingLight,reflection,.295*fade*step(.0,proj.w));
      }
      `:''}
      ${lit==='garage'?`
      // Repeating pools under the strip fixtures. Street illumination and
      // the sun have little reach below the decks, even at midday.
      vec2 plan=mat2(-.8315,.5556,-.5556,-.8315)*(streetPos.xz-vec2(-2624.,184.));
      float along=abs(fract((plan.x+120.)/9.+.5)-.5)*9.;
      float crossLane=min(abs(plan.y+13.),min(abs(plan.y-10.82),min(abs(plan.y+29.47),abs(plan.y-26.55))));
      float pool=1.-smoothstep(.3,7.,length(vec2(along,crossLane*.76)));
      float bounce=.47+.46*pool+.11*normal.y;
      outgoingLight=.24*outgoingLight+diffuseColor.rgb*bounce*vec3(.98,1.02,1.03);
      `:''}
      if(trafficLights>0&&farDistance<64.){
        outgoingLight+=dark*castTraffic(streetPos,inverseTransformDirection(normal,viewMatrix),diffuseColor.rgb);
      }
      if(headlight.w>0.){
        vec3 delta=streetPos-headlight.xyz;
        float f=dot(delta.xz,lampAim.xz);
        float side=delta.x*lampAim.z-delta.z*lampAim.x;
        if(f>.52&&f<19.&&dark>.01){
          float slope=delta.y-f*lampAim.y;
          bool pair=headlight.w>1.5;
          vec2 projected=vec2(pair?abs(side)-.67:side,slope*1.85+f*(pair?.231:.342))/(f*.455+.21);
          float beam=1.-smoothstep(.07,1.,dot(projected,projected));
          float cutoff=(1.-smoothstep(-.09,.06,slope/(f+.1)))*(1.-smoothstep(11.,19.,f));
          float cone=beam*cutoff*dark/(1.+.039*f*f);
          outgoingLight+=cone*vec3(3.27,3.04,2.57)*(diffuseColor.rgb+.014);
        }
        if(headlight.w>1.5&&f< -4.7&&f> -7.5){
          vec3 v=vec3(abs(side)-.69,delta.y+.545-f*lampAim.y,f+5.28);
          float glow=max(0.,1.-dot(v,v)*.59);
          outgoingLight+=vec3(1.,.024,.006)*glow*glow*(.51*dark+2.09*lampAim.w)*diffuseColor.rgb;
        }else if(headlight.w<1.5&&f<-.64&&f> -3.1){
          vec3 v=delta+vec3(lampAim.x*1.19,.571,lampAim.z*1.19);
          float glow=max(0.,1.-dot(v,v)*.617)*smoothstep(.64,1.12,-f);
          outgoingLight+=vec3(1.,.018,.005)*glow*glow*(.42*dark+1.56*lampAim.w)*diffuseColor.rgb;
        }
      }
      ${lit==='plate'?`
        float incidence=max(0.,dot(normal,normalize(vViewPosition)));
        outgoingLight+=diffuseColor.rgb*(.032+.126*pow(incidence,6.));
        // Street, brake and head lights may overlap. Roll off highlights
        // against the ink colour before bloom, then add the small lamp.
        vec3 limit=.004+diffuseColor.rgb*.39;
        vec3 reflected=outgoingLight*limit/(limit+outgoingLight);
        reflected+=diffuseColor.rgb*plateLamp*plateLamp*vec3(.139,.126,.099);
        outgoingLight=mix(outgoingLight,reflected,dark);
      `:lit==='actor'?`
      // Compare the irradiance in the direction each surface faces. Store
      // light wraps around a shoulder without brightening the entire back.
      if(dark>.001){
        vec3 n=inverseTransformDirection(normal,viewMatrix);
        vec3 sideLight=localLight(streetPos.xz+n.xz*1.86);
        float bounce=clamp(.47*info.b+.74*(sideLight.b-info.b)+.54*sideLight.r,0.,1.);
        float up=max(0.,n.y);
        float rim=1.-abs(dot(normal,normalize(vViewPosition)));
        vec3 cloth=diffuseColor.rgb;
        outgoingLight+=dark*(
          cloth*vec3(.984,.763,.54)*(.024+.36*up*info.r+.387*bounce)
          +(cloth+.052)*vec3(.53,.684,.97)*(.034+.079*up)
          +(.039+.146*bounce)*rim*rim*mix(vec3(.398,.565,.87),vec3(1.,.72,.415),bounce)
        );
      }
      `:lit==='interior'?`
      ${roomFragment}
      `:lit==='historic'?`
      float h=streetPos.y;
      float tower=step(900.,streetPos.x);
      float archLight=smoothstep(.2,5.,h)*(.315+.35*pow(sin(h*1.23+.64),2.));
      float tier=fract((h-2.126)/4.344);
      float eaves=.276+.839*smoothstep(.16,.783,tier)+.198*pow(cos(h*.764),2.);
      float light=mix(archLight,eaves*smoothstep(.6,4.,h),tower);
      outgoingLight+=light*dark*diffuseColor.rgb*vec3(1.,.522,.221);
      `:lit==='glass'?`
      vec3 unit=floor((streetPos-vec3(1.,.2,1.))*vec3(.258,.288,.258));
      float occupied=step(.61,fract(sin(dot(unit,vec3(17.25,3.772,13.1)))*585.151));
      vec3 glow=mix(vec3(.9,.668,.321),vec3(.396,.572,.752),step(.78,fract(dot(unit,vec3(.153,.917,.447)))));
      outgoingLight+=dark*glow*(.019+.438*occupied)*(.29+3.6*diffuseColor.g);
      `:lit==='block'?windowLight:lit==='windows'?`
      vec3 block=floor(streetPos*vec3(.2,.3195,.2));
      float occupied=step(.709,fract(sin(dot(block,vec3(17.,1.23,6.4)))*298.994));
      vec2 moduleUV=fract(vMapUv*4.);
      float windowMask=smoothstep(.07,.132,moduleUV.y)*(1.-smoothstep(.804,.869,moduleUV.y));
      windowMask*=smoothstep(.053,.132,moduleUV.x)*(1.-smoothstep(.857,.935,moduleUV.x));
      float lumen=occupied*windowMask*max(0.,.128-diffuseColor.g)*smoothstep(.001,.029,diffuseColor.g)*1.75;
      outgoingLight+=dark*lumen*vec3(.98,.66,.39);
      `:lit==='store'?'outgoingLight+=dark*diffuseColor.rgb*vec3(.82,.74,.61);':''}
      #include <opaque_fragment>
    `)
  }
  m.customProgramCacheKey=()=>before.toString()+lit
  return m
}

export class Lights {
  private sources:{x:number,z:number,r:number,k:number}[]=[]
  private dots:number[]=[]
  private points?:T.Points
  private screen={value:720}
  source(p:T.Vector3,radius:number,power:number,glow:number) {
    if(glow>0)this.dots.push(p.x,p.y,p.z,glow)
    this.sources.push({x:p.x,z:p.z,r:radius,k:power})
  }
  finish(scene:T.Scene){
    const g=new T.BufferGeometry(),b=new T.InterleavedBuffer(new Float32Array(this.dots),4)
    g.setAttribute('position',new T.InterleavedBufferAttribute(b,3,0))
    g.setAttribute('diameter',new T.InterleavedBufferAttribute(b,1,3))
    const m=new T.ShaderMaterial({
      uniforms:{screenSize:this.screen,dark:afterDark},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      vertexShader:`
        attribute float diameter; uniform float screenSize; varying float fade;
        void main(){
          vec4 v=modelViewMatrix*vec4(position,1.);
          v.z+=.18;
          gl_Position=projectionMatrix*v;
          gl_PointSize=clamp(screenSize*diameter/max(-v.z,.4),3.,240.);
          fade=1.-smoothstep(264.,589.,-v.z);
        }`,
      fragmentShader:`
        uniform float dark; varying float fade;
        void main(){
          float d=length(gl_PointCoord-.5)*2.;
          float alpha=pow(max(1.-d,0.),3.)*.58+exp(-d*16.)*1.15;
          gl_FragColor=vec4(1.,.765,.475,dark*alpha*fade);
        }`
    })
    this.points=new T.Points(g,m)
    this.points.renderOrder=6
    scene.add(this.points)
  }
  update(p:Point,night:number){
    this.screen.value=innerHeight*Math.min(1.5,devicePixelRatio)
    afterDark.value=night
    if(this.points)this.points.visible=night>.008
    const at=center.value
    if(Math.abs(p.x-at.x)<24&&Math.abs(p.z-at.y)<24)return
    at.set(Math.round(p.x),Math.round(p.z))
    const ctx=local.getContext('2d')!,s=size/range
    ctx.resetTransform()
    ctx.fillStyle='#000';ctx.fillRect(0,0,size,size)
    ctx.setTransform(s,0,0,s,size/2-at.x*s,size/2-at.y*s)
    ctx.lineJoin='round'
    const minX=at.x-range*.51,maxX=at.x+range*.51,minZ=at.y-range*.51,maxZ=at.y+range*.51
    for(const o of obstaclesNear(p,range*.54)){
      if(o.kind==='water'||o.base>0||o.h<.1||o.x2<minX||o.z2<minZ||o.x1>maxX||o.z1>maxZ)continue
      const p=o.p
      ctx.beginPath();ctx.moveTo(p[0],p[1])
      for(let i=2;i<p.length;i+=2)ctx.lineTo(p[i],p[i+1])
      ctx.closePath()
      const rad=o.kind==='wall'?2.8:.91
      for(let i=6;i>=1;i--){
        ctx.lineWidth=i*rad*.34
        ctx.strokeStyle='rgba(0,243,0,'+(.03*(7-i)**1.21)+')'
        ctx.stroke()
      }
      ctx.fillStyle='#00cb00';ctx.fill()
    }
    ctx.globalCompositeOperation='lighter'
    for(const {x,z,r,k} of this.sources){
      const reach=2*r
      if(x<minX-reach||x>maxX+reach||z<minZ-reach||z>maxZ+reach)continue
      const grad=ctx.createRadialGradient(x,z,0,x,z,reach)
      grad.addColorStop(0,'#ff0085')
      grad.addColorStop(.25,'#690069')
      grad.addColorStop(.5,'#000047')
      grad.addColorStop(.75,'#00001a')
      grad.addColorStop(1,'#000000')
      ctx.globalAlpha=k
      ctx.fillStyle=grad
      ctx.fillRect(x-reach,z-reach,reach*2,reach*2)
    }
    ctx.globalAlpha=1
    ctx.globalCompositeOperation='source-over'
    map.needsUpdate=true
  }
}
