import { inMaohe, mhArcade, mhCheckout, mhCinema, mhClaw, mhMarket, mhPoint, mhSection, shopHere } from './maohe.ts'
import { atMhGate, inMhGarage, mhBayAt, mhZone, onMhRamp } from './mhGarage.ts'
import { insideArcade, longxing, shelfAt, tillAt } from './plazas.ts'
import { atRegister, bayAt, inMarket, sectionAt, zoneAt } from './garage.ts'
import { floorIndex, floorName, heightOf, nearMall } from './mallLevels.ts'
import type { Point } from './math.ts'
import { apparel, footwear, gameAt, seatedDining, shopAt, tenants } from './shops.ts'
import { mallPoint } from './wanda.ts'

export function retailSpot(p:Point){
  if(inMaohe(p)){
    const {x,z}=mhPoint(p),floor=floorIndex(p)
    if(floor<0||!floor&&atMhGate(x,z))return
    if(floor===0&&mhMarket(x,z)){
      const register=mhCheckout(x,z)
      return {kind:'market' as const,branch:'maohe' as const,register,section:mhSection(x),
        title:register?'嘉荣超市 · 收银台':'嘉荣超市 · 选购商品',area:'茂和 1F · 嘉荣超市'}
    }
    if(floor===1&&mhArcade(x,z))return {kind:'claw' as const,title:'抓娃娃 · 免费试玩',area:'茂和 2F · 童乐汇'}
    if(floor===2&&Math.abs(x-mhClaw.x)<1.92&&z>mhClaw.z&&z<mhClaw.z+4.52)
      return {kind:'claw' as const,title:'抓娃娃 · 免费试玩',area:'茂和 3F · 红色娃娃机'}
    if(floor===2&&mhCinema(x,z))return {kind:'cinema' as const,venue:'zhongyu' as const,title:'中娱影城 · 购票观影',area:'茂和 3F · 中娱影城'}
    const bay=shopHere(floor,x,z),food=bay?.style==='food'||bay?.style==='cafe'
    const label=bay?.name??(floor===1&&x>81?'古树益智童乐汇':'茂和购物中心')
    const area=floorName(floor)+' · '+(label==='古树益智童乐汇'?'童乐汇':label)
    const title=label+(food?' · 买招牌餐点':' · 商场导览')
    return {kind:'maohe' as const,title,area,meal:food?label:undefined}
  }
  if(!nearMall(p)){
    const local=insideArcade(p)
    if(!local)return
    if(local.site!==longxing)return {kind:'cinema' as const,venue:'wenguang' as const,title:'文光 LED 影城 · 购票观影',area:'嘉燕 · 文光 LED 影城'}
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
  if(inMhGarage(p)){
    if(onMhRamp(p))return '茂和 · 车库坡道'
    const bay=mhBayAt(p)
    return '茂和 B1 · '+(bay?bay.code+' 车位':mhZone(mhPoint(p).x)+' 区车库')
  }
  if(!nearMall(p))return
  const floor=floorIndex(p)
  if(floor<0&&Math.abs((p.y??0)-heightOf(floor))<.01){
    const bay=bayAt(p)
    return (bay?bay.code+' 车位':zoneAt(mallPoint(p).x,floor)+' 区车库')+' · '+floorName(floor)
  }
}
