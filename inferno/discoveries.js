// All searches are local to the knight. Never issue pathfinding commands for unknown locations.
export const curios=[
 {name:'Kül Yüzüğü',room:8,at:[940,458],item:'yakut-yuzuk',bonus:'Sonraki odalarda +40 can'},
 {name:'Kayıp Tılsım',room:1,at:[633,516],item:'usta-tilsimi',bonus:'Her yeni odada bir ek iksir'},
 {name:'Celladın Kemiği',room:3,at:[844,575],item:'eski-kemik',bonus:'Sonraki odalarda +8 vuruş gücü'},
 {name:'Sönmeyen Köz',room:6,at:[523,534],item:'kadim-oz',bonus:'Sonraki odalarda +6 vuruş gücü'}
]
let timer
const loot=document.getElementById('loot')
export function dismissLoot(){clearTimeout(timer);loot.hidden=true}
export function revealLoot(name,item,bonus,title='KOLEKSİYON'){
 dismissLoot()
 loot.querySelector('img').src='ui/'+item+'.webp'
 loot.querySelector('small').textContent=title
 loot.querySelector('strong').textContent=name
 loot.querySelector('span').textContent=bonus
 loot.hidden=false
 timer=setTimeout(dismissLoot,3850)
}
export function proximity(hero,index,scene,found,visited){
 const close=p=>Math.hypot(hero.x-p[0],(hero.y-p[1])*1.25)<157
 if(scene.side&&!visited.has(scene.branch)&&close(scene.side))return {room:scene.branch}
 const id=curios.findIndex((c,i)=>index===c.room&&!found.has(i)&&close(c.at))
 return id>=0?{id}:null
}
export function paintSearch(c,hero,age){
 if(age<0||age>1.03)return
 const f=age/1.03
 c.save();c.translate(hero.x,hero.y);c.scale(1,.8)
 c.globalCompositeOperation='lighter'
 const r=10+149*(1-(1-f)**2)
 const g=c.createRadialGradient(0,0,0,0,0,r)
 g.addColorStop(0,'#ffba4711');g.addColorStop(.7,'#ffb65721');g.addColorStop(.98,'#ffdb8188');g.addColorStop(1,'#fee4b900')
 c.fillStyle=g;c.globalAlpha=.85*(1-f);c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.fill()
 for(let i=0;i<54;i++){
  const a=i*2.399,p=r*(.75+.21*Math.sin(i*42))
  c.fillStyle='#ffdead';c.fillRect(Math.cos(a)*p,Math.sin(a)*p-f*i*.58,1.6,3.2)
 }
 c.restore()
}

