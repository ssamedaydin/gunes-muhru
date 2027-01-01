// Reuse ARKHAZAR's original class poses. All coordinates below are source
// pixels, with an anatomical root between the boots rather than the atlas center.
const sheets = {
  muhafiz: ['gunes-muhafizi','gunes-muhafizi-hareket','gunes-muhafizi-capraz-kesis'],
  okcu: ['diken-okcusu','diken-okcusu-hareket','diken-okcusu-pozlar'],
  kahin: ['ay-kahini','kahin-bicak-temel-hareket'],
  bicak: ['kul-bicagi','kahin-bicak-temel-hareket']
}
const lights = {
  A: [[.79,.64,.62], [1.16,.92,.72], [255,142,54]],
  B: [[.49,.66,.80], [.89,1.02,1.13], [85,210,255]],
  C: [[.52,.58,.79], [.94,.96,1.15], [135,175,255]]
}
function layer(w,h){
  const c = document.createElement('canvas')
  c.width=w; c.height=h
  return c.getContext('2d')
}
function prepare(img, sx, sy, sw, sh, root, feet, stature){
  // Work at about 2.5x the expected display size. The sword sometimes crosses
  // the nominal cell boundary. Its extra source pixels belong only to the swing.
  const scale=240/stature
  const w=Math.round(sw*scale), h=Math.round(sh*scale)
  const c=layer(w,h)
  c.imageSmoothingQuality='high'
  c.drawImage(img,sx,sy,sw,sh,0,0,w,h)
  const raw=c.getImageData(0,0,w,h).data
  const rim=new Float32Array(w*h)
  const surface=new Float32Array(w*h)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const k=y*w+x, i=k*4
    if(!raw[i+3]) continue
    const lum=(raw[i]*.27+raw[i+1]*.62+raw[i+2]*.11)/255
    const top=y<5?0:raw[i+3-w*20]/255
    const front=x>=w-4?0:raw[i+3+16]/255
    const back=x<3?0:raw[i+3-12]/255
    const incidence=Math.max(1-top,(1-front)*.82,(1-back)*.64)
    const lift=1-y/h
    rim[k]=(incidence+.1*lum)*(.33+lum)*(.43+.62*lift)
    surface[k]=.82+.20*lift+.15*lum
  }
  // Light maps are baked once for each visited scene. The frame loop only
  // interpolates two textures, with no pixel reads, filter or GPU readbacks.
  const cache=new Map()
  return {x:-root*scale,y:-feet*scale, maps(theme){
    if(cache.has(theme))return cache.get(theme)
    const [shade,key,edge]=lights[theme]||lights.A
    const pair=[shade,key].map((rgb,j)=>{
      const out=layer(w,h), pixels=out.createImageData(w,h), data=pixels.data
      for(let k=0;k<w*h;k++){
        const i=k*4
        if(!raw[i+3])continue
        for(let ch=0;ch<3;ch++){
          const value=raw[i+ch]*surface[k]*rgb[ch]
          const spec=edge[ch]*rim[k]*(j?.96:.48)
          data[i+ch]=value+spec+rgb[ch]*3
        }
        data[i+3]=raw[i+3]
      }
      out.putImageData(pixels,0,0)
      return out.canvas
    })
    cache.set(theme,pair)
    return pair
  }}
}

function guardianPoses(idle,motion,slash){
  const rest=prepare(idle,0,0,672,672,361,642,614)
  const walk=[132,127,129,129].map((root,i)=>
    prepare(motion,256*i,512,256,249,root,[245,246,244,245][i],242))
  const ready=prepare(slash,0,0,384,384,196,336,311)
  const pull=prepare(slash,384,0,384,384,190,336,311)
  const wind=prepare(motion,256,759,256,265,128,253,242)
  const slashUp=prepare(slash,0,384,384,384,202,353,311)
  const thrust=prepare(motion,512,768,282,256,126,243,242)
  const lower=prepare(motion,796,768,228,256,100,246,242)
  return {rest,walk,attack:f=>f<.11?ready:f<.24?pull:f<.375?wind:
    f<.47?slashUp:f<.645?thrust:f<.865?lower:ready}
}

function classPoses(cls,idle,motion,strike=motion){
  if(cls==='muhafiz')return guardianPoses(idle,motion,strike)
  const bow=cls==='okcu', mage=cls==='kahin'
  const rest=prepare(idle,0,0,672,672,bow?350:343,642,612)
  // The mage and rogue share a sheet, one walk and one attack row apiece.
  const row=(image,y,roots,feet)=>roots.map((root,i)=>
    prepare(image,256*i,256*y,256,256,root,feet,239))
  const walk=row(motion,cls==='bicak'?2:0,
    bow?[134,137,131,135]:mage?[139,138,138,138]:[146,137,138,134],245)
  const frames=row(strike,bow?0:mage?1:3,
    bow?[127,123,121,118]:mage?[117,123,109,121]:[130,126,117,124],bow?246:251)
  const attack=f=>frames[f<.12?0:f<.24?1:f<.41?2:f<.75?3:0]
  // The caster and rogue both extend fully in the third pose.
  return {rest,walk,attack:bow?attack:f=>frames[f<.11?0:f<.34?1:f<.61?2:f<.87?3:0]}
}

export async function loadKnight(cls='muhafiz'){
  if(!Object.hasOwn(sheets,cls))cls='muhafiz'
  const images=await Promise.all(sheets[cls].map(async n=>{
    const img=new Image()
    img.src=new URL('../art/kahramanlar/'+n+'.webp',import.meta.url).href
    await img.decode()
    return img
  }))
  const {rest,walk,attack}=classPoses(cls,...images)
  const ranged=cls==='okcu'||cls==='kahin'
  let side=1
  function drawKnight(ctx,{x,y,height,dx=1,dy=0,moving=false,time=0,step=0,light=.6,theme='A',action=0}){
    if(Math.abs(dx)>.055)side=dx<0?-1:1
    let pose=rest, lift=0, lean=0, reach=0
    if(action>0 && action<1){
      pose=attack(action)
      const hit=Math.exp(-((action-.495)**2)/.0105)
      reach=ranged?-.014*hit:.085*hit-.025*Math.sin(2*Math.PI*action)
      lean=ranged?-.016*hit:.038*hit-.033*Math.sin(2*Math.PI*action)
      lift=-.03*hit
    }else if(moving){
      const phase=(step/.94)%1
      pose=walk[Math.floor(phase*4+.5)%4]
      const beat=2*Math.PI*phase
      lift=-.016*Math.cos(2*beat)
      lean=.025+.008*Math.sin(2*beat)
      reach=.009*Math.sin(beat)
    }else{
      const breath=Math.sin(time*2.24)
      lift=.011*breath
      lean=.005*Math.sin(time*2.24-.7)
    }
    const amount=Math.min(1,Math.max(0,light))
    const [shade,bright]=pose.maps(theme)
    ctx.save()
    ctx.translate(x+height*side*reach,y+height*reach*dy*.52)
    const unit=height/240
    ctx.transform(unit*side,0,-unit*lean*side,unit*(1+lift),0,0)
    ctx.imageSmoothingEnabled=true
    const alpha=ctx.globalAlpha
    if(amount<.998)ctx.drawImage(shade,pose.x,pose.y)
    if(amount>.002){
      ctx.globalAlpha=alpha*amount
      ctx.drawImage(bright,pose.x,pose.y)
    }
    ctx.restore()
  }
  drawKnight.cls=cls
  return drawKnight
}
