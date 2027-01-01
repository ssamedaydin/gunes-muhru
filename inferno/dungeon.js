import {createLights} from './light.js'
import {createAmbience} from './ambience.js'
import {loadKnight} from './knight.js'
import {paint} from './effects.js'
import {createBattle} from './battle.js'
import {curios,proximity,paintSearch,revealLoot,dismissLoot} from './discoveries.js'
import {paintProps} from './props.js'
import {scenes} from './rooms.js'
import {createAtlas} from './atlas.js'
import {navigation,dist} from './scenes.js'
import {connect} from './game-link.js'
const {profile,progress,send}=await connect()
const $=id=>document.getElementById(id)
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
const surface=$('world'),actors=$('actors'),ctx=actors.getContext('2d')
const keys=new Set(),audio=createAmbience(profile.volume/100),images=[]
const adventurer=document.createElement('div')
adventurer.id='adventurer'
adventurer.textContent=profile.name+' · Sv. '+profile.level
$('vitals').after(adventurer)
const attackLabel={muhafiz:'Kılıç savur',kahin:'Hilal fırlat',okcu:'Ok at',bicak:'Bıçak savur'}[profile.cls]
const weapon={kahin:'hilal-asasi',okcu:'zeytin-yayi',bicak:'ikiz-hancer'}[profile.cls]
if(weapon)$('sword').querySelector('img').src='../art/ekipman/'+weapon+'.webp'
const hero={x:0,y:0,dx:1,dy:0,action:0,moving:false,step:0}
let lights,plain,draw,scene,index,nav,path=[],t=0,hit=-1,trigger=-20,torch=1,lamp=true,muted=true
let view=[0,0,1672,941],cx=836,cy=470,unit,token=0,ready=false,stick=null,zoom=1.31
let w=0,h=0,display=1,quality=1,bad=0,manualZoom=false
try{lights=createLights(surface)}catch(e){console.error(e)}
if(!lights){
  surface.hidden=true
  const bg=document.createElement('canvas');surface.after(bg)
  plain=bg.getContext('2d')
}
function resize(){
 w=innerWidth;h=innerHeight
 display=Math.min(2,devicePixelRatio,Math.sqrt(3400000/(w*h)))
 actors.width=w*display;actors.height=h*display
 const base=plain?.canvas||surface
 const q=Math.min(display,Math.sqrt(2180000/(w*h)))*quality
 base.width=Math.round(w*q);base.height=Math.round(h*q)
 unit=Math.max(w/1672,h/941)*(w/h<1?1.04+(zoom-1)*.25:zoom)
}
window.addEventListener('resize',resize);resize()
function position(dt,snap){
 // Keep the full silhouette of the guardian in the opening shot.
 const boss=battle.leader()
 const desired=boss&&!manualZoom&&w>=h?Math.min(zoom,1.065+.245*clamp(1-(Math.hypot(hero.x-boss.x,hero.y-boss.y)-160)/420,0,1)):zoom
 const framing=Math.max(w/1672,h/941)*(w<h?1.04+(desired-1)*.25:desired)
 unit+=(framing-unit)*(snap?1:1-Math.exp(-dt*2.3))
 const vw=w/unit,vh=h/unit
 const k=snap?1:1-Math.exp(-dt*5)
 const destX=clamp(836+(hero.x-836)*.86,vw/2,1672-vw/2)
 let destY=470.5+(hero.y-530)*.86
 if(boss&&!manualZoom&&w>=h){
  const top=boss.y-boss.height-(h<490?78:110)/unit
  destY=Math.max(hero.y-vh*.5+45/unit,Math.min(destY,top+vh*.5))
 }
 destY=clamp(destY,vh/2,941-vh/2)
 cx+=(destX-cx)*k;cy+=(destY-cy)*k
 cx=clamp(cx,vw/2,1672-vw/2);cy=clamp(cy,vh/2,941-vh/2)
 view=[cx-vw/2,cy-vh/2,vw,vh]
}
const lightingPreset=0
const romans=['I','II','III','IV','V','VI','VII','VIII','IX']
const seals=[0,4,5],relics=[9,10]
let gateArmed=true,visited=new Set([0]),stages={},resume=0,goal=null,markers=[],primary,finalAt=Infinity
let cleared=new Set(),found=new Set(),searchTime=-10,warm=false
const journal=()=>curios.map(({name},i)=>({name,found:found.has(i)}))
const battle=createBattle({
 hero,audio,tip,profile,
 cut(){hit=t;audio.strike()},
 chase(point){path=point?nav.route([hero.x,hero.y],point):[]},
 clear(){
  cleared.add(index);save();showObjectives()
  tip(({3:'Cellat yenildi. Zincirleri kır.',6:'Lav Yutan yenildi. Vanayı çevir.',8:'Azrûn yenildi. Tahtı mühürle.'})[index]||'Oda temizlendi')
 },
 defeat(){
  stop();$('loss').hidden=false;$('retry').focus()
 }
})
const finished=i=>!!scenes[i]?.tasks.length&&stages[i]===scenes[i].tasks.length
const count=group=>group.filter(finished).length
if(progress){
  for(const i of progress.seen)if(Number.isInteger(i)&&scenes[i]){
   visited.add(i)
   const n=progress.tasks?.[i]
   if(Number.isInteger(n))stages[i]=clamp(n,0,scenes[i].tasks.length)
  }
  for(const i of progress.cleared||[])if(visited.has(i))cleared.add(i)
  for(const i of progress.found||[])if(Number.isInteger(i)&&curios[i])found.add(i)
  if(visited.has(progress.room))resume=progress.room
}
function save(){
 send({type:'save',progress:{room:index,seen:[...visited],tasks:stages,cleared:[...cleared],found:[...found]}})
}
function leave(){
 stop()
 audio.pause(true)
 send({type:'exit'})
}
$('leave').onclick=leave
const paused=()=>atlas.isOpen()||!$('finish').hidden||!$('loss').hidden
function stop(){
 release();path=[];goal=null;hero.moving=false;battle.cancel()
 $('quest').classList.remove('enroute')
 for(const m of markers)m.el.classList.remove('walking')
}
const atlas=createAtlas({
 onTravel:i=>{if(visited.has(i))enter(i)},
 onReset:()=>{visited=new Set([0]);stages={};found.clear();cleared.clear();enter(0)},
 onClose:()=>{prev=performance.now();release()}
})
function openMap(){
 if(!ready||paused()||finalAt!==Infinity)return
 stop()
 atlas.open({index,names:scenes.map(x=>x.name),visited:[...visited],claimed:[...visited].filter(finished),finished:finished(8),finds:journal()})
}
$('map').onclick=openMap
$('retry').onclick=()=>{$('loss').hidden=true;enter(index)}
$('explore').onclick=()=>{
 $('finish').hidden=true;release();showObjectives()
 tip('Fener parladığında çevreyi ara. Haritayla odalara dönebilirsin.')
}
$('chart').onclick=()=>{$('finish').hidden=true;openMap()}
function celebrate(){
 stop();finalAt=Infinity
 $('tally').textContent='9 oda  ·  3 boss  ·  3 mühür'
 $('finish').hidden=false;$('explore').focus()
}
const signs={
  next:'M5 20V9a7 7 0 0 1 14 0v11M2 20h7m6 0h7M8 12h8m-4-4 4 4-4 4',
  back:'M20 12H4m7-7-7 7 7 7',
  side:'M5 20V9a7 7 0 0 1 14 0v11M2 20h20M12 7l3 5-3 4-3-4z',
  seal:'M12 1l5 11-5 11-5-11zM1 12l7-4m-7 4 7 4m15-4-7-4m7 4-7 4',
  chest:'M3 19V9a5 5 0 0 1 5-5h8a5 5 0 0 1 5 5v10H3zM3 10h18m-9 0v4',
  chain:'M3 21l6-6m-5-3 8 8m-5-5L17 3l5-1-1 5-12 10'
}
function mark(kind,point,label,caption,icon,room){
 const el=document.createElement('button')
 el.className='pin';el.dataset.kind=kind;el.title=label;el.setAttribute('aria-label',label)
 el.innerHTML='<i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+signs[icon]+'"/></svg></i><span></span>'
 el.lastChild.textContent=caption
 $('signs').append(el)
 const marker={el,point:point.slice(0,2),kind,label,room}
 el.onclick=()=>walk(marker)
 markers.push(marker)
 return marker
}
function showObjectives(){
 $('signs').replaceChildren();markers=[];primary=null
 const busy=battle.active()
 const task=scene.tasks[stages[index]||0],side=index>8
 let type='SONRAKİ ODA'
 if(busy){
  type='ÇATIŞMA'
  primary={kind:'fight',label:'Hedefe saldır'}
 }else if(task){
  const icon=side?'chest':index===3?'chain':'seal'
  const labels=['Güneş mührü','','','Zincir',stages[4]?'Kor mührü':'Kızgın örs',stages[5]===2?'Kan mührü':'Adak taşı',stages[6]?'Taş kilit':'Vana','Üç mühür',stages[8]?'Taht':'Taht bağı','Sandık','Köz Kalbi']
  primary=mark('task',task,task[2],labels[index],icon)
  type=side?'GİZLİ ODA':index===8?'SON AYİN':'HEDEF'
  if(scene.tasks.length>1)type+='  ·  '+((stages[index]||0)+1)+' / '+scene.tasks.length
 }else if(scene.exit){
  primary=mark('next',scene.exit,scenes[index+1].name,scenes[index+1].name,'next',index+1)
 }
 if(!busy&&scene.side&&visited.has(scene.branch))mark('side',scene.side,scenes[scene.branch].name,scenes[scene.branch].name,'side',scene.branch)
 if(index>0){
  const prevIndex=scene.parent??(index-1)
  const back=mark('back',scene.start,scenes[prevIndex].name,'Geri','back',prevIndex)
  if(!primary){primary=back;type='YADİGÂR ALINDI'}
 }
 if(!busy&&finished(8)&&!side){
  type='KEŞİF'
  primary={kind:'search',label:'Çevreyi ara'}
 }
 if(primary.el)primary.el.classList.add('current')
 $('sword').title=busy?'En yakın düşmana saldır (Boşluk)':attackLabel+' (Boşluk)'
 $('sword').setAttribute('aria-label',$('sword').title)
 $('quest').title=busy?'En yakın düşmana saldır (E)':primary.kind==='search'?'Çevreyi ara (E)':'Hedefe yürü ve etkileşime geç (E)'
 $('quest').classList.remove('enroute')
 $('kind').textContent=type
 $('objective').textContent=primary.label
 $('seal-count').setAttribute('aria-label',count(seals)+' / 3 mühür')
 Array.from($('seal-count').children).forEach((e,n)=>e.classList.toggle('on',finished(seals[n])))
}
function sensing(){
 const canSearch=primary?.kind==='search'
 const close=canSearch&&proximity(hero,index,scene,found,visited)
 if(!!close!==warm){
  warm=!!close
  $('lantern').classList.toggle('warm',warm);$('quest').classList.toggle('warm',warm)
  if(warm)audio.chime()
 }
 if(canSearch){
  const n=count(relics)+found.size
  const info='KEŞİF  ·  '+n+'/6'
  const label=warm?'İzi incele':n===6?'Keşif tamamlandı':'Çevreyi ara'
  if($('kind').textContent!==info)$('kind').textContent=info
  if($('objective').textContent!==label)$('objective').textContent=label
 }
 return close
}
function search(){
 if(t-searchTime<.65)return
 stop();searchTime=t
 const close=sensing()
 if(!close){
  if(count(relics)+found.size===6)return openMap()
  tip('Burada iz yok. Başka bir yeri ara.');return
 }
 audio.effect('secret')
 if(close.room!==undefined)return enter(close.room,index)
 const item=curios[close.id]
 found.add(close.id);save()
 revealLoot(item.name,item.item,item.bonus)
 sensing()
 if(count(relics)+found.size===6)tip('Tüm sırları keşfettin!')
}
function placeMarkers(){
 const small=w<680||h<490
 const busy=[]
 const px=(hero.x-view[0])*unit,py=(hero.y-view[1])*unit
 for(const m of markers){
  const [x,y]=m.point,side=m.kind==='back'
  const margin=side?32:Math.min(w*.22,small?65:90)
  let left=clamp((x-view[0])*unit,margin,w-margin)
  let top=clamp((y-view[1])*unit-(side?35:m.kind==='task'&&index===6?94:m.kind==='task'&&index===3?77:50),small?95:142,h-(small?110:141))
  const padding=small?73:101
  if(Math.abs(px-left)<padding&&py-top<117*unit+47&&py-top>-37){
   const side=px<w*.5?-1:1
   const away=px+padding*side
   left=away>margin&&away<w-margin?away:clamp(px-padding*side,margin,w-margin)
  }
  if(left>w-160&&w<681&&h>490)top=Math.min(top,h-196)
  if(busy.some(([x,y])=>Math.abs(left-x)<123&&Math.abs(top-y)<64))top+=top<h/2?68:-68
  busy.push([left,top])
  m.el.style.transform='translate3d('+Math.round(left)+'px,'+Math.round(top)+'px,0) translate(-50%,-50%)'
 }
}
function walk(m){
 if(!m||!ready||paused()||finalAt!==Infinity)return
 stop()
 if(m.kind==='fight'){battle.focus();return}
 if(m.kind==='search')return search()
 goal=m
 m.el.classList.add('walking')
 $('quest').classList.toggle('enroute',m===primary)
 const p=[hero.x,hero.y]
 path=nav.route(p,m.point)
 if(!path.length){stop();tip('Geçide biraz daha yaklaş.')}
}
$('quest').onclick=()=>walk(primary)
function perform(m){
 stop()
 if(battle.active()&&m.kind!=='back')return
 if(m.kind!=='task')return enter(m.room,index)
 const task=scene.tasks[stages[index]||0]
 if(!task)return
 if(index===7&&count(seals)!==3){tip('Önce üç mührü de bul.');return}
 if((index===3||index===4)&&t-hit>.56){hit=t;audio.strike()}
 scene.altar=m.point;scene.radius=task[5];trigger=t
 stages[index]=(stages[index]||0)+1
 audio.effect(task[4])
 if(index>8){
  revealLoot(index===9?'Kralın Tacı':'Köz Kalbi',index===9?'tuglu-migfer':'lider-yuregi','Yadigâr koleksiyonuna eklendi','YADİGÂR')
  if(count(relics)+found.size===6)tip('Tüm sırları keşfettin!')
 }else tip(task[3])
 save();showObjectives()
 if(index===8&&finished(8))finalAt=t+1.75
}
function loadScene(i){
 return images[i]??=(async()=>{const im=new Image();im.src=i?'depth'+i+'.webp':'level0.webp';await im.decode();return im})()
}
const wait=ms=>new Promise(r=>setTimeout(r,ms))
let noteTimer
function tip(msg){
 $('tip').textContent=msg;$('tip').classList.add('show')
 clearTimeout(noteTimer);noteTimer=setTimeout(()=>$('tip').classList.remove('show'),2300)
}
async function enter(i,from=-1){
 if(!scenes[i])return
 const id=++token,first=!scene
 ready=false;stop();dismissLoot();$('tip').classList.remove('show')
 $('veil').classList.remove('ready')
 $('veil').querySelector('p').textContent=scenes[i].name
 if(!first)audio.effect('gate')
 let im
 try{[im]=await Promise.all([loadScene(i),wait(first?0:390)])}
 catch(e){
  images[i]=null
  if(first)throw e
  ready=true;$('veil').classList.add('ready');tip('Kapı açılmadı. Tekrar dene.');return
 }
 if(id!==token)return
 const nextNav=navigation(scenes[i].path)
 try{
  await battle.load(i,nextNav,cleared.has(i),[...found],t)
 }catch(e){
  $('veil').querySelector('p').textContent='Savaş görselleri yüklenemedi. Sayfayı yenile.'
  send({type:'error'});console.error(e);return
 }
 if(id!==token)return
 index=i;scene={...scenes[i],radius:207,im};nav=nextNav;searchTime=-10
 $('drink').hidden=$('guard').hidden=false
 const start=from===scene.branch?scene.side:(from===i+1&&scene.exit)?scene.exit:scene.start
 gateArmed=start!==scene.exit
 ;[hero.x,hero.y]=nav.project(start)
 Object.assign(hero,{step:0,dx:hero.x>836?-1:1,dy:-.3,moving:false,action:0})
 trigger=-20;hit=-1;path=[];torch=lamp?1:0;finalAt=Infinity
 $('title').textContent=scene.name
 $('number').textContent=i>8?'GİZLİ ODA':romans[i]+' / IX'
 document.title=scene.name+' • ARKHAZAR'
 lights?.scene(im,scene,lightingPreset)
 audio.scene(scene.theme);audio.depth(i)
 visited.add(i);save();showObjectives();sensing()
 position(0,true);ready=true;render()
 $('veil').classList.add('ready')
 const next=scene.exit&&i<8?i+1:null
 for(let j=0;j<images.length;j++)if(j!==i&&j!==next)images[j]=null
 if(next)loadScene(next).catch(()=>{images[next]=null})
}
function release(){
 keys.clear();stick=null;$('joystick').style.display='none'
}
function attack(){
 if(!ready||paused())return
 if(battle.active()){stop();battle.focus();return}
 if(t-hit<.56)return
 hit=t;audio.strike()
 if(index===3&&primary?.kind==='task'&&dist([hero.x,hero.y],primary.point)<86)perform(primary)
}
function toggleLight(){
 lamp=!lamp;$('lantern').setAttribute('aria-pressed',lamp)
}
function toggleSound(){
 muted=!muted
 try{audio.enable(!muted)}catch{muted=true}
 $('sound').title=(muted?'Sesi aç':'Sesi kapat')+' (V)';$('sound').setAttribute('aria-label',$('sound').title)
 $('waves').setAttribute('d',muted?'M17 10l5 5m0-5l-5 5':'M16 8q4 4 0 8m3-11q7 7 0 14')
}
function toggleUI(){
 const hide=$('game').classList.toggle('clean')
 $('hide').title=(hide?'Arayüzü göster':'Arayüzü gizle')+' (H)';$('hide').setAttribute('aria-label',$('hide').title)
}
actors.addEventListener('wheel',e=>{
 if(paused())return
 manualZoom=true;zoom=clamp(zoom-e.deltaY*.001,1,1.82)
 resize();position(0,true)
},{passive:true})
$('sword').onclick=attack
$('guard').onclick=()=>{if(ready&&!paused())battle.guard()}
$('drink').onclick=()=>{if(ready&&!paused())battle.drink()}
$('sound').onclick=toggleSound
$('lantern').onclick=toggleLight
$('hide').onclick=toggleUI
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{tip('Tarayıcın tam ekranı desteklemiyor')}}
if(!document.fullscreenEnabled)$('full').style.display='none'
window.addEventListener('keydown',e=>{
 if(e.code==='Escape'&&!e.repeat&&!atlas.isOpen()&&!document.fullscreenElement){leave();return}
 if(!ready||paused()||e.ctrlKey||e.altKey||e.metaKey)return
 if(e.code==='Space'||e.code.startsWith('Arrow'))e.preventDefault()
 if(e.repeat)return
 const c=e.code
 if(c==='KeyF')toggleLight()
 if(c==='KeyQ')battle.guard()
 if(c==='KeyR')battle.drink()
 if(c==='KeyV')toggleSound()
 if(c==='KeyM'){openMap();return}
 if(c==='KeyE'){
  walk(primary)
 }
 if(c==='KeyH')toggleUI()
 if(c==='Space')attack()

 keys.add(c)
})
window.addEventListener('keyup',e=>keys.delete(e.code))
window.addEventListener('blur',release)
document.addEventListener('visibilitychange',()=>{release();audio.pause(document.hidden);prev=performance.now()})
actors.addEventListener('contextmenu',e=>e.preventDefault())
function go(x,y,select=true){
 if(select){
  const enemy=battle.pick(view[0]+x/unit,view[1]+y/unit)
  if(enemy){stop();battle.focus(enemy);return}
 }
 battle.cancel()
 if(goal)stop()
 const dest=[view[0]+x/unit,view[1]+y/unit]
 path=nav.route([hero.x,hero.y],dest)
}
actors.onpointerdown=e=>{
 if(!ready||paused()||stick)return
 if(e.button===2){attack();return}
 actors.setPointerCapture(e.pointerId)
 if(e.pointerType==='mouse')go(e.clientX,e.clientY)
 stick={x:e.clientX,y:e.clientY,id:e.pointerId,touch:e.pointerType!=='mouse',dx:0,dy:0,drag:false}
}
actors.onpointermove=e=>{
 if(stick?.id!==e.pointerId)return
 if(!stick.touch){if(e.buttons===1&&Math.hypot(e.clientX-stick.x,e.clientY-stick.y)>10)go(e.clientX,e.clientY,false);return}
 const dx=e.clientX-stick.x,dy=e.clientY-stick.y,d=Math.hypot(dx,dy)
 if(!stick.drag&&d<9)return
 stick.drag=true
 const j=$('joystick')
 j.style.cssText='display:block;left:'+stick.x+'px;top:'+stick.y+'px'
 stick.dx=dx/Math.max(32,d);stick.dy=dy/Math.max(32,d)
 j.firstChild.style.transform='translate('+stick.dx*32+'px,'+stick.dy*32+'px)'
}
actors.onpointerup=actors.onpointercancel=e=>{
 if(stick?.id!==e.pointerId)return
 if(stick.touch&&!stick.drag&&e.type==='pointerup')go(stick.x,stick.y)
 stick=null;$('joystick').style.display='none'
}
const key=(a,b)=>+(keys.has(a)||keys.has(b))
function move(dt){
 let dx=key('KeyD','ArrowRight')-key('KeyA','ArrowLeft'),dy=key('KeyS','ArrowDown')-key('KeyW','ArrowUp')
 if(stick?.drag){dx=stick.dx;dy=stick.dy}
 if(dx||dy){battle.cancel();path=[];if(goal){goal=null;$('quest').classList.remove('enroute');for(const m of markers)m.el.classList.remove('walking')}}
 const old=[hero.x,hero.y]
 if(path.length){
   dx=path[0][0]-hero.x;dy=path[0][1]-hero.y
 }
 const len=Math.hypot(dx,dy)
 const amount=dt*(hero.action?.24:1)*184/(1+.42*Math.abs(dy/(len||1)))
 if(path.length&&len<=amount){[hero.x,hero.y]=path.shift()}
 else if(len>.05){
   const target=[hero.x+dx/len*amount,hero.y+dy/len*amount]
   const next=path.length?target:nav.project(target)
   ;[hero.x,hero.y]=next
 }
 const d=dist(old,[hero.x,hero.y])
 hero.moving=d>.1
 if(hero.moving){
   hero.dx=(hero.x-old[0])/d;hero.dy=(hero.y-old[1])/d
   const cycle=Math.floor(hero.step/.47)
   hero.step+=d/126
   if(Math.floor(hero.step/.47)>cycle){
     audio.step()
   }
 }
 if(goal&&dist([hero.x,hero.y],goal.point)<(goal.kind==='task'?42:34)){perform(goal);return}
 if(t>=finalAt){celebrate();return}
 if(!gateArmed&&scene.exit){
  if(dist([hero.x,hero.y],scene.exit)>80)gateArmed=true
 }else if(!goal&&hero.moving&&primary?.kind==='next'&&dist([hero.x,hero.y],primary.point)<37){
  perform(primary)
 }
}
function render(){
 const flare=Math.exp(-Math.pow((hero.action-.49)/.14,2))
 const age=t-trigger,beat=clamp(age/1.2,0,1),charge=clamp(age*4,0,1)*clamp((5-age)*.5,0,1)
 if(lights)lights.draw(t,view,hero,torch,flare,charge,beat,scene.altar)
 else plain.drawImage(scene.im,...view,0,0,plain.canvas.width,plain.canvas.height)
 ctx.resetTransform();ctx.clearRect(0,0,actors.width,actors.height)
 const r=unit*display
 ctx.setTransform(r,0,0,r,-r*view[0],-r*view[1])
 placeMarkers()
 paintProps(ctx,scene,stages[index]||0,t,age)
 paintSearch(ctx,hero,t-searchTime)
 const clean=$('game').classList.contains('clean')
 battle.draw(ctx,false,unit,clean,scene.sources)
 paint(ctx,draw,scene,lightingPreset,hero,t,torch,flare,charge,beat,path.at(-1),[],!!plain)
 battle.draw(ctx,true,unit,clean,scene.sources)
}
let prev=performance.now(),samplesSeen=0
function frame(now){
 const dt=Math.min(.07,Math.max(0,(now-prev)*.001))
 prev=now
 if(ready&&!document.hidden&&!paused()){
   t+=dt;hero.action=t-hit<.54?(t-hit)/.54:0
   torch+=((lamp?1:0)-torch)*(1-Math.exp(-dt*7))
   move(dt)
   if(ready&&!paused()){battle.update(t,dt);sensing()}
   position(dt,false)
   if(ready)render()
   samplesSeen++
   if(samplesSeen>25&&quality>.71){
    bad=dt>.043?bad+1:Math.max(0,bad-1)
    if(bad>28){quality=.7;resize()}
   }
 }
 requestAnimationFrame(frame)
}
try{
 const start=resume
 const [art]=await Promise.all([loadKnight(profile.cls),loadScene(start)])
 draw=art
 await enter(start)
 if(!ready)throw new Error('Encounter unavailable')
 if(profile.sound&&profile.volume>0)toggleSound()
 send({type:'ready'})
 requestAnimationFrame(frame)
}catch(e){send({type:'error'});console.error(e)}


