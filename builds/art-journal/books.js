// Every book is saved on its own in the journal's existing browser database.
// The journal keeps its original key ('collage3'), so putting it on the shelf copies nothing.
const DB='tina-book',STORE='data'
export const defaults=[
 {id:'journal',type:'journal',title:'tina’s journal book'},
 {id:'lettering',type:'art',title:'Lettering',paper:'cream',color:'#2d5a8a'},
 {id:'watercolour',type:'art',title:'Watercolour',paper:'white',color:'#2f6b5a'},
 {id:'sketching',type:'art',title:'Sketching',paper:'cream',color:'#7a4a1f'}
]
import {addFiles,dataURL} from './library.js'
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
// The shelf keeps each book's chosen cover so its spine can show it without opening the book.
export async function shelfCover(id,cover){const list=await shelf();await write('shelf',list.map(b=>b.id===id?{...b,cover}:b))}

export const blankPage=()=>({layout:'one',slots:[]})
export const emptyArtBook=meta=>({edition:1,type:'art',title:meta.title,paper:meta.paper||'cream',sections:[],scans:{},pages:[blankPage(),blankPage()]})
// Sample pages, so every book has something to turn and replace. Added once, after whatever is already there.
const samples={
 watercolour:[['mock-swatches','sticker-palette'],['mock-lemon','sticker-mustard-tape'],['mock-dusk','sticker-name-stamp'],['mock-monstera','sticker-fern'],['mock-cottage','sticker-marigold-stamp'],['mock-swatches','sticker-marigold']],
 sketching:[['mock-teacup','sticker-coffee'],['mock-street','sticker-admit-one'],['mock-hand','sticker-pencil'],['mock-cottage','sticker-field-notes'],['mock-teacup','sticker-cat'],['mock-street','sticker-paper-clip']],
 lettering:[['mock-lettering','sticker-name-stamp'],['mock-lettering','sticker-gingham-tape'],['mock-lemon','sticker-wax-seal'],['mock-lettering','sticker-studio-26']]
}
export function withSamples(id,book){
 const list=samples[id]||samples.sketching,scans={...book.scans},pages=[...book.pages]
 if(pages.length%2)pages.push(blankPage())
 list.forEach(([mock,sticker],i)=>{
  const key='sample-'+mock.slice(5)
  scans[key]={name:'Sample '+mock.slice(5),mock}
  pages.push({layout:'one',slots:[{scan:key,caption:'Sample · swap for your scan'}],stickers:[{s:sticker,x:i%2?24:74,y:i%3?16:82,w:sticker.includes('tape')?34:22,r:(i%2?-1:1)*(4+i*2)}]})
 })
 if(pages.length%2)pages.push(blankPage())
 pages.push(blankPage(),blankPage())
 return {...book,scans,pages,samples:1}
}
export async function loadBook(meta){
 const book=(await read('book:'+meta.id))??emptyArtBook(meta)
 if(book.type!=='art'||book.samples||/[?&]samples=0/.test(location.search))return book  // samples=0: tests start from an empty book
 const next=withSamples(meta.id,book);await write('book:'+meta.id,next);return next
}
export const saveBook=(id,data)=>write('book:'+id,data)

// Scan pipeline: the shared library decodes JPEG, PNG, WebP, HEIC and multipage PDF.
// The journal still keeps its scans inline, so it gets the library preview as a data URL.
export async function importScans(files,progress){
 const {added,failed}=await addFiles(files,progress),fresh={}
 for(const it of added)fresh['scan'+uid()]={name:it.name,url:await dataURL(it.hash)}
 return {fresh,failed}
}

// A backup is only accepted if every page points at scans it carries, so a bad file cannot break the book.
export function validArtBook(b){
 const scanOk=o=>o&&typeof o.name==='string'&&(/^mock-[a-z-]+$/.test(o.mock)||/^data:image\/(webp|png|jpeg);base64,/.test(o.url)||/^[a-f0-9]{64}$/.test(o.ref))
 return b?.type==='art'&&typeof b.title==='string'&&b.scans&&Object.values(b.scans).every(scanOk)&&Array.isArray(b.sections)
  &&b.sections.every(s=>typeof s.name==='string'&&Number.isInteger(s.spread))
  &&Array.isArray(b.pages)&&b.pages.length>=2&&b.pages.every(p=>['one','two'].includes(p?.layout)&&Array.isArray(p.slots)
  &&p.slots.every(s=>s==null||(Object.hasOwn(b.scans,s.scan)&&typeof s.caption==='string'))
  &&(p.stickers==null||Array.isArray(p.stickers)&&p.stickers.every(t=>/^sticker-[a-z0-9-]+$/.test(t?.s)&&[t.x,t.y,t.w,t.r].every(Number.isFinite))))
  &&(b.cover==null||/^cover-[a-z-]+$/.test(b.cover))
}
