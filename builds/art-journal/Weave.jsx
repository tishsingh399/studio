import React from 'react'
const row=(n,fn)=>Array.from({length:n},(_,i)=>fn(i))
export function Weave({fringe=false}){
 if(fringe)return <svg className="weave-tail" viewBox="0 0 340 76" aria-hidden="true">
  {row(154,i=>{
   const x=i*2+17,y=22+Math.sin(i*.074)*9+Math.sin(i*.89)*2+Math.max(0,44-Math.abs(77-i)*1.5)
   return <path key={i} d={'M'+x+' 0 q'+(Math.sin(i*.23)*4)+' 19 '+Math.sin(i*.19)*3+' '+y} stroke={['#c3a982','#f1dfbe','#d9c5a1','#ffedcd'][i%4]} strokeWidth="2.1"/>
  })}
  <path d="M16 2Q86 1 170 24Q240 4 324 2" fill="none" stroke="#bca584" strokeWidth="6"/>
  <path d="M16 1Q86 0 170 23Q240 3 324 1" fill="none" stroke="#f5e4c6" strokeDasharray="2 1" strokeWidth="4"/>
 </svg>
 return <svg className="weave-top" viewBox="0 0 340 87" aria-hidden="true">
  <defs><linearGradient id="dowel" x2="0" y2="1"><stop stopColor="#743e24"/><stop offset=".32" stopColor="#bd8558"/><stop offset="1" stopColor="#63351d"/></linearGradient>
  <pattern id="knots" width="12" height="18" patternUnits="userSpaceOnUse"><path d="M0 0L12 18M12 0L0 18" stroke="#836c50" strokeWidth="3"/><path d="M0 0L12 18M12 0L0 18" stroke="#ebd9b9" strokeWidth="2"/><ellipse cx="6" cy="8" rx="2.6" ry="2" fill="#fff0d4"/></pattern></defs>
  <rect x="2" y="5" width="336" height="10" rx="2" fill="url(#dowel)"/>
  <path d="M16 12H324V80H16Z" fill="url(#knots)"/>
  {row(75,i=><path key={i} d={'M'+(19+i*4.08)+' 18q-3 -18 1 -14v13'} fill="none" stroke={i%3?'#edddbe':'#dbc7a9'} strokeWidth="2.8"/>)}
  {row(4,i=><path key={i} transform={'translate(0 '+i*5+')'} d="M16 54C111 27 210 79 324 32" stroke={i%2?'#f7e6ca':'#ae9473'} strokeDasharray={i%2?'2 1':'none'} strokeWidth="5" fill="none"/>)}
  <path d="M16 75C98 45 215 99 324 52V87H16Z" fill="#ecdbbc"/>
 </svg>
}
