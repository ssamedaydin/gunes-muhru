// Each enemy is rooted at the point between its feet. Foreground and
// background passes allow the knight to pass in front of a larger creature.
const tau=2*Math.PI
function radial(c,x,y,w,h,color,opacity){
 c.save();c.translate(x,y);c.scale(w,h);c.globalAlpha*=opacity
 const g=c.createRadialGradient(0,0,0,0,0,1)
 g.addColorStop(0,color);g.addColorStop(.38,color+'95');g.addColorStop(1,color+'00')
 c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
}
export function paintMonster(c,m,t,selected,sources,hero){
 const fallen=Math.max(0,t-m.fallen)
 const gait=t-m.lastMove<.11
 const strike=m.casting?t-m.casting.hit:-5
 const snap=Math.exp(-((strike+.01)**2)/.023)
 const wind=m.casting&&strike<-.1
 const lifted=m.sprite==='yarasa'||m.sprite==='golge-0'
 const bob=(lifted?13+Math.sin(t*4.5+m.id)*7:gait?Math.abs(Math.sin(m.walk*.069))*5:Math.sin(t*2.4+m.id)*1.4)
 const pose=!m.boss?0:wind?2:strike>=-.10&&strike<.32?3:gait&&Math.sin(m.walk*.066)>0?1:0
 const {c:img,flash,ratio,shadow}=m.art[pose]
 const h=m.height*([1,1,1.12,.91][pose])*(m.boss===2&&pose===2?.94:1)
 const w=h*ratio,base=m.height
 c.save()
 c.globalAlpha=1-Math.min(1,fallen/.47)
 c.translate(m.x,m.y)
 const root=m.boss===3?.56:m.boss===1?.54:.5
 const offset=-w*root
 let light=sources[0],nearest=Infinity
 for(const s of sources){
  const d=Math.hypot(m.x-s[0],m.y-s[1])
  if(d<nearest){nearest=d;light=s}
 }
 const norm=Math.max(200,nearest)
 c.save();c.globalAlpha*=lifted?.2:.43
 c.transform(m.face,0,(light[0]-m.x)/norm*.71,(light[1]-m.y)/norm*.51,0,0)
 c.drawImage(shadow,offset,-h,w,h);c.restore()
 radial(c,0,0,base*.72,base*.214,'#070301',.98)
 radial(c,0,0,base*.44,base*.115,'#000000',1)
 if(m.boss||selected){
  c.save();c.globalCompositeOperation='lighter'
  radial(c,0,-5,base*.87,base*.4,m.phase===2?'#ff2400':'#ff6c12',m.boss?.32:.19)
  if(selected){
   c.strokeStyle='#ffd488';c.lineWidth=1.8
   for(let j=0;j<3;j++){
    const a=j*tau/3+t*.74
    c.beginPath();c.ellipse(0,0,base*.47,base*.195,0,a,a+1.39);c.stroke()
   }
  }
  c.restore()
 }
 // A real pose change supplies the boss swing. The lunge reaches its target on impact.
 c.translate(-m.face*(snap*base*.24+(wind?-4:0)), -bob+fallen*45)
 c.scale(m.face,1)
 if(gait&&!m.boss)c.rotate(.052*Math.sin(m.walk*.067))
 if(!m.boss)c.rotate(snap*-.23+(wind?.105:0))
 c.rotate(-fallen*1.76)
 if(m.y>hero.y&&m.y-hero.y<h-20&&Math.abs(m.x-hero.x)<w*.31)c.globalAlpha*=.72
 c.drawImage(img,offset,-h,w,h)
 if(t-m.flash<.16||m.phase===2||wind){
  c.save();c.globalCompositeOperation='lighter'
  const glow=t-m.flash<.16?.62*(1-(t-m.flash)/.16):wind?.125:.045
  c.globalAlpha*=glow
  c.drawImage(flash,offset,-h,w,h)
  c.restore()
 }
 if(m.boss){
  c.save();c.globalCompositeOperation='lighter'
  const k=m.phase===2?1.6:1
  radial(c,0,-h*.46,w*.49,h*.72,'#f7440c',k*(.15+.1*snap))
  for(let j=0;j<18;j++){
   const t1=(t*(.31+.006*j)+j*.431)%1
   const x=Math.cos(j*3.35+t1*1.2)*w*.46,y=-h*t1
   c.fillStyle=j%2?'#ffb43c':'#ff5417'
   c.globalAlpha=(1-t1)*.86
   c.fillRect(x,y,1.5,2.4*k)
  }
  c.restore()
 }
 c.restore()
}
export function paintGuard(c,p,age){
 c.save();c.translate(p.x,p.y-50);c.globalCompositeOperation='lighter'
 c.globalAlpha=Math.min(.95,(1.8-age)*2.7)
 const r=67+Math.sin(age*6)*2
 const g=c.createRadialGradient(0,0,8,0,0,r)
 g.addColorStop(0,'#2f99ff00');g.addColorStop(.84,'#259adb22');g.addColorStop(1,'#55ddff83')
 c.fillStyle=g;c.beginPath();c.arc(0,0,r,0,tau);c.fill()
 c.lineWidth=1.65;c.strokeStyle='#c5effa'
 for(let k=0;k<4;k++){
  const a=age*1.95+Math.PI*k/2
  c.beginPath();c.arc(0,0,r,a,a+.95);c.stroke()
 }
 c.restore()
}
export function paintCombatLabels(c,mobs,pops,t,unit){
 const scale=Math.min(1.65,Math.max(.76,1/unit))
 for(const m of mobs){
  if(m.hp<=0||m.boss)continue
  c.save()
  c.translate(m.x,m.y-m.height-(m.sprite==='yarasa'||m.sprite==='golge-0'?38:16))
  c.scale(scale,scale)
  c.font='700 16px grenze';c.textAlign='center';c.lineJoin='round'
  c.lineWidth=3;c.strokeStyle='#100806';c.strokeText(m.name,0,-4);c.fillStyle='#fff0cc';c.fillText(m.name,0,-4)
  c.fillStyle='#190705';c.fillRect(-36,0,72,6)
  c.strokeStyle='#b38753';c.lineWidth=1;c.strokeRect(-36,0,72,6)
  c.fillStyle='#d43d29';c.fillRect(-34,1.5,68*m.hp/m.max,3)
  c.restore()
 }
 for(const s of pops){
  const age=t-s.start
  c.save();c.translate(s.x+10,s.y-12-75*age)
  c.scale(scale,scale);c.globalAlpha=Math.min(1,(.86-age)*3)
  c.fillStyle=s.color;c.strokeStyle='#140600';c.lineWidth=3.2
  c.font='700 25px grenze';c.textAlign='center'
  c.strokeText(s.value,0,0);c.fillText(s.value,0,0)
  c.restore()
 }
}

