// Coordinates are anchored at the combatant's feet. Light on the floor is
// projected at the same angle as hit testing, airborne fragments are not.
const tau=Math.PI*2, sin=Math.sin, cos=Math.cos
const clamp=x=>Math.max(0,Math.min(1,x))
const noise=i=>Math.abs(sin(i*123.78+55)*741.78)%1
const fire=['#ff2512','#ff760f','#ffe399'], violet=['#8235fd','#cf65ff','#f4deff']
const glyphs=new Map()
function glow(c,x,y,w,h,col,alpha){
 if(alpha<.005||w<=0||h<=0)return
 let tile=glyphs.get(col)
 if(!tile){
  tile=document.createElement('canvas');tile.width=tile.height=128
  const b=tile.getContext('2d'),g=b.createRadialGradient(64,64,0,64,64,64)
  g.addColorStop(0,col);g.addColorStop(.24,col+'9c');g.addColorStop(.62,col+'31');g.addColorStop(1,col+'00')
  b.fillStyle=g;b.fillRect(0,0,128,128);glyphs.set(col,tile)
 }
 c.globalAlpha=clamp(alpha);c.drawImage(tile,x-w,y-h,w*2,h*2)
}
function stroke(c,col,w,a){
 c.lineWidth=w;c.strokeStyle=col;c.globalAlpha=clamp(a);c.stroke()
}
function line(c,x,y,X,Y){
 c.beginPath();c.moveTo(x,y);c.lineTo(X,Y)
}
function scatter(c,f,r,col,n,seed=0){
 if(f<0||f>=1)return
 for(let i=seed;i<n+seed;i++){
  const a=noise(i)*tau,s=r*(.43+noise(i+45)*.96)
  const u=f*(1+noise(i+35)*.46)
  if(u>=1)continue
  const dx=s*cos(a),dy=s*sin(a)*.65-r*noise(i+71)*1.7
  const x=u*dx,y=u*(dy+1.02*r*u),v=.016+noise(i+41)*.034
  line(c,x,y,x-dx*v,y-(dy+2*r*u)*v)
  stroke(c,col[i%3],1+noise(i+29)*2,1-u*u)
  if(i%5===0)glow(c,x,y,9,8,col[1],(1-u)*.72)
 }
}
// Jagged rays that grow under the floor before the pressure is released.
function cracks(c,r,f,col,energy,seed){
 for(let j=0;j<9;j++){
  const a=j*2.4+seed,b=r*clamp(f)*(.48+.49*noise(j+4))
  const dx=cos(a)*b,dy=sin(a)*b
  c.beginPath();c.moveTo(0,0)
  for(let i=1;i<=7;i++){
   const offset=(noise(i+j*7+seed)-.5)*.17
   const x=dx*i/7-dy*offset,y=(dy*i/7+dx*offset)*.65
   c.lineTo(x,y)
   if(i===4){c.lineTo(x+dy*.28,y-dx*.1);c.moveTo(x,y)}
  }
  stroke(c,col[0],6,energy*.23)
  stroke(c,col[1],1.5,energy*.76)
 }
}
function floor(c,kind,p,u,r,col,seed){
 c.globalCompositeOperation='lighter'
 if(u<0){
  // The outer boundary stays fixed; the incandescent inner front marks time.
  const k=.23+.55*p+.09*sin(p*p*21)
  c.save();c.scale(1,.65)
  glow(c,0,0,r*1.2,r*1.2,col[0],k*.76)
  c.beginPath();c.arc(0,0,r,0,tau)
  stroke(c,col[0],11,k*.26);stroke(c,col[0],2.5,k+.26);stroke(c,col[1],1,k*.76)
  for(let i=0;i<7;i++){
   const a=i*tau/7+seed+.34*p
   c.beginPath();c.arc(0,0,r*(.14+.86*p),a,a+.62)
   stroke(c,col[1],2,.15+.4*p)
   glow(c,cos(a)*r,sin(a)*r,21,21,col[0],k*.6)
  }
  c.restore()
  if(kind==='nova'||kind==='lava')cracks(c,r,p,col,k,seed)
  return
 }
 const fade=1-u,shock=1-(1-u)**5
 glow(c,0,0,1.52*r,r,col[0],fade*fade)
 glow(c,0,0,r*.9,r*.55,col[2],.74*fade**6)
 if(kind!=='slash'&&kind!=='bolt'){
  if(kind!=='chain')cracks(c,r,1,col,fade,seed)
  c.beginPath();c.ellipse(0,0,r*shock,r*shock*.65,0,0,tau)
  stroke(c,col[1],9,fade**4*.66);stroke(c,col[2],2,fade**3*.81)
 }
}
function chain(c,dx,dy,p,u){
 const reach=clamp((p-.41)/.59)**1.75*(1-clamp(u*1.4)**1.6)
 if(reach<.015)return
 c.save();c.globalCompositeOperation='source-over';c.globalAlpha=1-clamp(u*2)
 const lift=26*sin(reach*Math.PI),length=Math.hypot(dx,dy)
 const n=Math.min(50,Math.ceil(length*reach/12))
 for(let j=0;j<n;j++){
  const v=(j+.5)/n*reach
  const x=dx*v,y=dy*v-lift*4*v*(1-v),a=Math.atan2(dy-lift*4*(1-2*v),dx)
  c.beginPath();c.ellipse(x,y,8,j%2?2.1:4.3,a,0,tau)
  stroke(c,'#170c09',6.5,1-clamp(u*1.7));stroke(c,'#a35f34',3.1,1-clamp(u*1.7))
  c.beginPath();c.ellipse(x,y-1.3,8,j%2?2.1:4.3,a,Math.PI,2*Math.PI)
  stroke(c,'#ffe2aa',1.4,.9*(1-clamp(u*1.7)))
 }
 c.restore()
 glow(c,dx*reach,dy*reach,27,26,fire[1],.92)
}
function lightning(c,dx,dy,p,u,seed){
 const reach=clamp((p-.65)/.35),opacity=1-clamp(u*4)
 if(!opacity||!reach)return
 const n=Math.max(6,Math.ceil(Math.hypot(dx,dy)/18))
 c.beginPath();c.moveTo(0,0)
 for(let j=1;j<=n;j++){
  const f=j/n*reach,k=sin(Math.PI*f)*16
  const x=f*dx+k*(noise(seed+j)-.5),y=f*dy+k*(noise(seed+j+18)-.5)
  c.lineTo(x,y)
  if(j%4===2){c.lineTo(x+k*.9,y-k*1.6);c.moveTo(x,y)}
 }
 stroke(c,violet[0],10,.29*opacity);stroke(c,violet[1],4,.74*opacity);stroke(c,violet[2],1.3,opacity)
 glow(c,dx*reach,dy*reach,31,42,violet[1],opacity)
}
function meteor(c,p,r,seed){
 const f=clamp((p-.5)*2)
 if(!f)return
 const x=(1-f*f)*166,y=-(1-f*f)*575-r*.11
 const s=r*.225
 c.save();c.translate(x,y);c.rotate(.28)
 for(let j=9;j>=0;j--){
  const v=j/10,h=1-v
  glow(c,(noise(j+seed)-.5)*s*v,-v*s*8,s*2.15*h,s*3,fire[0],h*.77)
  glow(c,0,-v*s*8,s*h,s*2,fire[1],h*.91)
 }
 c.globalCompositeOperation='source-over';c.globalAlpha=1
 c.rotate(f*3)
 const g=c.createLinearGradient(-s,-s,s,s)
 g.addColorStop(0,'#fa6221');g.addColorStop(.38,'#54200c');g.addColorStop(.67,'#1f100e');g.addColorStop(1,'#de5721')
 c.beginPath()
 for(let i=0;i<14;i++){
  const a=i*tau/14,b=s*(.8+.23*noise(i))
  c.lineTo(b*cos(a),b*sin(a))
 }
 c.closePath();c.fillStyle=g;c.fill();stroke(c,'#ffde79',2,1)
 c.globalCompositeOperation='lighter'
 cracks(c,s,1,fire,.84,seed)
 c.restore()
}
function shock(c,kind,r,u,seed){
 const f=1-u,h=kind==='lava'?1.22:kind==='meteor'?.67:.51
 // Jets fan out, curl and cool. Slag follows a ballistic arc through the plumes.
 for(let i=0;i<13;i++){
  const a=i*tau/13+seed
  const radius=r*(kind==='nova'?(1-f**4)*.87:noise(i+21)*(.21+u*.66))
  const x=radius*cos(a),y=radius*sin(a)*.65
  const z=r*h*(.54+noise(i)*.92)*sin(Math.PI*Math.sqrt(u))
  const w=r*(.13+noise(i+3)*.16)*f
  if(i%2===0){
   c.globalCompositeOperation='source-over'
   glow(c,x,y-z-r*u*.74,r*.36,r*.42,'#39231d',sin(u*Math.PI)*.55)
   c.globalCompositeOperation='lighter'
  }
  glow(c,x,y-z*.42,w,z*.81,fire[0],f*.67)
  glow(c,x,y-z*.3,w*.5,z*.62,fire[1],f*.74)
  glow(c,x,y,w,w*.6,fire[2],.24*f**3)
  const dx=x+sin(i+u*11)*r*.06
  line(c,dx,y-z,x,y-z*.89)
  stroke(c,fire[1],4,f*.76);stroke(c,fire[2],1.5,f)
 }
 if(kind==='meteor'||kind==='lava'){
  c.save();c.globalCompositeOperation='source-over'
  for(let i=0;i<9;i++){
   const a=tau*noise(seed+i),v=r*(.8+.64*noise(i+21))
   const size=r*(.034+.035*noise(i+22))*Math.sqrt(f)
   const x=v*u*cos(a),y=v*u*sin(a)*.65-(.51+noise(i))*r*3.3*u*f
   c.save();c.translate(x,y);c.rotate(a+u*7)
   c.globalAlpha=clamp(f*2);c.fillStyle=i%2?'#582504':'#30150d'
   c.beginPath();c.moveTo(-size,-size*.67);c.lineTo(.5*size,-size)
   c.lineTo(1.2*size,size*.7);c.lineTo(-.65*size,size);c.closePath()
   c.fill();stroke(c,fire[1],1,f)
   c.restore()
  }
  c.restore()
 }
}
function swing(c,p,r,side){
 if(p<=0||p>=1)return
 c.save();c.scale(side,1);c.rotate(.3);c.translate(0,-36)
 const lead=-2.35+4.32*(1-(1-p)**2)
 for(let i=0;i<16;i++){
  const v=i/16,s=lead-(1-v)*2.6*clamp(p*6)
  c.beginPath();c.ellipse(0,0,r*1.03,r*.45,0,s,s+.19)
  const alpha=sin(p*Math.PI)*v
  stroke(c,fire[0],13,alpha*.38);stroke(c,fire[1],4,alpha);stroke(c,fire[2],1.6,alpha)
 }
 c.restore()
}
export function paintAttacks(c,attacks,t,upper){
 if(!attacks.length)return
 c.save();c.lineCap='round';c.lineJoin='round'
 for(const a of attacks){
  const {kind,x,y,r,start,hit,end,fromX,fromY}=a
  if(t<start||t>=end)continue
  const p=clamp((t-start)/Math.max(.001,hit-start)),u=(t-hit)/Math.max(.001,end-hit)
  const seed=Math.floor(x*.4+y*.23+start*9)%97,col=kind==='bolt'?violet:fire
  c.save();c.translate(x,y);c.globalCompositeOperation='lighter'
  if(!upper)floor(c,kind,p,u,r,col,seed)
  else{
   if(kind==='slash')swing(c,(t-hit+.103)/.29,r,fromX<=x?1:-1)
   if(kind==='chain'||kind==='bolt'){
    const dx=fromX-x,dy=fromY-y-66
    c.save();c.translate(dx,dy)
    glow(c,0,0,49,40,col[0],p*(1-clamp(u*3)))
    if(kind==='chain')chain(c,-dx,-dy-25,p,u)
    else lightning(c,-dx,-dy-37,p,u,seed+Math.floor(t*20))
    c.restore()
   }
   if(kind==='meteor'&&u<0)meteor(c,p,r,seed)
   if(u>=0){
    const big=kind==='meteor'||kind==='lava'||kind==='nova'
    if(big)shock(c,kind,r,u,seed)
    c.translate(0,big?-4:-33)
    glow(c,0,0,r*.68,r*.85,col[1],(1-u)**5)
    scatter(c,u,r*.89,col,big?31:14,seed)
   }
  }
  c.restore()
 }
 c.restore()
}
export function paintBurst(c,x,y,age,kind){
 if(age<0||age>=.72)return
 const death=kind==='death',guard=kind==='block'
 const u=clamp(age/(death?.72:guard?.47:.33)),f=1-u
 if(!f)return
 const seed=Math.floor(x+y*3)%113
 c.save();c.translate(x,y-(death?32:48))
 if(!death&&!guard){
  c.globalCompositeOperation='source-over'
  scatter(c,u,49,['#411010','#861409','#b3220b'],13,seed)
 }
 c.globalCompositeOperation='lighter'
 if(guard){
  glow(c,0,0,63,82,'#5fc8ff',f*.85)
  c.beginPath();c.ellipse(0,0,34+u*20,42+u*22,-.3,-1.55,1.98)
  stroke(c,'#71bdff',7,f*.46);stroke(c,'#daffff',2,f)
  scatter(c,u,83,['#669aff','#aee9ff','#fffab5'],18,seed)
 }else if(death){
  shock(c,'death',68,u,seed)
  scatter(c,u,82,fire,34,seed)
 }else{
  glow(c,0,0,45,38,'#ff6621',f*f)
  line(c,-44*f,29*f,48*f,-34*f)
  stroke(c,'#ff3509',6,f*.48);stroke(c,'#ffdfae',1.8,f)
  scatter(c,u,47,fire,6,seed)
 }
 c.restore()
}
