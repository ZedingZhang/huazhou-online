import { clamp } from './math.ts'
import type { Progress } from './progress.ts'

export const sections=['生鲜果蔬','冷藏冷冻','面包熟食','化州特产','饮料糖果','日用百货']
export const goods=[
  {name:'红心番石榴',unit:'个',price:3,energy:28,boost:0,art:'guava'},
  {name:'化州甜橙',unit:'袋',price:4,energy:32,boost:5,art:'orange'},
  {name:'鲜牛奶',unit:'瓶',price:3,energy:20,boost:12,art:'milk'},
  {name:'椰奶雪糕',unit:'支',price:2,energy:14,boost:9,art:'ice'},
  {name:'黄油菠萝包',unit:'个',price:5,energy:46,boost:0,art:'bun'},
  {name:'豉油鸡',unit:'份',price:9,energy:75,boost:10,art:'deli'},
  {name:'拖罗饼',unit:'盒',price:8,energy:55,boost:20,art:'cake'},
  {name:'橘红糕',unit:'包',price:6,energy:34,boost:20,art:'cube'},
  {name:'荔枝汽水',unit:'罐',price:3,energy:10,boost:22,art:'soda'},
  {name:'花生糖',unit:'袋',price:2,energy:16,boost:5,art:'candy'},
  {name:'清凉湿巾',unit:'包',price:2,energy:10,boost:8,art:'wipes'},
  {name:'运动毛巾',unit:'条',price:6,energy:12,boost:36,art:'towel'},
]
export const prizes=['橘宝','花花兔','江畔小猫','蓝鲸仔','蜜桃熊','青柠蛙']
export type MallSave={cart:number[],bag:number[],plush:number[],best:number,races:number}
const count=(v:unknown,max:number)=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=0&&v<=max?v:0
export function mallSave(v?:Partial<MallSave>|null):MallSave{
  const list=(slots:number,src?:number[],max=999)=>Array.from({length:slots},(_,i)=>count(Array.isArray(src)?src[i]:0,max))
  return {cart:list(goods.length,v?.cart,9),bag:list(goods.length,v?.bag),plush:list(prizes.length,v?.plush,999999),
    best:count(v?.best,86400000),races:count(v?.races,999999)}
}
export const pieces=(items:number[])=>items.reduce((a,b)=>a+b,0)
export const totalPrice=(items:number[])=>goods.reduce((v,g,i)=>v+g.price*items[i],0)
export function changeCart({cart,bag}:MallSave,i:number,n:number){
  if(!Number.isInteger(i)||!goods[i]||Math.abs(n)!==1||cart[i]+n<0||cart[i]+n>9||bag[i]+cart[i]+n>999)return false
  cart[i]+=n
  return true
}
export const giftCost=10
const orange=goods.findIndex(g=>g.art==='orange')
export function checkout(s:Progress,maohe=false){
  const {cart,bag}=s.mall
  if(cart.length!==goods.length||cart.some((n,i)=>!Number.isInteger(n)||n<0||n>9||n+bag[i]>999))return
  const total=totalPrice(cart)
  if(!total||s.coins<total)return
  const items=cart.slice()
  s.coins-=total
  for(const i of cart.keys())bag[i]+=cart[i]
  cart.fill(0)
  // A simplified in-game version of the mall's spend-and-receive event.
  const gift=maohe&&total>=giftCost&&bag[orange]<999
  if(gift)bag[orange]++
  return {items,total,balance:s.coins,...(gift?{gift:goods[orange].name}:{})}
}
export function useItem(s:Progress,i:number){
  const item=goods[i]
  if(!Number.isInteger(i)||!item||!s.mall.bag[i])return false
  const energy=clamp(s.energy+item.energy,0,100),boost=clamp(s.boost+item.boost,0,95)
  if(energy===s.energy&&boost===s.boost)return false
  s.mall.bag[i]--
  s.energy=energy
  s.boost=boost
  return true
}
export function finishRace(s:Progress,ms:number){
  if(!count(ms,86400000))return false
  const best=!s.mall.best||ms<s.mall.best
  if(best)s.mall.best=ms
  s.mall.races=Math.min(999999,s.mall.races+1)
  s.coins+=3
  return best
}
export function winPrize(s:Progress,id:number){
  if(!Number.isInteger(id)||!prizes[id])return
  s.mall.plush[id]=Math.min(999999,s.mall.plush[id]+1)
}
