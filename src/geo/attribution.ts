import streets from './streets.json' with { type:'json' }
import { originalFootprints } from './footprints.ts'
import footprints from './buildings.json' with { type:'json' }
import water from './water.json' with { type:'json' }
import cover from './cover.json' with { type:'json' }

export const copyright=[
  ['© OpenStreetMap contributors','https://www.openstreetmap.org/copyright'],
  ['Overture Maps Foundation · Buildings 2026-12-16.0','https://docs.overturemaps.org/attribution/'],
  ['Qian Shi et al. (2023) · East Asian building footprints','https://doi.org/10.5281/zenodo.8174931'],
  ['Wanben Wu · CNBH-10 m (2020)','https://doi.org/10.5281/zenodo.7824061'],
  ['Zanaga et al. · ESA WorldCover 2021 v200','https://doi.org/10.5281/zenodo.7254221'],
  ['Copernicus DEM GLO-30','https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM'],
] as const
export const license='https://opendatacommons.org/licenses/odbl/1-0/'
export const ccby='https://creativecommons.org/licenses/by/4.0/'
export const credits=[
  '© ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium.',
  'produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.',
]
export function derivedMap(){
  // Export only bundled geographic data. No player location, itinerary or album.
  return JSON.stringify({
    name:'化州漫游 · 游戏城区地理数据库',
    terms:'Open Database License (ODbL) v1.0',license,
    attribution:copyright,credits,
    notices:'East Asian building footprints, CNBH-10 m, ESA WorldCover under CC BY 4.0. Adapted, clipped, reprojected and simplified. Estimated heights and procedural infill. Game use only as regards accuracy.',
    ccby,
    schema:{
      coordinates:'Local x east and z south in metres. WGS 84 longitude = water.origin[0] + x / water.scales[0], latitude = water.origin[1] - z / water.scales[1]. Shapes are x,z pairs. Polygons implicitly closed.',
      bounds:'[west,north,east,south] in the local coordinate system. Includes scenery outside the playable rectangle.',
      streets:'[OSM way ID,display name,rank,estimated half width,one-way,bridge,[x,z,...]]',
      rank:['path','alley','street','arterial','pedestrian street','railway'],
      footprints:'[estimated storeys,style,inferred,...x,z pairs]. Style 0 frontage, 1 residential, 2 large. Inferred 0 clipped building reference, 1 generated street frontage, 2 estimated residential footprint supported by CNBH and WorldCover.',
      water:'water contains rivers and ponds contains smaller waters. blocked for collisions, banks for revetments. decks are [x1,z1,x2,z2,width,label,way ID]. Other arrays show site outlines and park areas.',
      cover:'ESA WorldCover classes. Row-major from NW at cover.origin, cell spacing cover.step metres. cover.rle has [class,count] pairs.',
    },
    streets,footprints:originalFootprints(footprints),water,cover,
  })
}
