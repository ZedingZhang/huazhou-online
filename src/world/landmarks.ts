import { parterres, squareLawns } from '../game/civicGarden.ts'
import { civicSquare, hotel } from '../game/town.ts'
import { area2, hotelLot, local, segments } from '../geo/city.ts'
import { TAU } from '../game/math.ts'
import { Surface, TownBuilder, type World } from './builder.ts'
import { civicUV } from './signs.ts'
import { inscription } from './lettering.ts'

const ice=0xa3cee0, cream=0xddcfb6, trim=0x9f927d, glass=0x4f808a
function glazing(w:TownBuilder,x:number,y:number,z:number,width:number,h:number,color=ice,cols=1){
  for(let j=0;j<cols;j++){
    const gx=x+width*((j+.5)/cols-.5)
    w.layer('glazing').plane(gx,y,z,width/cols+.019,h+.013,color,0,0,civicUV(10))
  }
}
function dome(w:TownBuilder,x:number,y:number,z:number,r:number){
  const b=w.base
  b.cyl(x,y+.083,z,r*1.04,.33,trim,32)
  b.oval(x,y,z,r,r*.671,r,0xc7bc99)
  for(let k=0;k<20;k++)w.local(x,y,z,k*TAU/20,()=>{
    const p=(i:number):[number,number,number]=>[0,Math.sin(i*TAU/32)*r*.68,r*1.004*Math.cos(i*TAU/32)]
    for(let i=0;i<8;i++)b.rod(p(i),p(i+1),.057,0xe4daba,5)
  })
  b.cyl(x,y+r*.77,z,r*.052,r*.39,0xb5975c,9,.16)
}
function columnTower(w:TownBuilder,x:number,z:number,r:number,top:number,col:number,large=false){
  const b=w.base
  b.cyl(x,(top+20)/2,z,r,top-20,col,28)
  const n=large?24:12
  for(let i=0;i<n;i++)w.local(x,0,z,i*TAU/n,()=>{
    const offset=r*(large?.991:.968)
    for(let j=0;j<7;j++)glazing(w,0,28+(top-28)*(j+.5)/7,offset,r*TAU/n,(top-28)/7,large?0x578595:0x85d6be)
    b.box(0,(top+27)/2,offset+.04,.091,top-27,.11,large?0x6d8a8b:0x699599)
  })
  for(let i=0;i<23;i++){
    const y=27.8+i*3.46
    if(y<top-2.4)b.cyl(x,y,z,r+.19,.342,large?0x648689:cream,24)
  }
  b.cyl(x,top-3.632,z,r+.353,.42,cream,28)
  b.cyl(x,top-.236,z,r+.337,.497,cream,28)
  w.layer('trim').cyl(x,top-.428,z,r+.407,.217,cream,28)
  dome(w,x,top,z,r+.027)
}

/** OSM way 1226965486 supplies the curved podium footprint. Each upper bay
 *  follows the concave tower arc and gets its own window, spandrel and pier. */
export function riverHotel(world:World){
  const w=new TownBuilder(world),b=w.base,q=w.detail
  const roof=new Surface()
  roof.polygon(hotelLot,18.18,0xd4c7ad,6.35)
  roof.done(world.m.stone,world.scene)
  const winding=area2(hotelLot)<0?1:-1
  segments(hotelLot,(x,z,u,v,len)=>{
    const a=Math.atan2(winding*(z-v),winding*(u-x))
    w.local((x+u)/2,0,(z+v)/2,a,()=>{
      const n=Math.max(1,Math.round(len/3.636))
      b.box(0,9.074,-.39,len+.21,18.132,.78,0xb49766)
      for(let i=0;i<4;i++){
        const y=i*4.31+2.22
        glazing(w,0,y,.021,len,3.975,i===0?0x968d71:0xd6af68,n)
        b.box(0,y+2.037,.116,len+.324,.488,.564,cream)
      }
      for(let i=0;i<n;i++){
        const x=len*(i/n-.5)
        b.box(x,8.63,.166,.31,17.26,.474,cream)
        for(let k=1;k<3;k++)q.box(x+k*len/n/3,8.564,.18,.061,17.14,.071,0x845b32)
      }
      for(let i=0;i<4;i++)b.box(0,17.348+i*.299,.126,len+.41,.226,1.41-i*.116,[trim,cream,trim,cream][i])
    })
  },true)
  w.local(hotel.x,0,hotel.z,0,()=>{
    const radius=111,step=.0411,num=8
    const center=radius+6.81
    for(const side of [-1,1]){
      b.cyl(37*side,20.382,1,15.067,4.52,0xc2ac8a,24)
      b.cyl(37*side,22.641,1,15.285,.574,cream,24)
      b.cyl(37*side,24.56,1,10.93,3.441,glass,24)
      b.cyl(37*side,26.214,1,11.122,.447,cream,24)
      for(let i=0;i<num;i++){
        const a=side*(i+.5)*step
        w.local(radius*Math.sin(a),0,center-radius*Math.cos(a),-a,()=>{
          const width=radius*step+.071
          b.box(0,60.62,-10.97,width+1.13,84.957,21.952,0xb0a691)
          for(const s of [-1,1])w.local(0,0,s===1?.031:-21.993,s===1?0:Math.PI,()=>{
            glazing(w,0,22.783,.01,width,8.24,0xb8c5ba)
            for(let j=0;j<21;j++){
              const y=28.034+j*3.466
              glazing(w,0,y+1.295,.046,width-.752,2.615,j%7===3?0xbfced8:0xd0d6de)
              b.box(0,y-.28,.028,width,.695,.52,cream)
              b.box(0,y-.044,.135,width,.14,.56,trim)
              b.box(0,y+1.252,.127,.117,2.698,.12,cream)
            }
            for(const k of [-1,1])b.box(k*(width/2-.17),64.57,.065,.511,76.98,.965,cream)
            b.box(0,101.622,.143,width+1.1,4.783,.49,0xe2d9c5)
            b.box(0,102.96,.567,width+1.38,.349,1.6,trim)
            b.box(0,103.6,.515,width+1.29,.77,1.417,cream)
            w.layer('trim').box(0,103.873,1.435,width+1.18,.237,.114,0xdecead)
            b.box(0,104.026,.651,width+1.158,.241,1.592,trim)
            b.box(0,98.9,.483,width+1.11,.417,.958,trim)
            b.box(0,99.327,.489,width+1.11,.461,.973,cream)
            b.cyl(0,99.605,.57,1.538,.167,0x4e6976,18,1,Math.PI/2)
          })
        })
      }
      const x=side*radius*Math.sin(step*num)
      const z=center-radius*Math.cos(step*num)-10.056
      columnTower(w,x,z,6.119,104.224,0x46797d)
      b.box(side*34,60.527,z-4.31,6.78,84.567,13.008,cream)
      for(let i=0;i<22;i++)b.box(side*36.54,28.07+i*3.43,z-1.27,2.882,.361,19.14,0xbeb3a0)
    }
    columnTower(w,0,4.88,7.35,111.13,0x2d586a,true)
    b.cyl(0,105.359,4.88,8.23,1.57,cream,32)
    b.cyl(0,104.47,4.88,8.58,.448,trim,32)
    b.box(0,105.691,-8.132,21.993,3.909,14.26,0xada597)
    for(const s of [-1,1]){
      w.local(0,0,s===1?34.22:-38.712,s===1?0:Math.PI,()=>{
        // The golden marquee wraps the driveway below the blue bay window.
        b.box(0,4.433,0,23.451,8.97,.714,0x605a50)
        for(let i=-2;i<=2;i++){
          w.layer('civic').plane(i*4.23,3.647,.425,4.161,7.17,0xd9dce2,0,0,civicUV(0))
        }
        for(let i=0;i<26;i++){
          const a=(i-13)*1.013,c=a+1.056
          const y=(x:number)=>13.916-.016*x*x
          b.rod([a,y(a),8.98],[c,y(c),8.98],.546,0xb39160,6)
          b.box(a,y(a),4.358,1.121,.843,9.11,0x66503a)
          w.layer('trim').rod([a,y(a)+.44,9.07],[c,y(c)+.44,9.07],.109,0xe4c382,6)
        }
        for(const sign of [-1,1])for(const j of [0,1]){
          const x=sign*(9.16+j*1.43)
          b.cyl(x,6.045,7.233,.48,12.11,0xae8451,16)
          b.cyl(x,1.186,7.233,.575,2.38,0x655949,16)
          w.lamp(x,9.67,7.233,17,.84,2.541)
        }
        b.box(0,16.613,.511,29.6,2.97,.332,0x52483a)
        inscription(w,'星河国际假日酒店',0,16.616,.724,25.57,2.143,'#f6cd76')
      })
    }
    for(let i=0;i<7;i++)for(const side of [-1,1])w.lamp(side*(6+i*4.65),28.153,9.89+i*.434,8,.29,2.835)
    for(const side of [-1,1])for(let i=0;i<4;i++){
      const x=side*(15.68+i*5.91)
      w.prop('plane-tree',x,48.292,.315*i,.438,138)
      w.prop('hazel-shrub',x,49.39,.753*i,.84,79)
      w.prop('family-sedan',x,60.24,Math.PI*.916,.97,123,.02,i%2?0xb5a89f:0x5e777e)
    }
  })
  w.flush(hotel.x,hotel.z,832,103)
}

/** City square and the strip of planted medians immediately south of Fuqian
 *  Road. The administrative hall is a visual exterior only. */
export function publicSquare(world:World){
  const w=new TownBuilder(world),b=w.base,q=w.detail
  const plaza=new Surface(),grass=new Surface()
  const a=civicSquare.a
  for(const s of [-1,1]){
    const start=local(civicSquare,a,s*49,36),end=local(civicSquare,a,s*49,92)
    grass.quad(start.x,start.z,end.x,end.z,30.7,-.006,0xb5cd98,5.87)
  }
  const start=local(civicSquare,a,0,12),end=local(civicSquare,a,0,96)
  plaza.quad(start.x,start.z,end.x,end.z,18.53,-.005,0xe1ddd8,4.13)
  plaza.quad(261,-1400.2,416,-1402,3.7,-.003,0xe1ddd8,4.13)
  // Set the paving above the terrain but below the four lawn polygons.
  plaza.quad(339.4,-1374,339.4,-1253,80,-.029,0xf8fcff,4.19)
  const garden=new TownBuilder(world)
  for(const l of squareLawns)segments(l,(x,z,u,v,len)=>{
    const yaw=Math.atan2(u-x,v-z)
    garden.base.box((x+u)/2,.014,(z+v)/2,.236,.066,len+.052,0xb6b2a7,yaw)
  },true)
  for(const [i,bed] of parterres.entries()){
    const {x,z,width,depth,s,treeX,treeZ}=bed
    grass.quad(x-width/2,z,x+width/2,z,depth/2,-.006,0xa7d48d,5.86)
    for(const side of [-1,1]){
      garden.base.box(x,.048,z+side*depth/2,width+.18,.126,.196,0xa8a59c)
      garden.base.box(x+side*width/2,.048,z,.196,.126,depth+.18,0xa8a59c)
      const u=x+side*width*.37
      garden.prop('hazel-shrub',u,z+2.964,i,.626,132)
    }
    garden.prop('plane-tree',treeX,treeZ,i*1.897,.473,224)
    garden.prop('park-bench',x-s*(width/2+1.093),z,-s*Math.PI/2,1,131)
    garden.prop('city-street-lamp',x-s*(width/2+1.184),z-4.722,-s*Math.PI/2,.831,178)
    garden.lamp(x-s*(width/2+2.344),6.865,z-4.722,14,.852,1.964)
  }
  for(const z of [-1371.25,-1255.71])for(const s of [-1,1]){
    for(let j=0;j<12;j++)garden.prop('hazel-shrub',339.45+s*(5.44+3.868*j),z,j,.467,121)
  }
  garden.flush(339.4,-1314,463,127)
  plaza.done(world.m.pavement,world.scene)
  grass.done(world.m.park,world.scene)
  w.local(civicSquare.x,0,civicSquare.z,a,()=>{
    b.box(0,16.26,0,114,32.47,26.919,0xd3d1ca)
    for(const side of [-1,1])w.local(0,0,0,side===1?0:Math.PI,()=>{
      for(const s of [-1,1]){
        for(let j=0;j<9;j++){
          const y=2.418+3.43*j
          for(let k=0;k<10;k++){
            const x=(16.34+k*4.002)*s
            w.layer('civic').plane(x,y,13.486,3.887,2.706,0xc9d6dd,0,0,civicUV(6))
            b.box(x,y+1.38,13.662,4.086,.182,.453,0xd0cdc4)
          }
        }
        b.box(s*13.95,19.28,13.7,1.762,28.513,1.121,0xe2e1d9)
        b.box(s*51.92,16.8,13.717,1.044,31.252,1.042,0xd3cabb)
        b.box(s*32.45,32.269,13.713,49.7,.526,1.173,0xcccac5)
      }
      b.box(0,21.186,14.134,25.787,25.278,1.612,0x446687)
      // One continuous reflection across the curtain wall. The previous
      // per-bay image repeated the same distant building on every floor.
      // Align the seven complete bays of the window atlas to the mullions.
      const span=25.384
      w.layer('glazing').plane(0,20.59,14.987,span,24.26,0x82b7de,0,0,[539/1536,7/1024,459/1536,220/1024])
      for(let j=0;j<7;j++){
        const y=10.121+3.489*j
        b.box(0,y+1.637,15.021,25.678,.211,.21,0xa7bdd1)
      }
      for(let j=-7;j<=7;j++){
        const x=j*span/14
        if(j%2)b.box(x,20.59,15.084,.081,24.34,.142,0x7e9ab3)
        else q.box(x,20.59,15.049,.042,24.34,.093,0x617f94)
      }
      b.box(0,34.955,13.512,30.187,3.921,3.431,0xe3e0d5)
      b.face([-15.12,36.771,15.241],[15.12,36.771,15.241],[0,40.231,15.241],0xdedacf)
      for(const i of [-1,1])b.rod([0,40.31,15.24],[i*15.32,36.86,15.24],.17,0xb2b2af,6)
      for(let i=-3;i<=3;i++)w.layer('glazing').plane(i*3.23,34.7,15.247,1.22,1.941,0x63839b,0,0,civicUV(6))
      for(let i=-2;i<=2;i++)w.layer('civic').plane(i*4.654,3.826,13.56,4.619,7.436,0xd4dce2,0,0,civicUV(0))
      b.box(0,7.597,15.801,30.66,1.522,4.963,0xdad7cb)
      for(const i of [-1,1])b.cyl(i*12.61,3.537,17.25,.537,7.094,0xdfdcd2,16)
      for(const i of [-2,-1,0,1,2])w.lamp(i*5.3,6.535,17.963,11,.814,1.831)
    })
    b.box(0,1.794,27.52,20.92,3.52,5.123,0xe6e3dc)
    b.box(0,3.668,27.52,21.12,.278,5.481,0xaba99e)
    w.layer('civic').plane(0,1.723,30.136,14.623,3.163,0xd1d7e0,0,0,civicUV(1))
    b.box(0,4.686,27.52,14.213,1.855,4.693,0xf5f5ef)
    inscription(w,'为人民服务',0,4.68,29.981,10.26,1.486,'#9e2820',0,false,'Ink')
    b.cyl(0,41.853,0,.083,7.532,0xc4c8cb)
    b.box(-1.242,44.656,0,2.46,1.497,.047,0xac2820)
    for(const s of [-1,1]){
      for(let j=0;j<5;j++)for(let i=0;i<4;i++){
        const x=s*(23+i*16.5),z=39+j*12.3
        if((i+j)%3!==1)w.prop('plane-tree',x,z,1.38*i+j,.336+(i%3)*.021,148)
        w.prop('hazel-shrub',x+1.62,z+2.787,j,.679,99)
      }
      for(let j=0;j<8;j++){
        w.prop('hazel-shrub',17.7*s,39+j*7.47,.914,.524,86)
        if(j%3===0)w.prop('park-bench',15.356*s,39+j*7.47,-s*Math.PI/2)
      }
      for(let i=-2;i<=2;i++)w.prop('family-sedan',(43+i*5.4)*s,22.418,.478+s*1.57,.94,110,.01,i%2?0xffffff:0x888a8b)
      for(let i=0;i<4;i++){
        const z=41+i*16.53
        w.prop('city-street-lamp',s*15,z,-s*1.571,.785,148)
        w.lamp(s*13,6.96,z,12,.874,2.443)
      }
    }
  })
  w.flush(civicSquare.x,civicSquare.z,683,119)
}
