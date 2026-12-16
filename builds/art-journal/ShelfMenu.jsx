import {Weave} from './Weave.jsx'
import React,{useEffect,useRef} from 'react'
const key='tina.shelf.v1'
export function readPrefs(){
 try{return JSON.parse(localStorage.getItem(key))||{}}catch{return {}}
}
export function ShelfMenu({anchor,books,prefs,update,close}){
 const el=useRef()
 useEffect(()=>{
  const panel=el.current,prior=document.activeElement
  panel.showModal()
  const rect={height:panel.offsetHeight,width:panel.offsetWidth}
  panel.style.left=Math.max(10,Math.min(innerWidth-rect.width-12,anchor.x))+'px'
  panel.style.top=Math.max(10,Math.min(innerHeight-rect.height-12,anchor.y))+'px'
  return ()=>{panel.close();prior?.focus()}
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
  <Weave/><div className="woven-body"><div className="sm-title">Customise shelf<button aria-label="Done" onClick={close}>×</button></div>
   <fieldset><legend>Wood finish</legend>
    {['Oak','Walnut','Ash'].map(f=><button key={f} aria-pressed={(prefs.wood||'Oak')===f} onClick={()=>save({...prefs,wood:f})}>{f}</button>)}
   </fieldset>
   <fieldset><legend>On display</legend>
    {['Vase','Print','Stack','Cat','Ribbons','Bookends'].map(k=><label key={k} className={['Print','Stack','Bookends'].includes(k)?'sm-wide':''}><input type="checkbox" checked={prefs[k]!==false} onChange={e=>save({...prefs,[k]:e.target.checked})}/>{k==='Bookends'?'Extra books':k}</label>)}
   </fieldset>
   <fieldset><legend>Book order</legend>
    {books.map((b,i)=><div className="sm-row" key={b.id}><span>{b.title}</span>
     <button aria-label={'Move '+b.title+' left'} disabled={!i} onClick={()=>move(i,-1)}>←</button>
     <button aria-label={'Move '+b.title+' right'} disabled={i===books.length-1} onClick={()=>move(i,1)}>→</button>
    </div>)}
   </fieldset>
   <button className="sm-reset" onClick={()=>save({})}>Reset shelf</button>
   <output role="status"/>
  </div><Weave fringe/>
 </dialog>
}
