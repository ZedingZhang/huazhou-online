// Source props include vehicle interiors that are never visible and fruit
// replaced by individually harvestable meshes. Use the same list when
// baking local sources and when removing unused bytes from web assets.
export const trafficModel=(name:string)=>/-(sedan|van|bus)(-|$)/.test(name)
export function unusedPart(name:string,material:string){
  return (trafficModel(name)&&/leather|belt|interior|seat|pedal|steering|fabric|brake_disc|reflector|caliper/.test(material))||
    (name==='apple-tree'&&material==='apple_lod1')
}
