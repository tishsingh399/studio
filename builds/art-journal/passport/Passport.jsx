import React,{useRef,useState,useEffect,useLayoutEffect} from 'react'
import {gsap} from 'gsap'
import {Seal,Glyph,techniques} from './Marks.jsx'

// Skeletons sit under the translucent ink layer. All coordinates are in the glyph's 100-unit square.
const construction={
 brush:'M14 80L60 12Q50 102 83 65M9 62L88 46',
 copper:'M35 71Q40 36 68 14M26 85Q75 82 72 58Q71 45 47 43',
 modern:'M6 66Q43 49 58 13Q9 95 43 71L68 45Q47 105 94 59',
 deva:'M8 20H92M50 20V86M38 41C3 30 8 95 50 60C80 24 98 63 72 75',
 type:'M19 84L47 23M55 21L83 84M37 73H61',
 press:'M16 17H84M50 17V83M28 83H72',
 flora:'M11 88Q45 76 60 14M27 81Q77 81 87 40M55 33L36 11M50 76L63 52'
}

export function records(data){
 const entries=data.letteringStamps
 return techniques.flatMap(t=>{
  const r=entries?.[t.id]
  return Number.isInteger(r?.spread)&&r.spread>=0&&r.spread*2<data.pages.length&&/^\d{4}-\d\d-\d\d$/.test(r.date)
    ?[{...r,tech:t}]:[]
 })
}
export function stamp(data,t,spread,now=new Date()){
 if(records(data).some(r=>r.tech===t))return data
 const date=[now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-')
 return {...data,letteringStamps:{...data.letteringStamps,[t.id]:{date,spread}}}
}
export function Impressions({data,spread}){
 return <div className="ts-impressions">{records(data).filter(r=>r.spread===spread).map(({tech})=>
  <span key={tech.id} aria-label={tech.name} role="img"><Seal tech={tech}/></span>)}</div>
}

function Tracing({tech:t}){
 const [lift,set]=useState(0),drag=useRef(null)
 function release(e,cancel=false){
  const g=drag.current
  if(!g||g.id!==e.pointerId)return
  drag.current=null
  set(cancel?g.start:Math.abs(e.clientX-g.x)<5?1-g.start:Number(lift>.5))
 }
 return <button className="ts-study" style={{color:t.ink}} aria-pressed={lift>.5}
  aria-label={lift>.5?'Lower tracing paper':'Lift tracing paper'}
  onClick={e=>{if(!e.detail)set(x=>1-x)}}
  onPointerDown={e=>{
   if(!e.isPrimary||e.button!==0)return
   drag.current={x:e.clientX,start:lift,id:e.pointerId}
   e.currentTarget.setPointerCapture(e.pointerId)
  }}
  onPointerMove={e=>{
   const g=drag.current
   if(g?.id===e.pointerId)set(Math.min(1,Math.max(0,g.start+(g.x-e.clientX)/e.currentTarget.clientWidth)))
  }}
  onLostPointerCapture={e=>release(e,true)} onPointerUp={e=>release(e)} onPointerCancel={e=>release(e,true)}>
  <svg className="ts-drawing" viewBox="0 0 100 100" aria-hidden="true">
   <g opacity=".85" fill="none" stroke="currentColor" strokeWidth=".4" strokeDasharray="2 1">
    {[15,48,83].map(y=><path key={y} d={'M0 '+y+'h100'}/>)}
    {[10,32,54,76].map(x=><path key={x} d={'M'+x+' 91l'+(['brush','modern','copper'].includes(t.id)?30:0)+' -84'}/>)}
   </g>
   <g fill="currentColor" opacity=".24"><Glyph id={t.id}/></g>
   <path d={construction[t.id]} stroke="currentColor" strokeWidth=".85" strokeDasharray="2 1" fill="none"/>
   <g stroke="currentColor" strokeWidth=".6">{[15,48,83].map(y=><path key={y} d={'M0 '+y+'h5M95 '+y+'h5'}/>)}</g>
  </svg>
  <span className="ts-vellum" style={{transform:'rotateY('+(-98*lift)+'deg)',transition:drag.current?'none':undefined}}>
   <svg className="ts-drawing" viewBox="0 0 100 100" aria-hidden="true"><g fill="currentColor" opacity=".94"><Glyph id={t.id}/></g></svg>
   <span>↖ &nbsp; Lift tracing paper</span>
  </span>
  {lift>.5&&<span className="ts-return">Return tracing paper ↘</span>}
 </button>
}

export function Passport({data,spread,change,visit,close}){
 const dialog=useRef(null), study=useRef(null), book=useRef(null), right=useRef(null)
 const earned=records(data)
 const [t,choose]=useState(()=>techniques.find(x=>!earned.some(r=>r.tech===x))||techniques[0])
 const [pressed,press]=useState(null)
 const record=earned.find(r=>r.tech===t)
 useEffect(()=>{
  const el=dialog.current
  el.showModal()
  return ()=>el.close()
 },[])
 // The passport lands on the mat, its first leaf swings open, and it tilts a little toward the pointer.
 useLayoutEffect(()=>{
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
  const el=book.current,ctx=gsap.context(()=>{
   gsap.set(el,{rotationX:7,transformOrigin:'50% 60%'})
   gsap.timeline()
    .from(el,{y:90,rotationX:32,scale:.93,autoAlpha:0,duration:.85,ease:'power3.out'})
    .from(study.current,{rotationY:-112,transformOrigin:'right center',duration:1.05,ease:'power2.inOut'},'-=.45')
   const rx=gsap.quickTo(el,'rotationX',{duration:.9,ease:'power3'}),ry=gsap.quickTo(el,'rotationY',{duration:.9,ease:'power3'}),sx=gsap.quickTo(el,'--sx',{duration:.9,ease:'power3'})
   const move=e=>{if(e.pointerType!=='mouse')return;const x=e.clientX/innerWidth-.5,y=e.clientY/innerHeight-.5;rx(7-y*5);ry(x*6);sx(-x*28)}
   dialog.current.addEventListener('pointermove',move)
   return ()=>dialog.current?.removeEventListener('pointermove',move)
  })
  return ()=>ctx.revert()
 },[])
 function pressStamp(){
  change(stamp(data,t,spread));press(t)
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)gsap.fromTo(right.current,{y:0},{y:4,duration:.09,delay:.12,yoyo:true,repeat:1,ease:'power2.out'})
 }
 return <dialog className="ts-pass" ref={dialog} aria-label="Lettering passport" onCancel={close}
  onKeyDown={e=>e.stopPropagation()}>
  <div className="ts-strip"><span>Tina Singh &nbsp; / &nbsp; Lettering passport</span><button onClick={close}>Back to book ×</button></div>
  <div className="ts-leaves" aria-hidden="true"/>
  <div className="ts-spread" ref={book}>
   <div className="ts-left" ref={study}>
    <div className="ts-meta">Study {t.number} &nbsp; / &nbsp; {t.lesson}</div>
    <h2>{t.name}</h2>
    <Tracing key={t.id} tech={t}/>
    <p>{t.prompt}</p>
   </div>
   <div className="ts-right" ref={right}>
    <div className="ts-tabs" aria-hidden="true">{techniques.map(x=><span key={x.id} onClick={()=>choose(x)} className={(earned.some(r=>r.tech===x)?'ts-tab-on ':'')+(t===x?'ts-tab-here':'')} style={{'--ink':x.ink}}>{x.number}</span>)}</div>
    <div className="ts-meta">Stamp register &nbsp; · &nbsp; {earned.length} of 7</div>
    <div className="ts-grid">
     {techniques.map((x,i)=>{
      const collected=earned.some(r=>r.tech===x)
      return <button key={x.id} title={x.name} aria-label={x.name+(collected?', stamped':'')} aria-pressed={t===x}
       className={(collected?'ts-earned ':'')+(pressed===x?'ts-fresh':'')}
       style={{'--tilt':[-8,5,-3,8,-6,5,-7][i]+'deg','--ink':x.ink}}
       onClick={()=>{choose(x);press(null);if(study.current.getBoundingClientRect().top<0)dialog.current.scrollTop=0}}><Seal tech={x}/></button>
     })}
    </div>
    <div className="ts-bottom">
     <div className="ts-meta" role="status">{record?'Stamped '+record.date+' · pp. '+(record.spread*2+1)+'–'+(record.spread*2+2):'When your study is complete'}</div>
     {record?<button className="ts-press" onClick={()=>visit(record.spread)}>View stamped spread ↗</button>:
      <button className="ts-press" style={{background:t.ink}} onClick={pressStamp}>Stamp pages {spread*2+1}–{spread*2+2}</button>}
    </div>
   </div>
  </div>
 </dialog>
}
