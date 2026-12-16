import {useCover} from './useCover.js'
import React,{useState,useEffect,useRef} from 'react'
import {shelf,loadBook,saveBook,emptyArtBook,importScans,blankPage,validArtBook} from './books.js'
import {Board,bindings} from './Binding.jsx'
import {Passport,Impressions} from './passport/Passport.jsx'
import {Fold} from './app.jsx'

const paths={prev:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',undo:'M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3',remove:'M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12'}
const Icon=({name})=><svg viewBox="0 0 24 24" aria-hidden="true"><path d={paths[name]}/></svg>
const ribbonColours=['#b0245f','#2f6b5a','#7a4a1f','#2d5a8a','#8a3a8f','#5a5a1f','#a63a2a','#3d4a5c']
const slotsFor=p=>p.layout==='two'?2:1
const still=()=>matchMedia('(prefers-reduced-motion: reduce)').matches

export function ArtBook({id}){
 const [passport,setPassport]=useState(false)
 const [meta,setMeta]=useState(null),[data,setData]=useState(null),[spread,setSpread]=useState(0),[mode,setMode]=useState('read'),[tab,setTab]=useState('My scans'),[pick,setPick]=useState(null),[msg,setMsg]=useState(''),[name,setName]=useState('')
 // The book starts closed. 'opening' while the cover swings; flip is a page turn in progress.
 const [shut,setShut]=useState('closed'),[flip,setFlip]=useState(null)
 const bookRef=useCover(shut,setShut)
 const history=useRef([]),upload=useRef(),restore=useRef(),timer=useRef(),keys=useRef()
 function hint(s){setMsg(s);clearTimeout(timer.current);timer.current=setTimeout(()=>setMsg(''),3500)}
 useEffect(()=>{let live=true
  shelf().then(list=>{const m=list.find(b=>b.id===id);if(!m){location.hash='';return}return loadBook(m).then(d=>{if(live){setMeta(m);setData(d)}})})
   .catch(()=>{if(!live)return;const m={id,title:id};setMeta(m);setData(emptyArtBook(m));hint('This browser is not saving right now. Back up this book before leaving.')})
  return()=>{live=false}},[id])
 useEffect(()=>{const f=e=>keys.current?.(e);addEventListener('keydown',f);return()=>removeEventListener('keydown',f)},[])
 if(!data)return <main className="ab-app" aria-busy="true"/>

 const {pages,scans}=data,spreads=Math.ceil(pages.length/2),left=spread*2
 function save(next){saveBook(id,next).catch(()=>hint('Could not save. Download a backup.'))}
 function change(next){history.current=[...history.current.slice(-19),data];setData(next);save(next)}
 function undo(){const prev=history.current.pop();if(!prev)return hint('Nothing to undo');setData(prev);setPick(null);save(prev)}
 // Heavier art paper: the turn settles more slowly and the corner lifts less than in the journal.
 function go(n){
  n=Math.max(0,Math.min(spreads-1,n));if(n===spread||flip||shut)return
  setPick(null);if(still())setSpread(n);else setFlip({a:spread,b:n,p:0,weight:.55,lift:.06})
 }
 function open(){setShut(still()?false:'opening')}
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
 function selectSpot(page,slot,occupied,on){
  setPick(on&&occupied?null:{page,slot})
  if(occupied)return
  setTab('My scans')
  if(!Object.keys(scans).length){
   upload.current.dataset.place='yes'
   upload.current.click()
  }
 }
 async function addScans(e){
  const insert=e.target.dataset.place==='yes'
  delete e.target.dataset.place
  const files=[...e.target.files];e.target.value='';if(!files.length)return
  const {fresh,failed}=await importScans(files)
  if(failed.length)hint('Could not read '+failed.join(', ')+'. Try a PNG, JPEG or WebP image.')
  const key=Object.keys(fresh)[0]
  if(!key)return
  const next={...data,scans:{...data.scans,...fresh}}
  if(insert&&pick){
   const slots=[...pages[pick.page].slots]
   slots[pick.slot]={scan:key,caption:fresh[key].name.replace(/\.[^.]+$/,'')}
   next.pages=pages.map((p,i)=>i===pick.page?{...p,slots}:p)
  }
  change(next);setMode('decorate');setTab('My scans')
 }
 function addSpread(){change({...data,pages:[...pages,blankPage(),blankPage()]});setSpread(spreads);setPick(null)}
 function startSection(e){
  e.preventDefault();const n=name.trim();if(!n)return
  change({...data,sections:[...data.sections.filter(s=>s.spread!==spread),{name:n,spread}]});setName('')
 }
 function backup(){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));a.download=data.title.replace(/\W+/g,'-')+'-'+Date.now()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
 async function loadBackup(e){
  try{const b=JSON.parse(await e.target.files[0].text());if(!validArtBook(b))throw Error()
   if(confirm('Replace '+data.title+' with this backup?')){change(b);setSpread(0);setPick(null)}}
  catch{hint('Choose a backup saved from an art book.')}
  e.target.value=''
 }
 keys.current=e=>{
  if(e.target.closest?.('input,textarea'))return
  if(e.key==='Escape'&&pick)setPick(null)
  else if(e.key==='ArrowRight')go(spread+1);else if(e.key==='ArrowLeft')go(spread-1)
  else if((e.metaKey||e.ctrlKey)&&e.key==='z'){e.preventDefault();undo()}
 }

 const sections=[...data.sections].sort((a,b)=>a.spread-b.spread),current=sections.filter(s=>s.spread<=spread).at(-1)
 const decorate=mode==='decorate'
 function page(i,live){
  const p=pages[i],side=i%2?'ab-r':'ab-l'
  if(!p)return <div key={i} className={'ab-page '+side}/>
  return <div key={i} className={'ab-page '+side+' ab-'+p.layout}>
   {[...Array(slotsFor(p)).keys()].map(k=>{
    const s=p.slots[k],scan=s&&scans[s.scan],on=pick?.page===i&&pick?.slot===k
    if(!decorate||!live)return <div key={k} className="ab-slot">{scan&&<figure className="ab-mat"><img src={scan.url} alt={s.caption}/><figcaption>{s.caption}</figcaption></figure>}</div>
    return <div key={k} className="ab-slot">
     <button className={(scan?'ab-mat':'ab-empty')+(on?' ab-on':'')} aria-pressed={on} aria-label={scan?'Select '+s.caption:'Select spot '+(k+1)+' on page '+(i+1)} onClick={()=>selectSpot(i,k,scan,on)}>
      {scan?<><img src={scan.url} alt=""/><span className="ab-cap">{s.caption}</span></>:<span aria-hidden="true">＋</span>}
     </button>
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
   {p.slots.some(slot=>slot?.scan)&&<span className="ab-folio">{i+1}</span>}
  </div>
 }
 // One spread as a single sheet, so the journal's fold can turn it.
 const sheet=(n,live=false)=><div className="sheet ab-sheet">{[n*2,n*2+1].map(i=>page(i,live))}</div>
 const scanKeys=Object.keys(scans)
 return <main data-volume={id} className={'ab-app ab-paper-'+data.paper+(decorate?' ab-decorate':'')+(shut?' ab-'+shut:'')}>
  <header className={id==="lettering"?"ab-head ts-head":"ab-head"}><a className="ab-back" href="#">‹ Shelf</a><h1>{data.title}</h1>
   {id==="lettering"&&<button className="ts-launch" disabled={!!flip||!!shut&&shut!=="closed"} onClick={()=>setPassport(true)}>Passport</button>}
  </header>
  {passport&&<Passport data={data} spread={spread} change={change} close={()=>setPassport(false)}
    visit={n=>{setPassport(false);setPick(null);if(shut){setSpread(n);open()}else go(n)}}/>}
  <div className="ab-stage"><div className="ab-frame">
   {sections.length>0&&<nav className="ab-ribbons" aria-label="Sections">{sections.map((s,i)=><button key={s.spread} className="ab-ribbon" style={{'--c':ribbonColours[i%8]}} aria-current={s===current} onClick={()=>go(s.spread)}>{s.name}</button>)}</nav>}
   <button className="ab-arrow ab-prev" aria-label="Previous pages" disabled={spread===0} onClick={()=>go(spread-1)}><Icon name="prev"/></button>
   <div ref={bookRef} className="ab-book" style={{'--read':spread/Math.max(1,spreads-1),'--cover':bindings[id]?.[0]||meta.color||'#3f4a44'}}><div className="ab-spread">
    {sheet(flip?flip.b:spread,!flip)}
    {flip&&<><div className={'still '+(flip.b>flip.a?'left':'right')}>{sheet(flip.a)}</div><Fold turn={flip} sheet={sheet} done={commit=>{if(commit)setSpread(flip.b);setFlip(null)}}/></>}
   </div>
   {shut&&<button className="ab-cover" aria-label={'Open '+data.title} disabled={shut!=='closed'} onClick={open}>
    <span className="ab-board-edge"/><span className="ab-cover-out"><Board book={meta}/></span><span className="ab-cover-in">{shut!=='closed'&&page(left,false)}</span>
   </button>}
  </div>
   <button className="ab-arrow ab-next" aria-label="Next pages" disabled={spread===spreads-1} onClick={()=>go(spread+1)}><Icon name="next"/></button>
  </div>{shut==='closed'&&<p className="ab-open-hint">Tap the cover to open</p>}</div>

  <section className={'ab-tray'+(decorate?' ab-show':'')} aria-label="Decorate tray" inert={!decorate}>
   <div className="ab-tabs" role="tablist">{['My scans','Layout','Book'].map(t=><button key={t} role="tab" aria-selected={tab===t} onClick={()=>setTab(t)}>{t}</button>)}</div>
   <div className="ab-panel" role="tabpanel" aria-label={tab}>
    {tab==='My scans'&&<><div className="ab-grid">
      <button className="ab-swatch ab-add" onClick={()=>{delete upload.current.dataset.place;upload.current.click()}}>+ Add scans</button>
      {scanKeys.map(k=><button key={k} className="ab-swatch" aria-label={'Place '+scans[k].name} onClick={()=>place(k)}><img src={scans[k].url} alt=""/></button>)}
     </div>
     <p className="ab-hint">{scanKeys.length?'Choose a spot on the page, then a scan. With no spot chosen, a scan goes in the first empty one.':'Add scans from your device, then select a spot on the page.'}</p></>}
    {tab==='Layout'&&<div className="ab-layout">
     {[left,left+1].map(i=><div key={i}><span>Page {i+1}</span><div className="ab-seg" role="group" aria-label={'Layout for page '+(i+1)}>
      {[['one','One scan'],['two','Two scans']].map(([v,l])=><button key={v} aria-pressed={pages[i].layout===v} onClick={()=>{setPage(i,{layout:v});setPick(null)}}>{l}</button>)}</div></div>)}
     <button className="ab-soft" onClick={addSpread}>+ Add a spread</button>
    </div>}
    {tab==='Book'&&<div className="ab-layout">
     <form onSubmit={startSection}><label htmlFor="ab-section">Start a section on this spread</label><div className="ab-row"><input id="ab-section" value={name} maxLength={24} placeholder={current?.spread===spread?current.name:'For example, Alphabets'} onChange={e=>setName(e.target.value)}/><button className="ab-soft">Add ribbon</button></div></form>
     <div className="ab-row"><button className="ab-soft" onClick={backup}>Download backup</button><button className="ab-soft" onClick={()=>restore.current.click()}>Restore a backup</button></div>
     <p className="ab-hint">Scans live only in this browser. Download a backup after adding new ones.</p>
    </div>}
   </div>
  </section>

  <div className="ab-dock" role="toolbar" aria-label="Book controls">
   <button className="ab-shut" disabled={!!flip} onClick={closeCover}>Close</button>
   <div className="ab-seg" role="group" aria-label="Mode">{['read','decorate'].map(m=><button key={m} aria-pressed={mode===m} onClick={()=>{setMode(m);setPick(null)}}>{m==='read'?'Read':'Decorate'}</button>)}</div>
   <span className="ab-count" aria-live="polite">{left+1}–{left+2} of {pages.length}</span>
   <button className="ab-ico" aria-label="Undo" title="Undo" disabled={!history.current.length} onClick={undo}><Icon name="undo"/></button>
  </div>
  <input hidden ref={upload} type="file" multiple accept="image/*" onChange={addScans}/><input hidden ref={restore} type="file" accept=".json" onChange={loadBackup}/>
  {msg&&<output className="ab-msg">{msg}</output>}
 </main>
}
