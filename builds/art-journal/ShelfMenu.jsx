import {Weave} from './Weave.jsx'
import React,{useEffect,useRef} from 'react'
const key='tina.shelf.v1'
export function readPrefs(){
 try{return JSON.parse(localStorage.getItem(key))||{}}catch{return {}}
}
export function ShelfMenu({anchor,books,prefs,update,close}){
 const el=useRef()
 const [section,show]=React.useState('')
 const wood=prefs.wood||'Oak'
 useEffect(()=>{
  const panel=el.current,prior=document.activeElement
  panel.showModal()
  const position=()=>{
   panel.style.left=Math.max(8,Math.min(innerWidth-panel.offsetWidth-10,anchor.x))+'px'
   panel.style.top=Math.max(8,Math.min(innerHeight-panel.offsetHeight-10,anchor.y))+'px'
  }
  position()
  const observer=new ResizeObserver(position)
  observer.observe(panel)
  window.addEventListener('resize',position)
  return ()=>{observer.disconnect();window.removeEventListener('resize',position);panel.close();prior?.focus()}
 },[anchor])
 function save(next){
  update(next)
  try{localStorage.setItem(key,JSON.stringify(next))}catch{el.current.querySelector('output').textContent='Changes will last until you reload.'}
 }
 function move(i,step){
  const order=books.map(b=>b.id)
  order.splice(i+step,0,order.splice(i,1)[0])
  save({...prefs,order})
 }
 return <dialog className="shelf-menu" ref={el} aria-label="Customise shelf" onCancel={close}
  onClick={e=>{if(e.target===el.current)close()}}>
  <Weave/><div className="woven-body"><div className="sm-title"><span>{section||'Customise shelf'}</span><button aria-label="Done"  onClick={close}>×</button></div>
   {!section&&<div className="sm-list">
    {['Wood finish','On display','Book order'].map(label=><button key={label} aria-label={label} onClick={()=>show(label)}>{label}<span>{label==='Wood finish'?wood:''}　›</span></button>)}
   </div>}
   {section==='Wood finish'&&<fieldset aria-label={section}>
    {['Oak','Walnut','Ash'].map(f=><button key={f} aria-pressed={(prefs.wood||'Oak')===f} onClick={()=>save({...prefs,wood:f})}>{f}</button>)}
   </fieldset>}
   {section==='On display'&&<fieldset aria-label={section}>
    {['Vase','Print','Stack','Cat','Ribbons','Bookends'].map(k=><label key={k} className={['Print','Stack','Bookends'].includes(k)?'sm-wide':''}><input type="checkbox" checked={prefs[k]!==false} onChange={e=>save({...prefs,[k]:e.target.checked})}/>{k==='Bookends'?'Extra books':k}</label>)}
   </fieldset>}
   {section==='Book order'&&<fieldset aria-label={section}>
    {books.map((b,i)=><div className="sm-row" key={b.id}><span>{b.title}</span>
     <button aria-label={'Move '+b.title+' left'} disabled={!i} onClick={()=>move(i,-1)}>←</button>
     <button aria-label={'Move '+b.title+' right'} disabled={i===books.length-1} onClick={()=>move(i,1)}>→</button>
    </div>)}
   </fieldset>}
    {section?<button className="sm-back" onClick={()=>show('')}>‹ Back</button>:<button className="sm-reset"  onClick={()=>save({})}>Reset shelf</button>}
   <output role="status"/>
  </div><Weave fringe/>
 </dialog>
}
