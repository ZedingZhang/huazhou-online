import { local, streets } from '../geo/city.ts'

// Follow the southernmost mapped pedestrian segment to the Lingyuan Rd
// junction. The night-market guide places the entrance about 20 m north.
const line=streets.find(([id])=>id===963220102)![6]
const [u,v,x,z]=line.slice(-4)
const yaw=Math.atan2(x-u,z-v)
export const minzhu={...local({x,z},yaw,0,-20),a:yaw}
export const gateColumns=[3.69,6.423]

export type Snack='老街牛杂'|'韭菜油簸箕炊'|'化橘红'|'现烤拖罗饼'|'椰奶清补凉'
type Display=['rack'|'bike',number,number,number,number]|['stall',number,number,number,number,Snack]
// Local x, z, rotation and fabric colour. Leave both gates and the centre
// of the pedestrian street clear for walkers and through traffic.
export const displays:Display[]=[
  ['rack',-4.57,5.57,-.157,0],
  ['rack',-4.33,3.19,.159,0],
  ['bike',-3.46,7.47,1.181,0xe2d3c1],
  ['bike',-3.49,8.859,1.328,0x58768b],
  ['bike',4.417,7.972,-1.017,0x964f49],
  ['stall',4.763,4.279,-1.525,0x4d7043,'老街牛杂'],
  ['stall',-4.246,-6.82,1.346,0x264981,'韭菜油簸箕炊'],
  ['bike',4.486,-4.82,-1.308,0xffdfbb],
  ['rack',4.563,-8.07,.034,0],
  ['stall',4.311,-14.123,-1.452,0x983b2d,'化橘红'],
  ['rack',-4.698,-18.14,.108,0],
  ['stall',-4.373,-22.677,1.656,0x487275,'现烤拖罗饼'],
  ['bike',-4.284,-27.92,1.537,0x717880],
  ['bike',-4.349,-29.484,1.476,0xb38683],
  ['stall',4.551,-32.353,-1.428,0x83483d,'椰奶清补凉'],
]
// Heights above street level keep the visible vapour at the rim of each vessel.
export const hotPots={
  '老街牛杂':{x:-.441,z:0,rim:1.39},
  '韭菜油簸箕炊':{x:-.547,z:.043,rim:1.61},
}
export const displaySize={rack:[.731,1.931,1.81],stall:[1.862,.86,2.328],bike:[.76,1.835,1.278]}

export const arcadeRows=Array.from({length:11},(_,i)=>-3.29-i*4.752)
