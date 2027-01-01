import {spawn,prepareFoes} from './encounters.js'
import {paintAttacks,paintBurst} from './battle-fx.js'
import {paintMonster,paintCombatLabels,paintGuard} from './creatures.js'
import {paintProjectile} from './effects.js'
const distance=(a,b)=>Math.hypot(a.x-b.x,(a.y-b.y)*1.38)
const pt=a=>[a.x,a.y]
const $=id=>document.getElementById(id)
const set=(id,s)=>{const el=$(id);if(el.textContent!==s)el.textContent=s}
const attacksByBoss=[
 [],
 ['chain','slash','nova'],
 ['lava','nova','lava','slash'],
 ['meteor','chain','nova','meteor','lava']
]
const names={chain:'Zincir darbesi',slash:'Ezici darbe',nova:'Kül patlaması',lava:'Lav dalgası',meteor:'Göktaşı yağmuru'}
export function createBattle({hero,audio,tip,cut,chase,clear,defeat,profile={}}){
 const ranged=profile.cls==='okcu'||profile.cls==='kahin'
 const baseLife=Math.max(1,Math.round(profile.maxLife||200))
 const power=Math.max(1,Math.round(profile.power||39))
 const heavyPower=Math.round(power*57/39),guardPower=Math.round(power*58/39)
 let mobs=[],areas=[],sparks=[],text=[],target=null,boss=null,nav,clock=0,pending=null,swingAt=0,repathAt=0
 let life=baseLife,maxLife=baseLife,charges=2,bonus=0,shieldAt=-10,shieldReady=0,immune=0,combo=0
 const living=()=>mobs.filter(m=>m.hp>0)
 const nearest=()=>living().sort((a,b)=>distance(a,hero)-distance(b,hero))[0]
 const active=()=>mobs.some(m=>m.hp>0)
 const spark=(o,kind)=>sparks.push({x:o.x,y:o.y,kind,start:clock})
 const pop=(o,value,color)=>text.push({x:o.x,y:o.y-(o.height||110),value,color,start:clock})
 const aim=m=>{
  const d=distance(m,hero)||1
  hero.dx=(m.x-hero.x)/d;hero.dy=(m.y-hero.y)/d
 }
 function hud(){
  if($('vitals').hidden)$('vitals').hidden=false
  $('life').style.transform='scaleX('+life/maxLife+')'
  set('hp',life+' / '+maxLife)
  set('potions',''+charges)
  if($('drink').disabled!==!charges)$('drink').disabled=!charges
  if($('leader').hidden!==!(boss?.hp>0))$('leader').hidden=!(boss?.hp>0)
  if(boss?.hp>0){
   $('boss-life').style.transform='scaleX('+boss.hp/boss.max+')'
   set('boss-name',boss.name)
   set('boss-phase',boss.phase===2?'ÖFKE':'I. EVRE')
   set('boss-ability',boss.casting?names[boss.casting.kind]:boss.hp+' / '+boss.max)
  }
  if(active()){
   set('kind',boss?'BOSS  ·  '+(boss.phase===2?'II. EVRE':'I. EVRE'):'ÇATIŞMA  ·  '+living().length+' DÜŞMAN')
   set('objective',target?.hp>0?'Saldırı sürüyor':'Hedefe saldır')
  }
  const cooldown=Math.max(0,Math.ceil(shieldReady-clock))
  set('countdown',cooldown?String(cooldown):'')
  if($('guard').disabled!==(cooldown>0))$('guard').disabled=cooldown>0
  $('guard').classList.toggle('guarding',clock-shieldAt<1.8)
  $('vitals').classList.toggle('low',life<maxLife*.32)
  $('sword').classList.toggle('fighting',!!target)
 }
 async function load(i,nextNav,cleared,finds,t){
  clock=t;nav=nextNav
  const list=cleared?[]:spawn(i,nav)
  await prepareFoes(list)
  mobs=list;boss=mobs.find(m=>m.boss)
  areas=[];sparks=[];text=[];target=null;pending=null;combo=0
  immune=swingAt=repathAt=shieldReady=clock;shieldAt=clock-10
  maxLife=life=baseLife+(finds.includes(0)?40:0)
  charges=2+(finds.includes(1)?1:0)
  bonus=(finds.includes(2)?8:0)+(finds.includes(3)?6:0)
  hud()
 }
 function focus(m=nearest()){
  if(!m||!life)return
  target=m;repathAt=0;hud()
 }
 function cancel(){target=null}
 function pick(x,y){
  return living().sort((a,b)=>b.y-a.y).find(m=>{
   const h=m.height,w=Math.max(40,Math.min(h*.62,m.art[0].ratio*h*.47))
   return Math.abs(x-m.x)<w&&y>=m.y-h-20&&y<=m.y+19
  })
 }
 function hurt(m,n){
  if(!m.hp)return
  m.hp=Math.max(0,m.hp-n);m.flash=clock
  pop(m,'−'+n,n>44?'#ffcc65':'#fff4d8')
  if(m.hp){spark(m,'blood');return}
  m.fallen=clock
  spark(m,'death');audio.effect('kill')
  areas=areas.filter(a=>a.caster!==m||a.landed)
  if(target===m){target=null;chase(null)}
  if(!active()){
   target=null;pending=null;chase(null)
   clear()
  }
 }
 function drink(){
  if(!life||!charges)return
  if(life===maxLife){tip('Canın zaten dolu.');return}
  const n=Math.min(maxLife-life,95)
  life+=n;charges--;audio.chime();pop(hero,'+'+n,'#97ffa7');hud()
 }
 function guard(){
  if(clock<shieldReady||!life)return
  shieldAt=clock;shieldReady=clock+5.5
  audio.effect('dash');spark(hero,'block')
  for(const m of living())if(distance(m,hero)<185)hurt(m,guardPower+bonus)
  hud()
 }
 function plan(m){
  const angry=m.phase===2,seq=attacksByBoss[m.boss]
  const kind=seq?seq[m.cycle++%seq.length]:m.skill
  const wind=m.boss?(angry?.88:1.13):kind==='slash'?.64:.93
  const hit=clock+wind
  const impact=(x,y,r,extra=0,scale=1)=>{
   areas.push({kind,x,y,r,fromX:m.x,fromY:m.y,start:clock,hit:hit+extra,end:hit+extra+.76,caster:m,landed:false,
    dmg:Math.round(m.power*scale*(angry?1.16:1))})
  }
  if(kind==='nova')impact(m.x,m.y,172)
  else if(kind==='meteor'){
   impact(hero.x,hero.y,112)
   for(let k=0;k<(angry?5:3);k++){
    const a=k*2.4+m.cycle,dx=Math.cos(a)*179,dy=Math.sin(a)*118
    impact(hero.x+dx,hero.y+dy,95,k*.115,.8)
   }
  }else if(kind==='lava'&&m.boss){
   const a=Math.atan2((hero.y-m.y)*1.48,hero.x-m.x)
   for(let j=0;j<(angry?6:4);j++){
    const d=82+j*79
    impact(m.x+Math.cos(a)*d,m.y+Math.sin(a)*d*.675,99,j*.155)
   }
  }else{
   impact(hero.x,hero.y,m.boss?106:kind==='slash'?64:76)
   if(m.boss&&angry&&kind==='chain'){
    impact(hero.x-127,hero.y+42,82,.18,.75)
    impact(hero.x+127,hero.y-42,82,.18,.75)
   }
  }
  m.casting={kind,start:clock,hit};m.next=hit+(m.boss?(angry?.78:1.19):1.48)
 }
 function advance(m,dt){
  const d=distance(m,hero)
  if(!m.active){
   if(d>(m.boss?412:322))return
   m.active=true;m.next=clock+.33
   if(m.boss)audio.effect('roar')
  }
  if(m.boss&&m.hp<=m.max*.5&&m.phase===1){
   m.phase=2;audio.effect('roar');tip('Öfke evresi · Saldırılar hızlandı')
  }
  if(m.casting){
   if(clock>m.casting.hit+.34){m.casting=null;m.swing=clock}
   return
  }
  if(Math.abs(hero.x-m.x)>8)m.face=hero.x>m.x?-1:1
  if(d<=m.reach&&clock>=m.next){plan(m);return}
  if(d<(m.boss?122:m.reach*.76))return
  if(clock>=m.repath){
   m.paths=nav.route(pt(m),pt(hero));m.repath=clock+.35
  }
  const step=m.paths[0]
  if(!step)return
  const x=step[0]-m.x,y=step[1]-m.y,l=Math.hypot(x,y)
  if(l<2){m.paths.shift();return}
  const speed=Math.min(l,dt*m.speed*(m.phase===2?1.18:1))
  const u=m.x+x*speed/l,v=m.y+y*speed/l
  if(mobs.some(o=>o!==m&&o.hp&&Math.hypot(o.x-u,(o.y-v)*1.45)<63&&distance(m,o)>Math.hypot(o.x-u,(o.y-v)*1.38))){
   m.paths=[];return
  }
  m.x=u;m.y=v;m.walk+=speed;m.lastMove=clock
  if(speed===l)m.paths.shift()
 }
 function resolve(a){
  a.landed=true
  audio.effect(a.kind==='chain'?'chain':a.kind==='slash'?'dash':'eruption')
  if(immune>clock||Math.hypot(a.x-hero.x,(a.y-hero.y)/.65)>a.r)return
  immune=clock+.48
  if(clock-shieldAt<1.8){spark(hero,'block');pop(hero,'Blok','#b3ebff');return}
  life=Math.max(0,life-a.dmg);audio.effect('hurt')
  pop(hero,'−'+a.dmg,'#ff8b72');spark(hero,'blood')
  $('hurt').animate([{opacity:.62},{opacity:0}],{duration:410})
  if(!life){target=null;pending=null;defeat()}
 }
 function inRange(m,d){
  if(!ranged)return d<=(m.boss?146:115)
  if(d>305)return false
  // Keep shots inside the walkable corridor even on the switchbacks.
  const steps=Math.ceil(d/10)
  for(let i=1;i<steps;i++){
   const f=i/steps
   if(!nav.inside([hero.x+(m.x-hero.x)*f,hero.y+(m.y-hero.y)*f]))return false
  }
  return true
 }
 function attack(m,d){
  aim(m);cut();swingAt=clock+.655
  pending={m,at:clock+.235,heavy:++combo%3===0}
  if(!ranged)return
  const bow=profile.cls==='okcu',height=114+(hero.y-500)*.016
  pending.start=clock+(bow?.225:.195)
  pending.at=pending.start+Math.max(.085,d/1100)
  pending.x=hero.x+(hero.dx<0?-1:1)*height*(bow?.37:.4)
  pending.y=hero.y-height*(bow?.69:.76)
 }
 function update(t,dt){
  clock=t
  if(!life)return
  sparks=sparks.filter(s=>t-s.start<.72)
  text=text.filter(s=>t-s.start<.86)
  if(pending&&clock>=pending.at){
   const main=pending.m,boost=pending.heavy
   pending=null
   const n=(boost?heavyPower:power)+bonus
   for(const m of living())if(ranged?distance(m,main)<96:distance(m,hero)<(m.boss?184:152)){
    hurt(m,m===main?n:Math.ceil(n*.58))
   }
  }
  if(target){
   const d=distance(hero,target)
   if(inRange(target,d)){
    chase(null)
    if(clock>=swingAt)attack(target,d)
   }else if(clock>=repathAt){chase(pt(target));repathAt=clock+.26}
  }
  for(const m of living())advance(m,dt)
  areas=areas.filter(a=>a.end>clock)
  for(const a of areas)if(life&&!a.landed&&t>=a.hit)resolve(a)
  hud()
 }
 function draw(c,upper,unit,clean,sources){
  if(!upper)paintAttacks(c,areas,clock,false)
  const sorted=mobs.filter(m=>clock-m.fallen<.55).sort((a,b)=>a.y-b.y)
  for(const m of sorted)if((m.y>hero.y)===upper)paintMonster(c,m,clock,m===target,sources,hero)
  if(!upper)return
  if(clock-shieldAt<1.8)paintGuard(c,hero,clock-shieldAt)
  paintAttacks(c,areas,clock,true)
  if(ranged&&pending&&clock>=pending.start)paintProjectile(c,pending,clock,profile.cls)
  for(const s of sparks)paintBurst(c,s.x,s.y,clock-s.start,s.kind)
  if(!clean)paintCombatLabels(c,sorted,text,clock,unit)
 }
 return {active,focus,cancel,pick,update,load,guard,drink,draw,leader:()=>boss?.hp?boss:null}
}

