const TAU=2*Math.PI
const clamp=n=>Math.min(1,Math.max(0,n))
const fract=n=>n-Math.floor(n)
const rand=i=>fract(Math.sin(i*244.62+.9)*16791.44)
const tiles=new Map()
function haze(ctx,x,y,w,h,tint,alpha){
 if(alpha<.002)return
 let tile=tiles.get(tint)
 if(!tile){
   tile=document.createElement('canvas');tile.height=tile.width=192
   const d=tile.getContext('2d'),g=d.createRadialGradient(96,96,0,96,96,96)
   g.addColorStop(0,tint);g.addColorStop(.35,tint+'77');g.addColorStop(1,tint+'00')
   d.fillStyle=g;d.fillRect(0,0,192,192);tiles.set(tint,tile)
 }
 ctx.globalAlpha=clamp(alpha);ctx.drawImage(tile,x-w,y-h,w*2,h*2)
}
function circle(ctx,x,y,rx,ry,color,width,alpha){
 ctx.globalAlpha=clamp(alpha);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,TAU);ctx.stroke()
}
const img=document.createElement('canvas'),body=img.getContext('2d')
img.width=464;img.height=396
const silhou=document.createElement('canvas'),sc=silhou.getContext('2d')
silhou.width=464;silhou.height=396
function blade(ctx,p,progress,color,height,reverse=false){
 if(progress<.31||progress>.8)return
 const f=(progress-.31)/.49
 ctx.save();ctx.translate(p.x,p.y-height*.53)
 ctx.scale((p.dx<0?-1:1)*height/120,(reverse?-1:1)*height/120);ctx.rotate(.28)
 ctx.globalCompositeOperation='lighter'
 const end=-2.08+f*3.35,start=end-2.35*Math.sin(Math.PI*f)**.5
 for(let j=0;j<24;j++){
   const a=start+(end-start)*j/24,b=start+(end-start)*(j+1)/24
   for(const w of [11,3,1]){
    ctx.globalAlpha=(w===11?.14:w===3?.48:.8)*Math.sin(f*Math.PI)*(j/24)
    ctx.strokeStyle=w===1?'white':color;ctx.lineWidth=w
    ctx.beginPath();ctx.ellipse(0,0,119,72,0,a,b+.014);ctx.stroke()
   }
 }
 ctx.restore()
}
export function paintProjectile(ctx,{m,x,y,start,at,heavy},time,cls){
 const f=clamp((time-start)/(at-start)),bow=cls==='okcu'
 const dx=m.x-x,dy=m.y-m.height*.54-y
 const arc=Math.min(bow?16:8,Math.hypot(dx,dy)*.075)
 const tint=bow?'#d4ff7e':'#4ef6e1'
 ctx.save()
 ctx.translate(x+dx*f,y+dy*f-4*arc*f*(1-f))
 ctx.rotate(Math.atan2(dy-4*arc*(1-2*f),dx))
 if(heavy)ctx.scale(1.28,1.28)
 ctx.globalCompositeOperation='lighter'
 if(bow){
   haze(ctx,-22,0,41,5,tint,.62)
   ctx.globalAlpha=.95
   ctx.fillStyle='#ffe4a8';ctx.fillRect(-38,-.8,33,1.6)
   ctx.fillStyle='#fffbe2'
   ctx.beginPath();ctx.moveTo(2,0);ctx.lineTo(-8,-3.5);ctx.lineTo(-6,0);ctx.lineTo(-8,3.5);ctx.fill()
   ctx.fillStyle=tint
   for(const side of [-1,1]){
    ctx.beginPath();ctx.moveTo(-28,0);ctx.lineTo(-36,side*4)
    ctx.lineTo(-41,side*4);ctx.lineTo(-38,0);ctx.fill()
   }
 }else{
   for(let i=1;i<=13;i++){
    const age=i/14
    const offset=8*age*Math.sin(time*19-i*.57)
    haze(ctx,-i*4,offset,12,8-age*5,tint,.72*(1-age))
    haze(ctx,-i*4,-offset,5,3,'#b2ecff',.6*(1-age))
   }
   haze(ctx,0,0,33,29,tint,.78)
   haze(ctx,0,0,12,10,'#e8ffff',1)
 }
 ctx.restore()
}
export function paint(ctx,draw,scene,index,p,t,torch,flare,charge,beat,destination,ripples,low){
 const {sources,color,reflections,altar:[ax,ay]}=scene
 const height=114+(p.y-500)*.016
 const activeLight=sources.reduce((best,s)=>Math.hypot(p.x-s[0],p.y-s[1])<Math.hypot(p.x-best[0],p.y-best[1])?s:best)
 const norm=Math.hypot(p.x-activeLight[0],p.y-activeLight[1])
 const brightness=clamp(.42+.32*torch+Math.max(0,.35-norm/1380)+.44*flare+.3*charge)
 ctx.save();ctx.globalCompositeOperation='lighter'
 if(low)haze(ctx,p.x,p.y-6,245,145,'#ffb565',torch*.235+flare*.22)
 for(const [i,[x,y,s]] of sources.entries()){
  const glow=.55+.12*Math.sin(t*11+i)+.11*Math.cos(t*17.5+i)
  haze(ctx,x,y-s*.37,62,66,color,glow*(low?.42:.19))
  if(index===1)continue
  for(let k=0;k<21;k++){
   const v=fract(t*(.44+rand(k)*.56)+rand(k+i*31))
   const px=x+s*((rand(k*5)-.5)*.66+v*.22*Math.sin(k+t*3)+.28*v*v)
   const py=y-s*v*(1+rand(k*9)*1.8)
   ctx.fillStyle=k%4?color:'#fff4b6';ctx.globalAlpha=(1-v)*.93
   ctx.fillRect(px,py,.75+rand(k+3)*2,1.25+rand(k)*3)
  }
 }
 for(let j=0;j<reflections.length;j++){
   const [x,y]=reflections[j]
   haze(ctx,x,y,73,45,color,.055+.023*Math.sin(t*6+j))
 }
 if(index===1){
  for(let k=0;k<9;k++){
   const f=fract(rand(k)*2+t*.51)
   const x=[168,420,753,993,1388,1291,661,119,835][k],y=[800,580,469,688,366,464,511,709,573][k]
   if(f<.24){ctx.fillStyle='#c5fcff';ctx.globalAlpha=.33;ctx.fillRect(x,y-288+1200*f,.85,12)}
   else circle(ctx,x,y,2+(f-.24)*44,1+(f-.24)*19,'#92e0eb',1.2,(1-f)*.43)
  }
  for(const r of ripples){let f=(t-r.t)*1.6;if(f<1)circle(ctx,r.x,r.y,6+42*f,3+19*f,'#bffaff',1.8,.4*(1-f))}
 }
 if(charge>.01){
  if(index===1){
   for(let i=0;i<55;i++){
    const f=fract(t*.37+rand(i*3))
    haze(ctx,410+Math.sin(f*9+i)*52*(1-f),431-f*183,5,9,color,Math.sin(f*Math.PI)*charge*.63)
   }
   haze(ctx,405,342,65,132,color,charge*.43)
  }else{
   for(const rad of (index===0?[scene.radius*.38,scene.radius*.94,scene.radius]:[94,118,149])){
     circle(ctx,ax,ay,rad,rad*(index===0?.528:.52),color,1.6,charge*.49)
   }
   for(let i=0;i<48;i++){
    const theta=TAU*i/48+t*.27, r=index===0?scene.radius:122
    haze(ctx,ax+r*Math.cos(theta),ay+r*.53*Math.sin(theta),6,6,color,charge*(i%4?.38:1))
   }
  }
 }
 if(beat<1)circle(ctx,ax,ay,beat*373,beat*203,color,3.3,(1-beat)*.76)
 if(destination){
   const [x,y]=destination
   for(let i=0;i<2;i++){
    const f=fract(t*1.3+i*.5);circle(ctx,x,y,12+27*f,6+14*f,'#ffda84',2,1-f)
   }
   haze(ctx,x,y,26,13,'#ffbb64',.5)
 }
 ctx.restore()
 // Paint one articulated sprite and use its current silhouette to project shadow and wet reflection.
 const X=116,Y=158
 body.setTransform(2,0,0,2,0,0);body.clearRect(0,0,232,198)
 draw(body,{...p,x:X,y:Y,theme:scene.theme,height,time:t,light:brightness})
 sc.clearRect(0,0,464,396);sc.drawImage(img,0,0);sc.globalCompositeOperation='source-in';sc.fillStyle='#060507';sc.fillRect(0,0,464,396);sc.globalCompositeOperation='source-over'
 ctx.save();ctx.translate(p.x,p.y)
 const lx=(activeLight[0]-p.x)/Math.max(180,norm)
 const ly=(activeLight[1]-p.y)/Math.max(180,norm)
 ctx.save();ctx.transform(1,0,lx*.75,ly*.56,0,0);ctx.globalAlpha=.44;ctx.drawImage(silhou,-X,-Y,232,198);ctx.restore()
 haze(ctx,0,0,67,23,'#020102',.98);haze(ctx,0,1,41,13,'#020102',.95)
 if(index===1){
   ctx.save();ctx.scale(1,-.58);ctx.globalAlpha=.135
   for(let j=0;j<130;j+=4)ctx.drawImage(img,0,(Y-j-4)*2,464,8,-X+Math.sin(t*5+j)*1.9,-j-4,232,4)
   ctx.restore()
 }
 ctx.globalAlpha=1;ctx.drawImage(img,-X,-Y,232,198)
 ctx.globalCompositeOperation='lighter'
 haze(ctx,p.dx<0?25:-25,-height*.36,49,65,'#ffae59',torch*.14)
 ctx.restore()
 if(draw.cls==='bicak'){
   blade(ctx,p,p.action+.04,'#ff7062',height*.85)
   blade(ctx,p,p.action-.09,'#ffc398',height*.76,true)
 }else if(draw.cls==='kahin'||draw.cls==='okcu'){
   if(p.action>0&&p.action<.54){
    const bow=draw.cls==='okcu',side=p.dx<0?-1:1
    const f=Math.sin(p.action/.54*Math.PI)
    ctx.save();ctx.globalCompositeOperation='lighter'
    haze(ctx,p.x+side*height*(bow?.36:p.action<.34?.24:.4),p.y-height*(bow?.69:.76),
      24,24,bow?'#d4ff7e':'#4ef6e1',f*.72)
    ctx.restore()
   }
 }else blade(ctx,p,p.action,color,height)
 ctx.save();ctx.globalCompositeOperation='lighter'
 for(let k=0;k<124;k++){
   const seed=k+index*153,travel=fract(t*(.034+rand(k)*.075)+rand(seed+13))
   const x=rand(seed)*1672+Math.cos(t*.76+seed)*18+(index===2?travel*85:0)
   const y=rand(seed+200)*1150-travel*203
   const size=rand(seed+8)
   const alpha=Math.sin(Math.PI*travel)*(.68+.32*Math.cos(t*3+k))
   if(size>.66)haze(ctx,x,y,4+size*3,4+size*3,color,.16*alpha)
   ctx.globalAlpha=alpha*(size*.68+.2);ctx.fillStyle=color;ctx.fillRect(x,y,size*2+.45,size*2+.45)
 }
 ctx.restore()
}
