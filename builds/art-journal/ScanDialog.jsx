import React,{useRef,useEffect,useState} from 'react'
import {ScanImg} from './Scan.jsx'

// accept(files, progress) resolves to {failed:[...]}; the dialog stays open to say what went wrong.
export function ScanDialog({accept,close,scans={},library=[],place,reuse}){
 const panel=useRef(null)
 const [message,notify]=useState(''),[failed,setFailed]=useState([]),[working,setWorking]=useState(false)
 useEffect(()=>{
  const node=panel.current
  node.showModal()
  return ()=>node.close()
 },[])
 async function receive(list){
  const files=Array.from(list||[])
  if(!files.length)return
  setWorking(true);setFailed([]);notify('Adding scans…')
  try{
   const {failed=[]}=await accept(files,(n,total)=>notify(typeof n==='string'?n:'Adding '+n+' of '+total+'…'))||{}
   if(!failed.length)return close()
   setFailed(failed);notify(failed.length===files.length?'Nothing was added.':'Added the others.')
  }catch(e){notify('Could not add these files. '+(e.message||''))}
  setWorking(false)
 }
 const inBook=new Set(Object.values(scans).map(s=>s.ref)),others=library.filter(it=>!inBook.has(it.hash))
 return <dialog className="scan-dialog" aria-label="Add scans" ref={panel}
  onCancel={close} onKeyDown={e=>e.stopPropagation()}
  onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();if(!working)receive(e.dataTransfer.files)}}
  onPaste={e=>{e.stopPropagation();if(!working)receive(e.clipboardData.files)}}>
  <div><strong>Add scans</strong><button aria-label="Cancel import" onClick={close}>×</button></div>
  <section>Drop scans here or paste with ⌘V. JPEG, PNG, HEIC, WebP or PDF.
   <div><input aria-label="Choose images" type="file" multiple accept="image/*,.heic,.heif,.pdf,application/pdf" disabled={working} onChange={e=>{receive(e.target.files);e.target.value=''}}/></div>
   <span role="status">{message}</span>
   {failed.length>0&&<ul className="scan-failed">{failed.map(f=><li key={f}>{f}</li>)}</ul>}
  </section>
  {place&&Object.keys(scans).length>0&&<><p>In this book</p><div className="scan-existing">{Object.entries(scans).map(([key,item])=><button key={key} disabled={working} onClick={()=>{place(key);close()}}><ScanImg scan={item} kind="thumbs" alt={item.name}/></button>)}</div></>}
  {reuse&&others.length>0&&<><p>From my other books</p><div className="scan-existing">{others.map(it=><button key={it.hash} disabled={working} onClick={()=>{reuse(it);close()}}><ScanImg scan={{ref:it.hash}} kind="thumbs" alt={it.name}/></button>)}</div></>}
 </dialog>
}
