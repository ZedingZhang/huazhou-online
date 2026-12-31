import * as T from 'three'
import { bites, drinks, type Dish } from '../game/dining.ts'
import { TAU } from '../game/math.ts'
import { gingerSauce, platter, toppings } from './servings.ts'
import { Batch } from './geometry.ts'

const black=0x21252b,cream=0xfff4de,leaf=0x5aad52,chilli=0xd73921,steel=0xc6c7c4
const ceramic=0xe1e8ea,copper=0xba6526,lemon=0xf4b435
function saucer(b:Batch,shade:number){
  b.cyl(0,.026,0,.199,.046,shade,26,1.201)
  b.cyl(0,.054,0,.198,.012,cream,24,1.136)
  b.hoop(0,.057,0,.23,.006,shade===black?0x927849:0x688ed2,0,Math.PI/2)
}
function bowl(b:Batch,pot:boolean){
  b.cyl(0,.023,0,.15,.045,pot?black:0x758f98,26)
  // A hollow bowl leaves the inner wall visible as the broth recedes.
  b.loft(0,0,0,[[.027,.151,.151],[.063,.18,.18],[.147,.205,.205],[.17,.205,.205],
    [.17,.196,.196],[.075,.178,.178],[.05,.141,.141],[.05,0,0]],pot?copper:ceramic,32)
  b.hoop(0,.17,0,.202,.009,pot?0xf7aa57:cream,0,Math.PI/2)
  b.hoop(0,.083,0,.189,.004,pot?0xe7913a:0x407db0,0,Math.PI/2)
  if(pot)for(const s of [-1,1]){
    b.box(s*.216,.132,0,.119,.029,.07,black)
    b.hoop(s*.243,.149,0,.051,.012,copper,Math.PI/2,Math.PI/2)
  }
}
function hotpotSetting(b:Batch,dish:Dish,side:number){
  // Dividers stay fixed while each portion of stock recedes.
  if(dish.recipe!=='tomato'){
    b.box(0,.126,0,.011,.113,.388,steel)
    if(dish.recipe==='quarters')b.box(0,.126,0,.388,.112,.011,steel)
  }
  b.at(side*.378,0,-.04,0,()=>{
    b.cyl(0,.026,0,.076,.048,ceramic,16,1.28)
    b.cyl(0,.05,0,.09,.017,0x873212,16)
    for(let i=0;i<19;i++){
      const a=i*2.4,r=.073*Math.sqrt(i/19)
      b.rock(r*Math.sin(a),.061,r*Math.cos(a),.009,.006,.01,[leaf,cream,chilli][i%3],a,true)
    }
  })
  b.at(side*.389,0,.217,.097*side,()=>{
    b.soft(0,.021,0,.219,.041,.262,ceramic)
    b.soft(0,.033,0,.199,.032,.242,0xaace72)
    for(let j=-1;j<=1;j++){
      const z=.069*j
      if(dish.recipe==='tomato'){
        for(const s of [-1,1])b.oval(.046*s,.071,z,.041,.027,.031,0xffdfc5)
      }else{
        b.cyl(0,.079,z,.034,.164,0xde5a4b,14,1,0,Math.PI/2)
        for(const s of [-1,1]){
          b.cyl(s*.083,.079,z,.026,.006,0xffc8b1,12,1,0,Math.PI/2)
          b.cyl(s*.086,.079,z,.016,.006,chilli,11,1,0,Math.PI/2)
          b.hoop(.034*s,.079,z,.033,.004,0xffd4ae,Math.PI/2)
        }
      }
    }
  })
}
function broth(b:Batch,dish:Dish){
  const base=dish.recipe==='seafood'?0xc3431c:dish.recipe==='chilled'?0xffefd4:dish.color
  if(dish.recipe==='duo'||dish.recipe==='quarters'){
    const stocks=dish.recipe==='duo'?[0xad1d09,0xf7682e,0xf7682e,0xad1d09]:[0xbc230d,0xf75d27,0xe6b76d,0xffdfb4]
    for(let i=0;i<32;i++){
      const a=i*TAU/32,k=(i+1)*TAU/32
      b.face([0,.166,0],[.196*Math.cos(k),.166,.196*Math.sin(k)],[.196*Math.cos(a),.166,.196*Math.sin(a)],stocks[Math.floor(i/8)])
    }
  }else b.cyl(0,.162,0,.196,.008,base,32)
  for(let i=0;i<51;i++){
    const a=i*2.405,r=.011+.178*(i%11)/11
    b.cyl(r*Math.sin(a),.167,r*Math.cos(a),.001+.002*(i%4),.003,i%3?0xffe2af:lemon,6)
  }
}
function food(b:Batch,dish:Dish,index:number){
  const color=dish.color
  const angle=(index+.5)*TAU/bites,x=Math.cos(angle)*.112,z=Math.sin(angle)*.11
  const greens=(y:number)=>{
    for(let i=0;i<4;i++)b.oval(x+.055*Math.cos(i*2.2),y,z+.048*Math.sin(i*2.2),.034,.011,.021,i%2?0x90c448:leaf,.17,.18,i*1.11)
  }
  switch(dish.plate){
    case 'pot':
    case 'soup':
    case 'noodles':
      b.at(x,.17,z,Math.PI/2-angle,()=>toppings(b,dish,index))
      break
    case 'pizza':{
      const a=index*TAU/bites
      for(let j=0;j<6;j++){
        const u=a+j*TAU/24,l=u+.238
        b.face([.002,.086,0],[.19*Math.sin(u),.086,.19*Math.cos(u)],[.19*Math.sin(l),.086,.19*Math.cos(l)],0xffc453)
        b.rod([.189*Math.sin(u),.091,.189*Math.cos(u)],[.189*Math.sin(l),.091,.189*Math.cos(l)],.018,0xd88831)
      }
      for(let j=-1;j<2;j++)b.cyl(x+.044*j,.099,z,.023,.01,j?color:0xffe691,10)
      greens(.101)
      break
    }
    case 'fish':{
      const u=(index-1.5)*.107
      b.oval(u,.097,0,.067,.048,.113-Math.abs(u)*.345,0xa4572a)
      b.oval(u,.121,.001,.059,.032,.093-Math.abs(u)*.271,color)
      if(!index){
        b.oval(-.181,.147,.013,.019,.01,.019,cream)
        b.oval(-.181,.157,.014,.011,.007,.011,black)
      }
      if(index===3)for(const s of [-1,1])b.oval(.219,.116,s*.033,.057,.011,.022,copper,0,0,-s*.55)
      for(const s of [-1,1])b.oval(u,.153,s*.03,.042,.011,.013,s>0?chilli:leaf,.16,0,.39)
      greens(.081)
      break
    }
    case 'grill':{
      b.soft(x,.102,z,.133,.082,.132,color,index*.28)
      for(let j=-1;j<=1;j++)b.box(x+j*.029,.144,z,.008,.003,.107,0x7c371a,.199)
      greens(.145)
      break
    }
    case 'platter':
      b.at(1.015*x,0,z,Math.PI/2-angle,()=>platter(b,dish,index))
      break
    case 'dim':
    case 'bun':
      b.oval(x,.125,z,.075,.068,.074,color)
      for(let i=0;i<8;i++){
        const a=i*TAU/8
        b.oval(x+.036*Math.sin(a),.171,z+.036*Math.cos(a),.016,.021,.018,color)
      }
      b.oval(x,.194,z,.021,.007,.021,dish.plate==='dim'?chilli:cream)
      break
    case 'ice':
      b.oval(x,.123,z,.088,.092,.09,index%2?cream:color)
      for(let j=0;j<6;j++)b.box(x+.047*Math.cos(j),.207,z+.028*Math.sin(j),.014,.009,.005,j%2?chilli:0x813527,j)
      break
    case 'tea':
      // Segments of fruit arranged around the iced tea.
      b.cyl(x*1.37,.087,z*1.37,.044,.033,index%2?lemon:color,11)
      b.cyl(x*1.37,.109,z*1.37,.038,.013,0xffd472,11)
      break
  }
}
function glass(b:Batch,x:number,z:number,color:number,ice:boolean){
  b.cyl(x,.118,z,.079,.224,ceramic,14,1.14)
  b.cyl(x,.124,z,.082,.183,color,14,1.129)
  b.cyl(x,.231,z,.083,.011,color,14)
  b.hoop(x,.234,z,.089,.004,cream,0,Math.PI/2)
  if(ice){
    for(let j=0;j<4;j++)b.box(x+.039*Math.cos(j*2.1),.239,z+.041*Math.sin(j*2.1),.041,.022,.037,0xffedda,j)
    b.rod([x-.012,.236,z],[x+.039,.398,z+.044],.009,0x257169,7)
    b.cyl(x-.065,.258,z,.048,.013,lemon,15,1,0,1.139)
  }
}

export class PlaceSetting{
  root=new T.Group()
  private portions:T.Mesh[]=[]
  private spoon=new T.Group()
  private mouthful:T.Mesh
  private steam:T.Mesh[]=[]
  private broth?:T.Mesh
  private base=0
  private up=new T.Vector3(0,0,1)
  private to=new T.Vector3()
  private material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,emissive:0x362d22,emissiveIntensity:.18})
  private haze=new T.MeshBasicMaterial({transparent:true,opacity:.044,depthWrite:false,color:0xfff6df})
  constructor(dish:Dish,drink:number,side:number){
    const main=new Batch()
    const liquid=['pot','soup','noodles'].includes(dish.plate)
    if(liquid){
      bowl(main,dish.plate==='pot')
      if(dish.recipe==='duo'||dish.recipe==='quarters'||dish.recipe==='tomato')hotpotSetting(main,dish,side)
      const soup=new Batch()
      broth(soup,dish)
      this.broth=soup.mesh(this.material,false,false)
      this.root.add(this.broth)
    }else if(dish.plate==='platter'){
      saucer(main,ceramic)
      gingerSauce(main)
    }else if(dish.plate==='fish'||dish.plate==='grill'){
      main.soft(0,.027,0,.571,.054,.429,black)
      main.soft(0,.052,0,.546,.023,.402,0x663e29)
      for(const v of [-1,1])main.box(v*.268,.072,0,.028,.04,.378,black)
    }else{
      saucer(main,ceramic)
      if(dish.plate==='tea')glass(main,0,0,dish.color,true)
    }
    // Leave the near edge open for the guest's view and the serving hand.
    main.at(-side*.364,0,.099,0,()=>glass(main,0,0,drinks[drink].color,!!drink),.83)
    this.root.add(main.mesh(this.material,false,false))
    for(let i=0;i<bites;i++){
      const part=new Batch()
      food(part,dish,i)
      const portion=part.mesh(this.material,false,false)
      this.root.add(portion)
      this.portions.push(portion)
    }
    this.base=liquid?.224:dish.plate==='tea'?.277:.186
    this.root.position.set(0,.922,.753)
    const handle=new Batch(),bite=new Batch()
    if(['ice','soup','tea','pot','pizza','bun'].includes(dish.plate)){
      handle.rod([0,0,-.056],[0,0,.194],.008,steel,9)
      handle.oval(0,0,.208,.029,.007,.039,steel)
    }else{
      for(const s of [-1,1])handle.rod([s*.017,0,-.062],[s*.008,0,.211],.006,0x67361d,7,.68)
    }
    bite.oval(0,.019,.208,.026,.021,.027,dish.color)
    this.mouthful=bite.mesh(this.material,false,false)
    this.spoon.add(handle.mesh(this.material,false,false),this.mouthful)
    this.root.add(this.spoon)
    if(liquid&&dish.recipe!=='chilled')for(let i=0;i<8;i++){
      const puff=new T.Mesh(new T.SphereGeometry(1,7,5),this.haze)
      this.steam.push(puff)
      this.root.add(puff)
    }
  }
  pose(time:number,lift:number,left:number,hasFood:boolean){
    const drop=this.broth?left*.018:0
    if(this.broth){
      this.broth.position.y=-drop
      this.broth.scale.x=this.broth.scale.z=1-left*.018
    }
    this.portions.forEach((mesh,i)=>{
      mesh.visible=i>=left
      mesh.position.y=-drop
    })
    for(const [i,puff] of this.steam.entries()){
      const k=(i*.124+time*.507)%1
      puff.visible=left<bites
      puff.position.set(.091*Math.sin(i*4.53)+Math.cos(time*2+i+k)*.037,.23+.36*k,.076*Math.cos(i*3.88))
      puff.scale.setScalar(.041*Math.sin(k*Math.PI))
      puff.scale.y*=1.91
    }
    const arc=Math.sin(Math.PI*lift)
    const hand=new T.Vector3(-.221-.049*arc,1.104+.033*lift+.045*arc,.458-.045*lift)
    const grip=this.spoon.position.set(hand.x+.064+.018*lift,hand.y+.015,hand.z+.076-.078*lift)
    const tip=this.to.set(-.03+.018*lift,.922+this.base-drop+lift*(.271-this.base+drop)+.059*arc,.689-.422*lift)
    this.spoon.quaternion.setFromUnitVectors(this.up,tip.sub(grip).normalize())
    grip.sub(this.root.position)
    this.mouthful.visible=hasFood
    return hand
  }
  dispose(){
    this.root.removeFromParent()
    this.root.traverse(node=>{if(node instanceof T.Mesh)node.geometry.dispose()})
    this.material.dispose();this.haze.dispose()
  }
}
