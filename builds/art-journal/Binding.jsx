import React from 'react'
import {Glyph} from './passport/Marks.jsx'
export const bindings={
 lettering:['#203cc1','#dcff48'],
 watercolour:['#f6e5c1','#d75c29'],
 sketching:['#212326','#f27648'],
 journal:['#fa502c','#f6adc4']
}
export function Board({book,cover}){
 const [cloth]=bindings[book.id]||[book.color]
 return <span className={'bind bind-'+book.id} style={{'--cloth':cloth,...cover&&art[cover]&&{backgroundImage:`linear-gradient(90deg,#0002,transparent 12%),url(${art[cover]})`,backgroundSize:'cover',backgroundPosition:'center'}}}>
  {book.id==='lettering'&&<svg className="bind-brush" viewBox="0 0 100 100" aria-hidden="true"><g fill="currentColor"><Glyph id="brush"/></g></svg>}
  <span className="bind-title">{book.title}</span>
  <span className="bind-sub">{book.id==='lettering'?'Passport':book.id==='watercolour'?'Colour studies':'Field notes'}</span>
  <span className="bind-name">Tina Singh</span>
 </span>
}
