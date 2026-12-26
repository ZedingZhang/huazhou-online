import { gunzipSync } from 'fflate'

export type Batch={url:string,gzip?:boolean,refine?:boolean,files:[string,number][]}
export class AssetError extends Error {}

type Received=(bytes:number)=>void
async function read(response:Response,size:number,gzip:boolean,received?:Received){
  if(!size)return response.arrayBuffer() // Single-file and dev URLs
  if(gzip&&(!response.body||typeof DecompressionStream!=='function')){
    const buffer=new ArrayBuffer(size)
    const result=gunzipSync(new Uint8Array(await response.arrayBuffer()),{out:new Uint8Array(buffer)})
    if(result.byteLength!==size)throw new Error('Incomplete model data')
    return buffer
  }
  if(!response.body)throw new Error('Empty city data')
  const stream=gzip?response.body.pipeThrough(new DecompressionStream('gzip')):response.body
  if(!received)return new Response(stream).arrayBuffer()
  // The manifest gives the exact *uncompressed* size, even for a chunked
  // response. Read into one allocation and reject torn or oversized replies.
  const reader=stream.getReader(),data=new Uint8Array(size)
  let n=0
  for(;;){
    const {done,value}=await reader.read()
    if(done)break
    if(n+value.length>size){await reader.cancel();throw new Error('Invalid city data size')}
    data.set(value,n)
    n+=value.length
    received(n)
  }
  if(n!==size)throw new Error('Incomplete city data')
  return data.buffer
}

async function download(batch:Batch,stop:AbortSignal,received?:Received){
  const expected=batch.files.reduce((sum,[,size])=>sum+size,0)
  const inline=batch.url.startsWith('data:')
  for(let attempt=0;;attempt++){
    stop.throwIfAborted()
    const request=new AbortController()
    const cancel=()=>request.abort()
    stop.addEventListener('abort',cancel)
    const timer=setTimeout(cancel,60000)
    try{
      const response=await fetch(batch.url,{
        signal:request.signal,cache:attempt?'reload':'default',priority:batch.refine?'low':'auto',
      })
      if(!response.ok){
        const message='HTTP '+response.status
        if(response.status<500&&![408,429].includes(response.status))throw new AssetError(message)
        throw new Error(message)
      }
      const bytes=await read(response,expected,!!batch.gzip,received)
      if(!bytes.byteLength||(expected&&bytes.byteLength!==expected))throw new Error('Incomplete city data')
      if(!stop.aborted)received?.(expected)
      return bytes
    }catch(error){
      if(error instanceof AssetError||stop.aborted)throw error
      if(inline||attempt>=2)throw new AssetError('Failed to read city assets',{cause:error})
    }finally{
      clearTimeout(timer)
      stop.removeEventListener('abort',cancel)
    }
    await new Promise(resolve=>setTimeout(resolve,300*3**attempt))
  }
}

export async function loadBatches(
  batches:Batch[],decode:(name:string,data:ArrayBuffer)=>Promise<void>,progress:(n:number,total:number)=>void,
  transfer?:(fraction:number)=>void,
){
  const stop=new AbortController()
  const total=batches.reduce((n,b)=>n+b.files.length,0)
  const size=batches.reduce((n,b)=>n+b.files.reduce((s,f)=>s+f[1],0),0)
  let next=0,count=0,received=0
  async function worker(){
    while(next<batches.length&&!stop.signal.aborted){
      const batch=batches[next++]
      let peak=0
      const data=await download(batch,stop.signal,transfer&&size?bytes=>{
        // A retry must neither count bytes twice nor move the bar backwards.
        if(stop.signal.aborted||bytes<=peak)return
        received+=bytes-peak
        peak=bytes
        transfer(received/size)
      }:undefined)
      let offset=0
      for(const [name,size] of batch.files){
        if(stop.signal.aborted)return
        const bytes=batch.files.length===1?data:data.slice(offset,offset+size)
        offset+=size
        try{await decode(name,bytes)}
        catch(error){throw new AssetError('Cannot read '+name,{cause:error})}
        // A sibling can fail while the browser decodes an image. Never
        // overwrite the resulting error screen with late progress updates.
        if(stop.signal.aborted)return
        progress(++count,total)
      }
    }
  }
  try{await Promise.all(Array.from({length:Math.min(5,batches.length)},worker))}
  catch(error){stop.abort();throw error}
}

// Leave connections available for player input, audio and fresh navigations.
// One failed optional pack should not cancel any other refinements.
export function detailQueue(
  batches:Batch[],decode:(name:string,data:ArrayBuffer)=>Promise<void>,warn:(error:unknown)=>void,
){
  let next=0,enabled=false,active:Promise<void[]>|undefined
  async function worker(){
    while(enabled&&next<batches.length){
      try{await loadBatches([batches[next++]],decode,()=>{})}
      catch(error){warn(error)}
    }
  }
  // Finish in-flight packs on a preset change, but start no new downloads
  // while the page is hidden or the player prefers compact textures.
  return (run:boolean)=>{
    enabled=run
    if(enabled&&!active&&next<batches.length){
      active=Promise.all([worker(),worker()]).finally(()=>{active=undefined})
    }
    return active
  }
}
