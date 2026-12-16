import React,{useLayoutEffect,useRef} from 'react'

// One leaf of heavy art paper, hinged at the spine.
// p runs 0 (lying on the start side) to 1 (turned over). The leaf follows the hand through a spring,
// so it lags a little; a gentle pull toward whichever side it is nearer lets it settle flat on its own.
// The outer 42% bends on a second hinge: it leads while pulled, trails while falling.
const INNER=.58
const shift={inner:-(1-INNER)/INNER*100+'%',outer:-INNER/(1-INNER)*100+'%'}
export function Leaf({turn,face,done}){
 const root=useRef(null)
 const dir=turn.b>turn.a?1:-1
 const [front,back]=dir>0?[turn.a*2+1,turn.b*2]:[turn.a*2,turn.b*2+1]
 useLayoutEffect(()=>{
  const el=root.current,box=el.parentElement.getBoundingClientRect()
  const spine=box.left+box.width/2,W=box.width/2
  let p=0,v=0,held=!!turn.grab,goal=0,last=performance.now(),frame,start=last,finished=false
  // Where the hand is, as p: the free edge sits under the pointer.
  const reach=x=>Math.acos(Math.max(-1,Math.min(1,(x-spine)*dir/W)))/Math.PI
  if(held)goal=reach(turn.grab.x)
  function move(e){if(held&&e.pointerId===turn.grab?.id)goal=reach(e.clientX)}
  function up(e){if(!held||e.pointerId!==turn.grab?.id)return;held=false;goal=p+v*.22>.5?1:0}
  addEventListener('pointermove',move);addEventListener('pointerup',up);addEventListener('pointercancel',up)
  function draw(){
   const s=Math.sin(Math.PI*p),bend=Math.max(-38,Math.min(38,held||turn.auto?14*s+v*6:-v*9))
   el.style.setProperty('--turn',-dir*180*p+'deg')
   el.style.setProperty('--bend',-dir*bend+'deg')
   el.style.setProperty('--dim',(.34*s).toFixed(3))
   el.style.setProperty('--under',(.4*s*(p<.5?1:0)).toFixed(3))
   el.style.setProperty('--over',(.4*s*(p>=.5?1:0)).toFixed(3))
   el.style.setProperty('--reach',Math.max(8,Math.cos(Math.PI*p)*100+10)+'%')
   el.style.setProperty('--land',Math.max(8,-Math.cos(Math.PI*p)*100+10)+'%')
  }
  function tick(now){
   const dt=Math.min(.032,(now-last)/1000);last=now
   // Arrow keys and buttons pull the corner across like a hand would, then let go.
   if(turn.auto){const t=(now-start)/650;goal=Math.min(1,t<1?t*t*(3-2*t):1);if(t>=1&&held!==false){held=false;goal=1}}
   const k=held||turn.auto&&goal<1?170:55,c=held?24:12.5
   const flat=-7*Math.sin(2*Math.PI*p) // paper wants to lie flat on the nearer side
   v+=(k*(goal-p)-c*v+(held?0:flat))*dt
   p=Math.max(0,Math.min(1,p+v*dt))
   if((p===0||p===1)&&!held)v=0
   draw()
   if(!held&&!(turn.auto&&goal<1)&&Math.abs(goal-p)<.002&&Math.abs(v)<.02){finished=true;return done(goal===1)}
   frame=requestAnimationFrame(tick)
  }
  if(turn.auto){held=false}
  draw();frame=requestAnimationFrame(tick)
  return ()=>{cancelAnimationFrame(frame);removeEventListener('pointermove',move);removeEventListener('pointerup',up);removeEventListener('pointercancel',up)}
 },[])
 const seg=(part,i,flip)=>{
  // Offsets put the right slice of the full page inside each segment.
  const off=(part==='inner')===(flip===(dir>0))?shift[part]:0
  return <div className={'lf-face'+(flip?' lf-back':'')}><div className="lf-page" style={{width:(part==='inner'?100/INNER:100/(1-INNER))+'%',left:off}}>{face(i)}</div></div>
 }
 return <div ref={root} className={'lf '+(dir>0?'lf-fwd':'lf-back-turn')} aria-hidden="true">
  <i className="lf-cast lf-cast-under"/><i className="lf-cast lf-cast-over"/>
  <div className="lf-leaf">
   <div className="lf-seg lf-inner">{seg('inner',front,false)}{seg('inner',back,true)}</div>
   <div className="lf-seg lf-outer">{seg('outer',front,false)}{seg('outer',back,true)}</div>
  </div>
 </div>
}
