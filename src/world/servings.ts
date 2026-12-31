import type { Dish } from '../game/dining.ts'
import { TAU } from '../game/math.ts'
import type { Batch } from './geometry.ts'

const cream=0xfff1bf,leaf=0x449444,lime=0x98cd45,chilli=0xe54022
function scallions(b:Batch,x:number,y:number,z:number){
  for(let j=0;j<6;j++){
    const a=j*2.4
    b.hoop(x+.027*Math.sin(a),y+.002*j,z+.018*Math.cos(a),.006,.0027,j%3?leaf:lime,j,1.42+j*.194)
  }
}
function prawn(b:Batch){
  // A curling, segmented shell with a split tail and two whiskers.
  const coral=0xfb5d29
  for(let j=0;j<8;j++){
    const a=.51+j*.376,x=.049*Math.cos(a),z=.049*Math.sin(a),r=.024-j*.00151
    b.oval(x,.021,z,r,r,r*.871,j<2?chilli:coral,0,0,-a)
    b.oval(x,.021+r*.65,z,r*.79,r*.405,.006,0xffc798,0,0,-a)
  }
  for(const s of [-1,1]){
    b.oval(-.048+s*.01,.021,-.032,.011,.008,.024,coral,0,-.36,-s*.48)
    b.oval(.046+s*.012,.042,.016,.004,.005,.004,0x43191c)
    b.rod([.043,.02,.01],[s*.027+.039,.014,-.058],.0019,0xfb8b3e,5,.41)
  }
  b.rod([.045,.027,.01],[.054,.025,-.025],.012,coral,7,.05)
}
function mussel(b:Batch){
  b.oval(0,.014,0,.041,.021,.072,0x193e3e)
  b.oval(0,.029,0,.036,.008,.066,0x89aca2)
  b.oval(0,.035,0,.026,.016,.042,0xf8921d)
  b.oval(.036,.046,0,.036,.008,.071,0x112c34,1.32)
  b.oval(.029,.046,0,.031,.006,.062,0x427167,1.32)
}
function shiitake(b:Batch){
  b.cyl(0,.014,0,.03,.027,0xffedc6,14,1.39)
  b.oval(0,.021,0,.047,.029,.046,0x67341b)
  for(let i=0;i<3;i++)b.oval(0,.047,0,.006,.005,.037,cream,0,0,i*1.047)
}
function greens(b:Batch){
  for(let i=-1;i<=1;i++){
    b.oval(-.038,.013,-.039+i*.024,.043,.014,.021,i?0x408943:0x70ad3e,-.005,.1,i*.44)
    b.oval(-.011,.016,-.039+i*.017,.028,.011,.008,lime,-.132,0,i*.44)
  }
}
// Each cluster belongs to one serving. Both the liquid and its toppings
// sink together as the player eats.
export function toppings(b:Batch,dish:Dish,i:number){
  if(dish.recipe==='chilled'){
    for(let j=-1;j<=1;j++){
      b.soft(j*.04,.02,0,.05,.047,.058,j?0xf34943:0xfdb537,.53*j+.271)
      b.oval(j*.033,.014,-.051,.014,.016,.013,cream)
    }
    b.oval(0,.043,0,.03,.005,.009,leaf,0,0,.4)
    return
  }
  if(dish.recipe==='beans'){
    for(let j=0;j<13;j++){
      const a=j*2.4,r=.012+.004*j
      b.oval(r*Math.sin(a),.01,r*Math.cos(a),.014,.013,.009,j%3?0x95362c:0x721d15,.2,.09,j)
    }
    b.soft(.012,.031,.018,.009,.008,.074,0xf39732,.66)
    return
  }
  greens(b)
  switch(dish.recipe){
    case 'duo':case 'quarters':case 'tomato':
      if(dish.recipe==='tomato'){
        if(i%2)for(const sign of [-1,1]){
          b.oval(sign*.027,.023,.015,.032,.025,.04,0xffdbc6)
          b.oval(sign*.027,.042,.016,.024,.012,.029,cream)
        }else for(let k=-2;k<=2;k++){
          b.rod([-.052,.01,k*.009],[.031,.034,k*.017],.006,cream,7)
          b.oval(.038,.041,k*.017,.013,.012,.013,0xffe3a1)
        }
      }else if(i===0){
        for(let k=-1;k<=1;k++)b.soft(.044*k,.027,.008,.046,.048,.065,0x712626,.29)
      }else if(i===1){
        for(let k=-1;k<=1;k++){
          b.cyl(k*.041,.027,.008,.021,.093,0xc34a36,12,1,Math.PI/2)
          b.hoop(k*.041,.026,.029,.021,.004,0xffbf9c)
        }
      }else if(i===2&&dish.recipe==='quarters')shiitake(b)
      else{
        b.cyl(0,.018,0,.056,.026,cream,16)
        for(let k=0;k<7;k++)b.cyl(.036*Math.sin(TAU*k/7),.032,.036*Math.cos(TAU*k/7),.009,.004,dish.color,8)
      }
      break
    case 'seafood':
      if(i%2)prawn(b)
      else{
        b.at(-.022,.001,.016,.62,()=>mussel(b),.9)
        b.at(.037,.002,-.021,.06,()=>mussel(b),.731)
      }
      break
    case 'mushrooms':
      if(i%2)shiitake(b)
      else{
        b.soft(.02,.022,.024,.069,.05,.065,cream,.23)
        b.at(-.036,.001,-.025,.45,()=>shiitake(b),.7)
      }
      break
    case 'tofu':
      for(let j=0;j<3;j++)b.oval(.018*j-.019,.024+.007*j,.021*j-.016,.019,.021,.047,j%2?cream:0xfffbeb,.32,.12,-.69)
      break
    case 'meatballs':case 'beef':
      if(i%2){
        for(let j=-1;j<=1;j++)b.oval(.041*j,.018,.036-.047*Math.abs(j),.031,.032,.03,dish.recipe==='beef'?0xb06f49:0xf8e6cf)
      }else if(dish.recipe==='meatballs'){
        b.soft(.021,.011,.018,.06,.042,.063,cream,.44)
        b.oval(-.027,.017,-.023,.035,.035,.035,0xd29f74)
      }else{
        for(let j=0;j<3;j++){
          b.soft(.038*j-.039,.024,.018,.046,.029,.112,0xc85d3b,.46,0,.29)
          b.soft(.038*j-.039,.039,.018,.007,.007,.111,0xffc397,.46)
        }
      }
      break
    default:
      for(let j=0;j<5;j++)b.hoop(.007*j,.009+j*.004,-.006*j,.043+.004*j,.005,0xffe8ac,0,1.51)
      for(let j=-1;j<=1;j++)b.soft(j*.036,.044,.01,.037,.028,.067,0x984829,.54,0,.31)
  }
  if(i%2===0)scallions(b,.005,.051,.017)
}

export function platter(b:Batch,dish:Dish,i:number){
  const roast=dish.recipe==='pigeon',pork=dish.recipe==='trotter'
  const meat=roast?0x99562f:pork?0xb15c31:0xf3ce9c
  const skin=dish.color
  for(let j=-1;j<=1;j++){
    b.oval(j*.036,.067,.038,.023,.014,.05,j?0x3f7e36:leaf,.038,.21,-j*.59)
    b.oval(j*.036,.076,.038,.004,.007,.042,lime,.027,0,-j*.59)
  }
  if(i%2&&!pork){
    // The tapered leg and exposed bone on a poached chicken or roast pigeon.
    b.rod([-.005,.102,-.03],[.019,.125,.062],.055,skin,14,.38)
    b.oval(-.008,.109,-.022,.055,.047,.059,skin)
    b.oval(-.013,.147,-.021,.037,.009,.027,roast?0xce7135:0xffdf81)
    b.rod([.016,.125,.061],[.025,.131,.089],.012,cream,9)
    for(const s of [-1,1])b.oval(.025+s*.011,.131,.084,.014,.014,.016,cream)
    scallions(b,-.007,.156,-.017)
  }else{
    for(let j=-1;j<=1;j++){
      const x=j*.041,y=.106-Math.abs(j)*.006
      b.soft(x,y,-.014,.045,.069,.109,meat,.14,-.082,.129)
      b.soft(x,y+.033,-.014,.046,.019,.114,skin,.14,-.079,.132)
      b.oval(x+.009,y,.041,.015,.017,.005,pork?0xffca92:cream,0,0,.19)
      b.oval(x+.009,y,.046,.009,.011,.003,pork?0xb25432:0xcf9263,0,0,.19)
      b.box(x,y+.045,-.015,.006,.006,.064,roast?0x87340f:0xffdc87,.144,-.079)
    }
    scallions(b,0,.151,-.026)
  }
  if(pork){
    b.cyl(.006,.096,.049,.04,.018,0xffb722,14)
    b.cyl(.006,.107,.049,.035,.006,0xffe679,14)
    for(let j=0;j<3;j++)b.box(.006,.111,.049,.068,.003,.003,cream,j*TAU/6)
    b.oval(0,.16,-.014,.041,.007,.01,chilli,.14,0,.6)
  }
}

export function gingerSauce(b:Batch){
  b.cyl(0,.082,0,.037,.047,0xf9efdb,20,1.34)
  b.cyl(0,.107,0,.041,.005,0xa8601e,19)
  for(let j=0;j<29;j++){
    const a=2.39*j,r=.006+j*.00113
    b.box(r*Math.cos(a),.112,r*Math.sin(a),.009,.008,.008,j%3?0xffda78:leaf,a)
  }
}
