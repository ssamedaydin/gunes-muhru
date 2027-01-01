// Gameplay props share the floor's coordinate system. Links are lit separately
// so that the copper edges stay readable against the lit stone and the lava.
const tau=Math.PI*2
const seed=k=>Math.abs(Math.sin(47*k+24.6)*8742)%1
const cap=x=>Math.max(0,Math.min(1,x))
function metal(c,h){
 const grad=c.createLinearGradient(0,-h,0,h)
 ;['#442013','#ffc88a','#764123','#372621','#906343','#271413'].forEach((t,i)=>grad.addColorStop(i/5,t))
 return grad
}
function ring(c,x,y,rx,ry,width,paint,rot=0){
 c.beginPath();c.ellipse(x,y,rx,ry,rot,0,tau)
 c.lineWidth=width;c.strokeStyle=paint;c.stroke()
}
function bloom(c,x,y,a,b,alpha,color='#ff6c18'){
 if(alpha<=0)return
 c.save();c.globalCompositeOperation='lighter';c.globalAlpha*=cap(alpha)
 c.translate(x,y);c.scale(a,b)
 const g=c.createRadialGradient(0,0,0,0,0,1)
 g.addColorStop(0,color);g.addColorStop(.22,color+'93');g.addColorStop(1,color+'00')
 c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
}
function cinders(c,x,y,f,n){
 if(f<0||f>1)return
 c.save();c.globalCompositeOperation='lighter'
 for(let i=0;i<n;i++){
  const angle=tau*seed(i),v=55+seed(5*i)*133
  const vx=Math.cos(angle)*v,vy=Math.sin(angle)*v*.52-seed(i+8)*165
  const px=x+vx*f,py=y+vy*f+165*f*f
  c.globalAlpha=cap(1.2-f*1.32)
  c.strokeStyle=i%4?'#ff8b28':'#ffe6a7';c.lineWidth=1+2*seed(i+2)
  c.beginPath();c.moveTo(px,py);c.lineTo(px-.029*vx,py-.029*(vy+330*f));c.stroke()
 }
 c.restore()
}
function shackle(c,x,y,age,t){
 if(age>1.2)return
 const f=cap((age-.2)/.86)
 const [ax,ay,bx,by]=x<900?[766,346,796,608]:[1021,247,1226,416]
 const links=18,midX=(ax+bx)/2,midY=(ay+by)/2+24
 c.save();c.translate(midX,midY)
 c.globalAlpha=1-f*f
 for(let k=-links/2;k<=links/2;k++){
  const j=Math.abs(k),u=k/links
  const dx=(bx-ax)*u+Math.sign(k)*f*37,dy=(by-ay)*u-96*u*u
  const fall=seed(j+1)*52
  c.save();c.translate(dx,dy-f*(88+fall)+f*f*(199+fall))
  c.rotate(Math.atan2(by-ay-192*u,bx-ax)+f*(k%5))
  c.scale(Math.hypot(bx-ax,by-ay-192*u)/(links*15),1)
  const b=k%2?3.1:6
  ring(c,0,1,10,b,6.5,'#100806')
  ring(c,0,0,10,b,4.7,metal(c,8))
  ring(c,0,-1,10,b,1,'#ffd39874')
  c.restore()
 }
 c.rotate(.22+f*3);c.translate(0,f*f*106-f*148)
 for(let j=0;j<2;j++){
  c.beginPath()
  for(let k=0;k<8;k++){
   const a=tau*k/8,r=j?16:22
   c.lineTo(Math.cos(a)*r,Math.sin(a)*r)
  }
  c.closePath();c.fillStyle=j?'#240e07':metal(c,22);c.fill();c.strokeStyle='#1d0e08';c.lineWidth=2;c.stroke()
 }
 bloom(c,0,0,23,22,.44+.15*Math.sin(5*t))
 c.fillStyle='#ff974a';c.beginPath();c.arc(0,-3,4,0,tau);c.fill();c.fillRect(-2,-1,4,9)
 c.restore()
}
function valve(c,x,y,f){
 c.save();c.translate(x,y)
 c.fillStyle='#0704059c';c.beginPath();c.ellipse(4,2,42,19,0,0,tau);c.fill()
 const brass=metal(c,20)
 for(let i=0;i<=6;i++)ring(c,0,-i,23,11,6,i===6?brass:'#27140b')
 c.fillStyle=brass;c.fillRect(-7,-36,14,32)
 c.translate(0,-37);c.scale(1,.61)
 c.rotate(Math.PI*1.5*(1-(1-cap(f))**3))
 for(let i=0;i<6;i++){
  c.rotate(tau/6);c.fillStyle='#21130b';c.fillRect(-4,0,8,35);c.fillStyle=brass;c.fillRect(-3,0,6,34)
  c.fillStyle='#ffcc8c';c.fillRect(-2,0,1,33)
 }
 ring(c,0,0,31,31,10,'#150905');ring(c,0,-1,31,31,7,metal(c,34))
 ring(c,0,-2,31,31,1.55,'#ffd4929b');ring(c,0,0,6,6,7,brass)
 c.fillStyle=f>0?'#ffd374':'#f73708';c.beginPath();c.arc(0,-31,4,0,tau);c.fill()
 c.restore()
}
export function paintProps(c,room,progress,t,age){
 const i=room.depth
 if(!i)return
 const now=progress&&age<5?room.tasks[progress-1]:null
 if(i===3)room.tasks.forEach(([x,y],j)=>{
   if(j>=progress||j===progress-1&&now)shackle(c,x,y,j>=progress?0:age,t)
 })
 if(i===6)valve(c,1186,459,!progress?0:progress===1?age:1)
 if(i===5){
  for(let n=0;n<progress;n++){
   const [x,y]=room.tasks[n]
   bloom(c,x,y,65,39,.72+.12*Math.sin(t*4+n))
   bloom(c,x,y,16,9,1,'#ffb331')
   for(let k=0;k<8;k++){
    const a=(t*.65+seed(k))%1
    bloom(c,x+13*Math.sin(k+a*2),y-50*a,3,5,(1-a)*.7,'#ffb329')
   }
  }
 }
 if(i===7&&progress){
  const f=cap(age)
  bloom(c,1435,87,53,160,f*(.67+.18*Math.sin(3*t)))
  bloom(c,1435,176,151,43,f*.54)
 }
 if(i===8&&progress===2){
  bloom(c,1093,83,106,339,.65+.15*Math.sin(t*2))
  bloom(c,1093,186,190,73,.6)
  bloom(c,944,457,209,109,.55+.17*Math.cos(t*4))
 }
 if(i===9&&progress)bloom(c,423,256,175,98,.55+.11*Math.sin(4*t))
 if(i===10&&!progress)bloom(c,413,327,77,97,.51+.16*Math.sin(4*t))
 if(now){
  cinders(c,now[0],now[1]-14,(age-.2)/1.06,now[4]==='victory'?138:62)
  bloom(c,now[0],now[1],104,84,.68*Math.exp(-(((age-.24)/.19)**2)))
 }
}

