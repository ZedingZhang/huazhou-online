import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { build } from 'vite'
import { compactGeography } from './footprints.mjs'

// The web build may use split chunks and fetched assets. Create a separate
// in-memory build with a single, classic script for offline file:// play.
const base = 'dist'
const bundle = await build({
  configFile: false,
  plugins:[compactGeography()],
  logLevel: 'error',
  base: './',
  build: {
    target: 'es2022',
    assetsInlineLimit: () => true,
    modulePreload: false,
    write: false,
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
})
const files = new Map(bundle.output.map(item=>[item.fileName,item.type==='chunk'?item.code:item.source]))
const get = path => {
  const file = files.get(path.replace(/^\.\//,''))
  if (typeof file !== 'string') throw new Error('Missing text asset ' + path)
  return file
}
let html = get('index.html')
const script = html.match(/<script[^>]*src="([^"]+)"[^>]*><\/script>/)
if (!script) throw new Error('Missing entry bundle')
const js = get(script[1])
if(js.includes('import.meta')||files.size!==3)throw new Error('Offline bundle contains external dependencies')
html = html.replace(script[0], '').replace('</body>', () => '<script>\n' + js.replace(/<\/script/gi,'<\\/script') + '\n</script></body>')
const link = html.match(/<link[^>]*rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/)
if (link) {
  const css = get(link[1])
  html = html.replace(link[0], () => '<style>' + css + '</style>')
}
const notices=await Promise.all([
  'NOTICE.md','docs/素材来源.md','LICENSE','LICENSES/CC-BY-NC-4.0.txt','LICENSES/ODbL-1.0.txt',
  'src/assets/engine-licenses.txt','src/assets/font-license.txt',
].map(path=>readFile(path,'utf8')))
const license=notices.join('\n\n')
await writeFile(join(base,'LICENSES.txt'),license)
html=html.replace('</html>',()=> '<!--\n'+license.replaceAll('--','- -')+'\n-->\n</html>')
if (html.includes('="./assets/')) throw new Error('Standalone still has an external asset')
await writeFile(join(base, '化州漫游.html'), html)
console.log('离线单文件 dist/化州漫游.html')
