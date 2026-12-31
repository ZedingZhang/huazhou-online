import { Color, type MeshStandardMaterial } from 'three'
import { outfits, shoes, type Style } from '../game/wardrobe.ts'

// The avatar is one skinned scan. Use the bind pose for markings, so cloth
// moves with the elbows, ankles and knees even on the simplified mesh.
const pattern=`
varying vec3 clothAt;
uniform vec3 jersey, piping, jeans, upper, lace, sole;
uniform float cut, shoeCut;

float band(float x, float w) {
  float aa = max(.0006, fwidth(x)*.62);
  return 1.-smoothstep(w-aa,w+aa,abs(x));
}
float repeatLine(float x, float pitch, float thickness) {
  float aa=max(fwidth(x),.0003);
  return mix(1.-smoothstep(thickness-aa*.5,thickness+aa*.5,
    abs(mod(x+.5*pitch,pitch)-.5*pitch)),2.*thickness/pitch,smoothstep(.4,1.2,aa/pitch));
}
float number07(vec2 p) {
  vec2 z=abs(p+vec2(.044,0.));
  float zero=band(max(z.x,z.y*.615)-.028,.0065);
  float seven=max(band(p.x-.04-p.y*.49,.007)*band(p.y,.05),
    band(p.x-.044,.033)*band(p.y-.046,.007));
  return max(zero,seven);
}
vec3 fabric(vec3 dye,vec3 q){
  float x=abs(q.x), y=q.y, back=step(q.z,0.);
  float sleeve=smoothstep(.202,.214,x);
  float collar=smoothstep(.575,.59,y-.57*x);
  float hem=band(y-.045,.007);
  vec3 col=jersey;
  if(cut<1.5)return dye*jersey*3.7;
  if(cut<2.5){
    float stripe=repeatLine(y-.072,.067,.013);
    col=mix(col,piping,max(stripe*(1.-smoothstep(.486,.5,y)),max(collar,hem)));
  }else if(cut<3.5){
    float panels=max(sleeve,smoothstep(.536,.542,y+.245*x));
    float badge=number07(vec2(q.x*(1.-2.*back),y-.36)*mix(1.07,.844,back));
    col=mix(col,piping,max(badge,max(hem,panels)));
    col=mix(col,jersey,max(collar,band(y+.245*x-.566,.006)));
  }else if(cut<4.5){
    float a=repeatLine(y,.078,.013),b=repeatLine(q.x,.078,.013);
    col=mix(col,piping,(a+b)*.48);
    col=mix(col,vec3(.95,.83,.63),.78*max(repeatLine(y+.025,.078,.002),repeatLine(q.x+.025,.078,.002)));
  }else if(cut<5.5){
    float flap=band(x-.104,.058);
    float pocket=flap*band(y-.37,.055)*(1.-back);
    col=mix(col,col*.67,pocket);
    col=mix(col,piping,max(flap*band(y-.415,.003)*(1.-back),max(hem,band(y-.46,.002)*back)));
  }else if(cut<6.5){
    float panels=smoothstep(.204,.212,x+.55*(y-.448));
    float emblem=band(length(vec2(x-.1,y-.404)),.036)*step(0.,q.x)*(1.-back);
    col=mix(col,piping,max(max(collar,panels),max(emblem,hem)));
    col=mix(col,jersey,sleeve*band(y+.74*x-.625,.008));
  }else if(cut<7.5){
    float panel=smoothstep(.394,.403,y-.32*x);
    col=mix(col,piping,max(max(panel,sleeve),hem));
    col=mix(col,vec3(.875),band(y-.32*x-.368,.005));
    col=mix(col,jersey,collar);
  }else if(cut<8.5){
    vec3 linen=vec3(.97,.925,.865);
    float shirt=max(sleeve,smoothstep(.312,.325,y-2.41*x)*(1.-back));
    float lapel=band(y-2.41*x-.304,.024)*(1.-back)*step(.316,y);
    col=mix(col,2.2*col,.33*repeatLine(q.x,.029,.0015)+lapel);
    col=mix(col,linen,shirt);
    float tie=band(x,.03-.051*(y-.326))*smoothstep(.317,.336,y);
    col=mix(col,piping,tie*(1.-back));
    float buttons=band(x,.006)*repeatLine(y-.104,.075,.006)*step(y,.294);
    float pocket=band(q.x-.119,.036)*band(y-.408,.006);
    col=mix(col,vec3(.96,.804,.498),max(buttons,pocket)*(1.-back));
  }else{
    float lapel=smoothstep(.527,.534,y-1.05*abs(x-.057))*(1.-smoothstep(.108,.114,x));
    float neck=mix(lapel,collar,back);
    float cuff=band(y-.404+.26*(x-.25),.011)*sleeve;
    float facing=band(x,.014)*band(y-.532,.071)*(1.-back);
    col=mix(col,piping,max(neck,max(cuff,facing)));
    col=mix(col,jersey,band(x,.005)*repeatLine(y-.482,.043,.005)*facing);
  }
  if((cut>3.5&&cut<5.5)||abs(cut-7.)<.5){
    float placket=band(x,cut>6.5?.007:.014)*(1.-back);
    col=mix(col,cut>6.5?vec3(.022):jersey,placket);
    float stud=band(x,.005)*(cut>6.5?1.:repeatLine(y-.05,.092,.005));
    col=mix(col,vec3(.92,.78,.54),stud*placket);
  }
  // Keep the shading of the original folds in linear space.
  return col*clamp(10.7*dye.g,.13,1.52);
}
vec3 trousers(vec3 dye,vec3 q){
  vec3 col=jeans;
  if(abs(cut-3.)<.5||abs(cut-7.)<.5){
    float seam=band(q.z+.034,.009)*step(.13,abs(q.x));
    col=mix(col,piping,max(seam,band(q.y+.833,.008)));
  }
  return col*clamp(dye.g*35.,.14,1.68);
}
vec3 footwear(vec3 dye,vec3 q){
  float height=q.y+1.;
  float z=q.z;
  float x=abs(q.x)-.195-z*.204;
  float side=abs(x);
  float heel=1.-smoothstep(-.103,-.098,z);
  float tread=1.-smoothstep(.03,.035,height-.22*max(0.,z-.116));
  vec3 col=mix(upper,lace,heel);
  if(shoeCut>3.5){
    float bar=band(z-.056,.012)*step(.054,height);
    float clasp=band(max(abs(z-.056)*1.66,side)-.024,.004)*step(.061,height);
    col=mix(upper,upper*.52,max(bar,heel*.35));
    col=mix(col,lace,clasp);
  }else{
    if(shoeCut>2.5){
      col=mix(col,lace,max(band(z+.01+height*.4,.024),1.-smoothstep(.047,.055,height)));
      col=mix(col,sole,smoothstep(.123,.13,z));
    }else if(shoeCut>1.5){
      float accent=band(z-.79*height+.045,.015);
      col=mix(col,lace,max(accent,band(z+.092,.008)));
    }else col=mix(col,lace,band(height-.037,.003));
    float tongue=band(z-.055,.038)*band(x,.031)*step(.052,height);
    float knot=max(repeatLine(z+.27*x,.019,.0026),repeatLine(z-.27*x,.019,.0026));
    col=mix(col,upper*.62,tongue);
    col=mix(col,shoeCut==2.?lace:vec3(.96,.90,.78),tongue*knot);
  }
  float light=clamp(9.7*dye.r,.23,1.34);
  float rubber=clamp(2.23*dye.g,.42,1.18);
  return mix(col*light,sole*rubber,tread);
}
vec3 dressed(vec3 dye){
  vec3 q=clothAt;
  // In the source rig the open hands reach below the waist, outside the hips.
  if(abs(q.x)>.36)return dye;
  float leather=smoothstep(-.001,.022,dye.r-dye.b);
  float shoe=max(1.-smoothstep(-.918,-.912,q.y),leather*(1.-smoothstep(-.882,-.861,q.y)));
  vec3 col=dye;
  if(cut>1.5&&q.y<.046)col=mix(trousers(dye,q),dye,shoe);
  if(shoeCut>.5&&q.y<-.86)col=mix(col,footwear(dye,q),shoe);
  if(cut>.5&&q.y>-.045&&q.y<.722){
    float fabricMask=smoothstep(-.045,.016,q.y)*(1.-smoothstep(.679,.71,q.y));
    float skinTone=smoothstep(.008,.044,dye.r-dye.b);
    col=mix(col,fabric(dye,q),fabricMask*(1.-skinTone));
  }
  return col;
}
`

const tint=()=>({value:new Color()})
export class Garments{
  private uniforms={
    jersey:tint(),piping:tint(),jeans:tint(),upper:tint(),lace:tint(),sole:tint(),cut:{value:0},shoeCut:{value:0},
  }
  apply(material:MeshStandardMaterial){
    material.onBeforeCompile=s=>{
      Object.assign(s.uniforms,this.uniforms)
      s.vertexShader='varying vec3 clothAt;\n'+s.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n clothAt=position;')
      s.fragmentShader=pattern+s.fragmentShader.replace('#include <map_fragment>',
        '#include <map_fragment>\n diffuseColor.rgb=dressed(diffuseColor.rgb);')
    }
  }
  set(outfit:number,pair:number){
    const u=this.uniforms
    function palette(item:Style,tone:typeof u.jersey,accent:typeof u.jersey,base:typeof u.jersey){
      tone.value.setHex(item.color)
      accent.value.setHex(item.trim)
      base.value.setHex(item.base)
      return item.cut
    }
    u.cut.value=palette(outfits[outfit]??outfits[0],u.jersey,u.piping,u.jeans)
    u.shoeCut.value=palette(shoes[pair]??shoes[0],u.upper,u.lace,u.sole)
  }
}
