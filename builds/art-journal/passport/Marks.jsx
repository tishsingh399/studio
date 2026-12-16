import React from 'react'

// The same vector master prints on the page, in the register and on the tracing sheet.
export const techniques = [
 ['brush','Brush lettering','#a53723','Draw a downstroke with pressure. Let the brush barely touch the paper on the way up.','Pressure & release'],
 ['copper','Copperplate','#284886','Keep the shaded strokes parallel. Release the nib as you enter each oval.','Slant & shade'],
 ['modern','Modern calligraphy','#94365b','Let one letter drop below the baseline. Bring its neighbour back up.','Bounce & rhythm'],
 ['deva','Devanagari lettering','#aa4316','Study the क. Trace the headline, then follow the curve around the stem.','शिरोरेखा · Headline'],
 ['type','Experimental typography','#573c92','Split a letter into solid shapes. Leave enough space for the eye to reconnect them.','Shape & counter'],
 ['press','Letterpress','#23413d','Look at the white space inside the letter. Compare the edges of two ink impressions.','Ink & impression'],
 ['flora','Botanical lettering','#347041','Start with the main stem. Grow each leaf along the curve of the letter.','Stem & flourish']
].map(([id,name,ink,prompt,lesson],i)=>({id,name,ink,prompt,lesson,number:'0'+(i+1)}))

const line=(d,w=2)=><path d={d} fill="none" stroke="currentColor" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round"/>
export function Glyph({id}){
 switch(id){
 case 'brush':return <><path d="M14 75Q36 24 49 17Q57 12 63 17L54 21Q44 32 22 81L20 76L15 83ZM55 19Q42 85 68 80Q74 79 87 61Q70 79 66 68Q63 58 66 13L61 18Z"/><path d="M9 61Q39 45 91 46L81 49L87 50Q48 53 7 68L16 62Z"/>{line('M10 80L34 37M69 22Q64 53 70 63',1.3)}</>
 case 'copper':return <>{line('M51 69C14 91 17 13 68 14C96 15 61 49 45 43C19 34 21 3 45 10M68 52C105 33 86 89 40 85C-4 81 37 53 45 64C50 72 29 78 32 62',1.7)}<path d="M71 14C43 3 9 69 34 72C23 64 62 12 71 14M51 42C94 40 90 82 44 85C76 82 82 45 51 42"/></>
 case 'modern':return <>{line('M4 66C30 65 83 1 58 12C46 16 16 78 35 77C45 76 67 34 70 47C74 56 49 104 96 57',2.7)}<path d="M60 11C37 16 9 92 39 77C25 81 60 15 60 11M69 44C78 46 38 92 69 78C56 77 88 41 69 44"/></>
 case 'deva':return <path d="M8 16H92V24H55V49C69 34 91 42 89 61Q88 74 75 79L70 72C95 60 75 36 55 59V86H46V69C27 82 9 70 11 52C12 38 26 32 39 37L37 45C12 39 13 80 46 59V24H8Z"/>
 case 'type':return <><path d="M10 84L47 10V48L31 84ZM56 16L93 84H72L56 53Z"/><circle cx="49" cy="73" r="12"/>{line('M12 20H30M21 11V29M77 29L89 17',2.6)}</>
 case 'press':return <><path fillRule="evenodd" d="M16 13H84L86 40H79Q76 19 60 20V75Q60 80 72 80V87H28V80Q40 80 40 75V20Q24 19 21 40H14ZM46 19V78H48V19Z"/><circle cx="23" cy="56" r="4"/><circle cx="77" cy="56" r="4"/></>
 case 'flora':return <>{line('M10 88Q42 78 61 14M24 81Q77 81 87 40M38 69Q16 61 17 37M51 49Q80 38 76 18',2.7)}<path d="M60 15Q57 3 75 3Q74 15 60 15M53 34Q32 34 35 10Q55 19 53 34M45 57Q28 54 29 34Q45 38 45 57M49 76Q34 62 64 51Q64 67 49 76M62 73Q73 53 94 66Q84 80 62 73M18 51Q2 50 6 28Q20 34 18 51M74 30Q76 14 94 17Q92 34 74 30M83 49Q74 31 95 33Q97 47 83 49M32 80Q54 73 58 94Q36 96 32 80"/>{line('M21 90Q48 71 56 31',1.3)}</>
 }
}
export function Seal({tech:t}){
 const i=techniques.indexOf(t)
 const outline=[
 'M100 7a93 93 0 1 1 0 186a93 93 0 1 1 0-186',
 'M100 7C202 7 202 193 100 193S-2 7 100 7',
 'M8 76C8 -13 192 -13 192 76V178H8Z',
 'M100 4L182 48V152L100 196L18 152V48Z',
 'M46 9H154L191 46V154L154 191H46L9 154V46Z',
 'M13 13H187V187H13Z',
 'M100 5Q117 5 129 18Q167 14 171 48Q204 66 184 100Q204 134 171 152Q167 186 129 182Q100 208 71 182Q33 186 29 152Q-4 134 16 100Q-4 66 29 48Q33 14 71 18Q83 5 100 5Z'
 ][i]
 return <svg className="ts-seal" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" style={{color:t.ink}} aria-hidden="true">
  <g fill="none" stroke="currentColor"><path d={outline} strokeWidth="5"/><path d={outline} transform="translate(8 8) scale(.92)" strokeWidth="1.6"/>
   <path d="M48 135H152M48 55H152" strokeWidth="2"/></g>
  <g fill="currentColor" textAnchor="middle" fontFamily="monospace" fontWeight="bold" fontSize="14">
   <text x="100" y="47" letterSpacing="2">TS · {t.number}</text>
   <text x="100" y="153" fontSize={i===4?11:13}>{['BRUSH','COPPER','MODERN','NAGARI','EXPERIMENT','PRESS','FLORA'][i]}</text>
   <g transform="translate(60 55) scale(.8)"><Glyph id={t.id}/></g>
   <path d="M40 88l3 7 7 3-7 3-3 7-3-7-7-3 7-3zM160 88l3 7 7 3-7 3-3 7-3-7-7-3 7-3z"/>
  </g>
 </svg>
}
