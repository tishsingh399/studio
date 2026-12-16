import React from 'react'

// Vary the cotton ends and yarn tension slightly, keeping the weave stable on rerender.
const thread=i=>Math.sin(i*73.16)*.65+Math.cos(i*31.8)*.35
const cotton=['#c6b295','#e8d9be','#fff6e5','#dbcaaf']
export function Weave({fringe=false}){
 if(fringe)return <svg className="weave-tail" viewBox="0 0 232 22" aria-hidden="true">
  {Array.from({length:190},(_,i)=>{
   const x=11+i*1.11,y=7+thread(i)*2+Math.sin(i*.18)+8*Math.pow(Math.sin(i*.0165),6)
   return <path key={i} d={'M'+x+' 0q'+thread(i+3)+' 5 '+(thread(i)*1.6)+' '+y} stroke={cotton[i%4]} strokeWidth="1.24"/>
  })}
  <path d="M11 1Q115 6 221 1" fill="none" stroke="#ab977a" strokeWidth="2.8"/>
  <path d="M11 0Q115 5 221 0" fill="none" stroke="#f8ecd6" strokeDasharray="1.3 .6" strokeWidth="2.6"/>
 </svg>
 return <svg className="weave-top" viewBox="0 0 232 30" aria-hidden="true">
  <defs><linearGradient id="dowel" x2="0" y2="1"><stop stopColor="#825538"/><stop offset=".32" stopColor="#bd9366"/><stop offset="1" stopColor="#66391d"/></linearGradient></defs>
  <rect x="1" y="3" width="230" height="5" rx="1.5" fill="url(#dowel)"/>
  <path d="M11 18Q64 32 115 20T221 14V30H11Z" fill="#f4ebda"/>
  {Array.from({length:70},(_,i)=>{
   const x=12.5+i*3,dy=thread(i)
   return <g key={i} transform={'translate('+x+' '+dy+')'}>
    <path d="M-1 10Q-2 -3 1 3L1 10L-1 15L1 23M-1 10L1 15L-1 23" fill="none" stroke="#ad987a" strokeWidth="1.65"/>
    <path d="M-1 10Q-2 -3 1 3L1 10L-1 15L1 23M-1 10L1 15L-1 23" fill="none" stroke={cotton[1+i%3]} strokeWidth="1.25"/>
   </g>
  })}
  {['#c3af91','#fbefda','#b7a283','#fff0d5'].map((c,i)=><path key={i} d="M11 16C96 36 134 4 221 16" transform={'translate(0 '+i*1.7+')'} stroke={c} strokeWidth="2.5" strokeDasharray={i%2?'1.4 .5':'none'} fill="none"/>)}
 </svg>
}
