import React,{useState,useEffect,useRef,useLayoutEffect} from 'react'
import {ShelfMenu,readPrefs} from './ShelfMenu.jsx'
import {ScrapCover} from './app.jsx'
import {Board,bindings} from './Binding.jsx'
import {shelf,defaults} from './books.js'

// Books that are not yours, so the shelf looks lived in. They do nothing when tapped.
// [colour, width px, height %, lean in degrees]
const before=[['#f6eee2',19,77,0],['#f8b3c8',31,80,0],['#e04820',12,79,0]]
const after=[['#d1d967',16,61,0],['#ebe4d7',24,71,-9]]

const still=()=>matchMedia('(prefers-reduced-motion: reduce)').matches
// The book you took down, so it can slide back into its slot when you return.
let away=null

function Cover({b}){
 return b.type==='journal'
  ?<ScrapCover/>
  :<Board book={b} cover={b.cover}/>
}

// Where a book faces you when it is off the shelf: centred, about the size of the open journal's cover.
function centre(){const w=innerWidth<=700?Math.min(innerWidth-32,Math.max(210,(innerHeight-225)*1.36))/2:Math.min(900,innerWidth-140,(innerHeight-180)*1.36)/2
 return {left:(innerWidth-w)/2,top:(innerHeight-w/.68)/2,width:w,height:w/.68}}
const frame=(r,turn)=>({left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px',transform:'perspective(900px) rotateY('+turn+'deg)'})

export function Shelf(){
 const [prefs,update]=useState(readPrefs),[anchor,menu]=useState(null)
 const [raw,setBooks]=useState(null),[failed,setFailed]=useState(false),[moving,setMoving]=useState(away&&{...away,back:true})
 const rank=b=>{const n=prefs.order?.indexOf(b.id)??-1;return n<0?99:n}
 const books=React.useMemo(()=>raw&&[...raw].sort((a,b)=>rank(a)-rank(b)),[raw,prefs])
 function customise(e){
  if(!books||moving)return
  e.preventDefault()
  const r=e.currentTarget.getBoundingClientRect()
  menu(e.type==='contextmenu'?{x:e.clientX,y:e.clientY}:{x:r.right-232,y:r.bottom+10})
 }
 const lift=useRef(),slots=useRef({})
 useEffect(()=>{shelf().then(setBooks).catch(()=>{setBooks(defaults);setFailed(true)})},[])

 // Take down: the spine slides out, turns to face you and comes to the centre. Put back runs it in reverse.
 useLayoutEffect(()=>{
  const slot=moving&&slots.current[moving.b.id]
  if(!slot)return
  const r=slot.getBoundingClientRect(),out={...r.toJSON(),top:r.top-r.height*.12}
  const front=q=>({...q,left:q.left+q.width/2-q.height*.34,width:q.height*.68})
  const keys=[frame(front(r),74),frame(front(out),68),frame(centre(),0)]
  const run=lift.current.animate(moving.back?keys.reverse():keys,{duration:moving.back?620:760,easing:'cubic-bezier(.4,.1,.2,1)',fill:'forwards'})
  run.onfinish=()=>{if(moving.back){away=null;setMoving(null)}else location.hash=moving.b.id}
  return()=>run.cancel()
 },[moving,books])

 function take(e,b){
  if(moving)return e.preventDefault()  // let the book in motion land first
  if(still()){away=null;return}
  e.preventDefault();away={b};setMoving({b})
 }
 const extra=([c,w,h,lean],i)=><span key={i} className={'sh-extra'+(lean?' sh-lean':'')} aria-hidden="true" style={{background:c,width:w,height:h+'%',rotate:lean+'deg'}}/>
 return <main onContextMenu={customise} data-wood={prefs.wood} className={'sh-app' +(moving?' sh-moving':'')}>
  <header className="sh-head"><h1>my books</h1><p>Choose a book to take it down.</p>
  <button className="sh-custom" disabled={!books||!!moving} onClick={customise} aria-haspopup="dialog">Customise shelf</button></header>
  {anchor&&<ShelfMenu anchor={anchor} books={books} prefs={prefs} update={update} close={()=>menu(null)}/>}
  <div className="sh-wall"><div className="sh-shelf">
   <div className="sh-row">
    {prefs.Vase!==false&&<img className="sh-thing sh-vase" src={art.vase} alt=""/>}
    {prefs.Bookends!==false&&before.map(extra)}
    {books?.map(b=><a key={b.id} ref={el=>slots.current[b.id]=el} href={'#'+b.id} onClick={e=>take(e,b)}
      data-book={b.id} className={'sh-book sh-'+b.type+(moving?.b.id===b.id?' sh-gone':'')} aria-label={b.title+', '+(b.type==='journal'?'journal':'art book')}
      data-cover={b.cover&&art[b.cover]?'':undefined}
      style={{backgroundColor:bindings[b.id]?.[0]||b.color,'--thread':bindings[b.id]?.[1],...b.cover&&art[b.cover]&&{'--spine-art':`url(${art[b.cover]})`}}}>
     <i>{b.type==='journal'?'journal':b.title}</i>
     <span className="sh-print" aria-hidden="true"/>
     {prefs.Ribbons!==false&&<span className="sh-ribbon" aria-hidden="true"/>}</a>)}
    <a href="#passport" className="sh-pass" aria-label="Open passport"><span>✳</span>Passport<small>STUDIO　26</small></a>
    {prefs.Bookends!==false&&after.map(extra)}
    {prefs.Print!==false&&<span className="sh-faceout" aria-hidden="true"><img src={art.bike} alt=""/><em>Prints 2026</em></span>}
    {prefs.Stack!==false&&<img className="sh-thing sh-stack" src={art['book-stack']} alt=""/>}
    {prefs.Cat!==false&&<img className="sh-thing sh-cat" src={art.cat} alt=""/>}
   </div>
   <img className="sh-board" src={art['shelf-oak']} alt=""/>
  </div></div>
  <p className="sh-note">{failed?'This browser is not saving right now, so changes will be lost when you leave.':'Art books save on this Mac and back up to your private library on their own.'}</p>
  {moving&&<div className="sh-lift" ref={lift} aria-hidden="true"><Cover b={moving.b}/></div>}
 </main>
}
