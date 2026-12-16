// Every book is saved on its own in the journal's existing browser database.
// The journal keeps its original key ('collage3'), so putting it on the shelf copies nothing.
const DB='tina-book',STORE='data'
export const defaults=[
 {id:'journal',type:'journal',title:'tina’s journal book'},
 {id:'lettering',type:'art',title:'Lettering',paper:'cream',color:'#2d5a8a'},
 {id:'watercolour',type:'art',title:'Watercolour',paper:'white',color:'#2f6b5a'},
 {id:'sketching',type:'art',title:'Sketching',paper:'cream',color:'#7a4a1f'}
]
const uid=()=>Math.random().toString(36).slice(2)

let opening
function open(){return opening??=new Promise((ok,fail)=>{
 const q=indexedDB.open(DB,1)
 q.onupgradeneeded=()=>q.result.createObjectStore(STORE)
 q.onsuccess=()=>ok(q.result);q.onerror=()=>{opening=null;fail(q.error)}
})}
async function run(mode,fn){
 const db=await open()
 return new Promise((ok,fail)=>{const t=db.transaction(STORE,mode),r=fn(t.objectStore(STORE));t.oncomplete=()=>ok(r.result);t.onerror=t.onabort=()=>fail(t.error)})
}
const read=k=>run('readonly',s=>s.get(k)),write=(k,v)=>run('readwrite',s=>s.put(v,k))

// The list of books on the shelf. Written once on first visit so new books can be added to it later.
export async function shelf(){const list=await read('shelf');if(list)return list;await write('shelf',defaults);return defaults}

export const blankPage=()=>({layout:'one',slots:[]})
export const emptyArtBook=meta=>({edition:1,type:'art',title:meta.title,paper:meta.paper||'cream',sections:[],scans:{},pages:[blankPage(),blankPage()]})
export async function loadBook(meta){return (await read('book:'+meta.id))??emptyArtBook(meta)}
export const saveBook=(id,data)=>write('book:'+id,data)

// Scan pipeline: any image the browser can open becomes a WebP of at most 2400px on its long side,
// the same treatment the journal gives its imports.
export async function fileToScan(file){
 const src=await createImageBitmap(file),c=document.createElement('canvas'),s=Math.min(1,2400/Math.max(src.width,src.height))
 c.width=Math.round(src.width*s);c.height=Math.round(src.height*s);c.getContext('2d').drawImage(src,0,0,c.width,c.height);src.close()
 return {name:file.name,url:c.toDataURL('image/webp',.94)}
}
export async function importScans(files){
 const fresh={},failed=[]
 for(const file of files)try{fresh['scan'+uid()]=await fileToScan(file)}catch{failed.push(file.name)}
 return {fresh,failed}
}

// A backup is only accepted if every page points at scans it carries, so a bad file cannot break the book.
export function validArtBook(b){
 const scanOk=o=>o&&typeof o.name==='string'&&/^data:image\/(webp|png|jpeg);base64,/.test(o.url)
 return b?.type==='art'&&typeof b.title==='string'&&b.scans&&Object.values(b.scans).every(scanOk)&&Array.isArray(b.sections)
  &&b.sections.every(s=>typeof s.name==='string'&&Number.isInteger(s.spread))
  &&Array.isArray(b.pages)&&b.pages.length>=2&&b.pages.every(p=>['one','two'].includes(p?.layout)&&Array.isArray(p.slots)
  &&p.slots.every(s=>s==null||(Object.hasOwn(b.scans,s.scan)&&typeof s.caption==='string')))
}
