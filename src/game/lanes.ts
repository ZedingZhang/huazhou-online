import type { Street } from '../geo/city.ts'

// The source map carries no lane tags. Derive the count from the width of
// the carriageway, once, for the paint, the traffic and parked arrivals.
export const edgeLine=.379
export const medianLine=.19
const narrowest=3.1,most=3

// Reserve the kerb and arch feet inside the estimated widths of these decks.
const kerbed:Record<string,number>={'下郭大桥':6.34,'民主桥':4.18,'化州大桥':5.978,'北京桥':5.55}
export const carriageway=(road:Street)=>kerbed[road[1]]??road[3]

export type LaneLayout={
  radius:number
  // Distance right of the mapped axis, from the innermost lane to the kerb.
  // On a one-way road the lanes left of its axis are therefore negative.
  centres:number[]
  // Dashed lines between lanes in the same direction, measured likewise.
  dividers:number[]
}
export function laneLayout(road:Street):LaneLayout{
  const [,,rank,,one]=road,radius=carriageway(road)
  const count=Math.min(most,Math.max(1,Math.floor((one?2:1)*radius/narrowest)))
  const outer=radius-edgeLine
  const inner=one?-outer:rank===3?medianLine:0
  const width=(outer-inner)/count
  return {
    radius,
    centres:Array.from({length:count},(_,i)=>inner+width*(i+.5)),
    dividers:Array.from({length:count-1},(_,i)=>inner+width*(i+1)),
  }
}
