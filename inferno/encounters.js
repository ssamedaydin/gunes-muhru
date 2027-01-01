// Feet positions in the room's world plane.
const mob=(name,sprite,hp,height,speed,power,skill='slash',reach=96)=>({name,sprite,hp,height,speed,power,skill,reach})
const bestiary={
  bones:mob('Kül Askeri','kemik-er',78,104,84,11),
  hound:mob('Kor Tazısı','tazi',94,84,142,14),
  guard:mob('Sürgün Şövalye','hisar-0',139,127,70,16,'chain',128),
  bat:mob('Mahzen Yarasası','yarasa',62,78,116,10,'bolt',238),
  spider:mob('Kan Örümceği','kizil-orumcek',105,81,86,12,'bolt',226),
  ghost:mob('Kül Hayaleti','golge-0',110,123,86,15,'bolt',263),
  sentry:mob('Taş Muhafız','hisar-1',178,135,73,19,'chain',160),
  knight:mob('Alev Süvarisi','lav-0',189,150,107,19,'lava',187),
  golem:mob('Kralın Celladı','mahzen-bekcisi',281,159,82,23,'chain',156),
  jailer:{...mob('Zincir Celladı','warden0',518,205,77,25,'chain',214),boss:1},
  beast:{...mob('Lav Yutan','warden1',661,171,99,29,'lava',212),boss:2},
  king:{...mob('Azrûn • Küllerin Hükümdarı','warden2',936,239,80,34,'meteor',260),boss:3}
}
const rooms=[
 [['bones',682,606],['bones',1063,510]],
 [['hound',911,624],['bat',695,528],['hound',416,403]],
 [['guard',681,625],['ghost',983,352],['bones',1144,554],['spider',617,347]],
 [['jailer',991,472]],
 [['bones',1085,630],['knight',755,574],['hound',473,414]],
 [['sentry',727,580],['ghost',999,384],['sentry',1202,590]],
 [['beast',622,602]],
 [['guard',646,606],['knight',932,494],['bat',1178,328],['guard',1318,247]],
 [['king',974,457]],
 [['golem',612,447],['guard',783,555]],
 [['ghost',843,497],['sentry',635,582],['ghost',612,380]]
]
export function spawn(i,nav){
 return rooms[i].map(([id,a,b],n)=>{
  const base=bestiary[id],[x,y]=nav.project([a,b])
  return {...base,x,y,id:n,max:base.hp,phase:1,face:1,active:false,walk:0,
    paths:[],next:0,swing:-5,flash:-5,fallen:Infinity,cycle:0,casting:false,repath:0}
 })
}
const loaded=new Map()
export async function prepareFoes(mobs){
 await Promise.all(mobs.map(async m=>{
  if(!loaded.has(m.sprite))loaded.set(m.sprite,loadArt(m))
  m.art=await loaded.get(m.sprite)
 }))
}
async function loadArt(m){
 const im=new Image()
 im.src=m.boss?m.sprite+'.webp':'ui/'+m.sprite+'.webp'
 await im.decode()
 const out=[],n=m.boss?2:1
 const temp=document.createElement('canvas'),ctx=temp.getContext('2d',{willReadFrequently:true})
 // The weapon silhouettes cross the mathematical mid-line on a few frames.
 const cuts={
  1:[[0,0,598,562],[618,0,636,589],[3,544,619,710],[586,654,668,600]],
  2:[[0,0,650,554],[651,0,661,580],[0,563,643,636],[651,593,661,606]],
  3:[[0,0,620,582],[632,0,622,586],[0,586,621,668],[621,615,633,639]]
 }
 for(let j=0;j<n*n;j++){
  const [sx,sy,w,h]=m.boss?cuts[m.boss][j]:[0,0,im.width,im.height]
  temp.width=w;temp.height=h
  ctx.drawImage(im,-sx,-sy)
  if(m.boss===1){
   if(j===0)ctx.clearRect(309,545,119,17)
   if(j===2){ctx.clearRect(0,0,301,19);ctx.clearRect(422,0,184,9);ctx.clearRect(587,507,37,203)}
   if(j===3)ctx.clearRect(0,0,34,405)
  }
  const pixels=ctx.getImageData(0,0,w,h).data
  let l=w,r=0,top=h,bottom=0
  for(let k=3;k<pixels.length;k+=4){
   if(pixels[k]<85)continue
   const x=(k>>2)%w,y=Math.floor((k>>2)/w)
   l=Math.min(l,x);r=Math.max(r,x);top=Math.min(top,y);bottom=Math.max(bottom,y)
  }
  const c=document.createElement('canvas')
  c.width=r-l+1;c.height=bottom-top+1
  const art=c.getContext('2d')
  art.drawImage(temp,-l,-top)
  // Preserve amber highlights while bringing moonlit stock sprites into the chamber.
  art.globalCompositeOperation='source-atop';art.fillStyle='rgba(64,24,9,.1)';art.fillRect(0,0,c.width,c.height)
  const flash=document.createElement('canvas');flash.width=c.width;flash.height=c.height
  const f=flash.getContext('2d');f.drawImage(c,0,0);f.globalCompositeOperation='source-in'
  f.fillStyle='#ffdab1';f.fillRect(0,0,c.width,c.height)
  const shadow=document.createElement('canvas')
  shadow.width=c.width;shadow.height=c.height
  const sh=shadow.getContext('2d')
  sh.drawImage(c,0,0);sh.globalCompositeOperation='source-in'
  sh.fillStyle='#090508';sh.fillRect(0,0,c.width,c.height)
  out.push({c,flash,shadow,ratio:c.width/c.height})
 }
 return out
}

