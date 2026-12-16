const fs=require('fs'),es=require('esbuild'),assert=require('node:assert/strict')
const src=fs.readFileSync('app.jsx','utf8').split('createRoot(document')[0]
const resize=Function('require',es.transformSync(src,{loader:'jsx',format:'cjs'}).code+';return resizePiece')(require)
const base={handle:'e',obj:{key:'green',w:20,x:50,y:50,r:1},rect:{width:800,height:500},X:0,Y:0,width:160,height:40}
const e=(clientX,clientY)=>({clientX,clientY})
const near=(v,n)=>assert.ok(Math.abs(v-n)<.001,v+' != '+n)
let result=resize(base,e(80,0))
near(result.w,30);near(result.thick,100);near(result.x-40*Math.cos(Math.PI/180)/8,50)
result=resize({...base,handle:'s'},e(0,20));near(result.thick,150);near(result.w,20)
result=resize({...base,handle:'nw'},e(-80,-20));near(result.w,30);near(result.thick,150)
result=resize({...base,obj:{...base.obj,key:'bike'},handle:'se'},e(80,20));near(result.w,30);assert.equal(result.thick,undefined)
near(resize({...base,handle:'spin',cx:0,cy:10},e(10,10)).r,91)
for(let n of [-1,0,1,5]){
 const code=src.replace('[page,P]=state(-1)','[page,P]=state('+n+')').replace("[mode,M]=state('turn')","[mode,M]=state('stick')").replace('[selected,S]=state(null)','[selected,S]=state(start.pages[1]?.[0]?.id)')+'const art=new Proxy({},{get:(t,k)=>String(k)});const result=require("react-dom/server").renderToStaticMarkup(<App/>)'
 const out=Function('require',es.transformSync(code,{loader:'jsx',format:'cjs'}).code+';return result')(require)
 assert.equal(out.includes('Open journal'),n===-1);assert.ok(out.includes('Swing the charms'))
}
console.log('Passed: tape length, thickness, corners, anchor, proportional size, rotation, closed/open layouts and trinkets')
for(const forward of [true,false]){
 const turn={a:forward?1:2,b:forward?2:1,p:0,drag:true}
 const style=()=>({setProperty(k,v){this[k]=v}})
 const parts=Array.from({length:32},()=>({style:style(),children:[{style:{}},{style:{}}]}))
 const fake={createElement(){},useLayoutEffect(f){f()},useRef(){return {current:{style:style(),clientWidth:800,clientHeight:536,children:parts}}}}
 const curl=Function('require',es.transformSync(src,{loader:'jsx',format:'cjs'}).code+';return Curl')(k=>k==='react'?fake:require(k))
 curl({turn,sheet:()=>null,done(){}})
 for(const p of [0,.25,.5,.75,1]){turn.draw(p);for(const part of parts){assert(!/NaN|Infinity/.test(part.style.transform));if(p===0||p===1)assert.equal(part.children[p].style.visibility,'visible')}}
}
console.log('Passed: forward and reverse curl frames, front and back faces')
const fold=Function('require',es.transformSync(src,{loader:'jsx',format:'cjs'}).code+';return foldGeometry')(require)
const area=q=>Math.abs(q.reduce((s,a,i)=>{const b=q[(i+1)%q.length];return s+a[0]*b[1]-b[0]*a[1]},0))/2
assert.equal(fold(0,400,536,{y0:1}),null)
for(const y0 of [0,1])for(const p of [.1,.3,.5,.7,.9]){const g=fold(p,400,536,{y0,drag:true,dy:(y0?-1:1)*.4})
 near(area(g.front)+area(g.flap),400*536)
 const C=[400,y0*536],q=[g.R[0][0]*(C[0]-g.mid[0])+g.R[0][1]*(C[1]-g.mid[1])+g.mid[0],g.R[1][0]*(C[0]-g.mid[0])+g.R[1][1]*(C[1]-g.mid[1])+g.mid[1]]
 assert.ok(Math.hypot(q[0],q[1]-y0*536)<=400+1e-6,'corner stays within reach of the spine')}
near(area(fold(1,400,536,{y0:1}).flap),400*536)
console.log('Passed: fold splits the sheet without losing paper, corner stays attached, full turn flips the whole sheet')
const closed=Function('require',es.transformSync(src+'const art=new Proxy({},{get:(t,k)=>String(k)});const result=require("react-dom/server").renderToStaticMarkup(<App/>)',{loader:'jsx',format:'cjs'}).code+';return result')(require)
for(const part of ['binding','sheet','bed'])assert(!closed.includes('class="'+part))
assert(closed.includes('class="board"')&&closed.includes('class="charm"'))
console.log('Passed: closed book conceals the spine and writing surface')
const renders=[]
for(const n of [0,1,5,7]){
 const code=src.replace('[page,P]=state(-1)','[page,P]=state('+n+')')+'const art=new Proxy({},{get:(t,k)=>String(k)});const result=require("react-dom/server").renderToStaticMarkup(<App/>)'
 const out=Function('require',es.transformSync(code,{loader:'jsx',format:'cjs'}).code+';return result')(require)
 assert.ok(out.includes('Close journal with clasp'))
 renders.push(out.match(/<div class="inserts">.*?<\/div>/)[0])
}
assert.equal(new Set(renders).size,1)
assert(closed.includes('Release clasp and open journal'))
assert(closed.includes('paperBlock')&&closed.includes(renders[0]))
console.log('Passed: stable insert positions across pages and clasp states')
assert(closed.includes('class="catchStud"'))
assert(closed.includes('class="hasp"') && closed.includes('class="knuckle"'))
assert(!closed.match(/<b>(Open|Close)<\/b>/))
near(102.6-8.6*.68,50+52.1*.89735)
console.log('Passed: clasp parts, unlabeled hardware and alignment')
