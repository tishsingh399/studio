const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1300,height:850},reducedMotion:'reduce'});p.on('pageerror',console.error)
await p.goto('file://'+__dirname+'/index.html#journal');p.setDefaultTimeout(3000)
const click=s=>p.locator(s).first().click(), snap=async name=>{await p.waitForTimeout(220);await p.screenshot({path:'/tmp/'+name+'.png'})}
await snap('closed');await click('.board');await snap('open')
await click('text="stick"');await click('.rail button');await click('[aria-label="Increase Size"]');await click('text=Next →');await click('text=← Previous')
await click('text="gallery ↗"');await click('text="+ import scans"');await p.setInputFiles('.scan-dialog input[type=file]','mockups/bike.webp');await p.waitForSelector('.scan-dialog',{state:'detached'})
await click('text="back to book"');await click('text="stick"');await click('[aria-label="Place bike.webp"]')
await p.reload();await click('.board');console.log(await p.locator('.piece').count())
await p.setViewportSize({width:390,height:844});await snap('mobile');await b.close()})().catch(e=>{console.error(e);process.exit(1)})
