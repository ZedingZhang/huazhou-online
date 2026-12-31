import type { Shop } from '../game/shops.ts'
import { outfits, shoes, stockFor, type Style } from '../game/wardrobe.ts'
import type { Batch, XYZ } from './geometry.ts'

const white=0xfff7e8,black=0x201e20,brass=0xc19a61
export function garment(r:Shop,i:number){
  const styles=stockFor(r.id,'outfit')
  return outfits[styles[i%styles.length]]
}
export function pair(r:Shop,i:number){
  const styles=stockFor(r.id,'shoes')
  return shoes[styles[i%styles.length]]
}

// A shoe has a tapered toe box, instep, padded heel, outsole and throat.
// Join successive cross sections, keeping even the deep wall displays cheap.
export function shoe(b:Batch,style:Style,detail:boolean){
  const {color,base,trim,cut}=style
  const last=[
    [-.212,.046,.047,.179],[-.168,.088,.052,.187],[-.047,.08,.049,.218],
    [.064,.092,.046,.133],[.164,.082,.055,.104],[.218,.045,.068,.092],
  ]
  let prev:XYZ[]=[]
  for(const [i,[x,w,y,h]] of last.entries()){
    const next:XYZ[]=[[x,y-.04,-w],[x,y-.04,w],[x,y,w],[x,h-.014,w*.78],[x,h,-w*.716],[x,y,-w]]
    if(!i||i===last.length-1){
      b.face(next[0],next[1],next[2],base,next[5])
      b.face(next[5],next[2],next[3],i?color:trim,next[4])
    }
    if(i)for(let k=0;k<next.length;k++){
      const j=(k+1)%next.length
      const c=k<2||k===5?base:i===1&&cut!==4?trim:cut===3&&i===5?base:color
      b.face(prev[k],next[k],next[j],c,prev[j])
    }
    prev=next
  }
  b.box(-.117,.181,.003,.089,.018,.098,black)
  if(cut===4)b.box(.027,.168,.007,.032,.025,.161,trim,0,0,-.589)
  else{
    b.box(.032,.114,.071,.132,.027,.011,trim,.05,0,-.463)
    if(detail)for(let j=0;j<4;j++)b.box(-.043+j*.027,.214-j*.021,0,.012,.012,.124,white,0,0,-.61)
  }
}

export function onHanger(b:Batch,item:Style,showFront:boolean){
  const {color,trim,cut}=item
  b.box(0,1.993,0,.021,.221,.03,brass)
  for(const s of [-1,1]){
    b.box(s*.166,1.862,0,.372,.041,.038,brass,0,0,-s*.321)
    b.box(s*.341,1.632,0,.194,.358,.15,cut===8?white:cut===6||cut===3?trim:color,0,0,s*.462)
  }
  b.box(0,1.362,.004,.59,.919,.156,color)
  b.box(0,1.819,.004,.414,.129,.145,color)
  if(!showFront)return
  b.box(0,1.812,.085,.174,.061,.017,trim)
  if(cut===8||cut===9){
    for(const s of [-1,1])b.box(s*.067,1.739,.091,.142,.132,.021,cut===8?white:trim,0,0,-s*.683)
    b.box(0,1.631,.115,.057,cut===8?.379:.197,.019,trim)
    if(cut===8)for(let i=0;i<3;i++)b.box(0,1.126+.109*i,.092,.025,.026,.016,brass)
  }else if(cut===2||cut===4){
    for(let i=0;i<6;i++)b.box(0,1.003+i*.107,.088,.591,.036,.014,trim)
    if(cut===4)for(let i=-2;i<=2;i++)b.box(i*.112,1.351,.096,.026,.88,.009,trim)
  }else{
    b.box(.146,1.578,.09,.134,.126,.016,trim)
    b.box(.146,1.593,.1,.069,.046,.008,white)
    if(cut!==6)b.box(0,1.349,.087,.019,.893,.016,trim)
  }
  b.box(-.136,1.709,.109,.061,.113,.017,white,0,0,-.27)
}

export function mannequin(b:Batch,item:Style,pose:number,dress:boolean){
  const {base,color,trim,cut}=item,ivory=0xf5e8d8
  for(const s of [-1,1]){
    const x=s*(.149+.034*pose),z=s*.124*pose
    b.rod([s*.102,.877,0],[x,.463,z*.637],dress? .083:.114,dress?ivory:base,9,.79)
    b.rod([x,.47,z*.637],[x,.111,z],dress?.069:.087,dress?ivory:base,9,.72)
    b.oval(x,.074,z+.039,.086,.062,.168,dress?black:white,0,0,s*.17)
    b.rod([s*.192,1.446,0],[s*.274,1.177,.035],.105,cut===8?white:cut===6||cut===3?trim:color,9,.78)
    const hand:XYZ=s===pose?[s*.189,1.066,.219]:[s*.269,.879,.102]
    b.rod([s*.274,1.216,.031],hand,.069,ivory,8,.635)
    b.oval(hand[0],hand[1]-.054,hand[2],.046,.094,.049,ivory,.155*s)
  }
  b.loft(0,0,0,dress?
    [[.443,.348,.294],[.666,.294,.243],[.917,.236,.178],[1.03,.173,.129]]:
    [[.818,.209,.132],[.937,.228,.144],[1.027,.19,.124]],dress?trim:base,12)
  b.loft(0,0,0,[[.936,.223,.159],[1.124,.19,.124],[1.394,.249,.158],[1.479,.244,.129],[1.522,.087,.083]],color,12)
  if(cut===2)for(let i=0;i<5;i++){
    const y=1.034+i*.073,k=Math.abs(y-1.13)
    b.loft(0,0,0,[[y,.197+k*.223,.131+k*.158],[y+.028,.199+k*.223,.132+k*.158]],trim,12)
  }
  if(cut===8||cut===9){
    for(const s of [-1,1])b.box(s*.052,1.449,.133,.102,.081,.029,cut===8?white:trim,0,0,-s*.579)
    b.box(0,1.376,.163,.043,cut===8?.201:.121,.014,trim)
    if(cut===8)for(let i=0;i<3;i++)b.box(0,1.047+i*.073,.144,.02,.02,.022,brass)
  }
  if(cut===3||cut===6)b.cyl(.116,1.339,.14,.046,.012,trim,9,1,Math.PI/2)
  b.cyl(0,1.553,0,.069,.205,ivory,10)
  b.oval(0,1.737,0,.119,.164,.123,ivory)
  if(dress){
    for(const s of [-1,1])b.oval(s*.051,1.765,.112,.042,.025,.017,black)
    b.box(0,1.768,.121,.122,.009,.011,black)
  }else if(pose===1){
    b.cyl(0,1.855,0,.129,.109,trim,12,.72)
    b.oval(0,1.81,.079,.122,.018,.149,trim)
  }
}
