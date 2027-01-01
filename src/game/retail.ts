import { insideArcade, longxing, shelfAt, tillAt } from './plazas.ts'
import { atRegister, bayAt, inMarket, sectionAt, zoneAt } from './garage.ts'
import { floorIndex, floorName, heightOf, nearMall } from './mallLevels.ts'
import type { Point } from './math.ts'
import { apparel, footwear, gameAt, seatedDining, shopAt, tenants } from './shops.ts'
import { mallPoint } from './wanda.ts'

export function retailSpot(p:Point){
  if(!nearMall(p)){
    const local=insideArcade(p)
    if(!local)return
    if(local.site!==longxing)return {kind:'cinema' as const,title:'文光 LED 影城 · 购票观影',area:'嘉燕 · 文光 LED 影城'}
    const register=tillAt(local.x,local.z)
    return {kind:'market' as const,branch:'longxing' as const,register,section:shelfAt(local.x),
      title:register?'龙兴惠顺多 · 收银台':'龙兴惠顺多 · 选购商品',area:'龙兴广场 · 惠顺多超市'}
  }
  const floor=floorIndex(p),q=mallPoint(p)
  if(floor===-1&&inMarket(q)){
    const register=atRegister(q)
    return {kind:'market' as const,branch:'wanda' as const,register,section:sectionAt(q),
      title:register?'惠顺多 · 收银台':'惠顺多 · 选购商品',area:'B1 · 惠顺多超市'}
  }
  if(floor<0)return
  const shop=shopAt(q,floor)
  if(!shop)return
  const name=tenants[shop.id],area=floorName(floor)+' · '+name
  const game=gameAt(q,floor)
  if(game)return {kind:game,title:game==='kart'?'卡丁车 · 两圈计时':'抓娃娃 · 免费试玩',area}
  const title=shop.id==='cinema'?'万达影城 · 购票观影':seatedDining(shop)?name+' · 点餐入座':
    apparel.includes(shop.id)?name+(footwear.includes(shop.id)?' · 试穿鞋服':' · 试穿衣服'):
      footwear.includes(shop.id)?name+' · 试鞋换鞋':'逛逛'+name
  return {kind:'shop' as const,title,shop,area}
}
export function parkingArea(p:Point){
  if(!nearMall(p))return
  const floor=floorIndex(p)
  if(floor<0&&Math.abs((p.y??0)-heightOf(floor))<.01){
    const bay=bayAt(p)
    return (bay?bay.code+' 车位':zoneAt(mallPoint(p).x,floor)+' 区车库')+' · '+floorName(floor)
  }
}
