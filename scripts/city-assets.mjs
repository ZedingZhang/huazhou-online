import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { gzipSync } from 'fflate'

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

// Applied only to the web build. The development server and portable HTML
// use Vite's ordinary URL imports without packing.
export function cityAssets(){
  return {
    name:'huazhou-city-assets',
    apply:'build',
    enforce:'pre',
    load(id){
      if(!id.endsWith('/src/world/catalog.ts'))return
      const dir=join(dirname(id),'../assets/city')
      const names=readdirSync(dir).sort()
      const batches=[]
      for(const ext of ['glb','webp']){
        // The food menu also uses this sheet in CSS. Keep its own URL so
        // it can reuse the exact same response as the street displays.
        const files=names.filter(name=>name.endsWith('.'+ext)&&name!=='cuisine.webp').map(name=>{
          const path=join(dir,name)
          this.addWatchFile(path)
          return {name,data:readFileSync(path)}
        })
        for(const pack of packFamily(files)){
          const ref=this.emitFile({type:'asset',name:'city-'+ext+'.bin',source:pack.source})
          batches.push(`{url:import.meta.ROLLUP_FILE_URL_${ref},gzip:${pack.gzip},files:${JSON.stringify(pack.files)}}`)
        }
      }
      batches.push(`{url:menu,files:[['cuisine.webp',${readFileSync(join(dir,'cuisine.webp')).length}]]}`)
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
