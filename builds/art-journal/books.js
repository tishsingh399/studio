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
// Starter pages: empty frames with one sticker each, so every book has pages to turn and fill with real scans.
const starters={
 watercolour:['sticker-palette','sticker-mustard-tape','sticker-name-stamp','sticker-fern','sticker-marigold-stamp','sticker-marigold'],
 sketching:['sticker-coffee','sticker-admit-one','sticker-pencil','sticker-field-notes','sticker-cat','sticker-paper-clip'],
 lettering:['sticker-name-stamp','sticker-gingham-tape','sticker-wax-seal','sticker-studio-26']
}
export function withSamples(id,book){
 const pages=[...book.pages]
 if(pages.length%2)pages.push(blankPage())
 ;(starters[id]||starters.sketching).forEach((s,i)=>pages.push({layout:i%3===1?'two':'one',slots:[],stickers:[{s,x:i%2?22:78,y:i%3?14:86,w:s.includes('tape')?34:20,r:(i%2?-1:1)*(4+i*2)}]}))
 pages.push(blankPage(),blankPage())
 return {...book,pages,samples:2}
}
// An earlier version filled starter pages with generated sample art. Take it out, keep everything of hers.
function dropSampleArt(book){
 const gone=new Set(Object.keys(book.scans).filter(k=>book.scans[k].mock))
 if(!gone.size)return null
 const scans=Object.fromEntries(Object.entries(book.scans).filter(([k])=>!gone.has(k)))
 return {...book,scans,pages:book.pages.map(p=>({...p,slots:p.slots.map(s=>s&&gone.has(s.scan)?null:s)}))}
}
const newCovers={watercolour:'cover-emerald-marigold',sketching:'cover-marbled',lettering:'cover-sun-moon'}
export async function loadBook(meta){
 let book=(await read('book:'+meta.id))??emptyArtBook(meta)
 if(book.type!=='art')return book
 const cleaned=dropSampleArt(book)
 if(cleaned){book=cleaned;await write('book:'+meta.id,book)}
 // New covers arrive once per book; "Original cover" in Book › Cover still brings the old one back.
 if(!book.newCover&&newCovers[meta.id]&&!book.cover){book={...book,cover:newCovers[meta.id],newCover:1};await write('book:'+meta.id,book);await shelfCover(meta.id,book.cover)}
 // The Journal took the swan print, so Lettering moves to sun and moon once.
 if(meta.id==='lettering'&&book.newCover===1&&book.cover==='cover-swan-print'){book={...book,cover:'cover-sun-moon',newCover:2};await write('book:'+meta.id,book);await shelfCover(meta.id,book.cover)}
 if(book.samples||/[?&]samples=0/.test(location.search))return book  // samples=0: tests start from an empty book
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
 const scanOk=o=>o&&typeof o.name==='string'&&(/^data:image\/(webp|png|jpeg);base64,/.test(o.url)||/^[a-f0-9]{64}$/.test(o.ref))
 return b?.type==='art'&&typeof b.title==='string'&&b.scans&&Object.values(b.scans).every(scanOk)&&Array.isArray(b.sections)
  &&b.sections.every(s=>typeof s.name==='string'&&Number.isInteger(s.spread))
  &&Array.isArray(b.pages)&&b.pages.length>=2&&b.pages.every(p=>['one','two'].includes(p?.layout)&&Array.isArray(p.slots)
  &&p.slots.every(s=>s==null||(Object.hasOwn(b.scans,s.scan)&&typeof s.caption==='string'))
  &&(p.stickers==null||Array.isArray(p.stickers)&&p.stickers.every(t=>/^sticker-[a-z0-9-]+$/.test(t?.s)&&[t.x,t.y,t.w,t.r].every(Number.isFinite))))
  &&(b.cover==null||/^cover-[a-z-]+$/.test(b.cover))
  &&(b.charm==null||b.charm===''||/^charm-[a-z-]+$/.test(b.charm))
}
