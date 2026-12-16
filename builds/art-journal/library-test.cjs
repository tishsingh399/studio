// Scan library and backups, end to end: import every format, place, edit, reload, wipe the browser,
// restore from the private library and from an earlier version. Runs against a throwaway git repository.
// node library-test.cjs        (add --load 300 to time a library of 300 large scans)
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs'),os=require('os'),path=require('path')
const {execFileSync:sh,spawn}=require('child_process')
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'journal-lib-')),port=5199,home='http://127.0.0.1:'+port+'/?samples=0'
const load=Number(process.argv[process.argv.indexOf('--load')+1])||0
sh('git',['init','-q','--bare','-b','main',tmp+'/remote.git'])
sh('git',['clone','-q',tmp+'/remote.git',tmp+'/clone'],{stdio:'ignore'})
for(const [k,v] of [['user.email','test@example.com'],['user.name','test']])sh('git',['-C',tmp+'/clone','config',k,v])
fs.writeFileSync(tmp+'/clone/README.md','test\n');sh('git',['-C',tmp+'/clone','checkout','-q','-b','main'])
sh('git',['-C',tmp+'/clone','add','.']);sh('git',['-C',tmp+'/clone','commit','-qm','init']);sh('git',['-C',tmp+'/clone','push','-q','origin','main'])
const server=spawn('node',['server.cjs'],{cwd:__dirname,env:{...process.env,PORT:port,ART_REPO:tmp+'/clone',ART_TEST_REMOTE:tmp+'/remote.git'}})

;(async()=>{
 const b=await chromium.launch(),errors=[]
 try{
 await new Promise(r=>setTimeout(r,600))
 // Sample scans: drawn in the browser, then HEIC by macOS sips and a two-page PDF.
 const maker=await b.newPage()
 const draw=async(type,w,h,hue)=>Buffer.from(await maker.evaluate(async([type,w,h,hue])=>{
  const c=new OffscreenCanvas(w,h),g=c.getContext('2d');g.fillStyle='hsl('+hue+' 60% 55%)';g.fillRect(0,0,w,h)
  g.fillStyle='#fff';g.font=(h/5)+'px serif';g.fillText(type,w/10,h/2)
  return [...new Uint8Array(await (await c.convertToBlob({type,quality:.92})).arrayBuffer())]},[type,w,h,hue]))
 const jpg=await draw('image/jpeg',4200,3000,20),png=await draw('image/png',3000,2200,120),webp=await draw('image/webp',2600,2600,220)
 fs.writeFileSync(tmp+'/a.png',png);sh('sips',['-s','format','heic',tmp+'/a.png','--out',tmp+'/phone.heic'],{stdio:'ignore'})
 await maker.setContent('<div style="height:95vh;background:#c0392b">one</div><div style="break-before:page;height:95vh;background:#2d5a8a">two</div>')
 const pdf=await maker.pdf({format:'A4',printBackground:true})
 const files=[{name:'linocut.jpg',mimeType:'image/jpeg',buffer:jpg},{name:'study.png',mimeType:'image/png',buffer:png},
  {name:'wash.webp',mimeType:'image/webp',buffer:webp},{name:'phone.heic',mimeType:'',buffer:fs.readFileSync(tmp+'/phone.heic')},
  {name:'sheets.pdf',mimeType:'application/pdf',buffer:pdf}]

 async function open(ctx,book='watercolour'){
  const p=await ctx.newPage();p.setDefaultTimeout(20000)
  p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept())
  await p.goto(home+'#'+book);await p.click('.ab-cover');await p.waitForSelector('.ab-cover',{state:'detached'})
  return p
 }
 const shown=p=>p.$$eval('.ab-page img',a=>a.filter(i=>i.complete&&i.naturalWidth>0).length)
 const ctx=await b.newContext({viewport:{width:1300,height:850}})
 let p=await open(ctx)
 await p.click('text="Decorate"');await p.click('.ab-add')
 await p.setInputFiles('.scan-dialog input[type=file]',files)
 await p.waitForSelector('.scan-dialog',{state:'detached',timeout:60000})
 assert.equal(await p.locator('.ab-grid .ab-swatch:not(.ab-add)').count(),6,'five files, the PDF as two pages')
 const lib=await p.evaluate(()=>new Promise(ok=>{const q=indexedDB.open('tina-library');q.onsuccess=()=>{const g=q.result.transaction('items').objectStore('items').getAll();g.onsuccess=()=>ok(g.result)}}))
 for(const f of files.slice(0,4))assert.equal(lib.find(i=>i.name===f.name).size,f.buffer.length,f.name+' original kept byte for byte')
 assert.equal(lib.find(i=>i.name==='linocut.jpg').width,4200,'full resolution kept')
 assert.ok(lib.find(i=>i.name==='sheets p1.png').width>=2400,'PDF pages rendered at print resolution')
 await p.waitForFunction(()=>document.querySelectorAll('.ab-page img').length===2&&[...document.querySelectorAll('.ab-page img')].every(i=>i.naturalWidth))
 assert.equal(await p.$eval('.ab-page img',i=>i.naturalWidth<=1800),true,'pages show light previews')

 // Edit, then reload.
 await p.click('.ab-page .ab-mat');await p.fill('.ab-tools input','Edited caption')
 await p.waitForSelector('.ab-saved:text("Saved")')
 await p.reload();await p.click('.ab-cover');await p.waitForSelector('.ab-cover',{state:'detached'})
 assert.equal(await p.textContent('.ab-page figcaption'),'Edited caption','caption survives a reload')
 await p.waitForFunction(()=>[...document.querySelectorAll('.ab-page img')].every(i=>i.naturalWidth))

 // Back up twice, with a change between.
 await p.click('text="Decorate"');await p.click('[role=tab]:text("Book")')
 await p.click('text="Back up now"');await p.waitForSelector('.ab-saved:text("Backed up")',{timeout:60000})
 await p.click('[role=tab]:text("Layout")');await p.click('text="+ Add a spread"')
 await p.click('[role=tab]:text("Book")');await p.click('text="Back up now"');await p.waitForSelector('.ab-saved:text("Backed up")')
 const tree=sh('git',['-C',tmp+'/remote.git','ls-tree','-r','--name-only','main']).toString()
 assert.equal(tree.split('\n').filter(l=>l.startsWith('scans/')).length,6,'six originals in the private library')
 assert.ok(/scans\/[a-f0-9]{64}\.heic/.test(tree),'HEIC kept as HEIC')
 await ctx.close()

 // A browser with nothing saved: restore everything from the library.
 const fresh=await b.newContext({viewport:{width:1300,height:850}})
 p=await open(fresh)
 await p.click('text="Decorate"');await p.click('[role=tab]:text("Book")');await p.click('text="Earlier versions"')
 await p.waitForSelector('.ab-versions');assert.equal(await p.locator('.ab-versions button').count(),2,'two versions listed')
 await p.click('text="Restore latest"');await p.waitForSelector('.ab-msg:text("Restored")',{timeout:60000})
 await p.waitForFunction(()=>document.querySelector('.ab-page :is(figcaption,.ab-cap)')?.textContent==='Edited caption')
 await p.waitForFunction(()=>[...document.querySelectorAll('.ab-page img')].every(i=>i.naturalWidth))
 assert.equal(await p.textContent('.ab-count'),'1–2 of 6','latest version has the extra spread')
 await p.click('.ab-versions button >> nth=1');await p.waitForFunction(()=>document.querySelector('.ab-count').textContent==='1–2 of 4')
 assert.equal(await shown(p),2,'earlier version restored with its images')
 await p.reload();await p.click('.ab-cover');await p.waitForSelector('.ab-cover',{state:'detached'})
 assert.equal(await shown(p),2,'restored book reopens from this browser alone')

 // The same scan is offered to another book without importing it again.
 await p.goto(home+'#sketching');await p.click('.ab-cover');await p.waitForSelector('.ab-cover',{state:'detached'})
 await p.click('text="Decorate"');await p.click('.ab-add');await p.click('.scan-dialog p:text("From my other books") + div button')
 await p.waitForFunction(()=>document.querySelector('.ab-page img')?.naturalWidth>0)
 await fresh.close()

 if(load){
  const big=await b.newContext({viewport:{width:1300,height:850}});p=await open(big,'lettering')
  const t=Date.now()
  await p.click('text="Decorate"');await p.click('.ab-add')
  const batch=[];for(let i=0;i<load;i++)batch.push({name:'scan'+i+'.jpg',mimeType:'image/jpeg',buffer:await draw('image/jpeg',3600,2400,i*37%360)})
  await p.setInputFiles('.scan-dialog input[type=file]',batch);await p.waitForSelector('.scan-dialog',{state:'detached',timeout:load*4000})
  const imported=Date.now()-t
  await p.reload();const t2=Date.now();await p.click('.ab-cover');await p.waitForSelector('.ab-cover',{state:'detached'})
  await p.click('text="Decorate"');const opened=Date.now()-t2
  const loaded=await p.$$eval('.ab-grid img',a=>a.filter(i=>i.src).length)
  const heap=await p.evaluate(()=>performance.memory?Math.round(performance.memory.usedJSHeapSize/1e6):null)
  const saved=await p.evaluate(()=>new Promise(ok=>{const q=indexedDB.open('tina-book');q.onsuccess=()=>{const g=q.result.transaction('data').objectStore('data').get('book:lettering');g.onsuccess=()=>ok(JSON.stringify(g.result).length)}}))
  console.log(JSON.stringify({scans:load,importSeconds:imported/1000,perScan:Math.round(imported/load)+'ms',reopenMs:opened,thumbsLoadedOfTotal:loaded+'/'+load,jsHeapMB:heap,bookRecordKB:Math.round(saved/1024)}))
  await big.close()
 }
 assert.deepEqual(errors,[])
 console.log('library-test passed')
 }finally{await b.close();server.kill();fs.rmSync(tmp,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1})
