// Light the stone floor and architecture separately. Scene coordinates in authored pixels.
const vertex=`
attribute vec2 point;
varying vec2 uv;
void main(){uv=vec2(point.x,-point.y)*.5+.5; gl_Position=vec4(point,0.,1.);}
`
const fragment=`
precision highp float;
varying vec2 uv;
uniform sampler2D base, material, clouds;
uniform vec4 viewBox;
uniform vec2 hero,altar;
uniform float clockTime,torch,flare,beat,mode,relic,chamber;
uniform vec3 sources[4];
const vec2 size=vec2(1672.,941.);
float soft(float x){return max(0.,1.-abs(x));}
float hot(vec2 p,vec2 limits){vec2 d=p/limits;return max(0.,1./(1.+dot(d,d))-.07);}
float field(vec2 p){return texture2D(clouds,p/256.).r;}
float noise(vec2 p){return field(p)*.57+field(p*2.04)*.29+field(p*4.35)*.14;}
float lum(vec3 v){return dot(v,vec3(.255,.62,.125));}
vec3 sampleAt(vec2 p){return texture2D(base,p/size).rgb;}
// A falling sheet stretches under gravity. Keep the flow inside the hot,
// exposed material so the stone lip, parapets and throne still occlude it.
void cascade(inout vec3 c,vec2 p,vec2 lip,vec2 pool,float width,float heat,float t){
 float h=pool.y-lip.y;
 float y=p.y-lip.y;
 float f=clamp(y/h,0.,1.);
 float x=p.x-mix(lip.x,pool.x,f);
 if(abs(x)>width*4.||y< -14.||y>h+64.)return;
 float travel=(sqrt(max(0.,y)+36.)-6.)*.58;
 vec2 stream=vec2(x*.092+lip.x*.17,travel-t*3.45);
 float eddy=field(stream*vec2(.73,.63));
 stream.x+=(eddy-.5)*.78;
 float strand=noise(stream*vec2(2.25,1.));
 float crust=field(stream*vec2(4.9,5.6)+vec2(0.,t*.5));
 float vein=field(stream*vec2(8.,8.5)+crust*.64);
 float side=abs(x)/width+.13*(eddy-.5);
 float sheet=(1.-smoothstep(.72,1.15,side))*smoothstep(0.,12.,y)*(1.-smoothstep(h-12.,h+8.,y));
 float core=1.-smoothstep(.45,.88,side);
 float molten=smoothstep(.31,.71,strand+.31*(crust-.5)+.13*(vein-.5));
 vec3 flow=mix(vec3(.58,.046,.002),vec3(1.26,.53,.025),molten);
 flow+=vec3(.17,.52,.33)*smoothstep(.59,.85,strand+.25*(eddy-.45));
 flow+=vec3(.49,.44,.29)*smoothstep(.68,.94,vein+.25*(crust-.54));
 c=mix(c,flow,sheet*mix(.72*heat,.79,core));
 // Short, broken wavelets run outwards from the impact point.
 float radius=length((p-pool)*vec2(1.,2.45));
 float spray=1.-smoothstep(width*.42,width*3.75,radius);
 float wave=field(vec2(radius*.082-t*3.05,x*.084+eddy));
 c+=vec3(1.,.46,.105)*spray*(.085+heat*(wave*.82-.18));
 c+=vec3(1.,.27,.035)*hot(p-pool,vec2(width*1.9,width*1.16))*(.10+.035*sin(t*6.4+lip.x));
}
void main(){
 vec2 p=viewBox.xy+uv*viewBox.zw;
 vec3 col=sampleAt(p);
 float t=clockTime, l=lum(col);
 float floorMask=texture2D(material,p/size).r;
 bool a=mode<.5, b=mode>.5&&mode<1.5;
 vec3 fire=a?vec3(1.,.387,.094):b?vec3(.16,.84,.84):vec3(.14,.435,1.);
 // Recessed darks open under a local lamp. Luminance gradients approximate stone relief.
 vec2 q=(p-hero)*vec2(1.,1.58);
 float reach=length(q);
 float intensity=hot(q,vec2(147.));
 vec3 c=col*(a?vec3(.94,.91,.92):b?vec3(.81,.937,1.03):vec3(.9,.94,1.03));
 c*=.93+.072*smoothstep(.05,.31,l);
 vec2 slope=vec2(lum(sampleAt(p+vec2(1.8,0.)))-lum(sampleAt(p-vec2(1.8,0.))),lum(sampleAt(p+vec2(0.,1.8)))-lum(sampleAt(p-vec2(0.,1.8))));
 vec3 normal=normalize(vec3(slope*3.5,1.));
 vec3 light=normalize(vec3(-q,126.));
 float lambert=clamp(dot(light,normal),.0,1.);
 float glint=pow(max(0.,dot(normal,normalize(light+vec3(.0, .65,.76)))),16.);
 float jitter=.96+.055*sin(6.6*t)+.04*sin(15.5*t);
 float source= (torch*jitter + 1.3*flare);
 vec3 lamp=vec3(1.,.614,.29);
 float wash=source*intensity*mix(.17,1.,floorMask);
 c+=lamp*wash*((.105+l*.49)*(.33+.67*lambert)+glint*(.055+l*.28));
 c+=lamp*source*hot(p-hero+vec2(0.,60.),vec2(77.,76.))*.048;
 // Individually moving flame tongues, reflected energy and glow
 for(int i=0;i<4;i++){
  vec3 s=sources[i];
  if(s.z<.1)continue;
  vec2 d=p-s.xy;
  float age=t*1.37+float(i)*3.2;
  float flicker=.65+.19*sin(age*6.5)+.09*sin(age*11.7+.2)+.065*sin(age*19.);
  float factor=(b?.72:1.)*flicker;
  c+=fire*hot(d,vec2(81.,97.))*(.13+.25*factor);
  c+=col*(hot(d,vec2(163.))*(factor-.54)*.62);
  if(!b&&abs(d.x)<s.z&&d.y<5.&&d.y>-1.8*s.z){
   vec2 e=vec2(d.x,-d.y)/s.z;
   float n=noise(e*vec2(2.9,1.82)+vec2(age*.29,age*3.6));
   float f=1.-length(vec2((e.x+(n-.5)*.7+sin(e.y*6.-age*7.)*.058)*2.9,e.y*.8+.19));
   float shape=smoothstep(-.04,.25,e.y)*smoothstep(-.26,.3,f+(n-.61)*1.3);
   float tongue=noise(vec2(e.x*5.5+sin(e.y*4.+age*5.)*.48,e.y*1.7-age*4.3));
   float margin=(1.-smoothstep(.25,.74,abs(e.x)))*(1.-smoothstep(1.,1.75,e.y))*smoothstep(.02,.53,e.y);
   c*=1.-margin*.53*smoothstep(.18,.72,e.y)*(1.-smoothstep(.36,.62,tongue));
   c+=fire*margin*smoothstep(.43,.76,tongue)*.72;
   c+=mix(fire,vec3(1.,.96,.75),a?.34:.13)*shape*(.64+.5*flicker);
  }
 }
 // Air currents, doorway shafts and illuminated mist
 vec2 v=p*vec2(.004,.009);
 float drift=noise(v+vec2(-t*.124,t*.043));
 float tendril=noise(v*1.67+vec2(.04*t,drift-t*.08));
 float mist=max(0.,drift*.8+tendril*.58-.575);
 if(a){
   c+=vec3(.77,.36,.18)*mist*.045;
   if(chamber<.5){
     float gate=hot(p-vec2(1497.,83.),vec2(116.,94.));
     c+=fire*gate*(drift*.5+.22);
     c+=vec3(.77,.36,.18)*mist*.48*smoothstep(730.,960.,p.y)*smoothstep(970.,1300.,p.x);
     c+=fire*hot(p-vec2(1390.,925.),vec2(195.,98.))*(.12+.08*sin(t*3.1)+.06*sin(t*8.));
   }else{
     float heat=smoothstep(.47,.86,col.r)*smoothstep(.24,.6,col.r-col.b);
     float flicker=.5+.24*sin(t*4.2+drift*8.)+.18*sin(t*8.5+tendril*9.);
     c+=vec3(1.,.55,.19)*heat*(.13*flicker-.035);
     if(abs(chamber-6.)<.5){
       cascade(c,p,vec2(961.,158.),vec2(951.,408.),30.,heat,t);
     }else if(abs(chamber-8.)<.5){
       cascade(c,p,vec2(866.,-58.),vec2(861.,151.),25.,heat,t);
       cascade(c,p,vec2(1339.,-35.),vec2(1320.,181.),24.,heat,t);
     }
     if(heat>.01&&(abs(chamber-6.)<.5||abs(chamber-4.)<.5)){
       float shimmer=field(p*vec2(.047,.124)+vec2(-t*.62,drift*4.+t*.38));
       c+=vec3(.84,.61,.18)*heat*(shimmer-.43)*.38;
     }
   }
 }else if(b){
   float ray=p.x+p.y*.68;
   float shafts=field(vec2(ray*.021+t*.046,.56))*.69+field(vec2(ray*.084+.45,1.))*.31;
   float cone=smoothstep(1290.,1450.,ray)*(1.-smoothstep(1550.,1710.,ray))*smoothstep(95.,178.,p.y)*(1.-smoothstep(230.,740.,p.y));
   c+=vec3(.66,.86,1.)*cone*shafts*(.34+.036*sin(t*2.2));
   c+=vec3(.38,.74,.84)*mist*(.21+.33*floorMask);
   c+=vec3(.14,.8,.74)*hot(p-vec2(420.,440.),vec2(300.,182.))*(.09+drift*.09);
   c+=vec3(.38,.73,.79)*floorMask*max(l-.21,0.)*field(p*vec2(.082,.3)+vec2(0.,t*.9))*.3;
 }else{
   c+=vec3(.28,.39,1.)*mist*(.1+.64*(1.-floorMask));
   c+=vec3(.24,.45,1.)*hot(p-vec2(1517.,50.),vec2(105.,90.))*(.4+.12*sin(t*2.));
 }
 vec2 r=(p-altar)*vec2(1.,1.84);
 float len=length(r);
 float ring=soft((len-beat*375.)/15.)*(1.-beat);
 c+=fire*floorMask*(ring*.56+relic*hot(r,vec2(188.))*(l*1.05+.125));
 c+=fire*flare*hot(q,vec2(198.))*.23;
 gl_FragColor=vec4(c,1.);
}`
export function createLights(canvas){
 const gl=canvas.getContext('webgl',{alpha:false,antialias:false,powerPreference:'high-performance'})
 if(!gl)return null
 const prog=gl.createProgram()
 for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
   const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh)
   if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh))
   gl.attachShader(prog,sh)
 }
 gl.linkProgram(prog)
 if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog))
 gl.useProgram(prog)
 const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW)
 const i=gl.getAttribLocation(prog,'point');gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,2,gl.FLOAT,false,0,0)
 const u=Object.fromEntries('base material clouds clockTime viewBox hero altar mode chamber torch flare beat relic sources'.split(' ').map(n=>[n,gl.getUniformLocation(prog,n)]))
 function texture(name,num){
   gl.uniform1i(u[name],num);gl.activeTexture(gl.TEXTURE0+num);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
   for(const key of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,key,gl.LINEAR)
   for(const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,key,num===2?gl.REPEAT:gl.CLAMP_TO_EDGE)
 }
 texture('base',0);texture('material',1);texture('clouds',2)
 const seeds=Uint8Array.from({length:65536},()=>Math.random()*256)
 gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE,256,256,0,gl.LUMINANCE,gl.UNSIGNED_BYTE,seeds)
 function scene(img,data,index){
   const mask=document.createElement('canvas');mask.width=1672;mask.height=941
   const ctx=mask.getContext('2d');ctx.fillStyle='#fff';ctx.filter='blur(22px)'
   ctx.beginPath();data.path.forEach(([x,y])=>ctx.lineTo(x,y));ctx.closePath();ctx.fill()
   ;[img,mask].forEach((im,k)=>{gl.activeTexture(gl.TEXTURE0+k);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im)})
   gl.uniform1f(u.mode,index);gl.uniform1f(u.chamber,data.depth??0);gl.uniform2fv(u.altar,data.altar)
   const arr=new Float32Array(12);arr.set(data.sources.flat());gl.uniform3fv(u.sources,arr)
 }
 function draw(t,box,player,torch,flare,relic,beat,altar){
   gl.viewport(0,0,canvas.width,canvas.height)
   gl.uniform1f(u.clockTime,t);gl.uniform1f(u.torch,torch);gl.uniform1f(u.flare,flare);gl.uniform1f(u.beat,beat);gl.uniform1f(u.relic,relic)
   gl.uniform2f(u.hero,player.x,player.y);gl.uniform4fv(u.viewBox,box)
   if(altar)gl.uniform2fv(u.altar,altar)
   gl.drawArrays(gl.TRIANGLES,0,3)
 }
 return {scene,draw}
}
