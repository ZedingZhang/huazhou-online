import { TownBuilder, Surface, type World } from './builder.ts'
import { station, platform, stationTrees, stationTreesZ, platformBoards, platformWall, stationParking } from '../game/sites.ts'
import { local, rectangle } from '../geo/city.ts'
import { railSigns, type RailLabel } from './railSigns.ts'
import { shade } from './geometry.ts'
import { civicUV } from './signs.ts'

const tile=0xe5e3d8,cream=0xf4f2ea,edge=0xaeaead,steel=0x8e9a99,red=0x973e37,frame=0x48515a,glass=0x243240,orange=0xb35b33
const quarter=Math.PI/4

// The two slopes meet at the parapet and continue above the roofline.
// Keep the upper half open to the sky and recess the blue glass below it.
function roofFrame(w:TownBuilder,put:RailLabel,front:boolean){
  const b=w.base,d=w.detail
  for(const s of [-1,1]){
    for(let i=0;i<4;i++){
      const x=s*(7.192+4.859*i)
      b.box(x,10.703,11.253,1.529,1.529,.279,orange,0,0,quarter)
      b.box(x,10.703,11.403,1.124,1.124,.049,0x79432b,0,0,quarter)
      b.box(x,10.703,11.439,.958,.958,.036,glass,0,0,quarter)
      d.box(x,10.703,11.481,.924,.028,.018,frame,0,0,quarter)
    }
    for(const r of [-1,1]){
      b.box(1.699*s,13.162+1.683*r,11.485,5.028,.425,.351,orange,0,0,-s*r*quarter)
      d.box(1.717*s,13.197+1.694*r,11.681,4.851,.056,.031,0xc57754,0,0,-s*r*quarter)
    }
    b.box(s*.497,9.067,11.479,.47,2.675,.364,orange)
    d.box(s*.946,9.027,11.445,.081,2.865,.149,frame)
    b.box(24.363*s,6.771,11.137,.314,13.62,.398,edge)
    d.cyl(s*24.122,6.45,11.425,.059,12.85,0x9f9b92,7)
    if(front){
      put(s<0?'hua':'zhou',s*4.527,10.784,11.384,2.968,2.707)
      for(const dx of [-.626,.626])d.box(s*4.527+dx,10.761,11.285,.064,2.23,.196,0x81645b)
    }
  }
  const crown=11.324
  b.face([-3.235,13.15,crown],[0,9.895,crown],[3.235,13.15,crown],0x536878)
  b.box(0,9.035,crown,1.081,2.692,.053,glass)
  for(let i=-3;i<=3;i++){
    const h=3.247-Math.abs(i)*.821
    d.box(i*.816,13.142-h*.5,crown+.068,.047,h,.074,frame)
  }
  b.box(0,12.819,crown+.071,5.94,.117,.069,frame)
  d.cyl(0,12.784,crown+.417,.038,10.667,steel,7)
}

function hall(w:TownBuilder,put:RailLabel,front:boolean){
  const b=w.base,d=w.detail,c=w.layer('civic')
  c.plane(0,8.756,11.172,48.763,8.703,0xf4f4f2,0,0,civicUV(7))
  b.box(0,.37,11.158,48.9,.78,.12,edge)
  b.box(0,4.72,11.298,48.94,.157,.34,edge)
  for(const side of [-1,1]){
    for(let k=0;k<3;k++){
      const x=side*(12.595+4.691*k)
      c.plane(x,2.695,11.211,4.683,3.903,0xf1efeb,0,0,civicUV(front&&side<0?2:6))
      d.box(x+side*2.305,2.742,11.272,.137,4.14,.208,tile)
    }
    b.box(side*10.029,2.577,11.274,.469,4.612,.402,tile)
  }
  // A continuous band of glazing, split into smaller panes with metal stays.
  for(const k of [-1,0,1]){
    const x=k*6.54
    c.plane(x,2.673,11.261,6.538,3.694,0xfbf9f6,0,0,civicUV(k===0?0:1))
    c.plane(x,6.468,11.242,6.539,3.379,0xd0e0f1,0,0,civicUV(6))
    d.box(x,2.531,11.312,.087,3.453,.097,steel)
    d.box(x,3.629,11.31,6.54,.122,.083,frame)
    d.box(x,2.081,11.36,6.54,.083,.062,red)
    d.box(x,4.693,11.545,6.531,.119,.68,cream)
    for(let i=-2;i<=2;i++)d.box(x+i*1.308,6.494,11.302,.048,3.341,.07,frame)
  }
  for(const y of [4.876,6.193,8.169])b.box(0,y,11.292,19.677,.086,.168,frame)
  for(const s of [-1,1])d.box(s*9.809,6.497,11.327,.091,3.439,.076,frame)
  roofFrame(w,put,front)
  if(front){
    for(const s of [-1,1]){
      const x=s*7.93
      b.box(x,2.853,13.03,.52,4.442,.558,tile)
      d.box(x,1.027,13.03,.655,.346,.664,edge)
      w.lamp(x,4.59,12.44,11,.81,1.35)
      const u=s*16.971
      b.box(u,4.34,11.572,4.43,.928,.17,0x324a67)
      put(s<0?'ticket':'exit',u,4.342,11.682,4.37,.892)
    }
    b.box(0,4.995,12.81,23.27,.481,4.185,steel)
    b.box(0,5.167,12.829,23.355,.595,4.251,tile)
    b.box(0,5.526,12.829,23.451,.115,4.334,edge)
    b.box(0,5.064,15.016,4.161,1.147,.145,0x334967)
    put('entrance',0,5.068,15.117,4.143,1.13)
    for(let i=-3;i<=3;i++)w.layer('trim').box(i*3.089,4.724,13.411,1.49,.062,.094,0xfffde2)
  }
}

function nameFrame(w:TownBuilder,put:RailLabel){
  const b=w.base,d=w.detail
  // Raised sign on the right half of the front roof. Its rear is an open
  // support frame, as seen from the platform.
  put('roof',11.769,14.455,10.627,13.775,2.396)
  for(const x of [7.176,11.769,16.362]){
    for(const s of [-1,1]){
      const u=x+s*.871
      d.box(u,14.141,10.53,.031,1.775,.063,steel)
      d.rod([u,14.943,10.507],[u,13.326,9.176],.033,steel,6)
      b.box(u,13.367,9.72,.144,.169,1.81,steel)
    }
    d.box(x,14.148,10.535,2.121,.034,.063,0x666b66)
  }
}

function steps(w:TownBuilder,rear:boolean){
  const b=w.base,d=w.detail
  b.box(0,.397,11.961,21.11,.93,1.972,edge)
  for(let j=0;j<6;j++){
    const y=.144*(6-j)
    b.box(0,y-.12,13.107+j*.37,21.12,.238,.387,rear?0x877e75:0xbab7ad)
    b.box(0,y-.034,13.305+j*.37,21.13,.031,.036,0x868179)
  }
  for(const s of [-1,1]){
    const x=s*10.53
    for(let j=0;j<7;j++)d.cyl(x,1.366-j*.152,12.958+.379*j,.027,.962,steel,8)
    for(const y of [1.386,1.873])d.rod([x,y,12.85],[x,y-.964,15.32],.038,steel)
  }
}
function stationSquare(w:TownBuilder){
  const b=w.base,d=w.detail
  for(const [i,x] of stationTrees.entries()){
    b.box(x,.169,stationTreesZ,1.314,.426,1.312,edge)
    b.box(x,.394,stationTreesZ,1.198,.054,1.188,0x524333)
    w.prop('plane-tree',x,stationTreesZ,i*1.801,.323+.028*Math.sin(i*4.66),132,.371)
  }
  for(const side of [-1,1]){
    w.prop('park-bench',side*18.67,14.15,.104*side,1,80)
    for(let j=0;j<4;j++)w.prop('hazel-shrub',side*(12+j*1.214),13.682,j*1.1,.296,74)
  }
  for(const [i,{x,z,a,empty}] of stationParking.entries()){
    w.local(x,0,z,.144,()=>{
      for(const s of [-1,1]){
        d.box(s*1.357,.014,0,.061,.015,5.13,0xccc8b9)
        d.box(s*.691,.078,-1.766,.61,.159,.134,0x343538)
        d.box(s*.691,.164,-1.766,.249,.01,.134,0xe4b74b)
      }
      d.box(0,.014,2.546,2.677,.014,.064,0xe1dccb)
    })
    if(!empty){
      w.prop('family-sedan',x,z,a,.987,145,-.009,[0xfffbf5,0x676d76,0x8b403c,0xe4e6e5,0x39445a,0xa3b5bc,0x383346,0xc49380][i])
      w.layer('contact').plane(x,.008,z,3.392,6.953,0xe6e6e6,a,-Math.PI/2)
    }
  }
  w.prop('city-bicycle',24.14,17.33,-.225)
  w.prop('motor-scooter',23.04,17.04,-.26)
  w.prop('street-recycling-bin',-23.83,15.24,.12)
  w.prop('delivery-van',-30.82,7.62,.052,.977,126)
  w.prop('family-sedan',27.78,11.83,.127,1,138)
}

// The old enamel boards are out beyond the canopy. Reverse destination
// order for people reading the opposite face, so west still points to Mishan.
function enamelBoard(w:TownBuilder,put:RailLabel){
  const b=w.base,d=w.detail,white=0xe1e2dd
  b.box(0,2.626,0,1.781,.832,.132,white)
  for(const s of [-1,1]){
    b.box(s*.887,1.937,0,.155,2.29,.184,white)
    b.box(s*.887,.84,0,.24,.083,.249,0xb9b6a9)
    b.rod([0,3.196,0],[s*.912,3.066,0],.072,white,6)
    w.local(0,0,0,s>0?0:Math.PI,()=>{
      b.face([-.887,3.033,.063],[.887,3.033,.063],[0,3.197,.063],white)
      put(s>0?'east':'west',0,2.625,.077,1.623,.761)
      for(const side of [-1,1]){
        d.box(0,2.62+side*.404,.071,1.636,.044,.053,0xd0cec6)
        d.box(side*.888,1.64,.094,.087,.078,.007,0x66635f)
      }
    })
  }
}

function parcelOffice(w:TownBuilder){
  const b=w.base,d=w.detail,c=w.layer('civic')
  b.box(-28.67,2.65,-7.88,8.5,5.4,6.47,tile)
  b.box(-28.67,5.36,-7.87,8.83,.247,6.91,edge)
  w.local(-28.67,0,-11.16,Math.PI,()=>{
    c.plane(0,2.728,0,8.482,5.375,0xf4f0e8,0,0,civicUV(7))
    for(const x of [-2.877,-.716]){
      b.box(x,2.433,.069,1.263,1.611,.083,glass)
      for(let i=-3;i<=3;i++)d.box(x+i*.174,2.437,.125,.029,1.636,.033,steel)
      for(let i=-4;i<=4;i++)d.box(x,2.433+i*.179,.13,1.269,.027,.024,steel)
      d.box(x+.771,3.368,.197,.659,.421,.367,0xbfbeb7)
    }
    b.box(2.037,2.011,.056,1.851,2.941,.149,0x828887)
    for(const s of [-1,1]){
      b.box(2.037+s*.542,3.981,.167,1.612,.149,.168,orange,0,0,-quarter*s)
      d.box(2.037+s*1.245,3.436,.17,.482,.163,.163,orange)
      d.box(2.037+s*1.468,3.198,.17,.16,.574,.164,orange)
      b.box(2.037+s*.431,2.052,.169,.816,2.773,.046,0xafb3ae)
      for(let k=0;k<8;k++)d.box(2.037+s*.431,2.665+k*.092,.203,.731,.028,.026,steel)
    }
  })
}

export function passengerStation(world:World){
  const w=new TownBuilder(world),b=w.base,d=w.detail
  const {put,finish}=railSigns(w)
  const plaza=new Surface()
  plaza.polygon(rectangle(local(station,station.a,0,16.8),63,12.2,station.a),-.013,0xf5f5ed,4.31)
  plaza.done(world.m.pavement,world.scene)
  w.local(station.x,0,station.z,station.a,()=>{
    b.box(0,6.532,0,48.85,13.114,22.21,tile)
    b.box(0,13.129,0,49.09,.226,22.473,edge)
    b.box(0,13.271,0,48.798,.102,22.313,tile)
    for(const side of [-1,1]){
      const front=side>0
      w.local(0,0,0,front?0:Math.PI,()=>{
        hall(w,put,front)
        steps(w,!front)
        if(!front)for(const s of [-1,1]){
          b.box(s*14,.34,12.26,2.61,.68,.86,edge)
          for(const k of [-1,0,1])w.prop('hazel-shrub',s*14+.773*k,12.26,k*1.215,.405,83,.58)
        }
      })
      w.local(side*24.45,0,0,side*Math.PI/2,()=>{
        w.layer('civic').plane(0,6.51,.012,22.18,13.009,0xe6e6dc,0,0,civicUV(7))
        d.box(0,3.953,.049,22.15,.122,.104,edge)
        for(const z of [-10.65,10.65])d.cyl(z,6.571,.111,.066,13.027,steel,8)
      })
    }
    nameFrame(w,put)
    parcelOffice(w)
    stationSquare(w)
  })
  w.local(platform.x,0,platform.z,platform.a,()=>{
    const wall=platformWall
    b.box(wall.x,1.179,wall.z,wall.width,2.595,.325,edge)
    w.layer('stone').plane(wall.x,1.231,wall.z+.176,wall.width,2.462,shade(0xf7f6f3,1.67),0,0,[0,0,9.2,.76])
    b.box(wall.x,2.5,wall.z,wall.width,.133,.361,0x585854)
    for(let i=-4;i<=4;i++){
      const x=wall.x+i*4.08
      d.box(x,2.818,wall.z,.047,.511,.044,frame)
      d.box(x,2.977,wall.z,4.09,.017,.012,frame)
    }
    // A continuous coil above the boundary wall. Short ribbons preserve
    // the wire silhouette without a tube mesh for each turn.
    const turns=68,n=turns*10
    for(let i=0;i<n;i++){
      const x=wall.x+(i/n-.5)*wall.width,z=wall.z+.044,u=x+wall.width/n
      const p=i*Math.PI/5,q=(i+1)*Math.PI/5
      const y=2.743+.256*Math.cos(p),v=2.743+.256*Math.cos(q)
      const a=x+.216*Math.sin(p),b=u+.216*Math.sin(q)
      const dx=.007*Math.sin(p),dy=.007*Math.cos(p)
      d.face([a-dx,y-dy,z],[b-dx,v-dy,z],[b+dx,v+dy,z],0x93958a,[a+dx,y+dy,z])
    }
    for(const side of [-1,1]){
      for(const x of platformBoards)w.local(x,0,side*10.91,0,()=>enamelBoard(w,put))
      const z=side*8.411
      b.box(0,.357,z,174,.87,10.42,edge)
      w.layer('pavement').plane(0,.801,z,174,10.4,0xcfcfc8,0,-Math.PI/2,[0,0,48,3])
      b.box(0,.819,z-side*4.298,173.94,.039,.155,0xf2b949)
      for(const end of [-1,1])b.box(end*89,.344,z,4.092,.113,10.42,0xbdbab2,0,0,-end*.1977)
      for(let j=0;j<5;j++){
        const y=(5-j)*.16
        b.box(0,y-.129,z+side*(5.411+.409*j),173.992,.251,.432,0xabaaa0)
        b.box(0,y-.047,z+side*(5.631+.409*j),173.992,.019,.038,0x827e74)
      }
      b.box(0,.602,z-side*5.212,174,.181,.113,0x908e88)
      for(let i=-85;i<=85;i+=2.675){
        d.box(i,.813,z-side*4.922,2.58,.021,.43,0xb2b0a4)
        for(let j=0;j<5;j++)d.box(i,.825,z-side*(4.779+j*.069),2.594,.012,.028,0x938f7f)
      }
      b.box(0,5.151,z,118,.261,10.94,steel)
      b.box(0,5.31,z,118.45,.079,11.087,0x63797b)
      for(let i=-5;i<=5;i++){
        b.box(i*10,2.783,z,.313,4.78,.37,edge)
        b.box(i*10,.955,z,.511,.321,.524,0x777773)
        b.box(i*10,1.308,z,.335,.109,.393,0x848780)
        for(const brace of [-1,1])b.rod([i*10,3.911,z],[i*10,4.87,z+brace*1.622],.081,0x8d9089,6)
        b.box(i*10,4.873,z,.29,.31,9.52,steel)
        d.box(i*10,4.639,z-side*3.11,2.181,.123,.13,0xf3f0e0)
        if(i%3===0){
          w.lamp(i*10,4.482,z,14,.751,1)
        }
      }
    }
  })
  finish()
  w.flush(station.x,station.z,594,178)
}
