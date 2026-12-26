import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { gzipSync } from 'fflate'
import sharp from 'sharp'
import { prepareModel } from './rig-assets.mjs'

// Keep the models and atlases in separate cache entries. Start with the
// largest files so all requests within a family take about the same time.
export function packFamily(files,targetSize=2200*1024){
  if(!files.length)return []
  const size=files.reduce((n,file)=>n+file.data.length,0)
  const count=Math.min(files.length,Math.max(1,Math.ceil(size/targetSize)))
  const packs=Array.from({length:count},()=>({size:0,items:[]}))
  for(const file of [...files].sort((a,b)=>b.data.length-a.data.length||(a.name<b.name?-1:a.name>b.name?1:0))){
    const group=packs.reduce((a,b)=>a.size<=b.size?a:b)
    group.items.push(file)
    group.size+=file.data.length
  }
  return packs.map(({items})=>{
    const data=Buffer.concat(items.map(file=>file.data))
    const gzip=items.every(file=>file.name.endsWith('.glb'))
    // WebP is already compressed. Omit gzip timestamps for stable cache keys.
    return {
      gzip,source:gzip?gzipSync(data,{level:9,mtime:0}):data,
      files:items.map(file=>[file.name,file.data.length]),
    }
  })
}

// Build a small, complete street view. Preserve the source sheets exactly in
// separate packs, so the high preset can replace pixels in-place after entry.
// A sky panorama is shared with the environment map and should not change.
export async function atlasPacks(files){
  const fixed=['day','night','sunset']
  const start=await Promise.all(files.map(async file=>{
    const name=file.name.split('.')[0]
    if(fixed.includes(name))return file
    const width=name==='japanese_camphor_bark'?384:name.endsWith('_normal')?512:
      ['faces','shops','civic','cuisine'].includes(name)?960:name==='flowers'?576:704
    const data=await sharp(file.data).resize({width,withoutEnlargement:true}).webp({quality:72}).toBuffer()
    return data.length>file.data.length*.85?file:{name:file.name,data}
  }))
  const originals=files.filter((file,i)=>file!==start[i])
  // The menu uses the same URL as the full-size food photographs.
  const menu=originals.filter(file=>file.name==='cuisine.webp')
  return [
    ...packFamily(start),
    ...packFamily(originals.filter(file=>!menu.includes(file)),1500*1024).map(p=>({...p,refine:true})),
    ...packFamily(menu).map(p=>({...p,refine:true,menu:true})),
  ]
}

export async function modelPacks(files){
  const prepared=await Promise.all(files.map(prepareModel))
  const originals=prepared.flatMap(entry=>entry.original?[entry.original]:[])
  return [
    ...packFamily(prepared.map(entry=>entry.file)),
    ...packFamily(originals).map(p=>({...p,refine:true})),
  ]
}

// Applied only to the web build. The development server and portable HTML
// use Vite's ordinary URL imports without packing.
export function cityAssets(){
  return {
    name:'huazhou-city-assets',
    apply:'build',
    enforce:'pre',
    async load(id){
      if(!id.endsWith('/src/world/catalog.ts'))return
      const dir=join(dirname(id),'../assets/city')
      const names=readdirSync(dir).sort()
      const batches=[]
      for(const ext of ['glb','webp']){
        const files=names.filter(name=>name.endsWith('.'+ext)).map(name=>{
          const path=join(dir,name)
          this.addWatchFile(path)
          return {name,data:readFileSync(path)}
        })
        const packs=ext==='glb'?await modelPacks(files):await atlasPacks(files)
        for(const pack of packs){
          if(pack.menu){
            batches.push(`{url:menu,refine:true,files:${JSON.stringify(pack.files)}}`)
            continue
          }
          const prefix=pack.refine?'refine':ext
          const ref=this.emitFile({type:'asset',name:'city-'+prefix+'.bin',source:pack.source})
          batches.push(`{url:import.meta.ROLLUP_FILE_URL_${ref},gzip:${pack.gzip},refine:${!!pack.refine},files:${JSON.stringify(pack.files)}}`)
        }
      }
      return `import menu from '../assets/city/cuisine.webp';export default [${batches.join(',')}]`
    },
    transformIndexHtml(_html,{bundle}){
      // Begin transfers in parallel with the modules. Keep the scripts and
      // stylesheet ahead of art on bandwidth-limited connections.
      return Object.keys(bundle).filter(file=>/\/city-(glb|webp)-.*\.bin$/.test(file)).map(file=>({
        tag:'link',injectTo:'head',attrs:{rel:'preload',as:'fetch',href:'./'+file,crossorigin:'anonymous',fetchpriority:'low'},
      }))
    },
  }
}
