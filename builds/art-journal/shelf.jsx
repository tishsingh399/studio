import React,{useState,useEffect} from 'react'
import {shelf,defaults} from './books.js'

// Books that are not yours, so the shelf looks lived in. They do nothing when tapped.
const extras=[['#c9a227',30,70],['#8f4e5c',24,62],['#d8cbb7',36,74],['#556b5d',22,58]]

export function Shelf(){
 const [books,setBooks]=useState(null),[failed,setFailed]=useState(false)
 useEffect(()=>{shelf().then(setBooks).catch(()=>{setBooks(defaults);setFailed(true)})},[])
 return <main className="sh-app">
  <header className="sh-head"><h1>my books</h1><p>Your books have a ribbon. Tap one to open it.</p></header>
  <div className="sh-wall"><div className="sh-shelf">
   <div className="sh-row">
    <span className="sh-bookend" aria-hidden="true"/>
    {extras.slice(0,2).map(([c,w,h],i)=><span key={i} className="sh-extra" aria-hidden="true" style={{background:c,width:w,height:h+'%'}}/>)}
    {books?.map(b=><a key={b.id} href={'#'+b.id} className={'sh-book sh-'+b.type} aria-label={b.title+', '+(b.type==='journal'?'journal':'art book')}
      style={b.type==='journal'?{backgroundImage:'linear-gradient(90deg,#ffffff38,#0000 30%,#0000 70%,#00000033),url('+art.cover+')'}:{background:b.color}}>
     <i>{b.type==='journal'?'journal':b.title}</i><span className="sh-ribbon" aria-hidden="true"/></a>)}
    {extras.slice(2).map(([c,w,h],i)=><span key={i} className="sh-extra" aria-hidden="true" style={{background:c,width:w,height:h+'%'}}/>)}
    <span className="sh-bookend" aria-hidden="true"/>
   </div>
   <div className="sh-board"/>
  </div></div>
  <p className="sh-note">{failed?'This browser is not saving right now, so changes will be lost when you leave.':'Scans live only in this browser. Back up each book from its Book tab.'}</p>
 </main>
}
