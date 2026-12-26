import data from './cover.json' with { type:'json' }

export const classification=data
const {origin,step,size,rle}=data
export const cover=new Uint8Array(size*size)
let n=0
for(let i=0;i<rle.length;i+=2){
  cover.fill(rle[i],n,n+rle[i+1])
  n+=rle[i+1]
}
if(n!==cover.length)throw new Error('地表数据不完整')

/** ESA WorldCover 2021 v200 resampled at a local spacing of ten metres. */
export function coverAt(x:number,z:number){
  const i=Math.floor((x-origin[0])/step),j=Math.floor((z-origin[1])/step)
  return i>=0&&i<size&&j>=0&&j<size?cover[j*size+i]:50
}
