// Shelf, art book storage and the scan pipeline, end to end in a real browser.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs')
const home='file://'+__dirname+'/index.html'
;(async()=>{const b=await chromium.launch(),errors=[]
for(const [w,h] of [[1300,850],[833,585],[390,844]]){
 const ctx=await b.newContext({viewport:{width:w,height:h},acceptDownloads:true}),p=await ctx.newPage();p.setDefaultTimeout(4000)
 p.on('pageerror',e=>errors.push(w+': '+e.message))
 // An existing journal save, as it would be before the shelf existed.
 await p.goto(home+'#journal');await p.click('.board');await p.click('text="stick"');await p.click('.rail button');await p.waitForTimeout(300)
 const journalSave=await p.evaluate(()=>new Promise(ok=>{const q=indexedDB.open('tina-book',1);q.onsuccess=()=>{const g=q.result.transaction('data').objectStore('data').get('collage3');g.onsuccess=()=>ok(JSON.stringify(g.result))}}))
 assert.ok(journalSave.length>1000,'journal saved')

 await p.goto(home);await p.waitForSelector('.sh-book')
 assert.deepEqual(await p.locator('.sh-book').evaluateAll(a=>a.map(x=>x.getAttribute('href'))),['#journal','#lettering','#watercolour','#sketching'])
 await p.click('[href="#lettering"]');await p.click('.ab-cover');await p.waitForSelector('.ab-cover',{state:'detached'})
 assert.equal(await p.textContent('.ab-head h1'),'Lettering')
 await p.click('text="Decorate"')
 const cover=await p.locator('.ab-book').boundingBox(),tray=await p.locator('.ab-tray').boundingBox()
 assert.ok(cover.x+cover.width<=tray.x||cover.y+cover.height<=tray.y,'tray clear of book')
 for(const el of await p.locator('.ab-page').all()){
  const r=await el.boundingBox()
  assert.ok(r.x>=cover.x&&r.y>=cover.y&&r.x+r.width<=cover.x+cover.width&&r.y+r.height<=cover.y+cover.height,'page inside binding')
 }
 const chooser=p.waitForEvent('filechooser')
 await p.click('.ab-add');await p.click('.scan-dialog input')
 await (await chooser).setFiles('mockups/bike.webp')
 await p.waitForSelector('.ab-l .ab-mat')
 const second=p.waitForEvent('filechooser')
 await p.click('.ab-r .ab-empty');await p.click('.scan-dialog input')
 await (await second).setFiles(['mockups/marigold.webp','mockups/script.webp'])
 await p.waitForSelector('[aria-label="Place script.webp"]')
 const url=await p.locator('[aria-label="Place bike.webp"] img').getAttribute('src')
 assert.match(url,/^data:image\/webp;base64,/,'scan is stored as WebP')
 assert.equal(await p.locator('.ab-r .ab-mat').count(),1)
 await p.click('text="Layout"');await p.click('[aria-label="Layout for page 2"] >> text=Two scans')
 await p.click('[aria-label="Add scan to spot 2 on page 2"]')
 await p.click('[aria-label="Cancel import"]')
 await p.click('text="My scans"');await p.click('[aria-label="Place marigold.webp"]')
 await p.fill('[aria-label="Caption"]','Marigold, first proof')
 await p.click('text="Book"');await p.fill('#ab-section','Alphabets');await p.click('text=Add ribbon')
 await p.click('text="Layout"');await p.click('text=+ Add a spread')
 assert.equal(await p.textContent('.ab-count'),'3–4 of 4')
 await p.click('.ab-prev');await p.click('text="Read"')
 await p.screenshot({path:'/tmp/book-'+w+'.png'})
 const download=p.waitForEvent('download');await p.click('text="Decorate"');await p.click('text="Book"');await p.click('text=Download backup')
 const saved=JSON.parse(fs.readFileSync(await (await download).path(),'utf8'))
 assert.equal(Object.keys(saved.scans).length,3);assert.equal(saved.pages[1].slots[1].caption,'Marigold, first proof')

 // Everything is still there after a reload.
 await p.reload();await p.click('.ab-cover');await p.waitForSelector('.ab-mat')
 assert.equal(await p.locator('.ab-mat').count(),3)
 assert.equal(await p.textContent('.ab-ribbon'),'Alphabets')
 assert.equal(await p.locator('figcaption').nth(2).textContent(),'Marigold, first proof')
 assert.equal(await p.textContent('.ab-count'),'1–2 of 4')
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),w,'no sideways scroll')

 // Books stay separate: Watercolour is empty and the journal is unchanged.
 await p.click('text=‹ Shelf');await p.waitForSelector('.sh-lift',{state:'detached'})  // Lettering slides back into its slot
 await p.click('[href="#watercolour"]');await p.waitForSelector('.ab-book')
 assert.equal(await p.locator('.ab-mat').count(),0)
 assert.equal(await p.evaluate(()=>new Promise(ok=>{const q=indexedDB.open('tina-book',1);q.onsuccess=()=>{const g=q.result.transaction('data').objectStore('data').get('collage3');g.onsuccess=()=>ok(JSON.stringify(g.result))}})),journalSave,'journal save untouched')
 await p.goto(home+'#journal');await p.click('.board');await p.waitForTimeout(1000)
 assert.ok(await p.locator('.piece').count()>0,'journal opens with its pieces')
 assert.ok(await p.isVisible('.toShelf'))
 await ctx.close()
}
assert.deepEqual(errors,[]);console.log('Passed: shelf lists four books, scans import as WebP, layouts, captions, ribbons, spreads, backup, reload, books kept apart, journal unchanged, at 1300 and 390 px')
await b.close()})().catch(e=>{console.error(e);process.exit(1)})
