import { nearestRoad, towerFloors, type Building } from '../geo/city.ts'

// Mid-rise blocks on the avenues: white tile with ribbon glazing, or painted
// render with blue punched windows. The kind rides above the 16-bit seed.
const front=new Map<number,number>()
export function avenueFacade(b:Building){
  if(b.floors<4||b.floors>=towerFloors)return 0
  let kind=front.get(b.id)
  if(kind===undefined){
    const reach=Math.min(b.x2-b.x1,b.z2-b.z1)*.5+7
    const pick=facadeSeed(b.look+771)%20
    kind=pick>11||nearestRoad(b,false,3,3).distance>reach?0:pick<6?1:2
    front.set(b.id,kind)
  }
  return kind
}
export const facadeOf=(b:Building)=>facadeSeed(b.look)+avenueFacade(b)*65536

// Keep the same palette and window bays on both sides of a detail switch.
// Source atlases contain four families of windows in four vertical variants.
export function facadeSeed(id:number){
  let a=Math.imul(id+2959,1597334677)
  a=Math.imul(a^(a>>>16),2246822519)
  return (a^(a>>>13))&65535
}

export const facadeFragment=`
  vec2 grid=vMapUv*4.;
  vec2 unit=floor(grid);
  vec2 fraction=fract(grid);
  vec2 gradX=dFdx(vMapUv),gradY=dFdy(vMapUv);
  vec4 wall;
  float code=floor(vBuilding+.5),avenue=floor(code/65536.);
  float seed=code-avenue*65536.;
  vec2 soft=fwidth(grid)*.7;
  float glazed=0.;
  float family=mod(seed,8.);
  float wallKind=mod(floor(seed/8.),4.);
  // Vertically align windows, service bays and balconies. Only the
  // laundry, glazing and shutters vary between their storeys.
  float bay=mod(unit.x+floor(seed/4.),3.+mod(seed,2.));
  float style=mod(family,4.);
  if(bay<.5&&wallKind>0.)style=mod(style+1.+mod(seed,3.),4.);
  float row=mod(floor(.25*seed)+unit.y+2.*mod(unit.x,2.),4.);
  vec2 at=(vec2(style,row)+.012+.976*fraction)*.25;
  if(roof>.5){
    wall=textureGrad(roofTex,vMapUv,gradX,gradY);
    float joints=1.-smoothstep(.0,.025,min(abs(fract(grid.x)-.5),abs(fract(grid.y)-.5)));
    wall.rgb*=1.-joints*.103;
  }else if(avenue>.5){
    // Drawn from the street views of Jucheng Road: no photographs are used.
    bool ribbon=avenue<1.5;
    float solid=ribbon?step(mod(unit.x+seed,5.),.5):0.;
    float pier=ribbon?0.:.155+.02*mod(seed,3.);
    vec2 lo=vec2(ribbon?solid*.33:pier,ribbon?.29:.235),hi=vec2(ribbon?1.-solid*.33:1.-pier,.805);
    vec2 inner=smoothstep(lo-soft,lo+soft,fraction)*(1.-smoothstep(hi-soft,hi+soft,fraction));
    if(ribbon&&solid<.5)inner.x=1.;
    float hole=inner.x*inner.y;
    // Aluminium frames: three lights and a transom.
    vec2 light=vec2(ribbon?fract(fraction.x*3.):fract((fraction.x-lo.x)/(hi.x-lo.x)*(2.+mod(seed,2.))),fraction.y);
    float thin=.032+soft.x*1.5;
    float frame=1.-smoothstep(.0,thin,min(light.x,1.-light.x));
    frame=max(frame,1.-smoothstep(.007,.012+soft.y*1.4,abs(light.y-.655)));
    frame=max(frame,1.-smoothstep(.008,.016+soft.y*1.4,min(abs(light.y-lo.y),abs(light.y-hi.y))));
    float pane=fract(sin(dot(unit+vec2(floor(light.x*1.99),seed*.01),vec2(12.98,78.23)))*4375.85);
    vec3 tinted=mix(vec3(.035,.105,.118),vec3(.037,.083,.142),step(.5,fract(seed*.37)));
    float sky=smoothstep(lo.y,hi.y,fraction.y);
    vec3 glass=tinted*(.72+.75*pane)+vec3(.05,.092,.104)*sky*(.45+.75*pane);
    // Half-drawn curtains behind some of the panes.
    glass=mix(glass,vec3(.31,.315,.29)*(.7+.3*sin(fraction.x*83.)),.62*step(.77,pane)*step(.42,fraction.y));
    glass=mix(glass,vec3(.52,.55,.55),frame*.82);
    vec3 weather=textureGrad(roofTex,vMapUv*vec2(1.7,.43),gradX*vec2(1.7,.43),gradY*vec2(1.7,.43)).rgb;
    vec3 coat=vec3(.79,.785,.755)*(.86+.3*weather.g);
    vec2 tile=abs(fract(grid*vec2(22.,20.))-.5);
    float fine=1.-smoothstep(.12,.55,max(soft.x*22.,soft.y*20.));
    if(ribbon)coat*=1.-.16*fine*smoothstep(.4,.48,max(tile.x,tile.y));
    else{
      float seam=min(abs(fraction.y-.05),abs(fraction.y-.12));
      coat*=1.-.2*(1.-smoothstep(.0,.008+soft.y,seam));
    }
    // Rain streaks start below the sills; the lintel throws a shadow.
    float below=smoothstep(lo.y-.2,lo.y,fraction.y)*step(fraction.y,lo.y);
    coat*=1.-below*(.1+.22*smoothstep(.45,.75,weather.r));
    coat*=1.-.2*smoothstep(.93,1.,fraction.y);
    glass*=1.-.45*smoothstep(hi.y-.11,hi.y,fraction.y);
    wall=vec4(mix(coat,glass,hole),1.);
    // Stay independent of the paint behind the glass.
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.92),hole);
    wall.rgb*=.8+.2*smoothstep(.17,5.21,streetPos.y);
    glazed=hole*(1.-frame);
  }else{
    if(family<4.)wall=textureGrad(map,at,gradX,gradY);
    else wall=textureGrad(residences,at,gradX,gradY);
    float sill=(family<4.?.215:.245);
    float around=smoothstep(.01,.127,fraction.x)*(1.-smoothstep(.91,.991,fraction.x));
    float pane=around*smoothstep(sill-.063,sill+.048,fraction.y)*(1.-smoothstep(.794,.899,fraction.y));
    float shade=.948+.135*fract(bay*.369+unit.y*.274+seed*.001);
    // Window shade falls off towards mid-storey. Keep the warm/cool
    // glass variation subtle in daylight.
    wall.rgb*=mix(1.,shade,pane);
    wall.rgb*=1.-.173*smoothstep(.769,.934,fraction.y)*(1.-smoothstep(.934,.991,fraction.y));
    wall.rgb*=.786+.214*smoothstep(.17,5.21,streetPos.y);
    float glint=pane*(1.-smoothstep(.036,.185,wall.g));
    wall.rgb+=vec3(.011,.017,.024)*glint*(1.-dark)*(.747+.223*sin(.831*streetPos.y+bay));
  }
  diffuseColor*=wall;
`

export const windowLight=`
  vec2 paneUV=fract(vMapUv*4.);
  // Derive one lamp state per pane, instead of cutting oblique walls
  // with a world-space grid. Adjacent homes have distinct colour temperatures.
  vec2 address=floor(vMapUv*4.)+vec2(floor(vBuilding+.5),floor(vBuilding*.08));
  vec3 lane=fract(address.xyx*vec3(.11721,.10313,.1337));
  lane+=dot(lane,lane.yzx+33.333);
  float k=fract((lane.x+lane.y)*lane.z);
  float occupied=smoothstep(.634,.754,k);
  float inset=smoothstep(.08,.146,paneUV.x)*(1.-smoothstep(.849,.922,paneUV.x));
  inset*=smoothstep(.174,.263,paneUV.y)*(1.-smoothstep(.772,.862,paneUV.y));
  float lamp=dark*(1.-roof)*inset*occupied*max(glazed,1.-smoothstep(.051,.164,diffuseColor.g));
  vec3 lit=mix(vec3(.944,.514,.238),vec3(.619,.797,.984),smoothstep(.889,.94,k));
  outgoingLight+=lit*lamp*(.053+.202*smoothstep(.281,.782,paneUV.y));
`
