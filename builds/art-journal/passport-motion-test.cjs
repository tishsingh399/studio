const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
async function run(browser){
return await Promise.all([[1280,820],[390,844]].map(async ([width,height])=>{
const ctx=await browser.newContext({viewport:{width,height}})
try{
const p=await ctx.newPage();p.setDefaultTimeout(3500);await p.goto(pathToFileURL('index.html').href+'#passport');const book=p.locator('.ps-book');const b=await book.boundingBox()
await p.mouse.move(b.x+b.width*.85,b.y+b.height/2);await p.mouse.down();await p.mouse.move(b.x+b.width*.77,b.y+b.height/2);await p.mouse.up();await p.waitForTimeout(470);if(await book.getAttribute('aria-label')!=='Passport, Identity')throw Error('cancel failed');await p.evaluate(()=>{window.angles=[];new MutationObserver(()=>{let h=document.querySelector('.ps-hinge');if(h)angles.push(parseFloat(h.style.transform.split('(')[1]))}).observe(document.body,{subtree:true,attributes:true})})
const labels=['Identity','The work','The wall','New skills','Your rhythm','In print','Summary','Back cover']
for(const i of [1,2,3,4,5,6,7,6,5,4,3,2,1,0]){
await p.keyboard.press(i>(await book.getAttribute('aria-label').then(x=>labels.indexOf(x.slice(10))))?'ArrowRight':'ArrowLeft')
await p.waitForFunction(label=>document.querySelector('.ps-book').ariaLabel==='Passport, '+label,labels[i])
if(Math.abs((await book.boundingBox()).x-b.x)>1)throw Error('jump')
if(i===1){const bounds=await p.locator('.ps-calendar').boundingBox();const last=await p.locator('.ps-calendar div').last().boundingBox();if(bounds.x+bounds.width>width||last.y+last.height>bounds.y+bounds.height+1)throw Error('overflow');if(!await p.evaluate(()=>angles.some(x=>x< -10&&x> -170)))throw Error('no swing')}
}
return [width,'ok']
}finally{await ctx.close()}}))
}
chromium.launch().then(async browser=>{try{console.log(await run(browser))}finally{await browser.close()}})
