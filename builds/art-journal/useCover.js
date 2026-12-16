import {useLayoutEffect,useRef} from 'react'
import {gsap} from 'gsap'

// Keep the page block on the table. The board rotates around its inner edge.
// Use the same angle for the moving shadow and the light on each face.
export function useCover(shut,setShut){
 const ref=useRef(null)
 useLayoutEffect(()=>{
  if(shut!=='opening'&&shut!=='closing')return
  const book=ref.current,opening=shut==='opening'
  const pose={p:opening?0:1}
  function draw(){
   const p=pose.p,angle=p*Math.PI,height=Math.sin(angle),reach=Math.cos(angle)
   const css=book.style
   css.setProperty('--hinge',-180*p+'deg')
   css.setProperty('--slide',-25*(1-p)+'%')
   css.setProperty('--shade',.2*height*Math.max(0,reach))
   css.setProperty('--sun',.22*height)
   css.setProperty('--reach',Math.max(.01,reach+.6*height))
   css.setProperty('--blur',1+17*height+'px')
   css.setProperty('--cast',Math.min(.8,Math.max(0,reach+.7*height)))
   css.setProperty('--landing',Math.max(0,-reach)*height)
  }
  draw()
  const tween=gsap.to(pose,{p:opening?1:0,duration:1.18,ease:'power1.inOut',onUpdate:draw,
   onComplete:()=>setShut(opening?false:'closed')})
  return ()=>tween.kill()
 },[shut,setShut])
 return ref
}
