import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import sharp from 'sharp'
import { gzipSync } from 'node:zlib'
import { atlasPacks, packFamily } from '../scripts/city-assets.mjs'
import { AssetError, loadBatches, detailQueue } from '../src/world/delivery.ts'

test('all city models and textures survive packing and concurrent unpacking byte for byte',async t=>{
  const dir=new URL('../src/assets/city/',import.meta.url)
  const files=readdirSync(dir).filter(n=>/\.(glb|webp)$/.test(n)).map(name=>({
    name,data:readFileSync(new URL(name,dir)),
  }))
  const groups=['glb','webp'].flatMap(ext=>{
    const list=files.filter(f=>f.name.endsWith('.'+ext)&&f.name!=='cuisine.webp')
    const packs=packFamily(list)
    assert.deepEqual(packFamily(list.reverse()).map(p=>p.files),packs.map(p=>p.files))
    return packs
  })
  const sheet=files.find(f=>f.name==='cuisine.webp')
  groups.push({source:sheet.data,files:[[sheet.name,sheet.data.length]]})
  assert.ok(groups.length<=10)
  const batches=groups.map(({files,gzip},i)=>({url:String(i),files,gzip}))
  const rawBytes=files.reduce((sum,file)=>sum+file.data.length,0)
  assert.ok(groups.reduce((sum,pack)=>sum+pack.source.length,0)<rawBytes*.9)
  const loaded=new Map(),ticks=[]
  t.mock.method(globalThis,'fetch',async url=>new Response(groups[Number(url)].source))
  await loadBatches(batches,async(name,data)=>loaded.set(name,Buffer.from(data)),(n,total)=>ticks.push([n,total]))
  assert.deepEqual(ticks,files.map((_,i)=>[i+1,files.length]))
  assert.equal(loaded.size,files.length)
  for(const {name,data} of files)assert.ok(data.equals(loaded.get(name)),name)
})

test('models also decode when the native gzip stream is unavailable',async t=>{
  const pack=packFamily([{name:'test.glb',data:Buffer.from('city')}])[0]
  const stream=globalThis.DecompressionStream
  globalThis.DecompressionStream=undefined
  t.after(()=>{globalThis.DecompressionStream=stream})
  const url='data:application/octet-stream;base64,'+Buffer.from(pack.source).toString('base64')
  let text=''
  await loadBatches([{url,files:pack.files,gzip:true}],async(_,data)=>{text=Buffer.from(data).toString()},()=>{})
  assert.equal(text,'city')
})

test('a transient error and truncated reply retry only the affected group',async t=>{
  const attempts={one:[],two:[]},loaded=[],progress=[]
  t.mock.method(globalThis,'fetch',async(url,{cache})=>{
    const n=attempts[url].push(cache)
    if(url==='one'&&n===1)return new Response(null,{status:503})
    if(url==='one'&&n===2)return new Response('a')
    return new Response(url==='one'?'abc':'d')
  })
  await loadBatches([{url:'one',files:[['a',1],['bc',2]]},{url:'two',files:[['d',1]]}],
    async(name,data)=>loaded.push([name,Buffer.from(data).toString()]),()=>{},n=>progress.push(n))
  assert.equal(progress.at(-1),1)
  assert.ok(progress.every((p,i)=>p>(progress[i-1]??0)&&p<=1))
  assert.ok(progress.includes(.5),'the partial response counts once')
  assert.deepEqual(attempts,{one:['default','reload','reload'],two:['default']})
  assert.deepEqual(loaded.sort(),[['a','a'],['bc','bc'],['d','d']])
})

test('a complete model decodes before the last chunk and only once across retries',{timeout:4000},async t=>{
  const a=Buffer.alloc(16000,1),b=Buffer.alloc(160000,2)
  const bytes=gzipSync(Buffer.concat([a,b]),{level:0})
  let attempts=0,controller
  t.mock.method(globalThis,'fetch',async()=>{
    if(++attempts>1)return new Response(bytes)
    return new Response(new ReadableStream({
      start(c){controller=c;c.enqueue(bytes.subarray(0,96000))},
    }))
  })
  const names=[],steps=[],progress=[]
  const batch={url:'models',gzip:true,files:[['gate.glb',a.length],['bench.glb',b.length]]}
  await loadBatches([batch],async(name,data)=>{
    names.push(name)
    if(name==='gate.glb'){
      assert.equal(attempts,1)
      assert.deepEqual(Buffer.from(data),a)
      controller.error(new Error('connection interrupted'))
    }else assert.deepEqual(Buffer.from(data),b)
  },n=>steps.push(n),fraction=>progress.push(fraction))
  assert.equal(attempts,2)
  assert.deepEqual(names,['gate.glb','bench.glb'])
  assert.deepEqual(steps,[1,2])
  assert.ok(progress.every((p,i)=>p>(progress[i-1]??0)))
  assert.equal(progress.at(-1),1)
})

test('invalid streamed geometry cancels its unfinished request without a retry',{timeout:4000},async t=>{
  let calls=0,request
  const bytes=gzipSync(Buffer.alloc(140000),{level:0})
  t.mock.method(globalThis,'fetch',async(_,{signal})=>{
    request=signal;calls++
    return new Response(new ReadableStream({
      start(c){c.enqueue(bytes.subarray(0,90000))},
    }))
  })
  const batch={url:'models',gzip:true,files:[['broken.glb',11000],['tree.glb',129000]]}
  await assert.rejects(loadBatches([batch],async()=>{throw new Error('invalid')},()=>assert.fail()),
    error=>error instanceof AssetError&&error.message.includes('broken.glb'))
  assert.equal(calls,1)
  assert.ok(request.aborted)
})

test('a permanent error stops waiting workers and late image decoding cannot mask the failure',async t=>{
  let calls=0,ticks=0,release,ready,aborted=false
  const pending=new Promise(resolve=>release=resolve)
  const started=new Promise(resolve=>ready=resolve)
  t.mock.method(globalThis,'fetch',async (url,{signal})=>{
    calls++
    if(url==='delayed')return new Response('a')
    if(url==='missing'){await started;return new Response(null,{status:404})}
    return new Promise((_,reject)=>signal.addEventListener('abort',()=>{
      aborted=true
      reject(new Error('cancelled'))
    }))
  })
  const batches=['delayed','missing','pending'].map(url=>({url,files:[[url,1]]}))
  await assert.rejects(loadBatches(batches,async()=>{ready();await pending},()=>ticks++),/HTTP 404/)
  release()
  await new Promise(resolve=>setImmediate(resolve))
  assert.equal(ticks,0)
  assert.equal(calls,3)
  assert.ok(aborted)
})

test('inlined assets have no length table and decoder failures identify the file without downloading it again',async()=>{
  const inline=[{url:'data:application/octet-stream;base64,YWJj',files:[['tree.glb',0]]}]
  let decoded=0
  await assert.rejects(loadBatches(inline,async(name,bytes)=>{
    assert.equal(name,'tree.glb')
    assert.equal(Buffer.from(bytes).toString(),'abc')
    decoded++
    throw new Error('invalid geometry')
  },()=>assert.fail('failed decode cannot count as progress')),error=>
    error instanceof AssetError&&error.message.includes('tree.glb')&&error.cause.message==='invalid geometry')
  assert.equal(decoded,1)
})

test('the first street view includes every sheet, then restores all source pixels on demand',async t=>{
  const dir=new URL('../src/assets/city/',import.meta.url)
  const files=readdirSync(dir).filter(n=>n.endsWith('.webp')).map(name=>({
    name,data:readFileSync(new URL(name,dir)),
  }))
  const packs=await atlasPacks(files)
  const batches=packs.map(({files,refine},i)=>({url:String(i),files,refine}))
  const full=files.reduce((n,f)=>n+f.data.length,0)
  assert.ok(packs.filter(p=>!p.refine).reduce((n,p)=>n+p.source.length,0)<full*.35)
  assert.equal(packs.find(p=>p.menu).files[0][0],'cuisine.webp')
  const decoded=new Map(),updates=new Set()
  t.mock.method(globalThis,'fetch',async id=>new Response(packs[Number(id)].source))
  await loadBatches(batches.filter(b=>!b.refine),async(name,data)=>{
    const {width,height}=await sharp(data).metadata()
    assert.ok(width>=256&&height>128)
    assert.ok(!decoded.has(name))
    decoded.set(name,Buffer.from(data))
  },()=>{})
  assert.deepEqual([...decoded.keys()].sort(),files.map(f=>f.name).sort())
  await loadBatches(batches.filter(b=>b.refine),async(name,data)=>{
    assert.ok(!updates.has(name))
    assert.ok(decoded.get(name).length<data.byteLength)
    updates.add(name)
    decoded.set(name,Buffer.from(data))
  },()=>{})
  for(const {name,data} of files)assert.ok(data.equals(decoded.get(name)),name)
})

test('a single preview pack pipelines small decodes and retains the byte boundaries',async t=>{
  const files=Array.from({length:17},(_,i)=>['tile-'+i+'.webp',i+1])
  const chunks=files.map(([,size],i)=>Buffer.alloc(size,i))
  let active=0,peak=0
  const seen=new Set(),ticks=[]
  t.mock.method(globalThis,'fetch',async()=>new Response(Buffer.concat(chunks)))
  await loadBatches([{url:'street',files}],async(name,data)=>{
    const i=files.findIndex(f=>f[0]===name)
    assert.ok(!seen.has(name))
    seen.add(name)
    assert.deepEqual(Buffer.from(data),chunks[i])
    peak=Math.max(peak,++active)
    await new Promise(resolve=>setImmediate(resolve))
    active--
  },(n,total)=>ticks.push([n,total]))
  assert.equal(peak,4)
  assert.equal(seen.size,files.length)
  assert.deepEqual(ticks,files.map((_,i)=>[i+1,files.length]))
})

test('optional detail packs leave spare connections and recover independently',async t=>{
  let active=0,peak=0
  const received=[],errors=[]
  const batches=['a','b','c','d','e','f'].map(url=>({url,refine:true,files:[[url,1]]}))
  t.mock.method(globalThis,'fetch',async(url,{priority})=>{
    assert.equal(priority,'low')
    peak=Math.max(peak,++active)
    await new Promise(resolve=>setImmediate(resolve))
    active--
    return url==='b'?new Response(null,{status:404}):new Response(url)
  })
  const run=detailQueue(batches,async name=>received.push(name),error=>errors.push(error))
  await run(false)
  assert.equal(active,0)
  const start=run(true)
  assert.equal(active,2)
  assert.equal(run(true),start)
  run(false)
  await start
  assert.deepEqual(received,['a'])
  await run(true)
  await run(true)
  assert.equal(peak,2)
  assert.equal(errors.length,1)
  assert.deepEqual(received.sort(),['a','c','d','e','f'])
})
