import {ScanDialog} from './ScanDialog.jsx'
import {useCover} from './useCover.js'
import React,{useState,useEffect,useRef} from 'react'
import {shelf,shelfCover,loadBook,saveBook,emptyArtBook,blankPage,validArtBook} from './books.js'
import {addFiles,items,persist,dataURL} from './library.js'
import {available,backup as upload,restore as download,versions} from './cloud.js'
import {ScanImg} from './Scan.jsx'
import {Board,bindings} from './Binding.jsx'
import {Passport,Impressions} from './passport/Passport.jsx'
import {Fold} from './app.jsx'

const paths={prev:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',undo:'M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3',remove:'M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12'}
const Icon=({name})=><svg viewBox="0 0 24 24" aria-hidden="true"><path d={paths[name]}/></svg>
const ribbonColours=['#b0245f','#2f6b5a','#7a4a1f','#2d5a8a','#8a3a8f','#5a5a1f','#a63a2a','#3d4a5c']
// Real objects lying on the desk around each open book: [art key, x %, y %, width %, turn°], all relative to the book's frame.
const deskSets={
 watercolour:[['desk-paint-tin',-23,22,19,-7],['desk-brush',108,58,22,-38],['desk-ink',-15,78,7,4],['desk-mustard-roll',106,12,10,0],['desk-twine',-19,52,8,0]],
 sketching:[['desk-pencils',-20,46,24,84],['desk-eraser',-13,84,8,12],['desk-sharpener',106,24,8,-14],['desk-bulldog',107,70,11,18],['desk-paper-clip',-12,10,5,32]],
 lettering:[['desk-stamp',-20,22,11,-18],['desk-ink-pad',-19,68,13,0],['desk-brush-pen',108,34,18,-62],['desk-wax-seal',106,80,7,0],['desk-gingham-roll',-12,94,8,0]]}
const charms={watercolour:'charm-palette',sketching:'charm-moon',lettering:'charm-t'}
const slotsFor=p=>p.layout==='two'?2:1
const still=()=>matchMedia('(prefers-reduced-motion: reduce)').matches
// A content change bumps rev; backedUp.rev is the last one safely on GitHub.
const dirty=d=>(d.rev||0)>(d.backedUp?.rev??0)
const when=t=>new Date(t).toLocaleString([],{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})

export function ArtBook({id}){
 const [passport,setPassport]=useState(false)
 const [meta,setMeta]=useState(null),[data,setData]=useState(null),[spread,setSpread]=useState(0),[mode,setMode]=useState('read'),[tab,setTab]=useState('My scans'),[pick,setPick]=useState(null),[msg,setMsg]=useState(''),[name,setName]=useState('')
 // The book starts closed. 'opening' while the cover swings; flip is a page turn in progress.
 const [shut,setShut]=useState('closed'),[flip,setFlip]=useState(null)
 const [importing,showImport]=useState(false)
 const paste=useRef(null)
 useEffect(()=>{
  const receive=e=>paste.current?.(e)
  window.addEventListener('paste',receive)
  return ()=>window.removeEventListener('paste',receive)
 },[])
 const [cloud,status]=useState(''),[syncing,busy]=useState(false),[saved,setSaved]=useState('saved'),[online,setOnline]=useState(null),[library,setLibrary]=useState([]),[history2,setVersions]=useState(null)
 const latest=useRef(data);latest.current=data
 const bookRef=useCover(shut,setShut)
 const history=useRef([]),restore=useRef(),timer=useRef(),keys=useRef()
 function hint(s){setMsg(s);clearTimeout(timer.current);timer.current=setTimeout(()=>setMsg(''),3500)}
 useEffect(()=>{let live=true
  shelf().then(list=>{const m=list.find(b=>b.id===id);if(!m){location.hash='';return}return loadBook(m).then(d=>{if(live){setMeta(m);setData(d)}})})
   .catch(()=>{if(!live)return;const m={id,title:id};setMeta(m);setData(emptyArtBook(m));hint('This browser is not saving right now. Back up this book before leaving.')})
  return()=>{live=false}},[id])
 useEffect(()=>{const f=e=>keys.current?.(e);addEventListener('keydown',f);return()=>removeEventListener('keydown',f)},[])
 // Backups: check once, then back up after a quiet spell, when the window hides or the book closes,
 // and again when the Mac comes back online.
 const auto=useRef(),hold=useRef(null)
 useEffect(()=>{
  persist()
  const check=()=>available().then(setOnline)
  check();addEventListener('online',check);addEventListener('offline',check)
  const hide=()=>{if(document.visibilityState==='hidden')auto.current?.()}
  document.addEventListener('visibilitychange',hide)
  return ()=>{removeEventListener('online',check);removeEventListener('offline',check);document.removeEventListener('visibilitychange',hide);auto.current?.()}
 },[])
 useEffect(()=>{
  if(online!==true||!data||!dirty(data))return
  const t=setTimeout(()=>auto.current?.(),30000)
  return ()=>clearTimeout(t)
 },[data?.rev,online])
 if(!data)return <main className="ab-app" aria-busy="true"/>

 const {pages,scans}=data,spreads=Math.ceil(pages.length/2),left=spread*2
 function save(next){setSaved('saving');saveBook(id,next).then(()=>setSaved('saved'),()=>{setSaved('failed');hint('Could not save. Download a backup.')})}
 // A real book never runs out: writing on the last spread adds a blank one after it.
 const used=p=>p&&(p.slots.some(Boolean)||p.stickers?.length>0)
 function change(next){status('');const n=next.pages.length;if(used(next.pages[n-1])||used(next.pages[n-2]))next={...next,pages:[...next.pages,blankPage(),blankPage()]};next={...next,rev:(data.rev||0)+1};history.current=[...history.current.slice(-19),data];latest.current=next;setData(next);save(next)}
 function undo(){let prev=history.current.pop();if(!prev)return hint('Nothing to undo');prev={...prev,rev:(data.rev||0)+1,backedUp:data.backedUp};latest.current=prev;setData(prev);setPick(null);save(prev)}
 // Heavier art paper: the turn settles more slowly and the corner lifts less than in the journal.
 function go(n){
  n=Math.max(0,Math.min(spreads-1,n));if(n===spread||flip||shut)return
  setPick(null);if(still())setSpread(n);else setFlip({a:spread,b:n,p:0})
 }
 function open(){setShut(still()?false:'opening')}
 // The journal's turn: grab anywhere on a page and pull toward the spine; the corner you hold folds over.
 function press(e){
  if(decorate||flip||shut||e.button!==0||still()||e.target.closest('button,a'))return
  hold.current={id:e.pointerId,X:e.clientX,Y:e.clientY,rect:e.currentTarget.getBoundingClientRect()}
  e.currentTarget.setPointerCapture(e.pointerId)
 }
 function drag(e){
  const g=hold.current;if(!g||g.id!==e.pointerId)return
  const dx=e.clientX-g.X,dy=e.clientY-g.Y
  if(!g.turn){
   if(Math.hypot(dx,dy)<5||Math.abs(dx)<Math.abs(dy)*.8)return
   const b=spread+(dx<0?1:-1);if(b<0||b>=spreads)return
   g.turn={a:spread,b,p:0,drag:true,y0:g.Y-g.rect.top>g.rect.height/2?1:0};setPick(null);setFlip(g.turn)
  }
  const t=g.turn,now=performance.now()
  t.dy=dy/g.rect.height
  t.speed=t.last?(dx-t.last.dx)*(t.a-t.b)/Math.max(8,now-t.last.time):0
  t.last={dx,time:now}
  t.p=Math.max(0,Math.min(1,dx*(t.a-t.b)/(.82*g.rect.width)))
  t.draw?.(t.p)
 }
 function release(e){
  const g=hold.current;if(!g||g.id!==e.pointerId)return;hold.current=null
  const t=g.turn;if(!t)return
  t.drag=false;t.commit=t.p>.33||t.p>.055&&t.speed>.38&&performance.now()-t.last.time<110
  t.finish?.(t.commit)
 }
 function closeCover(){if(!flip&&!shut){setMode('read');setPick(null);setShut(still()?'closed':'closing')}}
 function setPage(i,props){change({...data,pages:pages.map((p,j)=>j===i?{...p,...props}:p)})}
 function setSlot(i,k,value){const slots=[...pages[i].slots];slots[k]=value;setPage(i,{slots})}
 // Placing a scan: into the chosen spot, or else the first empty spot on this spread.
 function place(key){
  let target=pick
  if(!target)for(const i of [left,left+1]){const p=pages[i];if(!p)continue;const k=[...Array(slotsFor(p)).keys()].find(k=>!p.slots[k]);if(k!==undefined){target={page:i,slot:k};break}}
  if(!target)return hint('Both pages are full. Choose a scan on the page to replace it, or add a spread.')
  setSlot(target.page,target.slot,{scan:key,caption:scans[key].name.replace(/\.[^.]+$/,'')});setPick(target)
 }
 // Back up the latest book. Runs on its own after a pause in editing, when leaving, and from the button.
 async function cloudBook(action,version){
  if(syncing)return
  const book=latest.current
  busy(true)
  try{
   if(action==='save'){
    const r=await upload(id,book,status)
    const next={...latest.current,backedUp:{rev:book.rev||0,at:r.at,commit:r.commit}}
    latest.current=next;setData(next);save(next);status('');setVersions(null)
   }else{
    if(!confirm(version?'Replace this book with the copy from '+new Date(version.at).toLocaleString()+'? You can undo.':'Replace this book with the latest backup? You can undo.'))return
    const result=await download(id,version?.commit,status)
    if(!validArtBook(result))throw Error('This backup is not a valid book.')
    change({...result,backedUp:version?undefined:{rev:(latest.current.rev||0)+1,at:Date.now()}});setPick(null);setSpread(0);status('');hint(version?'Restored the copy from '+when(version.at)+'.':'Restored the latest backup.')
   }
  }catch(e){status(e.message)}finally{busy(false)}
 }
 async function addScans(files,target,progress){
  if(!files.length)return {failed:[]}
  const {added,failed}=await addFiles(files,progress),fresh={}
  for(const it of added)fresh['s'+it.hash.slice(0,16)]={name:it.name,ref:it.hash}
  if(failed.length)hint('Could not add '+failed.length+' file'+(failed.length>1?'s':'')+'.')
  placeFresh(fresh,target)
  return {failed}
 }
 function placeFresh(fresh,target){
  const keys=Object.keys(fresh)
  if(!keys.length)return
  const current=latest.current
  const next={...current,scans:{...current.scans,...fresh},pages:[...current.pages]}
  const spaces=[]
  for(const page of [left,left+1]){
   const p=current.pages[page]
   if(p)for(let slot=0;slot<slotsFor(p);slot++)if(!p.slots[slot])spaces.push({page,slot})
  }
  const first=spaces.findIndex(s=>s.page===target?.page&&s.slot===target?.slot)
  if(first>0)spaces.unshift(...spaces.splice(first,1))
  keys.slice(0,spaces.length).forEach((key,i)=>{
   const {page,slot}=spaces[i],p=next.pages[page],slots=[...p.slots]
   slots[slot]={scan:key,caption:fresh[key].name.replace(/\.[^.]+$/,'')}
   next.pages[page]={...p,slots}
  })
  next.rev=(current.rev||0)+1
  history.current=[...history.current.slice(-19),current];latest.current=next;setData(next);save(next)
  setPick(null);setTab('My scans');status('')
  if(keys.length>spaces.length)hint('Extra scans are in My scans. Add a spread to place them.')
 }
 function showPicker(target){
  setPick(target);setTab('My scans');showImport(true);items().then(setLibrary,()=>{})
 }
 function drop(e,target){
  e.preventDefault();e.stopPropagation()
  addScans(Array.from(e.dataTransfer.files),target)
 }
 function setStickers(i,f){setPage(i,{stickers:f(pages[i].stickers||[])})}
 function addSticker(s){
  const i=pick?.page??left+1
  setStickers(i,list=>[...list,{s,x:25+Math.random()*50,y:20+Math.random()*60,w:s.includes('tape')?34:22,r:Math.round(Math.random()*16-8)}])
  setPick({page:i,sticker:(pages[i].stickers||[]).length})
 }
 // Drag a sticker anywhere on its page; a tap without moving selects it.
 function grabSticker(e,i,n){
  if(e.target.closest('button'))return
  e.stopPropagation();const el=e.currentTarget,box=el.parentElement.getBoundingClientRect(),x0=e.clientX,y0=e.clientY
  let moved=false;el.setPointerCapture(e.pointerId)
  el.onpointermove=m=>{if(Math.hypot(m.clientX-x0,m.clientY-y0)>3)moved=true;el.style.translate=(m.clientX-x0)+'px '+(m.clientY-y0)+'px'}
  el.onpointerup=el.onpointercancel=u=>{el.onpointermove=el.onpointerup=el.onpointercancel=null;el.style.translate=''
   if(!moved)return setPick(pick?.page===i&&pick?.sticker===n?null:{page:i,sticker:n})
   const cl=v=>Math.max(0,Math.min(100,v))
   setStickers(i,list=>list.map((t,j)=>j===n?{...t,x:cl(t.x+(u.clientX-x0)/box.width*100),y:cl(t.y+(u.clientY-y0)/box.height*100)}:t))}
 }
 function addSpread(){change({...data,pages:[...pages,blankPage(),blankPage()]});setSpread(spreads);setPick(null)}
 function startSection(e){
  e.preventDefault();const n=name.trim();if(!n)return
  change({...data,sections:[...data.sections.filter(s=>s.spread!==spread),{name:n,spread}]});setName('')
 }
 // A downloaded backup carries the previews inline, so it opens on any computer.
 async function backup(){
  const scans={};for(const [k,v] of Object.entries(data.scans))scans[k]=v.ref?{name:v.name,url:await dataURL(v.ref)||''}:v
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({...data,scans})],{type:'application/json'}));a.download=data.title.replace(/\W+/g,'-')+'-'+Date.now()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
 async function loadBackup(e){
  try{const b=JSON.parse(await e.target.files[0].text());if(!validArtBook(b))throw Error()
   if(confirm('Replace '+data.title+' with this backup?')){change(b);setSpread(0);setPick(null)}}
  catch{hint('Choose a backup saved from an art book.')}
  e.target.value=''
 }
 auto.current=()=>{if(online===true&&dirty(latest.current))cloudBook('save')}
 keys.current=e=>{
  if(e.target.closest?.('input,textarea'))return
  if(e.key==='Escape'&&pick)setPick(null)
  else if(e.key==='ArrowRight')go(spread+1);else if(e.key==='ArrowLeft')go(spread-1)
  else if((e.metaKey||e.ctrlKey)&&e.key==='z'){e.preventDefault();undo()}
 }

 const sections=[...data.sections].sort((a,b)=>a.spread-b.spread),current=sections.filter(s=>s.spread<=spread).at(-1)
 const decorate=mode==='decorate'
 paste.current=e=>{
  if(!decorate||passport||flip||e.target.closest?.('input:not([type=file]),textarea'))return
  const files=Array.from(e.clipboardData?.files||[]).filter(f=>f.type.startsWith('image/')||f.type==='application/pdf')
  if(files.length){e.preventDefault();addScans(files,pick)}
 }
 function page(i,live){
  const p=pages[i],side=i%2?'ab-r':'ab-l'
  if(!p)return <div key={i} className={'ab-page '+side}/>
  return <div key={i} className={'ab-page '+side+' ab-'+p.layout}>
   {[...Array(slotsFor(p)).keys()].map(k=>{
    const s=p.slots[k],scan=s&&scans[s.scan],on=pick?.page===i&&pick?.slot===k
    if(!decorate||!live)return <div key={k} className="ab-slot">{scan&&<figure className="ab-mat"><ScanImg scan={scan} alt={s.caption}/><figcaption>{s.caption}</figcaption></figure>}</div>
    return <div key={k} className="ab-slot">
     {scan?<button className={'ab-mat'+(on?' ab-on':'')} aria-pressed={on} aria-label={'Select '+s.caption} onClick={()=>setPick(on?null:{page:i,slot:k})}>
       <ScanImg scan={scan} alt=""/><span className="ab-cap">{s.caption}</span>
     </button>:<button onClick={()=>showPicker({page:i,slot:k})} aria-label={'Add scan to spot '+(k+1)+' on page '+(i+1)} className={'ab-empty'+(on?' ab-on':'')} onDragOver={e=>e.preventDefault()} onDrop={e=>drop(e,{page:i,slot:k})}>
       <span aria-hidden="true">＋</span>
     </button>}
     {on&&scan&&<div className="ab-tools" role="toolbar" aria-label="Selected scan">
      <input aria-label="Caption" value={s.caption} maxLength={80} onChange={e=>setSlot(i,k,{...s,caption:e.target.value})}/>
      <button aria-label="Remove from page" title="Remove from page" onClick={()=>{setSlot(i,k,null);setPick(null)}}><Icon name="remove"/></button>
     </div>}
    </div>})}
   {id==="lettering"&&i%2===1&&<Impressions data={data} spread={Math.floor(i/2)}/>}
   {id==='lettering'&&!decorate&&i<2&&!p.slots.some(Boolean)&&<div className="ts-front">
     {i===0?<><div className="ts-script" role="img" aria-label="Sample lettering practice"/><em>Practice sheet</em></>:<>
       <strong>Lettering<br/>passport</strong>
       <span>Seven techniques, one stamp for each study.</span>
       {live&&!shut?<button onClick={()=>setPassport(true)}>Open stamp register ↗</button>:<span>Open stamp register ↗</span>}
     </>}
    </div>}
   {(p.stickers||[]).map((t,n)=>{const on=decorate&&live&&pick?.page===i&&pick?.sticker===n
    return <span key={n} className={'ab-stk'+(on?' ab-on':'')+(decorate&&live?' ab-stk-live':'')} style={{left:t.x+'%',top:t.y+'%',width:t.w+'%',rotate:t.r+'deg'}} onPointerDown={decorate&&live?e=>grabSticker(e,i,n):undefined}>
     <img src={art[t.s]} alt="" draggable={false}/>
     {on&&<span className="ab-stk-tools" role="toolbar" aria-label="Selected sticker">
      <button aria-label="Smaller" onClick={()=>setStickers(i,l=>l.map((x,j)=>j===n?{...x,w:Math.max(6,x.w-4)}:x))}>−</button>
      <button aria-label="Bigger" onClick={()=>setStickers(i,l=>l.map((x,j)=>j===n?{...x,w:Math.min(80,x.w+4)}:x))}>＋</button>
      <button aria-label="Turn" onClick={()=>setStickers(i,l=>l.map((x,j)=>j===n?{...x,r:x.r+12}:x))}>↻</button>
      <button aria-label="Remove sticker" onClick={()=>{setStickers(i,l=>l.filter((x,j)=>j!==n));setPick(null)}}>✕</button>
     </span>}
    </span>})}
   {used(p)&&<span className="ab-folio">{i+1}</span>}
  </div>
 }
 // One spread as a single sheet, so the journal's fold can turn it.
 const sheet=(n,live=false)=><div className="sheet ab-sheet">{[n*2,n*2+1].map(i=>page(i,live))}</div>
 const scanKeys=Object.keys(scans)
 const charm=data.charm??charms[id]??'charm-heart'
 return <main data-volume={id} className={'ab-app ab-paper-'+data.paper+(decorate?' ab-decorate':'')+(shut?' ab-'+shut:'')}>
  <header className={id==="lettering"?"ab-head ts-head":"ab-head"}><a className="ab-back" href="#">‹ Shelf</a><h1>{data.title}</h1>
   {id==="lettering"&&<button className="ts-launch" disabled={!!flip||!!shut&&shut!=="closed"} onClick={()=>setPassport(true)}>Passport</button>}
  </header>
  {passport&&<Passport data={data} spread={spread} change={change} close={()=>setPassport(false)}
    visit={n=>{setPassport(false);setPick(null);if(shut){setSpread(n);open()}else go(n)}}/>}
  <div className="ab-stage"><div className="ab-frame">
   {!decorate&&<div className="ab-desk-things" aria-hidden="true">{(deskSets[id]||deskSets.sketching).map(([k,x,y,w,r])=>art[k]&&<img key={k} src={art[k]} alt="" style={{left:x+'%',top:y+'%',width:w+'%',rotate:r+'deg'}}/>)}</div>}
   {sections.length>0&&<nav className="ab-ribbons" aria-label="Sections">{sections.map((s,i)=><button key={s.spread} className="ab-ribbon" style={{'--c':ribbonColours[i%8]}} aria-current={s===current} onClick={()=>go(s.spread)}>{s.name}</button>)}</nav>}
   <button className="ab-arrow ab-prev" aria-label="Previous pages" disabled={spread===0} onClick={()=>go(spread-1)}><Icon name="prev"/></button>
   <div ref={bookRef} onPointerDown={press} onPointerMove={drag} onPointerUp={release} onPointerCancel={release} className={'ab-book'+(decorate?'':' ab-grab')} style={{'--read':spread/Math.max(1,spreads-1),'--cover':bindings[id]?.[0]||meta.color||'#3f4a44'}}><div className="ab-spread">
    {sheet(flip?flip.b:spread,!flip)}
    {flip&&<><div className={'still '+(flip.b>flip.a?'left':'right')}>{sheet(flip.a)}</div><Fold turn={flip} sheet={sheet} done={commit=>{if(commit)setSpread(flip.b);setFlip(null)}}/></>}
   </div>
   {charm&&art[charm]&&<span key={'c'+spread+charm} className="ab-charm" aria-hidden="true"><i/><img src={art[charm]} alt=""/></span>}
   {shut&&<button className="ab-cover" aria-label={'Open '+data.title} disabled={shut!=='closed'} onClick={open}>
    <span className="ab-board-edge"/><span className="ab-cover-out"><Board book={meta} cover={data.cover}/></span><span className="ab-cover-in">{shut!=='closed'&&page(left,false)}</span>
   </button>}
  </div>
   <button className="ab-arrow ab-next" aria-label="Next pages" disabled={spread===spreads-1} onClick={()=>go(spread+1)}><Icon name="next"/></button>
  </div>{shut==='closed'&&<p className="ab-open-hint">Tap the cover to open</p>}</div>

  <section className={'ab-tray'+(decorate?' ab-show':'')} onDragOver={e=>e.preventDefault()} onDrop={e=>drop(e,pick)} aria-label="Decorate tray" inert={!decorate}>
   <div className="ab-tabs" role="tablist">{['My scans','Stickers','Layout','Book'].map(t=><button key={t} role="tab" aria-selected={tab===t} onClick={()=>setTab(t)}>{t}</button>)}</div>
   <div className="ab-panel" role="tabpanel" aria-label={tab}>
    {tab==='My scans'&&<><div className="ab-grid">
      <button className="ab-swatch ab-add" onClick={()=>showPicker(pick)}>+ Add scans</button>
      {scanKeys.map(k=><button key={k} className="ab-swatch" aria-label={'Place '+scans[k].name} onClick={()=>place(k)}><ScanImg scan={scans[k]} kind="thumbs" alt=""/></button>)}
     </div>
     <p className="ab-hint">{scanKeys.length?'Tap a thumbnail to place it. Select a picture first to replace it.':'Tap +, drop an image on the page, or paste a copied image.'}</p></>}
    {tab==='Stickers'&&<><div className="ab-grid">
      {Object.keys(art).filter(k=>k.startsWith('sticker-')).map(k=><button key={k} className="ab-swatch ab-stk-pick" aria-label={'Add '+k.slice(8).replace(/-/g,' ')} onClick={()=>addSticker(k)}><img src={art[k]} alt=""/></button>)}
     </div><p className="ab-hint">Tap a sticker to add it, then drag it on the page. Tap it again for size, turn and remove.</p></>}
    {tab==='Layout'&&<div className="ab-layout">
     {[left,left+1].map(i=><div key={i}><span>Page {i+1}</span><div className="ab-seg" role="group" aria-label={'Layout for page '+(i+1)}>
      {[['one','One scan'],['two','Two scans']].map(([v,l])=><button key={v} aria-pressed={pages[i].layout===v} onClick={()=>{setPage(i,{layout:v});setPick(null)}}>{l}</button>)}</div></div>)}
     <button className="ab-soft" onClick={addSpread}>+ Add a spread</button>
    </div>}
    {tab==='Book'&&<div className="ab-layout">
     <form onSubmit={startSection}><label htmlFor="ab-section">Start a section on this spread</label><div className="ab-row"><input id="ab-section" value={name} maxLength={24} placeholder={current?.spread===spread?current.name:'For example, Alphabets'} onChange={e=>setName(e.target.value)}/><button className="ab-soft">Add ribbon</button></div></form>
     <div><span>Cover</span><div className="ab-covers" role="group" aria-label="Cover">
      {['',...Object.keys(art).filter(k=>k.startsWith('cover-'))].map(k=><button key={k||'own'} aria-pressed={(data.cover||'')===k} aria-label={k?k.slice(6)+' cover':'Original cover'} onClick={()=>{change({...data,cover:k||undefined});shelfCover(id,k||undefined)}} style={k?{backgroundImage:`url(${art[k]})`}:{background:bindings[id]?.[0]||meta.color}}/>)}
     </div></div>
     <div><span>Bookmark charm</span><div className="ab-covers ab-charms" role="group" aria-label="Bookmark charm">
      {['',...Object.keys(art).filter(k=>k.startsWith('charm-'))].map(k=><button key={k||'none'} aria-pressed={charm===k} aria-label={k?k.slice(6)+' charm':'No charm'} onClick={()=>change({...data,charm:k})}>{k?<img src={art[k]} alt=""/>:'None'}</button>)}
     </div></div>
     <div className="ab-row"><button className="ab-soft" onClick={backup}>Download backup</button><button className="ab-soft" onClick={()=>restore.current.click()}>Restore a backup</button></div>
     <p className="ab-hint">Every change saves on this Mac. Backups to your private GitHub library run on their own when the journal is opened with npm start.</p>
    </div>}
   </div>
   {tab==='Book'&&<div className="ab-cloud">
    <button className="ab-soft" disabled={syncing||online!==true} onClick={()=>cloudBook('save')}>Back up now</button>
    <button className="ab-soft" disabled={syncing||online!==true} onClick={()=>cloudBook('load')}>Restore latest</button>
    <button className="ab-soft" disabled={syncing||online!==true} onClick={()=>versions(id).then(setVersions,e=>status(e.message))}>Earlier versions</button>
    {history2&&<ol className="ab-versions">{history2.length?history2.map(v=><li key={v.commit}><button disabled={syncing} onClick={()=>cloudBook('load',v)}>{when(v.at)}</button></li>):<li>No backups yet.</li>}</ol>}
    <div role="status">{online===true?'':online}</div>
   </div>}
  </section>

  <div className="ab-dock" role="toolbar" aria-label="Book controls">
   <button className="ab-shut" disabled={!!flip} onClick={closeCover}>Close</button>
   <div className="ab-seg" role="group" aria-label="Mode">{['read','decorate'].map(m=><button key={m} aria-pressed={mode===m} onClick={()=>{setMode(m);setPick(null)}}>{m==='read'?'Read':'Decorate'}</button>)}</div>
   <span className="ab-count" aria-live="polite">{left+1}–{left+2} of {pages.length}</span>
   <span className={'ab-saved'+(saved==='failed'||(cloud&&!syncing)?' ab-warn':'')} role="status" title={online===true?'Backups go to your private GitHub library':online||''}>
    {saved==='failed'?'Not saved':saved==='saving'?'Saving…':syncing?cloud||'Backing up…':cloud?cloud:online!==true?'Saved on this Mac':dirty(data)?'Saved · backing up soon':data.backedUp?'Backed up '+when(data.backedUp.at):'Saved'}</span>
   <button className="ab-ico" aria-label="Undo" title="Undo" disabled={!history.current.length} onClick={undo}><Icon name="undo"/></button>
  </div>
  <input hidden ref={restore} type="file" accept=".json" onChange={loadBackup}/>
  {importing&&<ScanDialog scans={scans} library={library} place={place} reuse={it=>placeFresh({['s'+it.hash.slice(0,16)]:{name:it.name,ref:it.hash}},pick)} accept={(files,progress)=>addScans(files,pick,progress)} close={()=>showImport(false)}/>}
  {msg&&<output className="ab-msg">{msg}</output>}
 </main>
}
