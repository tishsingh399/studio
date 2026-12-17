// Backups to the private GitHub library, through the local server (npm start). No token reaches the browser.
import {original,item,ingest} from './library.js'
async function call(path,body,raw){
 const res=await fetch(path,{method:'POST',headers:{'Content-Type':raw?'application/octet-stream':'application/json',...raw?.headers},body:raw?raw.body:JSON.stringify(body)})
 if(!res.headers.get('content-type')?.includes('json')&&!raw?.binary)throw Error('Open the journal with npm start to back up.')
 if(!res.ok)throw Error((await res.json().catch(()=>({}))).error||'The library did not answer.')
 return raw?.binary?res.blob():res.json()
}
// true when backups can run; otherwise a sentence explaining why not.
export async function available(){
 try{return (await call('/library/ping',{})).configured}catch(e){return navigator.onLine?'Backups need the journal opened with npm start.':'Offline. Saved on this Mac.'}
}
export async function backup(id,book,progress=()=>{}){
 const refs=[...new Set(Object.values(book.scans).map(s=>s.ref).filter(Boolean))]
 const {missing}=await call('/scans/have',{hashes:refs})
 for(const [i,hash] of missing.entries()){
  progress('Uploading original '+(i+1)+' of '+missing.length+'…')
  const blob=await original(hash)
  if(!blob)throw Error('An original is missing from this browser.')
  await call('/scans/put/'+hash,null,{body:blob,headers:{'X-Scan-Type':blob.type||(await item(hash))?.type}})
 }
 progress('Saving layout…')
 return call('/library/'+id,{action:'save',book})
}
export const versions=id=>call('/library/'+id,{action:'versions'}).then(r=>r.versions)
// Brings back a saved copy, fetching any original this browser does not have yet.
export async function restore(id,version,progress=()=>{}){
 const book=await call('/library/'+id,{action:'load',version})
 const need=[];for(const s of Object.values(book.scans||{}))if(s.ref&&!await item(s.ref))need.push(s)
 for(const [i,s] of need.entries()){
  progress('Downloading original '+(i+1)+' of '+need.length+'…')
  await ingest(await call('/scans/get',{hash:s.ref},{body:JSON.stringify({hash:s.ref}),headers:{'Content-Type':'application/json'},binary:true}),s.name)
 }
 return book
}
