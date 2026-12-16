import React,{useState,useEffect,useRef,useLayoutEffect} from 'react'
import {shelf,defaults} from './books.js'

// Books that are not yours, so the shelf looks lived in. They do nothing when tapped.
// [colour, width px, height %, lean in degrees]
const before=[['#d8cbb7',30,74,0],['#c9a227',26,82,0],['#8f4e5c',24,66,0]]
const after=[['#556b5d',22,60,0],['#cdbfa6',28,70,-9]]

const still=()=>matchMedia('(prefers-reduced-motion: reduce)').matches
// The book you took down, so it can slide back into its slot when you return.
let away=null

function Cover({b}){
 return b.type==='journal'
  ?<span className="sh-face" style={{backgroundImage:'url('+art.cover+')'}}/>
  :<span className="sh-face sh-cloth" style={{backgroundColor:b.color}}><em>{b.title}</em></span>
}

// Where a book faces you when it is off the shelf: centred, about the size of the open journal's cover.
function centre(){const h=Math.min(innerHeight*.62,innerWidth*.8/.72);return {left:(innerWidth-h*.72)/2,top:(innerHeight-h)/2,width:h*.72,height:h}}
const frame=(r,turn)=>({left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px',transform:'perspective(900px) rotateY('+turn+'deg)'})

export function Shelf(){
 const [books,setBooks]=useState(null),[failed,setFailed]=useState(false),[moving,setMoving]=useState(away&&{...away,back:true})
 const lift=useRef(),slots=useRef({})
 useEffect(()=>{shelf().then(setBooks).catch(()=>{setBooks(defaults);setFailed(true)})},[])

 // Take down: the spine slides out, turns to face you and comes to the centre. Put back runs it in reverse.
 useLayoutEffect(()=>{
  const slot=moving&&slots.current[moving.b.id]
  if(!slot)return
  const r=slot.getBoundingClientRect(),out={...r.toJSON(),top:r.top-r.height*.12}
  const keys=[frame(r,78),frame(out,70),frame(centre(),0)]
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
 return <main className={'sh-app'+(moving?' sh-moving':'')}>
  <header className="sh-head"><h1>my books</h1><p>Your books have a ribbon. Tap one to take it off the shelf.</p></header>
  <div className="sh-wall"><div className="sh-shelf">
   <div className="sh-row">
    <img className="sh-thing sh-vase" src={art.vase} alt=""/>
    {before.map(extra)}
    {books?.map(b=><a key={b.id} ref={el=>slots.current[b.id]=el} href={'#'+b.id} onClick={e=>take(e,b)}
      className={'sh-book sh-'+b.type+(moving?.b.id===b.id?' sh-gone':'')} aria-label={b.title+', '+(b.type==='journal'?'journal':'art book')}
      style={b.type==='journal'?{backgroundImage:'linear-gradient(90deg,#ffffff38,#0000 30%,#0000 70%,#00000033),url('+art.cover+')'}:{backgroundColor:b.color}}>
     <i>{b.type==='journal'?'journal':b.title}</i><span className="sh-ribbon" aria-hidden="true"/></a>)}
    {after.map(extra)}
    <span className="sh-faceout" aria-hidden="true"><img src={art.bike} alt=""/><em>Prints 2026</em></span>
    <img className="sh-thing sh-stack" src={art['book-stack']} alt=""/>
    <img className="sh-thing sh-cat" src={art.cat} alt=""/>
   </div>
   <img className="sh-board" src={art['shelf-oak']} alt=""/>
  </div></div>
  <p className="sh-note">{failed?'This browser is not saving right now, so changes will be lost when you leave.':'Scans live only in this browser. Back up each book from its Book tab.'}</p>
  {moving&&<div className="sh-lift" ref={lift} aria-hidden="true"><Cover b={moving.b}/></div>}
 </main>
}
