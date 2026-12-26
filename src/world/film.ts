import * as T from 'three'

// World-space radius, sampled in the depth of the rendered frame. This
// keeps contacts at feet, balconies and window recesses tied to real geometry.
const vertexShader=`
varying vec2 screenUv;
void main(){
  screenUv=uv;
  gl_Position=vec4(position.xy,0.,1.);
}`

const obscurance=`
varying vec2 screenUv;
uniform highp sampler2D depthTex;
uniform vec2 texel, focal, clipRange;
float viewDepth(vec2 uv){
  float d=textureLod(depthTex,uv,0.).x;
  return clipRange.x*clipRange.y/(clipRange.y-d*(clipRange.y-clipRange.x));
}
vec3 surface(vec2 uv){
  float z=viewDepth(uv);
  return vec3((2.*uv-1.)/focal,-1.)*z;
}
vec3 shortDelta(vec3 p, vec2 delta){
  vec3 a=surface(screenUv+delta)-p;
  vec3 b=p-surface(screenUv-delta);
  return abs(a.z)<abs(b.z)?a:b;
}
void main(){
  vec3 p=surface(screenUv);
  float z=-p.z;
  if(z>98.){
    gl_FragColor=vec4(1.,1.,0.,1.);return;
  }
  vec3 s=shortDelta(p,vec2(texel.x,0.));
  vec3 t=shortDelta(p,vec2(0.,texel.y));
  vec3 normal=normalize(cross(s,t));
  float radius=clamp(.602+.047*z,.62,2.71);
  float r2=radius*radius;
  vec2 rad=min(vec2(86.)*texel,radius*.5*focal/z);
  float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
  float a=noise*6.283185;
  vec2 ray=vec2(cos(a),sin(a));
  float sum=0.;
  mat2 rotate=mat2(-.737368,.67549,-.67549,-.737368);
  for(int i=0;i<14;i++){
    float k=(float(i)+noise+.63)/14.;
    vec2 uv=clamp(screenUv+ray*rad*(.032+.948*k*k),texel,1.-texel);
    vec3 q=surface(uv)-p;
    float l2=max(dot(q,q),.00003);
    float cosTheta=(dot(normal,q)-max(.006,.001*z))*inversesqrt(l2);
    float weight=max(0.,1.-l2/r2);
    sum+=max(0.,cosTheta-.068)*weight*weight;
    ray=rotate*ray;
  }
  float occlusion=min(.64,sum*.166)*(1.-smoothstep(46.,98.,z));
  gl_FragColor=vec4(1.-occlusion,min(1.,log2(z+1.)*.149),0.,1.);
}`

// Isolate small light sources before the blur so a single shop sign
// doesn't lift the entire street. Four bilinear taps cover a 4x4 footprint.
const collect=`
varying vec2 screenUv;
uniform sampler2D image;
uniform vec2 texel;
vec3 bright(vec2 offset){
  vec3 c=texture2D(image,screenUv+offset).rgb;
  return c*smoothstep(.227,.683,max(c.r,max(c.g,c.b)));
}
void main(){
  vec2 d=texel*vec2(1.,-1.);
  gl_FragColor=vec4(.25*(bright(texel)+bright(-texel)+bright(d)+bright(-d)),1.);
}`
const blur=`
varying vec2 screenUv;
uniform sampler2D source;
uniform vec2 axis;
void main(){
  vec3 sum=texture2D(source,screenUv).rgb*.196;
  for(int i=0;i<3;i++){
    float w=i==0?.299:i==1?.091:.012;
    vec2 d=axis*(i==0?1.407:i==1?3.31:5.18);
    sum+=w*(texture2D(source,screenUv+d).rgb+texture2D(source,screenUv-d).rgb);
  }
  gl_FragColor=vec4(sum,1.);
}`

const finish=`
varying vec2 screenUv;
uniform highp sampler2D depthTex;
uniform sampler2D image,shade,glow;
uniform vec2 texel,clipRange;
uniform float darkness;
uniform bool contacts,softenEdges;
float brightness(vec2 delta){
  return dot(textureLod(image,screenUv+delta,0.).rgb,vec3(.236,.687,.077));
}
// Gather along the edge tangent only at high local contrast. No extra
// render target, and the HUD is composited afterwards at native resolution.
vec3 antialias(vec3 center){
  vec2 d=.619*texel;
  float ne=brightness(d),sw=brightness(-d);
  d.y=-d.y;
  float se=brightness(d),nw=brightness(-d);
  float lo=min(min(ne,nw),min(sw,se));
  float hi=max(max(ne,nw),max(sw,se));
  vec2 tangent=vec2(ne+nw-sw-se,nw+sw-ne-se);
  float longest=max(abs(tangent.x),abs(tangent.y));
  float threshold=.007+.096*hi;
  if(hi-lo<threshold||longest<.009)return center;
  vec2 offset=texel*tangent*(.91/longest);
  vec3 pair=.5*(textureLod(image,screenUv+offset,0.).rgb+textureLod(image,screenUv-offset,0.).rgb);
  float k=smoothstep(threshold,threshold*3.,hi-lo);
  return mix(center,pair,.657*k);
}
void main(){
  float raw=contacts?texture2D(depthTex,screenUv).x:1.;
  float z=clipRange.x*clipRange.y/(clipRange.y-raw*(clipRange.y-clipRange.x));
  float ref=min(1.,log2(z+1.)*.149);
  vec3 color=texture2D(image,screenUv).rgb;
  if(softenEdges)color=antialias(color);
  float weight=.004,total=.004;
  if(contacts&&z<98.){
    for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
      vec2 gatherAO=textureLod(shade,screenUv+texel*vec2(i,j)*1.716,0.).rg;
      float k=1.-smoothstep(.002,.014,abs(gatherAO.g-ref));
      k*=1.-.159*float(i*i+j*j);
      weight+=k;
      total+=k*gatherAO.r;
    }
    float ao=total/weight;
    color*=mix(vec3(.11,.159,.207),vec3(1.),ao);
  }
  vec2 centered=screenUv-.5;
  float luma=dot(color,vec3(.213,.715,.072));
  vec3 base=mix(vec3(luma),color,1.-.068*(1.-darkness));
  // Lift sunlit stone without washing out shadows in the arcade.
  color=mix(base*vec3(.925,.956,.994),base*vec3(1.072,1.052,1.016),smoothstep(.01,.36,luma));
  if(contacts&&darkness>.014){
    vec3 flare=texture2D(glow,screenUv).rgb;
    color+=.232*darkness*flare*(1.-min(color,vec3(1.)));
  }
  color*=1.-.221*dot(centered,centered);
  gl_FragColor=vec4(color,1.);
  #include <colorspace_fragment>
}`

export class Film {
  private target=new T.WebGLRenderTarget(1,1,{
    colorSpace:T.SRGBColorSpace,depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType),samples:2,
    minFilter:T.LinearFilter,magFilter:T.LinearFilter,
  })
  private mask=new T.WebGLRenderTarget(1,1,{
    depthBuffer:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter,
  })
  private halo=new T.WebGLRenderTarget(1,1,{depthBuffer:false})
  private scratch=new T.WebGLRenderTarget(1,1,{depthBuffer:false})
  private size=new T.Vector2()
  private stage=new T.Scene()
  private screen=new T.OrthographicCamera(-1,1,1,-1,0,1)
  private inputs={
    texel:{value:new T.Vector2()},focal:{value:new T.Vector2()},clipRange:{value:new T.Vector2()},
    glow:{value:this.halo.texture},
    contacts:{value:true},softenEdges:{value:false},depthTex:{value:this.target.depthTexture},image:{value:this.target.texture},shade:{value:this.mask.texture},darkness:{value:0},
  }
  private ao=new T.ShaderMaterial({uniforms:this.inputs,vertexShader,fragmentShader:obscurance,depthTest:false,depthWrite:false})
  private extract=new T.ShaderMaterial({uniforms:this.inputs,vertexShader,fragmentShader:collect,depthTest:false,depthWrite:false})
  private kernel={axis:{value:new T.Vector2()},source:{value:this.halo.texture}}
  private soften=new T.ShaderMaterial({uniforms:this.kernel,vertexShader,fragmentShader:blur,depthTest:false,depthWrite:false})
  private grade=new T.ShaderMaterial({uniforms:this.inputs,vertexShader,fragmentShader:finish,depthTest:false,depthWrite:false})
  private quad=new T.Mesh(new T.PlaneGeometry(2,2),this.ao)
  constructor(){this.quad.frustumCulled=false;this.stage.add(this.quad)}
  // Both presets draw the city into the same colour space. Compiling for
  // the canvas and switching to an offscreen pass otherwise builds every
  // lighting shader a second time on entry to the battery-saving preset.
  prepare(renderer:T.WebGLRenderer,scene:T.Scene,camera:T.PerspectiveCamera){
    const saved=renderer.getRenderTarget()
    renderer.setRenderTarget(this.target)
    const ready=renderer.compileAsync(scene,camera)
    renderer.setRenderTarget(saved)
    return ready
  }
  private bloom(r:T.WebGLRenderer,w:number,h:number){
    // Bound both passes on high-DPI screens and keep the perceived radius
    // stable in a landscape or portrait view.
    const scale=Math.min(.25,206/Math.min(w,h),576/Math.max(w,h))
    const width=Math.ceil(w*scale),height=Math.ceil(h*scale)
    this.halo.setSize(width,height)
    this.scratch.setSize(width,height)
    this.quad.material=this.extract
    r.setRenderTarget(this.halo)
    r.render(this.stage,this.screen)
    this.quad.material=this.soften
    this.kernel.axis.value.set(1/width,0)
    this.kernel.source.value=this.halo.texture
    r.setRenderTarget(this.scratch)
    r.render(this.stage,this.screen)
    this.kernel.axis.value.set(0,1/height)
    this.kernel.source.value=this.scratch.texture
    r.setRenderTarget(this.halo)
    r.render(this.stage,this.screen)
  }
  render(renderer:T.WebGLRenderer,scene:T.Scene,camera:T.PerspectiveCamera,night:number,enabled:boolean,softenEdges:boolean){
    this.inputs.softenEdges.value=softenEdges
    if(this.inputs.contacts.value!==enabled){
      this.inputs.contacts.value=enabled
      this.target.dispose()
      this.target.samples=enabled?2:0
      if(!enabled){
        this.mask.setSize(1,1)
        this.halo.setSize(1,1)
        this.scratch.setSize(1,1)
      }
    }
    const {x:w,y:h}=renderer.getDrawingBufferSize(this.size)
    if(w!==this.target.width||h!==this.target.height){
      this.target.setSize(w,h)
      this.inputs.texel.value.set(1/w,1/h)
    }
    const proj=camera.projectionMatrix.elements
    this.inputs.focal.value.set(proj[0],proj[5])
    this.inputs.clipRange.value.set(camera.near,camera.far)
    this.inputs.darkness.value=night
    renderer.setRenderTarget(this.target)
    renderer.render(scene,camera)
    if(enabled){
      this.mask.setSize(Math.max(1,Math.ceil(.583*w)),Math.max(1,Math.ceil(.583*h)))
      renderer.setRenderTarget(this.mask)
      this.quad.material=this.ao
      renderer.render(this.stage,this.screen)
      if(night>.014)this.bloom(renderer,w,h)
    }
    renderer.setRenderTarget(null)
    this.quad.material=this.grade
    renderer.render(this.stage,this.screen)
  }
}
