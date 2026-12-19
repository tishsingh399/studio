import React,{useState as state,useRef,useEffect} from 'react'
import {createRoot} from 'react-dom/client'
const sections=['Scrapbook','Linocuts','Drawings','Watercolours','Lettering','Extras','Index','Proofs']
const tray={'stickers':Array.from({length:10},(_,i)=>'st'+i),'tapes':['gingham','check','pink'],'scraps':['receipt','bunny','script','index','berry','heart'],'art':['swan','bike','wheel','sketch','marigold','petal'],'my scans':[]}
const samples=['swan','bike','wheel','sketch','marigold','petal','script']
const names=['Swan','Flower market','Test pull','Wheel study','Marigolds','Genda phool','Practice sheet']
const uid=()=>Math.random().toString(36).slice(2)
const item=(key,x,y,w,r=0,note='')=>({id:uid(),key,x,y,w,r,note})
const start={scans:{},pages:[
[item('index',11,42,15),item('berry',29,21,8),item('bunny',29,51,22),item('receipt',89,25,18),item('script',88,60,19),item('swan',70,41,37),item('heart',85,79,12)],
[item('bike',24,49,40,-2),item('wheel',77,46,28,5),item('gingham',76,23,13,-8),item('st3',65,71,9)],
[item('sketch',25,48,39,-4),item('script',76,47,29),item('st6',65,72,10)],
[item('marigold',25,49,40,1),item('petal',76,49,31,-5),item('gingham',74,24,15,3)],
[item('script',24,49,34),item('st7',76,45,16)],[]]}
const pieces=['portrait','ticket','cinema','post','sizes','grid','bill','table','lace','label','green','rose','envelope','red','checks','flowers']
tray.tapes=['green','rose','checks','gingham','check','pink']
tray.tickets=['ticket','cinema','post','sizes','grid','bill','table','label']
tray.scraps=['portrait','lace','envelope','red','flowers',...tray.scraps]
const compose=rows=>rows.map(r=>item(...r))
const collage=()=>compose([
 ['portrait',11,18,29,2],['ticket',38,18,17,1],['sizes',9,77,13,0],
 ['grid',34,74,29,-1],['rose',20,68,25,95],
 ['cinema',60,14,17,-2],['post',83,20,28,1],['label',58,39,12,0],
 ['table',61,75,16,-1],['bill',84,71,31,-4],['lace',65,51,12,1]
])
const prints=()=>compose([
 ['red',21,28,37,-4],['bike',19,31,36,2],['sizes',7,80,11,1],['grid',34,77,25,-2],['rose',32,54,15,5],
 ['ticket',59,24,15,1],['flowers',84,15,30,-3],['table',61,76,16,0],['post',85,86,27,2],
 ['wheel',81,51,32,-6],['green',84,25,16,-2],['lace',67,69,12,3]
])
function upgrade(d){
 if(d.edition===3)return d
 const [index,original,...others]=d.pages
 return {...d,edition:3,pages:[collage(),prints(),...others,index,original]}
}
function Inserts(){
 const stack=[
 ['bill',95,-8,21,83,-1],['checks',87,77,23,36,10],['flowers',77,81,26,36,8],
 ['red',60,-6,40,113,-1],['ticket',98,25,16,72,2],['envelope',65,27,68,44,86],
 ['green',95,2,24,11,-3],['rose',-9,14,16,7,0],['script',-7,30,29,56,3]
 ]
 return <div className="inserts">{stack.map(([k,x,y,w,h,r],i)=><img key={k} alt="" draggable={false} src={art[k]} style={{width:w+'%',height:h+'%',left:x+'%',top:y+'%',transform:'rotate('+r+'deg)'}}/>)}</div>
}

let db
function store(mode){return db.transaction('data',mode).objectStore('data')}
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
// Spring settle: the release keeps the flick's speed, then the sheet lands
// and lifts once before lying flat. It never passes the target, so paper
// never dips through the page underneath. Returns a cancel function.
function settle(turn,width,draw,done,commit){
 const target=commit?1:0,dir=commit?1:-1
 let p=turn.p,v=(turn.speed||0)/(.82*width),last,frame
 const from=p
 function tick(now){
  const dt=Math.min(32,now-(last??now-16));last=now
  v+=((target-p)*1.4e-4*(turn.weight??1)-v*.014)*dt;p+=v*dt
  turn.rest=from===target?0:Math.abs(target-p)/Math.abs(target-from)
  if((p-target)*dir>=0){p=target;turn.rest=0;if(Math.abs(v)>8e-4)v=-v*.22;else{draw(target);done(commit);return}}
  draw(p);frame=requestAnimationFrame(tick)
 }
 frame=requestAnimationFrame(tick)
 return ()=>cancelAnimationFrame(frame)
}

// Diagonal fold, drawn flat like paper seen from above. The grabbed corner
// follows the pointer; the fold line is the perpendicular bisector between
// the corner's rest position and where it is now. Everything on the corner
// side of that line is mirrored across it and shows the back of the sheet.
// Work in "page space": spine at x=0, the turning sheet spans x 0..W.
function halfPlane(poly,mid,n,keep){
 const side=q=>((q[0]-mid[0])*n[0]+(q[1]-mid[1])*n[1])*keep,out=[]
 poly.forEach((q,i)=>{const r=poly[(i+1)%poly.length],a=side(q),b=side(r)
  if(a>=0)out.push(q)
  if(a*b<0){const t=a/(a-b);out.push([q[0]+(r[0]-q[0])*t,q[1]+(r[1]-q[1])*t])}})
 return out
}
function foldGeometry(p,W,H,turn){
 const y0=turn.y0??1,C=[W,y0*H]
 const lift=-(y0?1:-1)*Math.sin(p*Math.PI)*(turn.lift??.12)
 // While dragging, the corner keeps the pointer's height; once released it
 // eases back onto the scripted arc as the spring runs out.
 const dy=turn.drag?turn.dy??lift:lift+((turn.dy??lift)-lift)*(turn.rest??0)
 let P=[W-2*W*p,(y0+dy)*H]
 // Paper cannot stretch: the corner stays within reach of both spine ends.
 for(const [A,r] of [[[0,y0*H],W],[[0,(1-y0)*H],Math.hypot(W,H)]]){
  const d=Math.hypot(P[0]-A[0],P[1]-A[1]);if(d>r)P=[A[0]+(P[0]-A[0])*r/d,A[1]+(P[1]-A[1])*r/d]
 }
 const len=Math.hypot(P[0]-C[0],P[1]-C[1])
 if(len<.5)return null
 const n=[(P[0]-C[0])/len,(P[1]-C[1])/len],mid=[(P[0]+C[0])/2,(P[1]+C[1])/2]
 const rect=[[0,0],[W,0],[W,H],[0,H]]
 // Reflection across the fold line: q = R(v-mid)+mid, R = I - 2nn^T.
 const R=[[1-2*n[0]*n[0],-2*n[0]*n[1]],[-2*n[0]*n[1],1-2*n[1]*n[1]]]
 return {front:halfPlane(rect,mid,n,1),flap:halfPlane(rect,mid,n,-1),R,mid,n}
}
function Fold({turn,sheet,done}){
 const root=useRef(),front=useRef(),flap=useRef()
 const s=turn.b>turn.a?1:-1
 React.useLayoutEffect(()=>{
  const el=root.current
  let frame
  function draw(p){
   const W=el.clientWidth/2,H=el.clientHeight,g=foldGeometry(p,W,H,turn)
   el.style.setProperty('--depth',Math.sin(p*Math.PI)*.5)
   el.style.setProperty('--cast',s*Math.cos(p*Math.PI)*36+'%')
   if(!g){front.current.style.clipPath='none';flap.current.style.visibility='hidden';return}
   // Local x inside each half-page element, from page-space x.
   const toFront=x=>s>0?x:W-x,toFlap=x=>s>0?W-x:x
   const poly=(pts,f)=>pts.length>2?'polygon('+pts.map(q=>f(q[0])+'px '+q[1]+'px').join(',')+')':'polygon(0 0)'
   front.current.style.clipPath=poly(g.front,toFront)
   flap.current.style.visibility=g.flap.length>2?'visible':'hidden'
   flap.current.style.clipPath=poly(g.flap,toFlap)
   // Flap element sits at the book's top-left. local -> page -> mirrored -> screen.
   const al=s>0?-1:1,be=s>0?W:0,{R,mid}=g
   const L=[[s*R[0][0]*al,s*R[0][1]],[R[1][0]*al,R[1][1]]]
   const t=[be-mid[0],-mid[1]]
   const off=[s*(R[0][0]*t[0]+R[0][1]*t[1]+mid[0])+W,R[1][0]*t[0]+R[1][1]*t[1]+mid[1]]
   // Shade the flap from the fold outward, in the flap's own coordinates.
   const u=[s*g.n[0],-g.n[1]],deg=Math.atan2(u[0],-u[1]),span=Math.abs(W*Math.sin(deg))+Math.abs(H*Math.cos(deg))
   const at=(toFlap(mid[0])-W/2)*u[0]+(mid[1]-H/2)*u[1]+span/2
   flap.current.style.setProperty('--fa',deg+'rad');flap.current.style.setProperty('--fs',at+'px')
   flap.current.style.transform='matrix('+[L[0][0],L[1][0],L[0][1],L[1][1],off[0],off[1]].join(',')+')'
  }
  turn.draw=draw;draw(turn.p)
  turn.finish=commit=>{frame=settle(turn,el.clientWidth,draw,done,commit)}
  if(!turn.drag)turn.finish(turn.commit!==false)
  return ()=>frame?.()
 },[turn])
 return <div className="curl fold" aria-hidden="true" ref={root}>
  <div ref={front} className={'still '+(s>0?'right':'')}>{sheet(turn.a)}</div>
  <div className="flapShadow"><div ref={flap} className={'still flap '+(s>0?'':'right')}>{sheet(turn.b)}</div></div>
 </div>
}
// Strip renderer kept as a fallback: add ?strips to the URL.
const Turner=typeof location!=='undefined'&&location.search.includes('strips')?Curl:Fold

// Render each side in narrow strips. Each strip projects the same part of
// the spread while its two ends follow a curved sheet around the spine.
function Curl({turn,sheet,done}){
 const root=useRef()
 React.useLayoutEffect(()=>{
  const el=root.current,parts=[...el.children],sign=turn.b>turn.a?1:-1
  let frame
  function draw(p){
   const w=el.clientWidth/2,h=el.clientHeight
   let x=0,z=0,prevScale=1
   const bend=Math.sin(p*Math.PI)
   el.style.setProperty('--depth',bend*.5)
   el.style.setProperty('--cast',sign*Math.cos(p*Math.PI)*36+'%')
   for(let i=0;i<parts.length;i++){
    const t=(i+.5)/parts.length
    const theta=p*Math.PI+bend*((t-.48)*1.28+.22*Math.sin(t*Math.PI*1.5))
    const prev=x*prevScale
    x+=Math.cos(theta)*w/parts.length
    z+=Math.sin(theta)*w/parts.length
    const scale=1/(1-z/(w*5.8))
    const next=x*scale
    const front=next>=prev
    const part=parts[i]
    const left=Math.min(sign*prev,sign*next)
    const rise=(scale-prevScale)*h*.22
    const tilt=(front?1:-1)*sign
    part.style.transform='translate('+left+'px,'+((1-(scale+prevScale)/2)*h*.5+tilt*rise*.5)+'px) matrix('+((Math.abs(next-prev)+.48)*parts.length/w)+','+(-tilt*rise*parts.length/w)+',0,'+((scale+prevScale)/2)+',0,0)'
    part.style.zIndex=10+i
    part.children[0].style.visibility=front?'visible':'hidden'
    part.children[1].style.visibility=front?'hidden':'visible'
    part.style.setProperty('--shade',String(bend*(.07+.25*(1-Math.abs(Math.cos(theta))))))
    prevScale=scale
   }
  }
  turn.draw=draw;draw(turn.p)
  turn.finish=commit=>{frame=settle(turn,el.clientWidth,draw,done,commit)}
  if(!turn.drag)turn.finish(turn.commit!==false)
  return ()=>frame?.()
 },[turn])
 const count=32
 return <div className="curl" aria-hidden="true" ref={root}>{Array.from({length:count},(_,i)=><div className="strip" key={i} style={{width:50/count+'%'}}>{[turn.a,turn.b].map((n,k)=>{
 const right=(turn.b>turn.a)!==!!k
 return <div className="slice" key={n} style={{width:count*200+'%',left:-(right?count+i:count-1-i)*100+'%'}}>{sheet(n)}</div>})}</div>)}</div>
}

const paths={
 'Rotate left':'M3 4v6h6 M3 10a9 9 0 1 1 2 8',
 'Rotate right':'M21 4v6h-6 M21 10a9 9 0 1 0-2 8',
 'Move forward':'M4 8h11v12H4z M9 8V4h11v12h-5 M9.5 17v-6m-3 3 3-3 3 3',
 'Move backward':'M9 4h11v12H9z M4 8h5M4 8v12h11v-4 M14.5 7v6m-3-3 3 3 3-3',
 Duplicate:'M8 8h12v13H8z M4 16H3V3h12v1',
 Delete:'M3 6h18 M9 6V3h6v3 M5 6l1 15h12l1-15 M10 10v7 M14 10v7',
 View:'M2 12Q12-4 22 12Q12 28 2 12ZM15 12a3 3 0 1 1-6 0a3 3 0 1 1 6 0',
 Undo:'M3 10h12a6 6 0 0 1 0 12H9 M8 5l-5 5 5 5',
 Done:'M3 12l6 6L21 5',
 'Flip horizontally':'M12 2v20 M9 5v14H2z M15 5v14h7z'
}
function Tools({obj,edit,order,copy,remove,view,undo,done,label}){
 const tape=tray.tapes.includes(obj.key)
 const act={'Rotate left':()=>edit({r:obj.r-15}),'Rotate right':()=>edit({r:obj.r+15}),'Move forward':()=>order(1),'Move backward':()=>order(-1),Duplicate:copy,'Flip horizontally':()=>edit({mirror:!obj.mirror}),View:view,Delete:remove,Undo:undo,Done:done}
 function icon(name){return <button key={name} title={name} aria-label={name} onClick={act[name]}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]}/></svg></button>}
 function step(name,prop,value,min,max,by,unit){
  const adjust=d=>edit({[prop]:clamp(Math.round((value+d)*100)/100,min,max)})
  return <div className="step"><span>{name}</span><div><button aria-label={'Decrease '+name} onClick={()=>adjust(-by)}>−</button><output>{Math.round(value)}{unit}</output><button aria-label={'Increase '+name} onClick={()=>adjust(by)}>+</button></div></div>
 }
 return <aside className="panel" aria-label="Selected item tools" onPointerDown={e=>e.stopPropagation()}>
 <strong title={label}>{tape?'Tape':obj.note?'Note':'Scrap'}</strong>
 {step(tape?'Length':'Size','w',obj.w,2,90,2,'%')}
 {tape&&step('Thickness','thick',obj.thick??100,15,400,10,'%')}
 <div className="pair">{icon('Rotate left')}{icon('Rotate right')}</div>
 <div className="pair">{icon('Move backward')}{icon('Move forward')}</div>
 <div className="pair">{icon('Duplicate')}{obj.note?icon('View'):icon('Flip horizontally')}</div>
 <div className="pair">{icon('Undo')}{icon('Delete')}</div>
 {!obj.note&&<button className="inspect" onClick={view}>View</button>}
 <button className="apply" onClick={done}>Done</button></aside>
}
function Trinkets({pulse}){
 const [swing,bump]=state(0)
 return <button className="charm" title="Swing the charms" aria-label="Swing the charms" onPointerDown={e=>{e.stopPropagation();bump(n=>n+1)}} onClick={e=>{if(!e.detail)bump(n=>n+1)}}>
 <svg key={pulse+':'+swing} viewBox="0 0 94 150" fill="none" overflow="visible">
 <defs><linearGradient id="gold"><stop stopColor="#86411a"/><stop offset=".24" stopColor="#fff3b2"/><stop offset=".52" stopColor="#b36a23"/><stop offset=".8" stopColor="#ffdc77"/><stop offset="1" stopColor="#965020"/></linearGradient><radialGradient id="gem" cx=".3" cy=".22" r=".82"><stop stopColor="white"/><stop offset=".25" stopColor="#ffacce"/><stop offset=".68" stopColor="#de367c"/><stop offset="1" stopColor="#7e1642"/></radialGradient></defs>
 <path d="M42 -19Q30 -3 43 10" stroke="#e63b85" strokeWidth="7"/><circle cx="46" cy="14" r="12" stroke="url(#gold)" strokeWidth="4"/>
 <g className="chain"><path d="M45 24Q25 45 26 90" stroke="#8b5a36" strokeWidth="1.4"/>{Array.from({length:11},(_,i)=><circle key={i} cx={26+18*(1-i/10)**2} cy={27+6*i} r="3.4" fill="url(#gold)"/>)}<circle cx="26" cy="95" r="6" stroke="url(#gold)" strokeWidth="3"/>
 <path d="M26 108C3 83 -12 116 26 139C65 116 49 83 26 108Z" fill="url(#gem)" stroke="url(#gold)" strokeWidth="3"/><path d="M11 112q1-9 8-5" stroke="white" strokeWidth="3" strokeLinecap="round"/></g>
 <g className="chain second"><path d="M50 22L67 63" stroke="url(#gold)" strokeWidth="3"/><circle cx="60" cy="46" r="7" fill="#ff8961" stroke="url(#gold)" strokeWidth="2"/><path d="M67 57l6 14 15 1-12 10 4 15-13-9-13 9 4-15-12-10 15-1Z" fill="url(#gold)" stroke="#a6622d"/><path d="M67 63l2 13 13-3-12 6 7 13-10-11-10 11 7-13-12-6 13 3Z" fill="#fff0bc"/></g></svg></button>
}
function resizePiece(g,e){
 const {obj:o,handle:h,rect:b}=g
 const rad=(o.r-1)*Math.PI/180,cos=Math.cos(rad),sin=Math.sin(rad)
 const dx=e.clientX-g.X,dy=e.clientY-g.Y
 if(h==='spin'){
  const angle=(Math.atan2(e.clientY-g.cy,e.clientX-g.cx)-Math.atan2(g.Y-g.cy,g.X-g.cx))*180/Math.PI
  const step=e.shiftKey?15:1
  return {r:Math.round((o.r+angle)/step)*step}
 }
 const sx=h.includes('e')?1:h.includes('w')?-1:0,sy=h.includes('s')?1:h.includes('n')?-1:0
 const ux=(dx*cos+dy*sin)*sx,uy=(dy*cos-dx*sin)*sy
 const tape=tray.tapes.includes(o.key)
 const scale=clamp(1+(tape?ux/g.width:(ux*g.width+uy*g.height)/(g.width**2+g.height**2)),2/o.w,90/o.w)
 const thick=tape?clamp((o.thick||100)*(1+uy/g.height),15,400):100
 const offsetX=sx*g.width*(scale-1)/2,offsetY=sy*g.height*((tape?thick/(o.thick||100):scale)-1)/2
 return {w:o.w*scale,...(tape?{thick}:{}),x:clamp(o.x+100*(offsetX*Math.cos(o.r*Math.PI/180)-offsetY*Math.sin(o.r*Math.PI/180))/b.width,1,99),y:clamp(o.y+100*(offsetX*Math.sin(o.r*Math.PI/180)+offsetY*Math.cos(o.r*Math.PI/180))/b.height,1,99)}
}

const quickIcons={
 Index:'M3 5h3v3H3z M10 6.5h11 M3 11h3v3H3z M10 12.5h11 M3 17h3v3H3z M10 18.5h11',
 Spread:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14 M15 12h5 M17.5 9.5v5',
 Note:'M4 3h16v12l-6 6H4z M14 21v-6h6 M8 8h8 M8 12h5',
 Scan:'M3 9V4h5 M16 4h5v5 M21 15v5h-5 M8 20H3v-5 M2 12h20 M7 8h10 M7 16h10',
 Undo:'M3 10h12a5 5 0 1 1 0 10H9 M8 5l-5 5 5 5',
 Close:'M5 3h14a1 1 0 0 1 1 1v16H6a2 2 0 0 1-2-2V5q0-2 1-2 M4 18q0-2 2-2h14 M8 3v13'
}
function Glyph({name}){return <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round"><path d={quickIcons[name]}/></svg>}
// Third-party page engine runs in an opaque iframe. It receives the rendered
// sample sheets only and has no access to the journal's database or scans.
function PaperDemo({exit}){
 const holder=useRef(),frame=useRef()
 useEffect(()=>{
 const css=document.querySelector('style').textContent
 const markup=holder.current.innerHTML
 frame.current.srcdoc='<!doctype html><meta charset="utf-8"><style>'+css+
 'html,body{overflow:hidden;width:100%;height:100%;background:#faf9f8}body{display:grid;place-items:center}.leafSample{overflow:hidden;background:#fcfbfa;container-type:inline-size}.leafSample .sheet{width:200%;box-shadow:none;border-radius:0}.leafSample.rightPage .sheet{left:-100%}.leafSample .piece{pointer-events:none}#message{position:absolute;top:45%;left:0;right:0;text-align:center}#demo{visibility:hidden}</style>'+
 '<div id="message">Loading StPageFlip…</div><div id="demo">'+markup+'</div>'+
 '<script src="https://cdn.jsdelivr.net/npm/page-flip@2.0.7/dist/js/page-flip.browser.js"><\/script><script>'+
 '('+function(){
 const msg=document.getElementById('message'),host=document.getElementById('demo')
 try{
 const w=Math.floor(Math.min(innerWidth/2,innerHeight*.745))
 const engine=new St.PageFlip(host,{width:w,height:Math.round(w/.745),usePortrait:false,showCover:false,flippingTime:780,maxShadowOpacity:.29,clickEventForward:false})
 engine.loadFromHTML(host.querySelectorAll('.leafSample'))
 host.style.visibility='visible';msg.hidden=true
 }catch{msg.textContent='Paper preview unavailable. Return to Turn to browse offline.'}
 }.toString()+')()<\/script>'
 },[])
 return <section className="paperDemo"><h1>paper test</h1><p>StPageFlip · drag a corner of the sample book</p>
 <div hidden ref={holder}>{start.pages.slice(0,4).flatMap((list,i)=>[0,1].map(side=><div key={2*i+side} className={'leafSample '+(side?'rightPage':'')}><div className="sheet">{list.map(o=><div key={o.id} data-art={o.key} className="piece" style={{width:o.w+'%',left:o.x+'%',top:o.y+'%',transform:'translate(-50%,-50%) rotate('+o.r+'deg)'}}><img src={art[o.key]}/></div>)}</div></div>))}</div>
 <iframe ref={frame} title="StPageFlip sample comparison" sandbox="allow-scripts" referrerPolicy="no-referrer"/><button onClick={exit}>Back to journal</button></section>
}

function Clasp({shut,busy,toggle}){
 const label=shut?'Release clasp and open journal':'Close journal with clasp'
 return <button className="clasp" title={label} aria-label={label} disabled={busy}
   onPointerDown={e=>e.stopPropagation()} onClick={toggle}>
   <svg className="hasp" viewBox="0 0 100 56" aria-hidden="true">
    <defs>
     <linearGradient id="brass" x2="0.14" y2="1">
      {['#754522','#f5c681','#fffae5','#daa459','#966032','#e4b16e','#fff0bb','#985923'].map((c,i)=><stop key={c} offset={i/7} stopColor={c}/>)}
     </linearGradient>
     <linearGradient id="pin" x2="1" y2="0">
      {['#623719','#edb66a','#fffae0','#cf8c44','#81471e','#ffe6aa'].map((c,i)=><stop key={c} offset={i/5} stopColor={c}/>)}
     </linearGradient>
     <path id="bail" fillRule="evenodd" d="M2 14H33C47 14 48 5 68 5A23 23 0 0 1 68 51C48 51 47 42 33 42H2ZM13 20V36H33Q42 36 47 39A24 24 0 0 1 47 17Q42 20 33 20ZM54 28A14 14 0 1 0 82 28A14 14 0 1 0 54 28"/>
    </defs>
    <use href="#bail" y="2" fill="#78431d" stroke="#623617" strokeWidth="1.5"/>
    <use href="#bail" fill="url(#brass)" stroke="#9a632e" strokeWidth="1.1"/>
    <circle cx="68" cy="28" r="19" fill="none" stroke="url(#pin)" strokeWidth="2"/>
    <path d="M13 16H32M13 38H32M54 13Q64 4 75 9" fill="none" stroke="#fff9df" strokeLinecap="round" strokeWidth="1.5"/>
   </svg>
   <svg className="knuckle" viewBox="0 0 20 56" aria-hidden="true">
    <rect x="3" y="4" width="14" height="48" rx="5" fill="url(#pin)" stroke="#7d4924"/>
    <rect x="1" y="13" width="18" height="30" rx="3" fill="url(#pin)" stroke="#79441b"/>
    <path d="M3 15H17M3 41H17" stroke="#fff2c5"/>
   </svg>
 </button>
}

// Opened from the shelf: show a way back to it.
// ?classic-opening restores the 0.88 s sliding opening, for comparison or rollback.
const classicOpening=typeof location!=='undefined'&&location.search.includes('classic-opening'),HINGE_MS=classicOpening?880:1420
const fromShelf=()=>typeof location!=='undefined'&&location.hash==='#journal'
function ScrapCover(){
 return <span className="scrap-cover" style={{background:`linear-gradient(90deg,#0003,transparent 12%),url(${art['cover-swan-print']}) center/cover`}}/>
}
function App(){
const [paper,showPaper]=state(false)
const hingeTimer=useRef(),bookmark=useRef(0)

const [draft,D]=state(null)
const [data,set]=state(()=>upgrade(start)),[ready,loaded]=state(false),[page,P]=state(-1),[flip,F]=state(null),[mode,M]=state('turn'),[selected,S]=state(null),[tab,T]=state('stickers'),[gallery,G]=state(false),[large,L]=state(null),[view,V]=state({x:0,y:0,z:1}),[msg,H]=state(''),[note,N]=state(null)
const book=useRef(),gesture=useRef(),history=useRef([]),timer=useRef(),restore=useRef()
const {pages,scans}=data,items=pages[page]||[],sel=items.find(o=>o.id===selected)
const url=k=>art[k]||scans[k]?.url
const label=k=>scans[k]?.name||names[samples.indexOf(k)]||({index:'Chapter bookmark',berry:'Strawberry',bunny:'Blue tag',receipt:'Receipt',heart:'Heart'}[k])||(k.startsWith('st')?['Orange','Strawberry','Cherries','Star','Heart','Flower','Swan sticker','Bow','Smile','Butterfly'][+k.slice(2)]:k)
function hint(s){H(s);clearTimeout(timer.current);timer.current=setTimeout(()=>H(''),3000)}
useEffect(()=>{function fail(){loaded(true);hint('Storage unavailable. Save a backup before leaving.')}
try{let q=indexedDB.open('tina-book',1);q.onupgradeneeded=()=>q.result.createObjectStore('data');q.onerror=fail;q.onsuccess=()=>{db=q.result;let get=store('readonly').get('collage3');get.onerror=fail;get.onsuccess=()=>{if(get.result){set(upgrade(get.result));loaded(true)}else{const prev=store('readonly').get('book');prev.onerror=fail;prev.onsuccess=()=>{if(prev.result)set(upgrade(prev.result));loaded(true)}}}}}catch{fail()}},[])
useEffect(()=>{if(ready&&db){try{store('readwrite').put(data,'collage3').onerror=()=>hint('Could not save. Download a backup.')}catch{hint('Storage full. Download a backup.')}}},[data,ready])
function change(next){history.current=[...history.current.slice(-19),{data,page}];set(next)}
function update(list){change({...data,pages:pages.map((a,i)=>i===page?list:a)})}
function patch(id,props){update(items.map(o=>o.id===id?{...o,...props}:o))}
function undo(){let h=history.current.pop();if(h){set(h.data);P(h.page);S(null)}else hint('Nothing to undo')}
function reset(){V({x:0,y:0,z:1})}
function closeBook(){
 if(page<0||note||gallery||large)return
 const g=gesture.current
 gesture.current=null
 if(g?.key){g.el.firstElementChild.style.transform='';g.el.style.zIndex=''}
 if(g&&book.current?.hasPointerCapture?.(g.pointer))book.current.releasePointerCapture(g.pointer)
 clearTimeout(hingeTimer.current)
 bookmark.current=page
 D(null);S(null);M('turn');reset()
 if(matchMedia('(prefers-reduced-motion: reduce)').matches||flip){F(null)}
 else {F({a:page,b:-1});hingeTimer.current=setTimeout(()=>F(null),HINGE_MS)}
 P(-1)
}
function go(n){
 if(n===-1&&page>=0){closeBook();return}
 if(flip||gesture.current)return
 n=clamp(n,-1,pages.length-1);if(n===page)return
 S(null);if(n<0||page<0||mode!=='stick')M('turn');if(n<0||page<0||mode==='orbit')reset();G(false);L(null)
 const time=matchMedia('(prefers-reduced-motion: reduce)').matches?0:HINGE_MS
 if(time&&page>=0&&n>=0){F({a:page,b:n,p:0});return}
 if(time){F({a:page,b:n});hingeTimer.current=setTimeout(()=>F(null),time)}
 P(n)
}
function add(k,x=72,y=50,note=''){
 const w=k==='note'?27:k.startsWith('st')?11:samples.includes(k)||scans[k]?30:k==='index'?14:17
 let obj=item(k,x,y,w,0,note),n=Math.max(page,0)
 change({...data,pages:pages.map((a,i)=>i===n?[...a,obj]:a)});P(n);S(obj.id);M('stick');G(false);L(null)
}
function newPage(){if(gesture.current||flip)return;change({...data,pages:[...pages,[]]});P(pages.length);S(null);reset();M('stick')}
function order(d){let a=items.filter(o=>o!==sel);a.splice(clamp(items.indexOf(sel)+d,0,a.length),0,sel);update(a)}
const [importing,showImport]=state(false)
async function importFiles(files,progress){
 const {fresh,failed}=await importScans(files,progress)
 if(Object.keys(fresh).length){set(old=>({...old,scans:{...old.scans,...fresh}}));T('my scans');M('stick');if(!gallery)hint('Select a scan to place it')}
 return {failed}
}
function backup(){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));a.download='Tina-Journal-'+Date.now()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
async function loadFile(e){try{let b=JSON.parse(await e.target.files[0].text());if(!b.scans||!Array.isArray(b.pages)||b.pages.length<6||!Object.values(b.scans).every(o=>typeof o.name==='string'&&/^data:image\/(webp|png|jpeg);base64,/.test(o.url))||!b.pages.every(p=>Array.isArray(p)&&p.every(o=>[o.x,o.y,o.r,o.w].every(Number.isFinite)&&typeof o.note==='string'&&(o.key==='note'||Object.hasOwn(art,o.key)||Object.hasOwn(b.scans,o.key)))))throw Error()
 if(confirm('Replace this journal with the backup?')){change(upgrade(b));P(0);S(null);G(false);reset()}}catch{hint('Choose a valid journal backup')}e.target.value=''}
useEffect(()=>{function keys(e){
if(paper){if(e.key==='Escape')showPaper(false);return}
if(e.key==='Escape'){if(note)N(null);else if(large)L(null);else if(gallery)G(false);else if(sel)S(null);else closeBook();return}
if(note||gallery||large||flip||gesture.current)return
if((e.metaKey||e.ctrlKey)&&e.key==='z'){e.preventDefault();undo()}
else if(sel&&['Delete','Backspace'].includes(e.key)){update(items.filter(o=>o!==sel));S(null)}
else if(mode==='stick'&&e.key.startsWith('Arrow')){
 e.preventDefault()
 if(sel){const step=e.shiftKey?2:.4
 patch(sel.id,{x:clamp(sel.x+step*((e.key==='ArrowRight')-(e.key==='ArrowLeft')),3,97),y:clamp(sel.y+step*((e.key==='ArrowDown')-(e.key==='ArrowUp')),5,95)})}
}
else if(e.key==='ArrowRight')go(page+1);else if(e.key==='ArrowLeft')go(page-1)
}window.addEventListener('keydown',keys);return()=>window.removeEventListener('keydown',keys)})
function down(e,obj,key){
 if(flip||e.button!==0||gesture.current)return
 e.stopPropagation()
 const rect=book.current.getBoundingClientRect()
 gesture.current={pointer:e.pointerId,mode,page,obj,key,rect,X:e.clientX,Y:e.clientY,view,el:e.currentTarget}
 const capture=key?e.currentTarget:book.current
 capture.setPointerCapture(e.pointerId)
 if(mode==='stick'&&!key&&obj)S(obj.id)
}
function move(e){
 let g=gesture.current;if(!g||g.pointer!==e.pointerId)return
 if(g.handle){g.props=resizePiece(g,e);D(g.props);return}
 let dx=e.clientX-g.X,dy=e.clientY-g.Y
 if(!g.moved&&Math.hypot(dx,dy)<5)return
 g.moved=true
 if(g.key){let img=g.el.firstElementChild;img.style.transform='translate('+dx+'px,'+dy+'px) scale(1.5)';g.el.style.zIndex=50}
 else if(g.mode==='turn'&&mode==='turn'&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
  if(!g.turn){
    if(Math.abs(dx)<Math.abs(dy)*.8)return
    const b=page+(dx<0?1:-1)
    if(b<0||b>=pages.length)return
    g.turn={a:page,b,p:0,drag:true,y0:g.Y-g.rect.top>g.rect.height/2?1:0};F(g.turn)
  }
  const turn=g.turn
  turn.dy=dy/g.rect.height
  const time=performance.now()
  turn.speed=turn.last?(dx-turn.last.dx)*(turn.a-turn.b)/Math.max(8,time-turn.last.time):0
  turn.last={dx,time}
  turn.p=clamp(dx*(turn.a-turn.b)/(.82*g.rect.width),0,1)
  turn.draw?.(turn.p)
 }
 else if(mode==='orbit')V({...view,x:clamp(g.view.x-dy*.35,-58,58),y:clamp(g.view.y+dx*.35,-70,70)})
 else if(g.mode==='stick'&&mode==='stick'&&g.obj){g.pos={x:clamp(g.obj.x+100*dx/g.rect.width,3,97),y:clamp(g.obj.y+100*dy/g.rect.height,5,95)};g.el.style.left=g.pos.x+'%';g.el.style.top=g.pos.y+'%'}
}
function up(e){
 let g=gesture.current;if(!g||g.pointer!==e.pointerId)return;gesture.current=null
 if(g.handle){D(null);if(g.props)patch(g.obj.id,g.props);return}
 let {rect:r,key,obj,el}=g,dx=e.clientX-g.X
 if(g.mode==='stick'||key){
  e.stopPropagation()
  if(key){el.firstElementChild.style.transform='';el.style.zIndex=''}
  if(page!==g.page||mode!=='stick')return
  if(key){
   if(!g.moved)add(key)
   else if(e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom)add(key,100*(e.clientX-r.left)/r.width,100*(e.clientY-r.top)/r.height)
  }else if(g.pos)patch(obj.id,g.pos)
  else if(!g.moved&&obj?.note)N(obj)
  else if(!obj)S(null)
  return
 }
 if(g.mode!=='turn'||mode!=='turn')return
 if(g.turn){
 const t=g.turn;t.drag=false;t.commit=t.p>.33||t.p>.055&&t.speed>.38&&performance.now()-t.last.time<110
 t.finish?.(t.commit);return
 }
 if(Math.abs(dx)>25)go(clamp(page+(dx<0?1:-1),0,pages.length-1))
 else if(!g.moved&&obj){
 if(obj.key==='index'){let a=el.getBoundingClientRect();go(clamp(Math.round(((e.clientY-a.top)/a.height-.35)/.115)+1,1,5))}
 else go(clamp(page+(e.clientX>r.left+r.width/2?1:-1),0,pages.length-1))}
 else if(mode==='turn'&&!g.moved)go(clamp(page+(e.clientX>r.left+r.width/2?1:-1),0,pages.length-1))
}
function startHandle(e,o,h){
 e.stopPropagation();e.preventDefault()
 if(gesture.current||flip||e.button!==0)return
 const el=e.currentTarget.parentElement,box=el.getBoundingClientRect()
 const scale=view.z
 gesture.current={handle:h,obj:o,mode,pointer:e.pointerId,page,rect:{width:book.current.offsetWidth*scale,height:book.current.offsetHeight*scale},X:e.clientX,Y:e.clientY,cx:box.left+box.width/2,cy:box.top+box.height/2,width:el.offsetWidth*scale,height:el.offsetHeight*scale}
 book.current.setPointerCapture(e.pointerId)
}
function piece(original,live){
 const chosen=live&&mode==='stick'&&original.id===selected
 const o=chosen&&draft?{...original,...draft}:original
 const tape=tray.tapes.includes(o.key)
 const thickness={rose:2.35,green:5.15,gingham:9.3,check:23,checks:16.5,pink:14.3}[o.key]
 const fixed=tape&&thickness
 const Piece=live?'button':'div'
 const handles=tape?['nw','ne','sw','se','n','s','w','e','spin']:['nw','ne','sw','se','spin']
 return <Piece key={o.id} aria-label={label(o.key)} tabIndex={live?0:-1} data-art={o.key} className={'piece '+(chosen?'chosen ':'')+(o.note?'written ':'')+(o.key.startsWith('st')?'sticker':'')} style={{left:o.x+'%',top:o.y+'%',width:o.w+'%',height:fixed?thickness*(o.thick||100)/100+'cqw':undefined,transform:'translate(-50%,-50%) rotate('+o.r+'deg)'}} onPointerDown={live?e=>down(e,o):undefined} onClick={e=>{if(!e.detail&&live)mode==='stick'?S(o.id):o.key==='index'?go(1):go(clamp(page+(o.x>50?1:-1),0,pages.length-1))}}>
 {o.note||<img draggable="false" style={{transform:o.mirror?'scaleX(-1)':undefined,height:fixed?'100%':undefined}} src={url(o.key)}/>}
 {chosen&&handles.map(h=><span key={h} title={h==='spin'?'Rotate':'Resize'} className={'handle '+h} onPointerDown={e=>startHandle(e,original,h)}/>)}
 {chosen&&draft&&<span className="measure">{draft.r!=null?draft.r+'°':Math.round(o.w*book.current.offsetWidth/100)+' px'+(fixed?' × '+Math.round(thickness*(o.thick||100)*book.current.offsetWidth/10000)+' px':'')}</span>}
 </Piece>
}
function sheet(n,live=false){return <div className={pages[n]?.length?'sheet':'sheet blank'}>{pages[n]?.map(o=>piece(o,live))}</div>}
const closed=page<0,opening=flip?.a===-1,closing=flip?.b===-1,forward=flip&&flip.b>flip.a
const categories={...tray,'my scans':Object.keys(scans)}
const cover=<ScrapCover/>
const shut=closed&&!closing,hinge=opening||closing
const hingePage=closing?flip.a:Math.max(0,page)
const panel=sel&&mode==='stick'&&!flip
// Open-book controls wait for the cover to land, and leave as soon as it starts to close.
const chrome=closed||(hinge&&!classicOpening)?{visibility:'hidden',opacity:0}:{visibility:'visible',opacity:1}
function duplicate(){let o={...sel,id:uid(),x:clamp(sel.x+4,4,96),y:clamp(sel.y+4,4,96)};update([...items,o]);S(o.id)}
return <main className={flip?'moving':''} data-mode={mode} data-closed={shut?'yes':'no'} onPointerMove={move} onPointerUp={up} onPointerCancel={e=>{let g=gesture.current;if(!g||e.pointerId!==g.pointer)return;gesture.current=null;if(g.handle){D(null);return}if(g?.turn){F(null)}else if(g?.key){g.el.firstElementChild.style.transform='';g.el.style.zIndex=''}else if(g?.obj){g.el.style.left=g.obj.x+'%';g.el.style.top=g.obj.y+'%'}}}>
<header>{fromShelf()&&<a className="toShelf" href="#">‹ Shelf</a>}{!closed&&!(hinge&&!classicOpening)&&<button className="closeBook" onClick={closeBook} title="Close book (Esc)"><Glyph name="Close"/>Close book</button>}<h1>tina’s journal book</h1><button className="gallery" onClick={()=>G(true)}>gallery ↗</button>
<small>{shut?'tap the cover to open':mode==='turn'?'drag a page or tap either side':mode==='stick'?(sel?'drag a handle to resize · use the circle to rotate':'drop a scrap on the page · tap a piece to edit'):'drag the book to look around'}</small>
{mode==='stick'&&!closed&&<nav className="actions" aria-label="Journal actions">
{[['Index',()=>go(6),'Go to index'],['Spread',newPage,'Add a spread'],['Note',()=>N({note:''}),'Write a note'],['Scan',()=>showImport(true),'Import a scan'],['Undo',undo,'Undo last edit']].map(([name,run,title])=><button key={name} title={title} onClick={run}><Glyph name={name}/><span>{name}</span></button>)}
</nav>}
</header>
{<nav className="paging" style={chrome}><button disabled={!page||!!flip} onClick={()=>go(page-1)}>← Previous</button><span aria-live="polite">{sections[page]||'Journal'} · {page+1} / {pages.length}</span>{page===pages.length-1?<button onClick={newPage}>+ New spread</button>:<button disabled={!!flip} onClick={()=>go(page+1)}>Next →</button>}<button className="blankJump" disabled={!!flip} onClick={()=>{let n=pages.findIndex((p,i)=>i>0&&!p.length);if(n<0)newPage();else go(n)}}>blank page</button></nav>}
<div className={'stage '+(shut?'shut':'')}>
{panel&&<Tools obj={draft?{...sel,...draft}:sel} label={label(sel.key)} edit={props=>patch(sel.id,props)} order={order} copy={duplicate} remove={()=>{update(items.filter(o=>o!==sel));S(null)}} view={()=>L(sel)} undo={undo} done={()=>S(null)}/>}
<div ref={book} className={'book '+mode+(classicOpening?' classic':'')+(shut?' folded':opening?' unfolding':closing?' folding':'')} onPointerDown={closed||hinge?undefined:e=>down(e)} style={{'--read':Math.max(0,page)/(pages.length-1),transform:'translateX('+(shut&&classicOpening?'-30%':'0%')+') scale('+view.z+') rotateX('+view.x+'deg) rotateY('+view.y+'deg) rotateZ(-1deg)'}}>
{!shut&&!hinge&&<><div className="binding" style={{backgroundImage:'url('+art.pink+')'}}/></>}
<Inserts/>
<div className="paperBlock" aria-hidden="true">{[0,1,2,3,4].map(i=><i key={i} style={{"--i":i}}/>)}</div>
{hinge||shut?<>{hinge&&<div className="still right bed">{sheet(hingePage)}</div>}<button className="board" disabled={!ready||!shut} aria-label="Open journal" onClick={()=>go(Math.min(bookmark.current,pages.length-1))}><div className="outside">{cover}<span className="catchStud" aria-hidden="true"/></div>{hinge&&<div className="inside still left">{sheet(hingePage)}</div>}</button></>:<>
{sheet(flip?flip.b:page,!flip)}
{flip&&<><div className={'still '+(forward?'left':'right')}>{sheet(flip.a)}</div><Turner turn={flip} sheet={sheet} done={commit=>{if(commit)P(flip.b);F(null)}}/></>}
</>}
<Clasp shut={shut} busy={!!flip||!ready} toggle={()=>shut?go(Math.min(bookmark.current,pages.length-1)):closeBook()}/>
<Trinkets pulse={hinge?'hinge':'rest'}/>
</div>
</div>
{<footer style={chrome}>{mode==='stick'&&<><nav className="tabs">{Object.keys(categories).map(t=><button key={t} className={tab===t?'active':''} onClick={()=>{T(t);M('stick');reset();S(null)}}>{t}</button>)}</nav>
<div className="rail">{tab==='my scans'&&<button onClick={()=>showImport(true)}>+ import</button>}{categories[tab].map(k=><button key={k} aria-label={'Place '+label(k)} onPointerDown={e=>down(e,null,k)} onClick={e=>{if(!e.detail)add(k)}}><img draggable="false" src={url(k)}/></button>)}</div>
</>}<nav className="tools">{['turn','stick','orbit'].map(m=><button className={mode===m?'active':''} key={m} onClick={()=>{if(!gesture.current&&!flip){M(m);S(null);reset()}}}>{m}</button>)}<button title="Compare StPageFlip online with sample pages" onClick={()=>showPaper(true)}>paper test</button><button aria-label="Zoom out" onClick={()=>V({...view,z:Math.max(.55,view.z-.15)})}>−</button><button aria-label="Zoom in" onClick={()=>V({...view,z:Math.min(1.8,view.z+.15)})}>+</button><button onClick={reset}>front</button></nav></footer>}
{importing&&<ScanDialog accept={importFiles} close={()=>showImport(false)}/>}<input hidden ref={restore} type="file" accept=".json" onChange={loadFile}/>
{gallery&&<section className="galleryPage"><h1>art gallery</h1><button className="gallery" onClick={()=>G(false)}>back to book</button><nav><button onClick={()=>showImport(true)}>+ import scans</button><button onClick={backup}>save backup</button><button onClick={()=>restore.current.click()}>restore backup</button></nav>
{[Object.keys(scans),samples].map((list,i)=><React.Fragment key={i}><h2>{i?'sample artwork':'my scans'}</h2>{!list.length&&<p>Import your first scan to keep it here and use it in your journal.</p>}<div className="grid">{list.map(k=><button key={k} onClick={()=>L({key:k})}><img src={url(k)}/>{label(k)}</button>)}</div></React.Fragment>)}</section>}
{large&&<div className="overlay" onClick={()=>L(null)}>{large.note?<article>{large.note}</article>:<img src={url(large.key)}/>}<nav><button onClick={()=>L(null)}>back</button>{gallery&&<button onClick={()=>add(large.key)}>+ place in journal</button>}</nav></div>}
{note&&<form className="overlay" onSubmit={e=>{e.preventDefault();if(note.note.trim()){note.id?patch(note.id,{note:note.note}):add('note',72,50,note.note);N(null)}}}><textarea autoFocus maxLength={180} placeholder="Write a little note…" value={note.note} onChange={e=>N({...note,note:e.target.value})}/><nav><button type="button" onClick={()=>N(null)}>cancel</button><button>save note</button></nav></form>}
{paper&&<PaperDemo exit={()=>showPaper(false)}/>}{msg&&<output>{msg}</output>}
</main>}
createRoot(document.getElementById('root')).render(<Root/>)
// The unit tests cut this file at the line above, so the shelf and art books live below it.
// Imports are hoisted, so they still load before anything runs.
import {ScanDialog} from './ScanDialog.jsx'
import {importScans} from './books.js'
import {Study} from './passport/Study.jsx'
import {Shelf} from './shelf.jsx'
import {ArtBook} from './artbook.jsx'
// Art books turn their pages with the same fold.
export {Fold,ScrapCover}
// Room, paper and cloth textures (the hyphenated names from assets/), for the stylesheets.
for(const k of ['marigold','petal','sketch','checks','script'])document.documentElement.style.setProperty('--art-'+k,'url('+art[k]+')')
for(const k in art)if(k.includes('-'))document.documentElement.style.setProperty('--'+k,'url('+art[k]+')')
function Root(){
 const [route,setRoute]=state(location.hash.slice(1))
 useEffect(()=>{const f=()=>setRoute(location.hash.slice(1));addEventListener('hashchange',f);return()=>removeEventListener('hashchange',f)},[])
 if(route==='passport')return <Study/>
 if(!route)return <Shelf/>
 if(route==='journal')return <App/>
 return <ArtBook key={route} id={route}/>
}
