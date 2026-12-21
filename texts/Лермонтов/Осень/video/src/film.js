const captions=document.querySelectorAll('.verse span')
const emblem=document.createElement('canvas')
emblem.width=1920
emblem.height=1080

// Composite the entire fox once so the joints stay opaque inside the silhouette.
function coverFox(t,opacity){
  const screen=ctx
  ctx=emblem.getContext('2d')
  ctx.setTransform(2,0,0,2,0,0)
  ctx.clearRect(0,0,960,540)
  ctx.lineJoin='round';ctx.lineCap='round'
  fox(t,true)
  ctx=screen
  ctx.globalAlpha=opacity
  ctx.drawImage(emblem,0,0,960,540)
  ctx.globalAlpha=1
}

function frame(t){
  const title=1-ramp(t,cues[0]-.7,cues[0]-.04)+ramp(t,cues[12],cues[12]+.59)
  const night=ramp(t,cues[10]-.05,cues[10]+1.25)*(1-title)
  const lift=1-ramp(t,0,.62)+ramp(t,duration-1.09,duration-.23)
  ctx.setTransform(2,0,0,2,0,0)
  ctx.lineJoin='round';ctx.lineCap='round'
  const close=(1-title)*(.17+.17*sin(1.7*t))*(1-ramp(t,cues[8]-.51,cues[8]))
  const z=1+close*(1-.45*ramp(t,cues[5],cues[6]))
  const focus=242+112*(1-ramp(t,cues[5],cues[6]))
  at(460,focus,0,z);ctx.translate(-460,-focus)
  deck(t,title,night)
  forest(t,title,night)
  if(title<1){ctx.globalAlpha=1-title;field(t,night);ctx.globalAlpha=1}
  if(t>cues[4]-.4 && t<cues[8])flowers(t)
  leaves(t,title,night)
  if(t>=cues[6] && t<cues[8])ploughman(t)
  if(t>=cues[8] && t<cues[10]){
    const land=ramp(t,cues[9]+(cues[10]-cues[9])*.69,cues[10]+.15)
    if(land>0)for(let i=0;i<8;i++){
      leaf(508+(i-4)*(26+land*41),372-land*(52+15*i),.58,land*8+i,gold)
    }
    fox(t)
  }
  if(night)mist(t,night)
  if(title===1)fox(t,true)
  else if(title>0)coverFox(t,title)
  needle(t,lift)
  back()
  captions.forEach((s,i)=>{
    const dy=Math.round(18*(1-pop(t-cues[i])))
    s.style.transform=dy?`translateY(${dy}px)`:'none'
  })
}
