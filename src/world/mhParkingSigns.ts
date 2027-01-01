import * as T from 'three'
import { mhSpaces } from '../game/mhGarage.ts'
import { canvasTexture } from './geometry.ts'
import { Ink } from './shorts/ink.ts'

// High-contrast destinations and individual bay numbers. All text and
// diagrams are drawn in the game, including the gate's lane signals.
const signs={
  entry:['P   茂和停车场','B1   ↓   入 口     /     ENTRY','#086357'],
  exit:['↑   出 口','京河东北路     /     EXIT','#17527d'],
  closed:['⊝   禁止驶入','出 口 车 道     /     EXIT ONLY','#982c2b'],
  parking:['B1   停车区  ↑','右转进 A 区    /    直行 B · C 区','#076357'],
  lobby:['商场直梯  →','LIFT     /     1F   2F   3F','#005f5b'],
  up:['3 号梯   B1','1F   超市     2F   亲子     3F   影城','#1f383f'],
  walk:['直 梯  →','返回商场    /    MALL','#007764'],
  right:['车位区   →','B1   C 区    /    PARKING','#075c52'],
  cinema:['中娱影城 · 3F','凭票免费停车 4 小时','#7a2c39'],
  slow:['限速   20','减 速 慢 行     /     SLOW','#222a31'],
  turn:['←   出 口','京河东北路     /     EXIT','#17446a'],
  b1:['B1   茂和购物中心','MAOHE   SHOPPING   CENTER','#134b54'],
} as const
export type ParkingSign=keyof typeof signs
const keys=Object.keys(signs) as ParkingSign[]
type UV=[number,number,number,number]
export const parkingUV=(key:ParkingSign):UV=>{
  const i=keys.indexOf(key)
  return [(2+i%3*340)/1024,1-(Math.floor(i/3)*84+82)/512,336/1024,80/512]
}
export const spaceUV=(i:number):UV=>[(2+i%16*64)/1024,1-(338+Math.floor(i/16)*43+40)/512,60/1024,39/512]
export function mhParkingSigns(){
  const map=canvasTexture(1024,512,c=>{
    const b=new Ink(c)
    for(const [i,key] of keys.entries()){
      const [line,sub,color]=signs[key],x=i%3*340,y=Math.floor(i/3)*84
      b.rect(x,y,340,84,color)
      b.rect(x+4,y+4,332,76,'#f4f4e4',6)
      b.rect(x+6,y+6,328,72,color,5)
      b.text(line,x+170,y+31,38,'#ffffff',310)
      b.text(sub,x+170,y+65,17,'#ffe7a0',311)
    }
    for(const [i,{code}] of mhSpaces.entries()){
      b.text(code,32+i%16*64,358+Math.floor(i/16)*43,30,'#ffffff',56)
    }
  },true)
  return new T.MeshBasicMaterial({map,alphaTest:.35,vertexColors:true,toneMapped:false})
}
