import { local } from '../geo/city.ts'
import { displays, minzhu } from './minzhu.ts'
import { pagoda, pavilion } from './town.ts'

// The little night market follows the existing park path along the east bank.
// Its exact pitches vary, so the stalls are representative, not surveyed lots.
export const marketWalk={...pavilion,a:Math.atan2(pagoda.x-pavilion.x,pagoda.z-pavilion.z)}
// Keep foot traffic, the paving strip and park grass in the same frame.
export const marketApron={
  start:local(marketWalk,marketWalk.a,3.928,18.357),
  end:local(marketWalk,marketWalk.a,3.928,41.54),
  radius:1.63,
}
export const pitches=[
  {z:22.34,col:0xa22e22,sign:'化橘红'},
  {z:26.89,col:0x243985,sign:'椰奶清补凉'},
  {z:31.44,col:0x95352d,sign:'化州传统小食'},
  {z:37.71,col:0x255b6b,sign:'今日糖水'},
]
export const sellerSites=[
  displays.filter(([kind])=>kind==='stall').map(([,x,z,a])=>{
    const p=local(minzhu,minzhu.a,x,z)
    return {...local(p,minzhu.a+a,.257,-.77),a:minzhu.a+a}
  }),
  pitches.map(({z})=>({...local(marketWalk,marketWalk.a,3.478,z),a:marketWalk.a-Math.PI*.5})),
]
