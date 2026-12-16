const http=require('node:http'),fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto')
const exec=require('node:util').promisify(require('node:child_process').execFile)
const port=Number(process.env.PORT||5189),hosts=['127.0.0.1:'+port,'localhost:'+port]
const dir=process.env.ART_REPO||path.resolve(__dirname,"../../../studio-art-private"),repo='tishsingh399/studio-art-private'
// ART_TEST_REMOTE points the tests at a throwaway local repository instead of GitHub.
const test=process.env.ART_TEST_REMOTE,remote=test||'https://github.com/'+repo+'.git'
const run=async(cmd,...args)=>(await exec(cmd,args,{cwd:dir,timeout:120000,maxBuffer:256e6,env:{...process.env,GIT_TERMINAL_PROMPT:'0'}})).stdout.trim()
const git=(...args)=>run('git',...args)
const HASH=/^[a-f0-9]{64}$/,BOOK=/^(sketching|watercolour|lettering)$/
const types={'image/jpeg':'jpeg','image/png':'png','image/webp':'webp','image/heic':'heic','image/heif':'heif','image/gif':'gif','image/avif':'avif'}
const vendor={'/vendor/pdf.mjs':'pdf.min.mjs','/vendor/pdf.worker.mjs':'pdf.worker.min.mjs'}
let busy=false

async function ready(){
 await fs.access(path.join(dir,'.git')).catch(()=>{throw Error('Private library is not set up on this Mac. See the README.')})
 if(!test&&await run('gh','repo','view',repo,'--json','visibility','--jq','.visibility')!=='PRIVATE')throw Error('Private repository check failed.')
 if(await git('remote','get-url','origin')!==remote||await git('branch','--show-current')!=='main')throw Error('Private repository check failed.')
}
// Originals live once in scans/, named by their SHA-256, and are shared by every book.
const scanFile=async hash=>(await fs.readdir(path.join(dir,'scans')).catch(()=>[])).find(f=>f.startsWith(hash+'.'))
async function body(req,limit){
 let size=0;const chunks=[]
 for await(const chunk of req){size+=chunk.length;if(size>limit)throw Object.assign(Error('File is too large.'),{status:413});chunks.push(chunk)}
 return Buffer.concat(chunks)
}
async function book(id,data,version){
 const folder=path.join(dir,id),manifest=path.join(folder,'book.json')
 if(data===undefined){
  const saved=JSON.parse(version?await git('show',version+':'+id+'/book.json'):await fs.readFile(manifest,'utf8'))
  for(const scan of Object.values(saved.scans)){
   if(scan.ref||!scan.file)continue
   if(!/^[a-f0-9]{64}\.(webp|jpeg|png)$/.test(scan.file))throw Error('Invalid scan path.')
   scan.url='data:image/'+scan.file.split('.')[1]+';base64,'+await fs.readFile(path.join(folder,scan.file),'base64')
   delete scan.file
  }
  return saved
 }
 if(data.type!=='art'||!Array.isArray(data.pages)||!data.scans)throw Error('Invalid art book.')
 const images=[]
 for(const scan of Object.values(data.scans)){
  if(scan.ref){if(!HASH.test(scan.ref)||!await scanFile(scan.ref))throw Error('A scan was not uploaded. Try again.');continue}
  // Sample art ships with the journal, so there is nothing to store.
  if(scan.mock){if(!/^mock-[a-z-]+$/.test(scan.mock))throw Error('Invalid scan.');continue}
  // Older books carry their images inline.
  const match=/^data:image\/(webp|jpeg|png);base64,([a-zA-Z0-9+/]+=*)$/.exec(scan.url)
  if(!match)throw Error('Invalid scan.')
  const bytes=Buffer.from(match[2],'base64')
  scan.file=crypto.createHash('sha256').update(bytes).digest('hex')+'.'+match[1]
  images.push([scan.file,bytes]);delete scan.url
 }
 await fs.mkdir(folder,{recursive:true})
 for(const [name,bytes] of images)await fs.writeFile(path.join(folder,name),bytes)
 await fs.writeFile(manifest,JSON.stringify(data,null,2)+'\n')
 await git('add','--',id,'scans')
 if(await git('status','--porcelain','--',id,'scans'))await git('commit','-q','-m','Save '+id+' journal','--',id,'scans')
 await git('push','-q',remote,'HEAD:main')
 return {saved:true,commit:await git('rev-parse','--short','HEAD'),at:Date.now()}
}
async function route(req,url){
 if(url==='/convert'){
  // Chrome cannot decode HEIC; macOS sips turns it into a JPEG. Nothing is kept.
  const tmp=await fs.mkdtemp(path.join(os.tmpdir(),'scan-'))
  try{
   await fs.writeFile(path.join(tmp,'in.heic'),await body(req,200e6))
   await exec('sips',['-s','format','jpeg','-s','formatOptions','95','in.heic','--out','out.jpg'],{cwd:tmp,timeout:60000})
   return {type:'image/jpeg',data:await fs.readFile(path.join(tmp,'out.jpg'))}
  }finally{fs.rm(tmp,{recursive:true,force:true})}
 }
 if(url==='/library/ping')return {ok:true,configured:await ready().then(()=>true,e=>e.message)}
 await ready()
 if(url==='/scans/have'){
  const {hashes}=JSON.parse(await body(req,1e6))
  if(!Array.isArray(hashes)||!hashes.every(h=>HASH.test(h)))throw Error('Invalid request.')
  const missing=[];for(const h of hashes)if(!await scanFile(h))missing.push(h)
  return {missing}
 }
 let m=/^\/scans\/put\/([a-f0-9]{64})$/.exec(url)
 if(m){
  const bytes=await body(req,300e6)
  if(crypto.createHash('sha256').update(bytes).digest('hex')!==m[1])throw Error('Upload was damaged. Try again.')
  await fs.mkdir(path.join(dir,'scans'),{recursive:true})
  await fs.writeFile(path.join(dir,'scans',m[1]+'.'+(types[req.headers['x-scan-type']]||'bin')),bytes)
  return {stored:true}
 }
 if(url==='/scans/get'){
  const {hash}=JSON.parse(await body(req,1e4)),file=HASH.test(hash)&&await scanFile(hash)
  if(!file)throw Object.assign(Error('Scan not found.'),{status:404})
  return {type:Object.keys(types).find(t=>types[t]===file.split('.')[1])||'application/octet-stream',data:await fs.readFile(path.join(dir,'scans',file))}
 }
 m=/^\/library\/([a-z]+)$/.exec(url)
 if(!m||!BOOK.test(m[1]))throw Object.assign(Error('Not found.'),{status:404})
 const {action,book:data,version}=JSON.parse(await body(req,200e6))
 if(action==='versions'){
  const log=await git('log','-n','30','--format=%h|%ct|%s','--',m[1]+'/book.json').catch(()=>'')
  return {versions:log?log.split('\n').map(l=>{const [commit,t,message]=l.split('|');return {commit,at:t*1000,message}}):[]}
 }
 if(version!==undefined&&!/^[a-f0-9]{7,40}$/.test(version))throw Error('Invalid version.')
 if(action==='load'){await git('pull','-q','--ff-only',remote,'main');return book(m[1],undefined,version)}
 if(action!=='save'||!data)throw Error('Invalid request.')
 if(busy)throw Object.assign(Error('Another book is backing up. Try again in a moment.'),{status:409})
 busy=true
 try{
  if(await git('status','--porcelain','--',':!scans'))throw Error('Resolve local changes in the private library before backing up.')
  await git('pull','-q','--ff-only',remote,'main')
  return await book(m[1],data)
 }finally{busy=false}
}
http.createServer(async(req,res)=>{
 const send=(status,data)=>{
  if(data?.data){res.writeHead(status,{'Content-Type':data.type});return res.end(data.data)}
  res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(data))
 }
 res.setHeader('Cache-Control','no-store')
 res.setHeader('X-Frame-Options','DENY')
 // Only this Mac, by its own name: blocks other sites and DNS rebinding.
 if(!hosts.includes(req.headers.host))return send(403,{})
 if(req.url==='/favicon.ico'){res.writeHead(204);return res.end()}
 if(req.method==='GET'&&/^\/(index\.html)?(\?[^/]*)?$/.test(req.url)){
  res.setHeader('Content-Type','text/html; charset=utf-8')
  return res.end(await fs.readFile(path.join(__dirname,'index.html')))
 }
 if(req.method==='GET'&&vendor[req.url]){
  res.setHeader('Content-Type','text/javascript')
  return res.end(await fs.readFile(path.join(__dirname,'node_modules/pdfjs-dist/build',vendor[req.url])))
 }
 if(req.headers.origin!=='http://'+req.headers.host||req.method!=='POST'||!/^application\/(json|octet-stream)$/.test(req.headers['content-type']))return send(403,{})
 try{send(200,await route(req,req.url))}
 catch(e){send(e.status||500,{error:e.code==='ENOENT'?'No saved copy found yet.':e.cmd?.startsWith('sips')?'Could not convert this HEIC.':e.cmd?'GitHub backup failed. Check your connection and GitHub login, then retry.':e.message})}
}).listen(port,'127.0.0.1',()=>console.log('Journal at http://127.0.0.1:'+port))
