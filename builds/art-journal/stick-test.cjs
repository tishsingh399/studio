const fs=require('fs'),es=require('esbuild'),assert=require('node:assert/strict')
const source=fs.readFileSync('app.jsx','utf8').split('createRoot(document')[0]
 .replace('return <main className=', 'return {page,mode,items,view,flip,down,move,up,go,M,book,bookmark,selected};return <main className=')
const js=es.transformSync(source,{loader:'jsx',format:'cjs'}).code
const values=[];let index,keys
const hooks={createElement:()=>null,useState(initial){const i=index++;if(!(i in values))values[i]=typeof initial==='function'?initial():initial;return [values[i],v=>values[i]=typeof v==='function'?v(values[i]):v]},useRef(v){return hooks.useState({current:v})[0]},useEffect(f){if(f.toString().includes('keydown'))f()}}
const App=Function('require','window','matchMedia',js+';const art={};return App')(k=>k==='react'?hooks:require(k),{addEventListener:(name,f)=>keys=f},()=>({matches:true}))
const el={style:{},firstElementChild:{style:{}},setPointerCapture(){},getBoundingClientRect(){return {left:0,top:0,width:800,height:500,right:800,bottom:500}}}
let app
function render(){index=0;app=App();app.book.current=el}
const event=(x,y,id=1)=>({pointerId:id,button:0,clientX:x,clientY:y,currentTarget:el,stopPropagation(){}})
render();app.go(0);render();app.M('stick');render();app.go(1);render()
function check(){render();assert.equal(app.mode,'stick');assert.equal(app.page,1);assert.equal(app.flip,null);assert.deepEqual(app.view,{x:0,y:0,z:1})}
check()
const count=app.items.length
app.down(event(330,550),null,'st1');app.move(event(770,200));app.go(2);check()
app.up(event(300,200,2));app.up(event(770,200));check()
assert.equal(app.items.length,count+1)
const piece=app.items.at(-1)
app.down(event(770,200),piece);render();app.move(event(40,200));app.up(event(40,200));check()
assert.equal(app.items.at(-1).x,5)
keys({key:'ArrowRight',preventDefault(){}});check();assert.equal(app.items.at(-1).x,5.4)
app.down(event(730,420));app.move(event(50,410));app.up(event(50,410));check()
app.down(event(790,120));app.up(event(790,120));check()
app.M('turn');render();app.down(event(720,300));app.up(event(720,300));render();assert.equal(app.page,2)
console.log('Passed: navigation, tray drop, second pointer, cross-spread drag, arrow nudge, blank swipe, tap, Turn mode')
for (const mode of ['turn','orbit','stick']){
 app.M(mode);render()
 app.down(event(300,230))
 app.go(-1);render()
 assert.equal(app.page,-1);assert.equal(app.flip,null)
 assert.equal(app.mode,'turn')
 assert.equal(app.bookmark.current,2)
 app.go(app.bookmark.current);render()
 assert.equal(app.page,2)
}
keys({key:'Escape'});render();assert.equal(app.page,-1)
console.log('Passed: close and reopen in all modes, abandoned gesture, Escape')
