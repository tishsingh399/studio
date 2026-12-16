const http=require('node:http'),fs=require('node:fs/promises'),path=require('node:path')
const exec=require('node:util').promisify(require('node:child_process').execFile)
const port=Number(process.env.PORT||5189), host='127.0.0.1:'+port
const dir=process.env.ART_REPO||path.resolve(__dirname,"../../../studio-art-private"),repo='tishsingh399/studio-art-private'
const remote='https://github.com/'+repo+'.git'
const run=async(cmd,...args)=>(await exec(cmd,args,{cwd:dir,timeout:60000,env:{...process.env,GIT_TERMINAL_PROMPT:'0'}})).stdout.trim()
const git=(...args)=>run('git',...args)
let busy=false,choosing=false
// Only the local user can select paths. Never accept a path from the browser.
async function chooseImages(){
 const script=`set chosen to choose file with prompt "Add scans to your journal" of type {"public.image"} with multiple selections allowed
 set output to ""
 repeat with f in chosen
  set output to output & POSIX path of f & (ASCII character 0)
 end repeat
 return output`
 const {stdout}=await exec('/usr/bin/osascript',['-e',script],{timeout:120000})
 const files=stdout.trimEnd().split('\0').filter(Boolean)
 const images=[]
 const tmp=await fs.mkdtemp(path.join(require('node:os').tmpdir(),'journal-'))
 try{
  for(const file of files.slice(0,12)){
   const image=path.join(tmp,'image.png')
   await exec('/usr/bin/sips',['-s','format','png','-Z','2400',file,'--out',image],{timeout:30000})
   images.push({name:path.basename(file),data:await fs.readFile(image,'base64')})
  }
  return images
 }finally{await fs.rm(tmp,{recursive:true,force:true})}
}
async function sync(id,book){
 await fs.access(path.join(dir,'.git')).catch(()=>{throw Error('Private library is not configured on this computer.')})
 const visibility=await run('gh','repo','view',repo,'--json','visibility','--jq','.visibility')
 if(visibility!=='PRIVATE'||await git('remote','get-url','origin')!==remote||await git('branch','--show-current')!=='main')throw Error('Private repository check failed.')
 if(await git('status','--porcelain'))throw Error('Resolve local changes in the private library before syncing.')
 await git('pull','--ff-only',remote,'main')
 const folder=path.join(dir,id),manifest=path.join(folder,'book.json')
 if(!book){
  const saved=JSON.parse(await fs.readFile(manifest,'utf8'))
  for(const scan of Object.values(saved.scans)){
   if(!/^[a-f0-9]{64}\.(webp|jpeg|png)$/.test(scan.file))throw Error('Invalid scan path.')
   scan.url='data:image/'+scan.file.split('.')[1]+';base64,'+await fs.readFile(path.join(folder,scan.file),'base64')
   delete scan.file
  }
  return saved
 }
 if(book.type!=='art'||!Array.isArray(book.pages)||!book.scans)throw Error('Invalid art book.')
 const images=[]
 for(const scan of Object.values(book.scans)){
  const match=/^data:image\/(webp|jpeg|png);base64,([a-zA-Z0-9+/]+=*)$/.exec(scan.url)
  if(!match)throw Error('Invalid scan.')
  const bytes=Buffer.from(match[2],'base64')
  scan.file=require('node:crypto').createHash('sha256').update(bytes).digest('hex')+'.'+match[1]
  images.push([scan.file,bytes]);delete scan.url
 }
 await fs.mkdir(folder,{recursive:true})
 for(const [name,bytes] of images)await fs.writeFile(path.join(folder,name),bytes)
 await fs.writeFile(manifest,JSON.stringify(book,null,2)+'\n')
 await git('add','--',id)
 if(await git('status','--porcelain','--',id))await git('commit','-m','Save '+id+' journal','--',id)
 await git('push',remote,'HEAD:main')
 return {saved:true}
}
http.createServer(async(req,res)=>{
 const send=(status,data)=>{res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(data))}
 res.setHeader('Cache-Control','no-store')
 res.setHeader('X-Frame-Options','DENY')
 if(req.headers.host!==host)return send(403,{})
 if(req.url==='/favicon.ico'){res.writeHead(204);return res.end()}
 if(req.url==='/'||req.url==='/index.html'){
  res.setHeader('Content-Type','text/html; charset=utf-8')
  return res.end(await fs.readFile(path.join(__dirname,'index.html')))
 }
 const match=/^\/library\/(sketching|watercolour|lettering)$/.exec(req.url)
 if(req.headers.origin!=='http://'+host||req.method!=='POST'||req.headers['content-type']!=='application/json')return send(403,{})
 if(req.url==='/choose-images'){
  if(choosing||process.platform!=='darwin')return send(409,{})
  choosing=true
  try{return send(200,await chooseImages())}
  catch(e){return e.stderr?.includes('(-128)')?send(200,[]):send(500,{})}
  finally{choosing=false}
 }
 if(!match)return send(404,{})
 if(busy)return send(409,{error:'Another book is syncing. Try again in a moment.'})
 busy=true
 try{
  let size=0;const chunks=[]
  for await(const chunk of req){size+=chunk.length;if(size>160000000)return send(413,{error:'Book is too large to save.'});chunks.push(chunk)}
  const body=JSON.parse(Buffer.concat(chunks))
  if(body.action!=='load'&&!(body.action==='save'&&body.book))return send(400,{error:'Invalid request.'})
  send(200,await sync(match[1],body.action==='save'?body.book:null))
 }catch(e){
  send(500,{error:e.code==='ENOENT'?'No saved book found. Check the library setup.':e.cmd?'GitHub sync failed. Check your connection and GitHub login, then retry.':e.message})
 }finally{busy=false}
}).listen(port,'127.0.0.1',()=>console.log('Journal at http://'+host))
