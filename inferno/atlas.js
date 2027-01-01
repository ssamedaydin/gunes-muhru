// Only the current run is passed in. No local player data or settings are read here.
const sheet = `
dialog.ark-atlas{position:fixed;inset:0;margin:auto;isolation:isolate;box-sizing:border-box;overflow:hidden;width:min(951px,96vw);max-width:none;max-height:94vh;max-height:94dvh;color:#efdabc;background:linear-gradient(115deg,#28201a,#100f10 33%,#221812 90%,#130f10);padding:5px;border:1px solid #ba8547;box-shadow:0 15px 90px #000,inset 0 0 27px #040307;outline:1px solid #281c13;outline-offset:1px;font:17px alegreya,sans-serif;touch-action:pan-y}
dialog.ark-atlas[open]{display:flex;flex-direction:column}
.ark-atlas::backdrop{background:#060408bb;backdrop-filter:blur(4px)}
.ark-atlas *{box-sizing:border-box;touch-action:pan-y}
.ark-atlas button{font:inherit;background:none;cursor:pointer;color:inherit;border:0;outline-offset:2px}
.ark-atlas button:focus-visible{outline:2px solid #f0c282}
.ark-atlas .at-head,.ark-atlas .at-foot{display:flex;align-items:center;gap:20px;flex:none;border:1px solid #604227;padding:13px 20px}
.ark-atlas .at-rubric{font:700 10px Georgia;letter-spacing:3px;color:#d0a469}
.ark-atlas h2{font:700 31px/1.1 grenze,Georgia;margin:4px 0 0;color:#ffebbe}
.ark-atlas .at-stats{display:flex;align-items:center;gap:21px;margin-left:auto}
.ark-atlas .at-stat{display:flex;align-items:center;gap:6px;white-space:nowrap}
.ark-atlas .at-stat svg{width:21px;height:23px;color:#d49f5d}
.ark-atlas .at-stat b{font:700 19px grenze,Georgia;color:#ffdf9b}
.ark-atlas .at-exit{width:34px;height:34px;background:#160f0a;border-radius:50%;border:1px solid #926535;display:grid;place-items:center;color:#ffd895;font:25px Georgia;box-shadow:inset 0 0 0 3px #2e1f13}
.ark-atlas .at-paper{position:relative;min-height:0;overflow-y:auto;overscroll-behavior:contain;scrollbar-color:#77522a #0e0c0b;border-inline:1px solid #604227}
.ark-atlas .at-map{position:relative;isolation:isolate;background:radial-gradient(ellipse at 48% 30%,#332a1faa,transparent 76%),radial-gradient(ellipse at 77% 88%,#461c13,transparent 36%),#14120f;box-shadow:inset 0 0 58px 4px #030206}
.ark-atlas .at-chart{width:100%;height:100%;display:block;position:absolute;inset:0;pointer-events:none}
.ark-atlas .at-stop{position:absolute;padding:0;z-index:2;width:21%;height:56px;transform:translate(-50%,-50%);display:flex;justify-content:center;align-items:center;overflow:visible;font-family:grenze,serif;color:#ffe4a8;text-align:center}
.ark-atlas .at-stop:disabled{opacity:1;cursor:default;filter:none}
.ark-atlas .at-stop:not(:disabled):hover{filter:brightness(1.25)}
.ark-atlas .at-stop .at-medal{position:relative;width:46px;height:46px;border-radius:50%;display:grid;place-items:center;box-shadow:0 2px 9px #050403,0 0 0 2px #211308,0 0 0 3px #805e34,inset 0 0 0 3px #281b0d;border:1px solid #fed99b;background:radial-gradient(#614017,#180d0a);transition:transform .18s}
.ark-atlas .at-stop:not(:disabled):hover .at-medal{transform:translateY(-2px) scale(1.1)}
.ark-atlas .at-medal>svg{width:29px;height:29px;filter:drop-shadow(0 1px 2px #000)}
.ark-atlas .at-stop.unseen{color:#b7ab98}
.ark-atlas .at-stop.unseen .at-medal{background:radial-gradient(#302c29,#0e0d0e);border-color:#847868;box-shadow:0 2px 9px #050403,0 0 0 3px #1b1815,inset 0 0 0 3px #1a1614}
.ark-atlas .at-label{position:absolute;top:calc(50% + 28px);white-space:nowrap;font:700 clamp(14px,2vw,19px)/1.12 grenze,Georgia;padding:2px 10px 3px;text-shadow:0 2px 3px #080401,0 0 3px #070300;background:linear-gradient(90deg,transparent,#100c09da 10% 90%,transparent);pointer-events:auto}
.ark-atlas .at-current .at-label{color:#fff3c7}
.ark-atlas .at-current .at-medal{background:radial-gradient(#c16a23,#572509 68%);color:#fff3b9;border-color:#fff0a1;box-shadow:0 0 0 2px #42240f,0 0 0 3px #e3ae54,0 0 23px 6px #ff7106ac,inset 0 0 8px #ffbd44}
.ark-atlas .at-current .at-medal:before{content:'';position:absolute;inset:-7px;border-radius:100%;border:1px solid #ffc96e;animation:at-current 2.8s ease-out infinite}
@keyframes at-current{0%{transform:scale(.9);opacity:1}95%,100%{transform:scale(1.36);opacity:0}}
@media(prefers-reduced-motion:reduce){.ark-atlas .at-current .at-medal:before{animation:none}}
.ark-atlas .at-pick{position:absolute;right:-10px;bottom:0;display:grid;place-items:center;background:#1b100a;border-radius:100%;color:#cb9460;border:1px solid #a57741;width:20px;height:20px}
.ark-atlas .at-pick svg{width:15px;height:15px}
.ark-atlas .at-pick.collected{background:#ffdb88;color:#221505;border-color:#573214}
.ark-atlas .at-here{position:absolute;bottom:calc(50% + 33px);text-transform:uppercase;letter-spacing:1.8px;font:bold 9px Georgia;color:#fff1b4;padding:3px 8px;background:linear-gradient(90deg,transparent,#5d2602,#351708,transparent);text-shadow:0 1px 3px #000}
.ark-atlas .at-finds:not([hidden]){display:flex;align-items:center;gap:14px;padding:9px 14px;flex:none;max-height:27dvh;overflow-y:auto;background:linear-gradient(100deg,#392510,#1a140f 48%,#251b13);border:1px solid #604227;border-bottom:0}
.ark-atlas .at-finds h3{flex:none;margin:0;font:700 18px/1.1 grenze,Georgia;color:#ffdc94}
.ark-atlas .at-finds ul{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));flex:1;gap:5px 10px;margin:0;padding:0;list-style:none}
.ark-atlas .at-finds li{display:flex;align-items:center;gap:5px;line-height:1.15;font-size:15px;overflow-wrap:anywhere;color:#ffedc4}
.ark-atlas .at-finds svg{width:17px;height:17px;flex:none;color:#f5b961}
.ark-atlas .at-finds .missing,.ark-atlas .at-finds .missing svg{color:#beab92}
.ark-atlas .at-foot{justify-content:space-between;color:#ddc7a4;gap:8px;font-size:16px;padding-block:10px;min-height:58px;line-height:1.08}
.ark-atlas .at-foot button{flex:none;padding:8px 11px;border:1px solid #71502c;background:#1c120c;color:#f2cd91;font:700 17px/1.06 grenze,Georgia}
.ark-atlas .at-foot .at-primary{background:linear-gradient(#784721,#3b1e0d);border-color:#d89e5a}
.ark-atlas .at-foot .at-warning{margin-right:auto;color:#ffcf90}
@media(min-width:701px) and (max-height:620px){
 .ark-atlas .at-head{padding:6px 14px}.ark-atlas .at-rubric{display:none}.ark-atlas h2{font-size:24px}
 .ark-atlas .at-foot{min-height:36px;padding:5px 12px}
}
@media(max-width:700px){
 dialog.ark-atlas{width:min(460px,96vw);max-height:97dvh;padding:3px}
 .ark-atlas .at-head{padding:9px 12px;gap:7px;flex-wrap:wrap}
 .ark-atlas .at-head h2{font-size:26px}.ark-atlas .at-rubric{font-size:9px}
 .ark-atlas .at-stats{order:3;width:100%;justify-content:space-between;gap:4px}
 .ark-atlas .at-stat{font-size:15px;gap:4px}.ark-atlas .at-stat b{font-size:16px}
 .ark-atlas .at-stat svg{width:16px;height:18px}.ark-atlas .at-exit{margin-left:auto}
 .ark-atlas .at-stop{width:45%;height:43px}
 .ark-atlas .at-medal>svg{width:23px;height:23px}
 .ark-atlas .at-stop .at-medal{width:38px;height:38px}.ark-atlas .at-label{top:calc(50% + 23px);font-size:clamp(14px,4.5vw,17px)}
 .ark-atlas .at-here{bottom:calc(50% + 24px);font-size:8px}
 .ark-atlas .at-finds:not([hidden]){display:block;padding:6px 10px}
 .ark-atlas .at-finds h3{margin-bottom:5px;font-size:16px}
 .ark-atlas .at-finds ul{grid-template-columns:repeat(2,minmax(0,1fr))}
 .ark-atlas .at-finds li{font-size:14px}
 .ark-atlas .at-foot{padding:7px 9px;font-size:14px;min-height:50px}
 .ark-atlas .at-foot button{padding:8px 7px;font-size:15px}
}
@media(max-height:410px){
 .ark-atlas .at-rubric{display:none}.ark-atlas .at-head{padding:4px 9px}
 .ark-atlas .at-stat{font-size:14px}.ark-atlas .at-stat b{font-size:16px}
}
`

const glyphs = {
  gate:'M4 21V10a8 8 0 0116 0v11z M8 21V10a4 4 0 018 0v11 M2 12h5m10 0h5',
  ash:'M6 18L11 8h2l5 10M4 18h16M2 21h20 M7 5l2-3m7 3-1-3m-3 4V2M4 11l2-2m12 0 2 2',
  tomb:'M3 21h18M6 21V9a6 6 0 0112 0v12M12 6v10M9 10h6',
  chain:'M6 13l-2 2a4 4 0 005 6l5-5a4 4 0 00-1-6 M18 11l2-2a4 4 0 00-5-6l-5 5a4 4 0 001 6M9 15l6-6',
  forge:'M2 7h20l-4 6h-4v3l5 4H5l5-4v-3H7z M10 4l-1-2m5 2 1-2',
  altar:'M4 11h16l-2 4H6zM9 15v3l-4 3h14l-4-3v-3M12 2l3 4-3 4-3-4z',
  flame:'M12 22C2 22 2 12 7 7c0 3 1 4 2 4 0-5 4-6 3-10 6 4 4 8 5 11l2-3C23 17 18 22 12 22zM12 22q-6-3 1-9 4 6-1 9',
  stairs:'M2 20v-4h5v-4h5V8h5V4h5v16z',
  crown:'M3 6l5 6 4-9 4 9 5-6-3 12H6zM6 21h12M12 11l1 2-1 2-1-2z',
  treasure:'M3 20V9q0-5 5-5h8q5 0 5 5v11zM3 11h7m4 0h7M10 9h4v5h-4zM7 5v14m10 0V5',
  shrine:'M3 9l9-7 9 7zM6 9v9m12-9v9M4 18h16M2 21h20M12 10l2 3-2 3-2-3z',
  room:'M2 12L12 2l10 10-10 10zM8 12l4-4 4 4-4 4z',
  relic:'M12 2l8 7-8 13L4 9zM4 9h16M12 2L9 9l3 13 3-13z',
  seal:'M12 1l3 6 6-1-2 7 4 4-7 1-4 5-4-5-7-1 4-4-2-7 6 1zM15 12a3 3 0 11-6 0 3 3 0 116 0',
  yes:'M4 11l6 6L20 6'
}
const motifs=['gate','ash','tomb','chain','forge','altar','flame','stairs','crown','treasure','shrine']
const glyph=k=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"><path d="${glyphs[k]}"/></svg>`
// Lay out just the discovered branches. A new route should leave no vacant
// slot or path on either chart. Point indices stay equal to the room IDs.
function plan(narrow,visited){
  const east=visited.has(9),west=visited.has(10)
  const pts=[]
  if(narrow){
    const rows=east
      ? [[0,1],[9,2],[4,3]]
      : west ? [[0],[1,2],[4,3]] : [[0,1],[3,2],[4,5]]
    if(west)rows.push([5,10],[6,7],[8])
    else if(east)rows.push([5,6],[8,7])
    else rows.push([7,6],[8])
    rows.forEach((row,y)=>row.forEach((id,x)=>{
      pts[id]=[row.length===1?195:x?290:101,50+y*100]
    }))
    return {w:390,h:rows.length*100+20,pts}
  }
  pts.push([150,64],[east?412:450,64],[east?664:750,64],
    [east?638:750,222],[450,222],[west?209:150,222],
    [west?245:150,378],[west?490:450,378],[750,378])
  if(east)pts[9]=[795,152]
  if(west)pts[10]=[96,309]
  return {w:900,h:454,pts}
}
const repeat=(n,draw)=>Array.from({length:n},(_,i)=>draw(i)).join('')

function chart(layout,visited){
  const {w,h,pts}=layout
  let seed=119
  function rand(){seed=seed*16807%2147483647;return seed/2147483647}
  // Etched contour lines, buttresses, paving and pressure cracks are fixed for each scale.
  const lines=repeat(26,k=>{
    const x=k<14?0:w,y=(k%14)*h/13
    let d='M'+x+' '+y
    for(let i=0;i<32;i++)d+='l'+(x?-1:1)*w/32+' '+Math.round((rand()-.6)*24)
    return `<path d="${d}"/>`
  })
  const fissures=repeat(8,k=>{
    let d='M'+Math.round(rand()*w)+' '+(k%2?h:0)
    for(let i=0;i<10;i++)d+='l'+Math.round((rand()-.4)*46)+' '+Math.round((k%2?-1:1)*rand()*27)
    return `<path d="${d}" stroke-width="6" opacity=".11"/><path d="${d}" stroke-width="1" opacity=".65"/>`
  })
  const path=(idx)=>{
    const [x,y]=pts[idx], [a,b]=pts[idx===9?2:idx===10?5:idx-1]
    const horizontal=b===y
    const d=horizontal?`M${a} ${b}H${(a+x)/2-12}v-9h24v9H${x}`:
      `M${a} ${b}V${(b+y)/2+7}H${x}V${y}`
    const opacity=visited.has(idx)?1:.47
    const hot=visited.has(idx)?'#f2b75f':'#a49680'
    return `<g fill="none" opacity="${opacity}">
      <path d="${d}" stroke="#0a0808" stroke-width="23"/>
      <path d="${d}" stroke="#6c5031" stroke-width="19"/>
      <path d="${d}" stroke="#251b14" stroke-width="17"/>
      <path d="${d}" stroke="#684529" stroke-width="15" stroke-dasharray="1 7"/>
      <path d="${d}" stroke="${hot}" stroke-width="1.8" stroke-linecap="round" stroke-dasharray="${idx>8?'1 5':'4 5'}"/>
    </g>`
  }
  const chambers=pts.map(([x,y],i)=>{
    const sz=i===8?1.15:i>8?.82:1
    const col=visited.has(i)?'#aa7b3e':'#67563f'
    return `<g transform="translate(${x} ${y}) scale(${sz})" stroke="${col}" fill="#1e1711">
      <path d="M-24 -37H24L42 -19V19L24 37H-24L-42 19V-19Z" stroke-width="3"/>
      <path d="M-23 -32H23L37 -17V17L23 32H-23L-37 17V-17Z" fill="none"/>
      ${repeat(4,j=>`<path transform="rotate(${j*90})" d="M25 25h9v9h-9z M27 27h5v5h-5z"/>`)}
      <circle r="31" fill="none" stroke-dasharray="1 5.085" stroke-width="4"/></g>`
  }).join('')
  const compass=w<500?'':`<g stroke="#b38d52" transform="translate(64 157)" opacity=".55">
    <circle r="32" fill="none"/><circle r="28" stroke-width="3" stroke-dasharray="1 3" fill="none"/>
    ${repeat(8,i=>`<g transform="rotate(${i*45}) scale(${i%2?.6:1})"><path d="M-5 0L0 -43L5 0Z" fill="#211711"/><path d="M0 0V-43L5 0Z" fill="#b38d52"/></g>`)}
    <circle r="6" fill="#3c2314"/></g>`
  return `<svg class="at-chart" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">
    <g stroke="#977b55" fill="none" opacity=".10">${lines}</g>
    <g stroke="#e44f16" fill="none" opacity=".46">${fissures}</g>
    <g fill="#fed479">${repeat(180,()=>`<circle cx="${Math.floor(rand()*w)}" cy="${Math.floor(rand()*h)}" r="${.2+rand()*.8}" opacity="${rand()*.7}"/>`)}</g>
    ${compass}${pts.map((_,i)=>i?path(i):'').join('')}${chambers}</svg>`
}

export function createAtlas({onTravel,onReset,onClose}){
  const panel=document.createElement('dialog')
  panel.className='ark-atlas'
  panel.setAttribute('aria-label','Cehennem Zindanı haritası')
  panel.innerHTML=`<style>${sheet}</style><div class="at-head">
  <div><div class="at-rubric">ARKHAZAR · HARİTA</div><h2>Cehennem Zindanı</h2></div>
  <div class="at-stats"></div>
  <button type="button" class="at-exit" aria-label="Haritayı kapat" autofocus>×</button></div>
  <div class="at-paper"><div class="at-map"></div></div>
  <section class="at-finds" hidden><h3></h3><ul></ul></section><div class="at-foot"></div>`
  document.body.appendChild(panel)
  const paper=panel.querySelector('.at-paper'),map=panel.querySelector('.at-map'),foot=panel.querySelector('.at-foot')
  const seals=[0,4,5],relics=[9,10],narrow=matchMedia('(max-width:700px)')
  let state,claimed,visited,confirming=false
  function close(){
    if(!panel.open)return
    panel.close()
    confirming=false
    onClose?.()
  }
  function footer(confirm=false){
    confirming=confirm
    foot.innerHTML=confirm?`<span class="at-warning">Zindan ilerlemen sıfırlansın mı?</span><button type="button" data-act="cancel">Vazgeç</button><button type="button" class="at-primary" data-act="reset">Sıfırla</button>`:
      `<span>${state.finished?'Zindanı tamamladın. ':''}${visited.size===1?'Keşfettiğin odalara buradan dönebilirsin.':'Hızlı geçiş için keşfettiğin bir odayı seç.'}</span><button type="button" data-act="ask">Baştan başla</button>`
    if(confirm)foot.querySelector('button').focus()
  }
  function renderFinds(){
    const section=panel.querySelector('.at-finds')
    const list=section.querySelector('ul'),heading=section.querySelector('h3')
    const finds=state.finished&&Array.isArray(state.finds)?state.finds:[]
    section.hidden=!finds.length
    list.replaceChildren()
    heading.textContent=''
    if(section.hidden)return
    heading.textContent='Koleksiyon · '+finds.filter(f=>f.found).length+'/'+finds.length
    for(const item of finds){
      const row=document.createElement('li')
      if(!item.found)row.className='missing'
      row.innerHTML=glyph(item.found?'yes':'room')
      row.append(item.found?item.name:'???')
      list.append(row)
    }
    section.scrollTop=0
  }
  function render(){
    const layout=plan(narrow.matches,visited)
    const {pts,w,h}=layout
    map.style.height='clamp('+(narrow.matches?h-15:445)+'px,59dvh,'+(narrow.matches?h+80:520)+'px)'
    map.innerHTML=chart(layout,visited)
    const count=ids=>ids.filter(i=>claimed.has(i)).length
    const info=[['room','Oda',pts.slice(0,9).filter((_,i)=>visited.has(i)).length,9],['seal','Mühür',count(seals),3],['relic','Yadigâr',count(relics),2]]
    panel.querySelector('.at-stats').innerHTML=info.map(([icon,name,n,max])=>`<div class="at-stat">${glyph(icon)}${name}<b>${n}/${max}</b></div>`).join('')
    pts.forEach(([x,y],i)=>{
      const current=i===state.index,known=visited.has(i)
      const coin=seals.includes(i)?'seal':relics.includes(i)?'relic':null
      const button=document.createElement('button')
      button.type='button'
      button.className='at-stop '+(current?'at-current':known?'visited':'unseen')
      button.style.left=(x/w*100)+'%'
      button.style.top=(y/h*100)+'%'
      button.disabled=current||!known
      button.dataset.room=String(i)
      if(current)button.setAttribute('aria-current','location')
      const status=current?'Buradasın':known?'Hızlı geçiş':'Keşfedilmedi'
      const label=state.names[i]
      const item=coin?(coin==='seal'?' · Mühür':' · Yadigâr')+(claimed.has(i)?' alındı':' bekliyor'):''
      button.title=label+' · '+status+item
      button.setAttribute('aria-label',button.title)
      button.innerHTML=`<span class="at-medal">${glyph(motifs[i])}${coin?`<span class="at-pick ${claimed.has(i)?'collected':''}">${glyph(claimed.has(i)?'yes':coin)}</span>`:''}</span><span class="at-label"></span>${current?'<span class="at-here">BURADASIN</span>':''}`
      button.querySelector('.at-label').textContent=label
      map.appendChild(button)
    })
    paper.scrollTop=pts[state.index][1]/h*map.clientHeight-paper.clientHeight/2
  }
  function open(next){
    state=next
    claimed=new Set(state.claimed)
    visited=new Set([...state.visited,state.index])
    if(!panel.open)panel.showModal()
    footer()
    renderFinds()
    render()
  }
  narrow.addEventListener('change',()=>{if(panel.open)render()})
  function cancelReset(){
    footer()
    foot.querySelector('button').focus()
  }
  panel.addEventListener('cancel',e=>{e.preventDefault();if(confirming)cancelReset();else close()})
  panel.addEventListener('keydown',e=>{
    e.stopPropagation()
    if(!e.repeat&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&e.key.toLowerCase()==='m')close()
  })
  panel.addEventListener('click',e=>{
    const button=e.target.closest('button')
    if(e.target===panel){
      const box=panel.getBoundingClientRect()
      if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)close()
    }
    if(!button||button.disabled)return
    if(button.classList.contains('at-exit'))return close()
    if(button.dataset.act==='ask')return footer(true)
    if(button.dataset.act==='cancel')return cancelReset()
    if(button.dataset.act==='reset'&&confirming){close();onReset();return}
    const i=Number(button.dataset.room)
    if(visited.has(i)&&i!==state.index){close();onTravel(i)}
  })
  return {open,close,isOpen:()=>panel.open}
}
