import { TownBuilder, Surface, type World } from './builder.ts'
import { station, platform } from '../game/sites.ts'
import { local, rectangle } from '../geo/city.ts'
import { inscription } from './lettering.ts'
import { civicUV } from './signs.ts'

const tile=0xe5e3d8,cream=0xf4f2ea,edge=0xb1b2ab,steel=0x8e9a99,red=0x973e37,frame=0x556267,windowGlass=0x314856
export function passengerStation(world:World){
  const w=new TownBuilder(world),b=w.base,d=w.detail
  const plaza=new Surface()
  plaza.polygon(rectangle(local(station,station.a,0,16.8),63,12,station.a),-.013,0xf5f5ed,4.31)
  plaza.done(world.m.pavement,world.scene)
  w.local(station.x,0,station.z,station.a,()=>{
    // Main waiting hall and the lower parcel office follow the angled station outline.
    b.box(0,4.57,0,48.85,9.15,22.21,tile)
    b.box(-28.67,2.65,-7.88,8.5,5.4,6.47,edge)
    b.box(-28.67,5.36,-7.87,8.83,.247,6.91,tile)
    b.box(0,9.194,0,49.38,.21,22.57,edge)
    b.box(0,9.465,0,49.031,.381,22.533,tile)
    b.box(0,6.524,.433,22.537,13.02,21.481,cream)
    b.box(0,13.125,.235,22.63,.246,22.115,tile)
    for(const i of [-1,1]){
      w.local(0,0,0,i===1?0:Math.PI,()=>{
        for(let k=-5;k<=5;k++){
          if(Math.abs(k)<=2)continue
          w.layer('civic').plane(k*4.396,2.317,11.164,4.377,3.36,0xe4e3df,0,0,civicUV(i===1&&k<0?2:6))
          w.layer('civic').plane(k*4.396,6.294,11.163,4.377,3.295,0xf4f0ee,0,0,civicUV(6))
          d.box(k*4.396-2.148,4.454,11.19,.143,8.82,.213,tile)
          d.box(k*4.396,4.252,11.363,4.412,.139,.75,edge)
        }
        b.box(0,.37,11.158,48.9,.78,.12,edge)
        b.box(0,8.188,11.152,48.94,.157,.298,steel)
        b.box(0,4.847,11.289,48.935,.16,.54,cream)
        w.layer('civic').plane(0,8.74,11.353,22.458,8.34,0xfffefa,0,0,civicUV(7))
        for(let k=-3;k<=3;k++){
          const x=k*2.791
          b.box(x,7.39,11.385,1.27,1.27,.22,steel,0,0,.7854)
          b.box(x,7.39,11.52,1.108,1.108,.074,windowGlass,0,0,.7854)
          d.box(x,7.39,11.596,1.538,.041,.032,frame)
          d.box(x,7.39,11.596,.041,1.538,.032,frame)
        }
        for(const x of [-10.76,10.76])b.box(x,8.871,11.428,.408,8.303,.34,tile)
        b.box(0,12.762,11.399,22.629,.237,.348,tile)
        inscription(w,'化州站',0,10.517,11.566,13.7,3.159,'#9c3260',0,false,'KaiTi')
        for(const k of [-1,0,1]){
          const x=k*6.257
          w.layer('civic').plane(x,2.645,11.271,6.264,3.694,0xfbf9f6,0,0,civicUV(k===0?0:1))
          d.box(x,2.531,11.312,.087,3.453,.097,steel)
          d.box(x,3.629,11.31,6.25,.122,.083,frame)
          d.box(x,2.081,11.36,6.26,.083,.062,red)
          d.box(x,4.693,12.019,5.984,.119,.68,cream)
        }
        if(i===1){
          for(const x of [-7.93,7.93]){
            b.box(x,2.853,13.03,.52,4.442,.558,tile)
            d.box(x,1.027,13.03,.655,.346,.664,edge)
            w.lamp(x,4.59,12.44,11,.81,1.35)
          }
          b.box(0,4.995,12.81,23.27,.481,4.185,steel)
          b.box(0,5.167,12.829,23.355,.595,4.251,tile)
          b.box(0,5.526,12.829,23.451,.115,4.334,edge)
          b.box(0,5.064,15.016,6.67,.94,.145,0x334967)
          inscription(w,'进站口',-1.18,5.068,15.124,3.24,.745,'#f1efe2')
          inscription(w,'Entrance',1.898,5.074,15.125,2.198,.477,'#e5edf2',0,false,'Arial')
          b.box(-16.971,4.34,11.922,4.43,.928,.17,0x324a67)
          inscription(w,'售票厅',-16.971,4.381,12.019,2.762,.619,'#fefff7')
          b.box(16.971,4.34,11.922,4.43,.928,.17,0x324a67)
          inscription(w,'出站口',16.971,4.381,12.018,2.763,.619,'#fefff7')
        }
      })
      w.local(i*24.45,0,0,i*Math.PI/2,()=>{
        for(let k=-2;k<=2;k++)for(let j=0;j<2;j++){
          w.layer('civic').plane(k*4.31,2.321+j*4,.071,4.272,3.71,0xf6f5ed,0,0,civicUV(6))
          d.box(k*4.31,4.172+j*4,.16,4.35,.111,.357,edge)
        }
      })
    }
    // Low granite entrance steps with a pair of brushed steel handrails.
    b.box(0,.397,11.961,21.11,.93,1.972,edge)
    for(let j=0;j<6;j++){
      const y=.144*(6-j)
      b.box(0,y-.12,13.107+j*.37,21.12,.238,.387,0xbab7ad)
      b.box(0,y-.034,13.305+j*.37,21.13,.031,.036,0x868179)
    }
    for(const side of [-1,1]){
      const x=side*10.53
      for(let j=0;j<3;j++)d.cyl(x,1.326-j*.391,12.958+1.049*j,.039,.962,steel,8)
      d.rod([x,1.873,12.85],[x,.909,15.32],.048,steel)
      b.box(side*16,.252,15.41,2.32,.605,2.192,edge)
      b.box(side*16,.56,15.41,2.18,.09,2.11,0x524333)
      w.prop('plane-tree',side*16,15.41,side*.56,.49,99,.476)
      w.prop('park-bench',side*21.2,14.91,.21*side,1,80)
      for(let j=0;j<4;j++)w.prop('hazel-shrub',side*(18+j*1.43),13.53,j*1.1,.305,65)
    }
    w.prop('city-bicycle',24.75,17.33,-.225)
    w.prop('motor-scooter',23.09,17.04,-.26)
    w.prop('street-recycling-bin',-23.83,15.24,.12)
    w.prop('delivery-van',-30.82,7.62,.052,.977,126)
    w.prop('family-sedan',27.78,11.83,.127,1,138)
  })
  w.local(platform.x,0,platform.z,platform.a,()=>{
    for(const side of [-1,1]){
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
          w.sign('化州',i*10,3.26,z-side*.292,3.51,1.06,side===-1?0:Math.PI)
          w.lamp(i*10,4.482,z,14,.751,1)
        }
      }
    }
  })
  w.flush(station.x,station.z,594,178)
}
