import type { AreaIndex } from '../geo/city.ts'

// One sheet for all the cars on the street. The large cells at the top
// belong to vehicles that spend time close to the camera. Coordinates
// below the header are padded so mipmaps don't pick up adjacent plates.
export const sheetWidth=2048,sheetHeight=896
export type PlateStyle='blue'|'coach'|'double'|'motor'
export type Plate={style:PlateStyle,serial:string,x:number,y:number,w:number,h:number}
export const plateSizes={blue:[440,140],coach:[440,140],double:[440,220],motor:[220,140]} as const

function tile(style:PlateStyle,serial:string,x:number,y:number,w:number,h:number):Plate{
  const [width,height]=plateSizes[style]
  const k=Math.min((w-12)/width,(h-10)/height)
  const tw=Math.round(k*width),th=Math.round(k*height)
  return {style,serial,x:x+Math.floor((w-tw)/2),y:y+Math.floor((h-th)/2),w:tw,h:th}
}

export const personalCar=tile('blue','92F26',0,0,768,256)
export const busFront=tile('coach','28631',768,0,512,256)
export const busRear=tile('double',busFront.serial,1280,0,512,256)
export const personalBike=tile('motor','3D652',1792,0,256,256)

// Fictional registrations. Reserve one slot per moving vehicle. Parked
// vehicles keep the same serial when the visibility order changes.
export const trafficSlots=14
function registrations(motor:boolean){
  const cols=motor?16:8,letters='ABDFHKLPTX'
  return Array.from({length:motor?48:40},(_,i)=>{
    const n=(i*3911+(motor?2893:6427))%10000
    const digits=String(n).padStart(4,'0')
    const split=(i*3+Math.floor(i/5))%5
    const letter=letters[(i*7+(motor?5:0))%letters.length]
    const serial=digits.slice(0,split)+letter+digits.slice(split)
    return tile(motor?'motor':'blue',serial,i%cols*(sheetWidth/cols),(motor?656:256)+Math.floor(i/cols)*80,sheetWidth/cols,80)
  })
}
export const cars=registrations(false),bikes=registrations(true)
export const allPlates=[personalCar,busFront,busRear,personalBike,...cars,...bikes]

export function plateUV({x,y,w,h}:Plate):[number,number,number,number]{
  return [x/sheetWidth,1-(y+h)/sheetHeight,w/sheetWidth,h/sheetHeight]
}

type Space={x:number,z:number,plate?:number}
export const plateRange=(motor:boolean)=>motor?18:34

// A pair can be visible together only within twice the draw distance.
// Assign once while placing props, before distance sorting or LOD changes.
export function reservePlate(motor:boolean,x:number,z:number,bin:AreaIndex<Space>){
  const count=(motor?bikes:cars).length-trafficSlots
  const radius=2*plateRange(motor),nearby=bin.within(x,z,radius)
  const first=Math.abs(Math.round(x*17+z*13))%count
  for(let i=0;i<count;i++){
    const slot=(first+i)%count
    if(!nearby.some(p=>p.plate===slot&&(x-p.x)**2+(z-p.z)**2<radius*radius))return slot
  }
  return first
}
