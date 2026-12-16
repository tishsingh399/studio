import React,{useRef,useEffect,useState} from 'react'

export function ScanDialog({accept,close,scans={},place}){
 const panel=useRef(null)
 const [message,notify]=useState(''),[working,setWorking]=useState(false)
 useEffect(()=>{
  const node=panel.current
  node.showModal()
  return ()=>node.close()
 },[])
 async function receive(files){
  if(!files.length)return
  setWorking(true);notify('Adding scans…')
  try{await accept(Array.from(files));close()}
  catch{notify('Unable to open this image. Try a JPEG, PNG or WebP.');setWorking(false)}
 }
 async function choose(){
  setWorking(true);notify('Waiting for the Mac file chooser…')
  try{
   const res=await fetch('/choose-images',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'})
   if(!res.ok)throw Error()
   const images=await res.json()
   const files=images.map(({name,data})=>new File([Uint8Array.from(atob(data),c=>c.charCodeAt(0))],name,{type:'image/png'}))
   if(panel.current&&files.length)return receive(files)
   notify('')
  }catch{notify('Mac picker unavailable. Try Browse, paste an image or drop one here.')}
  finally{setWorking(false)}
 }
 return <dialog className="scan-dialog" aria-label="Add scans" ref={panel}
  onCancel={close} onKeyDown={e=>e.stopPropagation()}
  onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();if(!working)receive(e.dataTransfer.files)}}
  onPaste={e=>{e.stopPropagation();if(!working)receive(e.clipboardData.files)}}>
  <div><strong>Add scans</strong><button aria-label="Cancel import" onClick={close}>×</button></div>
  <section>Drop images here or paste with ⌘V
   <div>{location.hostname==='127.0.0.1'&&<button disabled={working} onClick={choose}>Choose on Mac</button>}
   <label>Browse files<input type="file" multiple accept="image/*" disabled={working} onChange={e=>receive(e.target.files)}/></label></div>
   <span role="status">{message}</span>
  </section>
  {place&&Object.keys(scans).length>0&&<><p>From my scans</p><div className="scan-existing">{Object.entries(scans).map(([key,item])=><button key={key} disabled={working} onClick={()=>{place(key);close()}}><img alt={item.name} src={item.url}/></button>)}</div></>}
 </dialog>
}
