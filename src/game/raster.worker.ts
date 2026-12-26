import { rasterize, type GridPlan } from './raster.ts'

self.onmessage=(event:MessageEvent<GridPlan>)=>{
  const costs=rasterize(event.data)
  self.postMessage(costs,{transfer:[costs.buffer]})
}
