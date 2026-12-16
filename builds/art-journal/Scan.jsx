import React,{useState,useEffect,useRef} from 'react'
import {url} from './library.js'

// A scan on screen: older books carry the image inline (url), newer ones a library reference.
// Library images load only when they come near the viewport.
export function ScanImg({scan,kind='previews',...rest}){
 const [src,set]=useState(scan?.url||(scan?.mock&&art[scan.mock])||null),el=useRef(null)
 useEffect(()=>{
  if(scan?.url)return set(scan.url)
  if(scan?.mock)return set(art[scan.mock]||null)
  set(null);if(!scan?.ref)return
  let live=true
  const io=new IntersectionObserver(([e])=>{if(!e.isIntersecting)return;io.disconnect();url(scan.ref,kind).then(u=>live&&set(u))},{rootMargin:'600px'})
  io.observe(el.current)
  return ()=>{live=false;io.disconnect()}
 },[scan?.url,scan?.ref,scan?.mock,kind])
 return <img ref={el} src={src||undefined} decoding="async" data-missing={scan?.ref&&src===null?'':undefined} {...rest}/>
}
