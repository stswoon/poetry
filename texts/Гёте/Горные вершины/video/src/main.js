// Один непрерывный пролёт, в конце отражение в капле раскрывается на весь экран.
function panorama(t,p,title){
  mountainsAndLake(t,p)
  const shade=title?1:1-smooth(t,S[0]-.39,S[0])
  if(shade>0){
    c.globalAlpha=shade
    box(0,462,W,618,vert(462,1040,'#000d1e00','#001228d9','#020d1fee'))
    c.globalAlpha=1
  }
  spark(p,t)
}
function render(t){
  const p=pose(t), iris=smooth(t,endTitle-.64,endTitle+.04)
  if(iris<1){
    if(t<S[2])panorama(t,p,false)
    else {
      macro(t,p)
      spark(p,t)
    }
  }
  if(iris>0){
    c.save()
    c.beginPath();c.arc(dewX,dewY,radius+1280*iris,0,2*pi);c.clip()
    const time=1.68+(t-endTitle)*.34
    const center=pose(time), pull=1-iris
    c.translate(mix(center.x,dewX,pull),mix(center.y,dewY,pull))
    c.scale(1+pull,1+pull)
    c.translate(-center.x,-center.y)
    panorama(time,center,true)
    c.restore()
  }
  box(0,750,W,330,vert(750,1065,'#010d1c00','#010d1cde','#010c1ef7'))
  plane(paper)
}

const settle=Motion.spring({keyframes:[0,1],stiffness:440,damping:37,mass:1})
const tl=gsap.timeline({paused:true})
let last=-1
function seek(t){
  if(Math.abs(t-last)<.00001)return
  last=t
  render(t)
}
tl.to({time:0},{time:CFG.total,duration:CFG.total,ease:'none',onUpdate(){seek(tl.time())}},0)
for(const text of document.querySelectorAll('.type')){
  const {start,duration}=text.parentElement.dataset
  const at=Number(start)
  if(at>0)tl.fromTo(text,{y:17},{y:0,duration:.4,ease:u=>settle.next(600*u).value,immediateRender:false},at)
  if(text.parentElement.id==='intro')tl.to(text,{opacity:0,duration:.14,ease:'power2.in'},+duration-.14)
}
window.addEventListener('hf-seek',e=>seek(e.detail.time))
window.__timelines=window.__timelines||{}
window.__timelines.main=tl
seek(0)
