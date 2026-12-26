import { gunzipSync } from 'fflate'

export type Batch={url:string,gzip?:boolean,files:[string,number][]}
export class AssetError extends Error {}

async function unpack(response:Response,size:number){
  if(response.body&&typeof DecompressionStream==='function'){
    const stream=response.body.pipeThrough(new DecompressionStream('gzip'))
    return new Response(stream).arrayBuffer()
  }
  const buffer=new ArrayBuffer(size)
  const result=gunzipSync(new Uint8Array(await response.arrayBuffer()),{out:new Uint8Array(buffer)})
  if(result.byteLength!==size)throw new Error('Incomplete model data')
  return buffer
}

async function download(batch:Batch,stop:AbortSignal){
  const expected=batch.files.reduce((sum,[,size])=>sum+size,0)
  const inline=batch.url.startsWith('data:')
  for(let attempt=0;;attempt++){
    stop.throwIfAborted()
    const request=new AbortController()
    const cancel=()=>request.abort()
    stop.addEventListener('abort',cancel)
    const timer=setTimeout(cancel,60000)
    try{
      const response=await fetch(batch.url,{signal:request.signal,cache:attempt?'reload':'default'})
      if(!response.ok){
        const message='HTTP '+response.status
        if(response.status<500&&![408,429].includes(response.status))throw new AssetError(message)
        throw new Error(message)
      }
      const bytes=batch.gzip?await unpack(response,expected):await response.arrayBuffer()
      if(!bytes.byteLength||(expected&&bytes.byteLength!==expected))throw new Error('Incomplete city data')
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
){
  const stop=new AbortController()
  const total=batches.reduce((n,b)=>n+b.files.length,0)
  let next=0,count=0
  async function worker(){
    while(next<batches.length&&!stop.signal.aborted){
      const batch=batches[next++]
      const data=await download(batch,stop.signal)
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
