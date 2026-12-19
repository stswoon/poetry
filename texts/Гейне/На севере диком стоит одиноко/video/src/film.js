const spring=Motion.spring({keyframes:[0,1],stiffness:150,damping:19})
const opening=cues[0], sleep=cues[4], closing=cues[8]
const captions=[...document.querySelectorAll('.verse')]
for(const node of captions) {
  const size=min(80,floor(1536/(.601*node.textContent.length)))
  node.style.fontSize=size+'px'
  screen2d.font=`bold ${size}px "Courier New",monospace`
  if(screen2d.measureText(node.textContent).width>1536)throw Error(node.textContent)
}

function frame(t) {
  if(t<opening)north(t,true)
  else if(t<sleep-.15)north(t)
  else if(t<sleep+1.15){
    north(t)
    const u=ease(t,sleep-.15,sleep+1.15)
    const radius=round(41+324*u)
    disk(307,62,radius+3,'#fff6bb')
    screen2d.save()
    screen2d.beginPath()
    for(let y=0;y<210;y++){
      const w=floor(sqrt(max(0,radius**2-(y-62)**2)))
      if(w>0)screen2d.rect(307-w,y,w*2+1,1)
    }
    screen2d.clip()
    desert(t)
    screen2d.restore()
    for(let i=0;i<32;i++){
      const a=i*PI/16+u*.36
      star(307+radius*cos(a),62+radius*sin(a),i%4?1:3,u<.45?white:'#ffda56')
    }
  } else if(t<closing)desert(t)
  else {
    desert(t,true)
    const cut=round(-45+320*spring.next((t-closing)*1000).value)
    screen2d.save()
    screen2d.beginPath()
    for(let y=0;y<150;y++)screen2d.rect(0,y,max(0,cut-floor(y/2)),1)
    screen2d.clip()
    north(t,true)
    screen2d.restore()
    for(let y=0;y<150;y++)rect('#fff4ab',cut-floor(y/2),y,2)
  }
}
