import * as T from 'three'
import { canvasTexture } from './geometry.ts'
import { randomGenerator } from '../game/math.ts'

export const names=[
  '兰姨糖水铺','陈记拖罗饼','化橘红专卖','谊兴商行','百顺服饰','化州簸箕炊','新华书店','中山公寓','岭南鲜果',
  '清心糖水','金麦饼家','橘乡特产','永发便利店','雅致女装','正宗牛腩粉','文具书屋','诚记五金','四季水果',
  '老友记糖水','麦香园','化州化橘红','惠民超市','时尚衣坊','老街牛杂','学友书城','家电维修','鲜果汇',
  '椰奶清补凉','喜悦西饼','橘香茶行','万顺百货','南方服饰','炭炉烧烤','文印中心','鸿兴电器','阿珍果铺',
  '甜品小站','老字号月饼','长兴药材','华兴商店','布艺窗帘','兄弟快餐','茶阅书房','顺达车行','绿源生鲜',
]
const extra=[
  '鼓楼','化州学宫','大成殿','文光塔','文光公园','三官塘市场','民主路步行街','明伦堂','棂星门','大成门','孔子文化广场',
  '化橘红体验园','中山路','鼓楼路','民主路','东堤路','北京桥','化州大桥','民主桥','北岸大桥','下郭大桥','化州站','橘城路',
  '橘城中路','橘城南路','北京东路','文仙路','东堤南路','宝山公园','东山公园','河茂线','鉴江','西堤路',
  '粤  K · 63D91','粤  K · 92F26','粤  K · 6B719','粤  K · 509L2','化州市公共汽车','化州站  ⇄  河西','化州','南门','江畔茶座','橘城花坊',
  '红豆沙      清补凉','化州传统小食','老城骑楼街','三官塘','橘香','拖罗饼','簸箕炊','北岸','登高路','化橘红','河西','礼门','义路','东庑','西庑','崇圣祠','名宦祠','乡贤祠','罗江大桥','鉴江大桥',
  '今日糖水','现烤拖罗饼','韭菜油簸箕炊','阿杰花衫铺','椰丝瓜仁','新款到店','全路段禁停','振玉','聲金','民主街','生意兴隆通四海','财源广进达三江',
]
const atlas=[...names,...extra]
// Both texture budgets use the same 8-column sign grid.
if(Math.ceil(atlas.length/8)*136>2048)throw new Error('街道招牌超出图集范围')
const paints=['#862c23','#173d36','#803321','#294369','#e3ddd4','#97452c','#e9e3db','#315b67','#40532f',
              '#8b2523','#ccaf73','#73342b','#226154','#2c2d2c','#b73d24','#4f342a','#135d95','#603327']
const roman:Record<string,string>={'中山路':'ZHONGSHAN  LU','鼓楼路':'GULOU  LU','民主路':'MINZHU  LU','东堤路':'DONGDI  LU','橘城路':'JUCHENG  LU','文仙路':'WENXIAN  LU','东堤南路':'DONGDI NANLU','西堤路':'XIDI  LU','北京东路':'BEIJING DONGLU','登高路':'DENGGAO  LU'}
const hex=(i:number)=>'#'+i.toString(16).padStart(6,'0')
export function makeSigns(){
  const t=canvasTexture(4096,2048,c=>{
    const rnd=randomGenerator(712)
    atlas.forEach((str,i)=>{
      c.save();c.translate(i%8*512,Math.floor(i/8)*136)
      const shop=i<names.length
      const road=!!roman[str],plate=str.startsWith('粤')
      const heritage=['民主街','鼓楼','化州学宫','大成殿','大成门','明伦堂','棂星门','文光塔','义路','礼门','东庑','西庑','崇圣祠','名宦祠','乡贤祠'].includes(str)
      const sideTablet=str==='振玉'||str==='聲金'
      const couplet=str==='生意兴隆通四海'||str==='财源广进达三江'
      const bg=couplet?'#ae1b1a':str==='民主街'?'#191c20':sideTablet?'#c3af88':str==='全路段禁停'?'#e7e6dc':shop?paints[i%paints.length]:road?'#13529b':plate?'#144b9c':heritage?'#39291f':
        str==='民主路步行街'?'#57261d':str==='化州站'?'#9e2522':str.endsWith('桥')?'#e6e2d8':i%2?'#3f4f32':'#78261b'
      const ink=couplet?'#ffcc71':sideTablet?'#513125':str==='全路段禁停'?'#242528':heritage||i===0||i===1?'#ffdf95':bg[1]==='e'||bg==='#ccaf73'?'#452719':'#fffaf2'
      c.fillStyle=bg;c.fillRect(0,0,512,136)
      const grad=c.createLinearGradient(0,0,0,136)
      grad.addColorStop(0,'#00000056');grad.addColorStop(.32,'#ffffff07');grad.addColorStop(.95,'#00000011')
      c.fillStyle=grad;c.fillRect(0,0,512,136)
      if(road||plate||heritage||shop&&i%5===0){
        c.strokeStyle=ink;c.lineWidth=2.2;c.strokeRect(9,8,494,120)
        if(heritage)c.strokeRect(14,13,484,110)
      }
      const face=heritage||[0,1,2,5,6,8].includes(i)?'KaiTi, STKaiti, Ink, serif':'Microsoft YaHei, sans-serif'
      const size=plate?73:road?68:Math.min(101,Math.round(441/str.length))
      c.textAlign='center';c.textBaseline='middle'
      c.font=`bold ${size}px ${face}`
      const y=road?50:72
      if(str==='大成门'||couplet){
        // Reuse one atlas cell for vertical plaques and door couplets.
        const step=462/str.length
        for(let j=0;j<str.length;j++){
          c.save();c.translate(25+(j+.5)*step,68);c.rotate(-Math.PI/2)
          c.fillStyle=ink;c.fillText(str[j],0,4,104);c.restore()
        }
      }else{
        c.fillStyle='#00000067';c.fillText(str,258,y+4,451)
        c.fillStyle=ink;c.fillText(str,256,y,451)
      }
      if(road){
        c.font='600 24px Arial';c.fillText(roman[str],256,104)
        c.font='24px sans-serif'
        const eastWest=/文仙|北京|鼓楼/.test(str)
        c.fillText(eastWest?'西':'北',42,61);c.fillText(eastWest?'东':'南',470,61)
      }
      c.globalAlpha=.12
      for(let t=0;t<330;t++){
        const color=Math.floor(rnd(.12,.86)*255)
        c.fillStyle=hex(color*65793);c.fillRect(rnd(0,512),rnd(0,136),rnd(1,3),rnd(1,3))
      }
      c.restore()
    })
  },true)
  t.minFilter=T.LinearMipMapLinearFilter;t.anisotropy=8
  return t
}
export type UV=[number,number,number,number]
export function signUV(name:string):UV{
  const i=Math.max(0,atlas.indexOf(name))
  return [(i%8*512+4)/4096,1-(Math.floor(i/8)*136+133)/2048,504/4096,130/2048]
}
export function civicUV(i:number):UV{return [(i%3+.015)/3,1-(Math.floor(i/3)+.986)/4,.97/3,.972/4]}
export function shopUV(i:number):UV{return [(i%3+.015)/3,1-(Math.floor(i/3)+.985)/3,.97/3,.97/3]}
export function flatUV(col:number,row:number):UV{
  const y=[0,.285,.535,.769,1],r=row%4
  return [col%4*.25+.004,1-y[r+1]+.003,.243,y[r+1]-y[r]-.006]
}
