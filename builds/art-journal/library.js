// One artwork library for every book. Originals are kept byte for byte; books only hold a reference
// (the SHA-256 of the original), so a scan used in three journals is stored once.
const DB='tina-library',STORES=['items','files','previews','thumbs']
export const SIZES={previews:1800,thumbs:360}
let opening
function open(){return opening??=new Promise((ok,fail)=>{
 const q=indexedDB.open(DB,1)
 q.onupgradeneeded=()=>STORES.forEach(s=>q.result.createObjectStore(s))
 q.onsuccess=()=>ok(q.result);q.onerror=()=>{opening=null;fail(q.error)}
})}
async function tx(stores,mode,fn){
 const db=await open()
 return new Promise((ok,fail)=>{const t=db.transaction(stores,mode),r=fn(...stores.map(s=>t.objectStore(s)));t.oncomplete=()=>ok(r?.result);t.onerror=t.onabort=()=>fail(t.error)})
}
const get=(store,key)=>tx([store],'readonly',s=>s.get(key))
export const items=()=>tx(['items'],'readonly',s=>s.getAll()).then(a=>a.sort((x,y)=>y.added-x.added))
export const item=hash=>get('items',hash)
export const original=hash=>get('files',hash)
// Ask the browser not to clear the library when the disk is low.
export const persist=()=>navigator.storage?.persist?.().catch(()=>false)

async function sha(blob){
 if(!crypto.subtle)return 'local'+Math.random().toString(16).slice(2).padEnd(59,'0') // file:// pages in some browsers
 return [...new Uint8Array(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer()))].map(b=>b.toString(16).padStart(2,'0')).join('')
}
const isPdf=f=>f.type==='application/pdf'||/\.pdf$/i.test(f.name)
const isHeic=f=>/image\/hei[cf]/.test(f.type)||/\.hei[cf]$/i.test(f.name)

// HEIC: Safari decodes it; Chrome cannot, so the local server converts it with macOS sips.
async function bitmap(blob,name){
 try{return await createImageBitmap(blob)}catch(e){if(!isHeic({type:blob.type,name}))throw Error('not a readable image')}
 const res=await fetch('/convert',{method:'POST',headers:{'Content-Type':'application/octet-stream'},body:blob}).catch(()=>null)
 if(!res?.ok)throw Error('HEIC needs Safari, or open the journal with npm start')
 return createImageBitmap(await res.blob())
}
async function encode(src,max){
 const s=Math.min(1,max/Math.max(src.width,src.height)),c=new OffscreenCanvas(Math.round(src.width*s),Math.round(src.height*s))
 const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(src,0,0,c.width,c.height)
 return c.convertToBlob({type:'image/webp',quality:.9})
}
// PDF pages are rendered at 300 dpi (capped at 6000px); each page becomes its own lossless original.
async function pdfPages(file,progress){
 let lib
 try{lib=await import(/* @vite-ignore */ location.origin+'/vendor/pdf.mjs')}catch{throw Error('PDF scans need the journal opened with npm start')}
 lib.GlobalWorkerOptions.workerSrc='/vendor/pdf.worker.mjs'
 const doc=await lib.getDocument({data:new Uint8Array(await file.arrayBuffer())}).promise,out=[]
 try{for(let n=1;n<=doc.numPages;n++){
  progress('Reading '+file.name+', page '+n+' of '+doc.numPages+'…')
  const page=await doc.getPage(n),base=page.getViewport({scale:1}),scale=Math.min(300/72,6000/Math.max(base.width,base.height))
  const view=page.getViewport({scale}),c=new OffscreenCanvas(Math.ceil(view.width),Math.ceil(view.height)),g=c.getContext('2d')
  g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height)
  await page.render({canvasContext:g,canvas:c,viewport:view}).promise
  out.push(new File([await c.convertToBlob({type:'image/png'})],file.name.replace(/\.pdf$/i,'')+' p'+n+'.png',{type:'image/png'}))
  page.cleanup()
 }}finally{doc.destroy()}
 return out
}
// Store one original plus its preview and thumbnail. Returns the library item.
export async function ingest(blob,name,added=Date.now()){
 const hash=await sha(blob),known=await item(hash)
 if(known)return known
 const src=await bitmap(blob,name)
 try{
  const [preview,thumb]=[await encode(src,SIZES.previews),await encode(src,SIZES.thumbs)]
  const meta={hash,name,type:blob.type||(isHeic({type:'',name})?'image/heic':'application/octet-stream'),size:blob.size,width:src.width,height:src.height,added}
  await tx(STORES,'readwrite',(i,f,p,t)=>{f.put(blob,hash);p.put(preview,hash);t.put(thumb,hash);return i.put(meta,hash)})
  return meta
 }finally{src.close()}
}
// Files from the picker, a drop or a paste. One bad file never stops the rest.
export async function addFiles(files,progress=()=>{}){
 const added=[],failed=[];let done=0
 const queue=[...files]
 for(const file of queue){
  progress(++done,queue.length)
  try{
   if(isPdf(file)){const pages=await pdfPages(file,progress);queue.push(...pages);continue}
   added.push(await ingest(file,file.name))
  }catch(e){failed.push(file.name+': '+(e.message||'could not be read'))}
 }
 return {added,failed}
}

// Object URLs for what is on screen. Old ones are revoked so hundreds of scans do not pile up in memory.
const urls=new Map(),LIMIT=240
export function url(hash,kind='previews'){
 const k=kind+hash
 if(urls.has(k)){const v=urls.get(k);urls.delete(k);urls.set(k,v);return v}
 const v=get(kind,hash).then(b=>b?URL.createObjectURL(b):null)
 urls.set(k,v)
 if(urls.size>LIMIT){const [old,p]=urls.entries().next().value;urls.delete(old);setTimeout(()=>p.then(u=>u&&URL.revokeObjectURL(u)),4000)}
 return v
}
export async function dataURL(hash,kind='previews'){
 const b=await get(kind,hash);if(!b)return null
 return new Promise(ok=>{const r=new FileReader();r.onload=()=>ok(r.result);r.readAsDataURL(b)})
}
