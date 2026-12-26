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
  float seed=floor(vBuilding+.5);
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
  float lamp=dark*(1.-roof)*inset*occupied*(1.-smoothstep(.051,.164,diffuseColor.g));
  vec3 lit=mix(vec3(.944,.514,.238),vec3(.619,.797,.984),smoothstep(.889,.94,k));
  outgoingLight+=lit*lamp*(.053+.202*smoothstep(.281,.782,paneUV.y));
`
