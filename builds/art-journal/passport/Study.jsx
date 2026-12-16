import React,{useState,useRef,useEffect,useLayoutEffect} from 'react'

const series=(n,render)=>Array.from({length:n},(_,i)=>render(i))
const skills=['Lettering','Drawing','Linocut','Watercolour','Collage']
const palette=['#faf6e9','#fa554e','#fa554e','#ffda52','#344ff7','#92e7be','#faf6e9','#273d88']
const chapters=['Identity','The work','The wall','New skills','Your rhythm','In print','Summary','Back cover']
function Ticket({loose=false}){
 return <div className={'ps-ticket '+(loose?'loose':'')}>ADMIT 1<br/>✦ ✦ ✦<div>STUDIO PASS<br/>2026</div><div className="ps-barcode"/></div>
}
function Wall(){return <div className="ps-wall"><b>THE<br/>WALL</b>Every square is a day of your year.<div>OPEN OUT ↗</div></div>}
const Sheet=React.memo(function Sheet({step,left}){
 const color=left?palette[step]:step===5?'#232429':step===1||step===2?palette[1]:'#faf7ee'
 if(step===7)return left?<div className="ps-cover"><div>✤</div><span>✳　TISH LETTERS　 /　2026</span></div>:<div className="ps-card">What will you<br/>make next?<span>Studio<br/>2027</span><div>✽</div>Make a new study<b>Open lettering passport　↗</b></div>
 return <div className={'ps-paper '+(left?'verso':'recto')} style={{backgroundColor:color,color:step===4&&left?'white':'#1b1816'}}>
 {left&&<div className="ps-kicker"><strong>0{step>1?step:step+1}</strong>　{chapters[step].toUpperCase()}</div>}
 {step===0&&(left?<><div className="ps-id"><img src={art.sketch}/><div>YEAR OF ISSUE<br/><b>2026</b><hr/>STUDIES<br/><b>14</b></div></div><div className="ps-name">TINA SINGH</div><div className="ps-foot">Proof of practice. A record of the things you made, the marks you left, and the days you showed up.</div></>:<>
 <div className="ps-heading">YOUR YEAR, STAMPED</div>A personal record of your year in the studio.<div className="ps-grid">{series(12,i=><span key={i}>{String(i+1).padStart(2,'0')}</span>)}</div><div className="ps-sign">A collection of days, ink<br/>and little experiments.</div>
 <div className="ps-badge">HELLO<div>Tina</div></div></>)}
 {(step===1||step===2)&&(left?<><div className="ps-big">14</div><div className="ps-sub">studies made.</div></>:<><div className="ps-count">10<span>New ideas</span><hr/>1<span>Big breakthrough</span></div><div className="ps-seal">✳</div>{step===2&&<div className="ps-folded"><Wall/></div>}</>)}
 {step===3&&(left?<><div className="ps-ink">839K</div>marks made, enough to fill<br/>2.8 copies of Moby-Dick.<div className="ps-nib">✒</div><div className="ps-caption"><b>242K</b> strokes of ink,<br/> a very good year.</div></>:<><div className="ps-title">New skills you picked up</div><div className="ps-rule">01　 02　 03　 04　 05　 06　 07　 08　 09</div>{skills.map((s,i)=><div className="ps-row" key={s} style={{marginLeft:4*i+'%'}}><img src={art[['sketch','wheel','bike','marigold','script'][i]]}/>{s}</div>)}<img className="ps-loose" src={art.swan}/></>)}
 {step===4&&(left?<><div className="ps-title">You work best on</div><div className="ps-night">Wednesday<br/><span>evenings.</span></div><center>☾</center><div className="ps-sun"><b>6PM–9PM</b></div><center>✴</center></>:<><div className="ps-title">Your longest streak</div><div className="ps-four">4</div>days in a row.<div className="ps-photo"><img src={art.marigold}/>WEDNESDAY</div><div className="ps-days">× × × ×</div><div className="ps-rule">BEST TIME　 /　 AFTER SIX</div><div className="ps-chart">{[24,28,100,33,47,6,10].map((h,i)=><div key={i} style={{height:h+'%'}}><span>{'MTWTFSS'[i]}</span></div>)}</div></>)}
 {step===5&&(left?<><div className="ps-counter">PRINTS YOU SHARED<div>2</div></div><div className="ps-seal">PRINT<br/>CLUB</div><div className="ps-foot">Made to share<br/>with the world.</div></>:<><div className="ps-post">♥<br/>POST</div><Ticket/><Ticket loose/></>)}
 {step===6&&(left?<><div className="ps-title">Your year,<br/>by the numbers.</div>{['14','839K','2'].map((n,i)=><div key={n} className="ps-total">{n}<span style={{background:palette[[1,3,5][i]]}}>{['STUDIES','MARKS MADE','PRINTS'][i]}</span></div>)}<div className="ps-stamps">{['sketch','marigold','bike'].map(k=><img key={k} src={art[k]}/>)}</div></>:<><div className="ps-next">MAKE IT<br/>IN 2027?</div><div className="ps-rule">YOUR NEXT CHAPTER</div><b>Studio 27</b><br/>A new page for your next idea.<div className="ps-gold">2027</div><div className="ps-exit">EXIT 2026</div></>)}
 </div>
})
const Calendar=React.memo(function Calendar(){
 return <div className="ps-calendar">{series(12,i=><div key={i}>{'JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC'.split(' ')[i]}<span>{series(31,j=><i key={j} style={{background:(i*31+j*17)%47<5?'#25211f':'#e3ded2'}}/>)}</span></div>)}</div>
})
// Integrate the tangent across the sheet. Both sides share one surface at the spine.
const N=26
function Turn({from,to,t}){
 const low=Math.min(from,to),high=Math.max(from,to),p=from<to?t:1-t
 const flap=low===1
 const fan=useRef(null)
 useLayoutEffect(()=>{
  if(flap)return
  const box=fan.current,w=box.getBoundingClientRect().width
  let x=0,z=0
  for(let i=0;i<N;i++){
   const angle=Math.PI*p+(high===7?0:.57*Math.sin(Math.PI*p)*(1-2*(i+.5)/N))
   const dx=w/N*Math.cos(angle),dz=w/N*Math.sin(angle)
   const strip=box.children[i]
   strip.style.transform='translate3d('+x+'px,0,'+z+'px) rotateY('+-angle+'rad)'
   strip.style.setProperty('--shade','brightness('+(1-.26*Math.sin(angle)**2+.1*Math.sin(angle*2))+')')
   x+=dx;z+=dz
  }
 },[p,flap])
 if(flap)return <div className="ps-extension"><div className="ps-hinge" style={{transform:'rotateY('+-180*p+'deg)', '--tone':1-.32*Math.sin(Math.PI*p)}}><Calendar/><Wall/></div></div>
 return <div ref={fan} aria-hidden="true" className="ps-fan">{series(N,i=><div className="ps-strip" key={i}>{[false,true].map(back=><div key={String(back)} className={'ps-side '+(back?'back':'')}><div style={{left:-(back?N-1-i:i)*100+'%',width:N*100+'%'}}>{<Sheet step={back?high:low} left={back}/>}</div></div>)}</div>)}</div>
}
export function Study(){
 const [step,set]=useState(0),[turn,animate]=useState(null)
 const drag=useRef(null),frame=useRef(0),book=useRef(null)
 function phase(to,t){
  // The first leaf exposes a closed gatefold. Only then does the outer hinge move.
  if(Math.min(step,to)===0&&Math.max(step,to)===1){
   const u=step===0?t:1-t
   if(u<.56){const v=u/.56;return {from:0,to:2,t:v*(1+v-v*v)}}
   const v=(u-.56)/.44
   return {from:2,to:1,t:v*v*(3-2*v)}
  }
  return {from:step,to,t}
 }
 function move(to,start=0,cancel=false){
  if(drag.current||frame.current||to<0||to>7)return
  const end=cancel?0:1,begin=performance.now(),duration=matchMedia('(prefers-reduced-motion: reduce)').matches?0:Math.abs(end-start)*(Math.min(step,to)===0?1230:to===7||step===7?740:630)
  function tick(now){
   const u=duration?Math.min(1,Math.max(0,(now-begin)/duration)):1
   if(u===1){frame.current=0;animate(null);if(!cancel)set(to);return}
   animate(phase(to,start+(end-start)*u*u*(3-2*u)))
   frame.current=requestAnimationFrame(tick)
  }
  frame.current=requestAnimationFrame(tick)
 }
 useEffect(()=>{
  const keys=e=>{if(!drag.current&&['ArrowLeft','ArrowRight'].includes(e.key))move(step+(e.key==='ArrowLeft'?-1:1))}
  window.addEventListener('keydown',keys)
  return ()=>window.removeEventListener('keydown',keys)
 },[step])
 useEffect(()=>()=>cancelAnimationFrame(frame.current),[])
 const low=turn?Math.min(turn.from,turn.to):step,high=turn?Math.max(turn.from,turn.to):step
 const flap=turn&&low===1
 function release(e){
  const g=drag.current
  if(!g||g.id!==e.pointerId)return
  drag.current=null
  if(g.t!==undefined)move(g.to,g.t,e.type==='pointercancel'||g.t<.28)
  else if(!g.moved&&e.type!=='pointercancel'&&Math.abs(e.clientX-g.x)<7){
   if(step===7&&g.pos>.5)location.hash='lettering'
   else move(step+(g.pos<.5||g.reopen?-1:1))
  }
 }
 return <div className="ps-scene">
 <div className="ps-mat"/>
 <div ref={book} className="ps-book" role="group" aria-label={'Passport, '+chapters[step]}
 onPointerDown={e=>{
  if(e.button||drag.current||frame.current)return
  const r=book.current.getBoundingClientRect()
  drag.current={reopen:!!e.target.closest('.ps-wall>div'),id:e.pointerId,x:e.clientX,pos:(e.clientX-r.x)/r.width,w:r.width}
  e.currentTarget.setPointerCapture(e.pointerId)
 }} onPointerMove={e=>{
  const g=drag.current
  if(!g||g.id!==e.pointerId)return
  const d=g.x-e.clientX
  if(Math.abs(d)<6&&g.t===undefined)return
  g.moved=true
  const to=step+Math.sign(d)
  if(to<0||to>7||to===step){animate(null);g.t=undefined;return}
  g.t=Math.min(1,Math.abs(d)/(g.w*.63));g.to=to
  animate(phase(to,g.t))
 }} onPointerUp={release} onPointerCancel={release}>
 <div className="ps-board" style={{width:high===7?'50%':'100%'}}/>
 <div className="ps-tab"/><div className="ps-tab bottom"/>
 <div className="ps-leaf left"><Sheet step={low} left/></div>
 <div className="ps-leaf right"><Sheet step={flap?1:high} left={false}/></div>
 {low!==7&&<div className="ps-stitch"/>}
 {!turn&&step===1&&<div className="ps-extension"><Calendar/></div>}
 {turn&&<div className="ps-cast" style={{opacity:.38*Math.sin(turn.t*Math.PI),left:flap?'100%':'50%',transform:'translateX('+(turn.from<turn.to?-turn.t:turn.t-1)*90+'%)'}}/>}
 {turn&&<Turn {...turn}/>}
 </div>
 <div className="ps-light"/>
 <button className="ps-arrow prev" disabled={!step} aria-label="Previous page" onClick={()=>move(step-1)}>←</button>
 <button className="ps-arrow next" aria-label={step===7?'Restart':'Next page'} onClick={()=>{if(!drag.current&&!frame.current)step===7?set(0):move(step+1)}}>{step===7?'↻':'→'}</button>
 <a className="ps-home" href="#">↖　Shelf</a>
 </div>
}
