import type { Batch } from './delivery.ts'

// For the dev server and the self-contained offline build each URL carries
// one file. The web build groups the same files in scripts/city-assets.mjs.
const assets=import.meta.glob<string>('../assets/city/*.{glb,webp}',{query:'?url',import:'default',eager:true})
const catalog:Batch[]=Object.entries(assets).map(([file,url])=>({url,files:[[file.split('/').pop()!,0]]}))
export default catalog
