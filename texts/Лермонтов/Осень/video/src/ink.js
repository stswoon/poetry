const ctx=document.querySelector('#page').getContext('2d')
const tau=Math.PI*2, {sin,cos}=Math
const mix=(a,b,u)=>a+(b-a)*u
const unit=x=>Math.max(0,Math.min(1,x))
function ramp(t,a,b){const u=unit((t-a)/(b-a));return u*u*(3-2*u)}
const bounce=Motion.spring({keyframes:[0,1],stiffness:290,damping:25})
const pop=t=>t<=0?0:t>=.8?1:bounce.next(t*1000).value
const red='#ed1726',paper='#fffdf6',ink='#101017'
function at(x,y,angle=0,s=1,h=s){
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(s,h)
}
function back(){ctx.restore()}
function paint(shape,color,edge,width=1){
  if(color){ctx.fillStyle=color;ctx.fill(shape)}
  if(edge){ctx.strokeStyle=edge;ctx.lineWidth=width;ctx.stroke(shape)}
}
function path(d,...args){paint(new Path2D(d),...args)}
function dot(x,y,r,...args){const p=new Path2D();p.arc(x,y,r,0,tau);paint(p,...args)}
function box(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
function stroke(d,c,w){path(d,null,c,w)}
function mask(d){ctx.save();ctx.clip(new Path2D(d))}
function hash(i){const n=sin(i*137.1+41)*43312.5;return n-Math.floor(n)}
function tone(size,radius,base,color){
  const tile=document.createElement('canvas')
  tile.width=tile.height=size
  const p=tile.getContext('2d')
  p.fillStyle=base;p.fillRect(0,0,size,size)
  p.fillStyle=color
  for(const x of [0,size*.5,size]){
    for(const y of x===size*.5?[size*.5]:[0,size]){
      p.beginPath();p.arc(x,y,radius,0,tau);p.fill()
    }
  }
  return ctx.createPattern(tile,'repeat')
}
const light=tone(5,.76,paper,ink),grey=tone(5,1.22,paper,ink),dark=tone(5,1.03,ink,paper)
const fleck=tone(6,.94,'transparent',ink)
function slash(x,y,x2,y2,w,c=ink){
  const a=Math.atan2(y2-y,x2-x)
  const dx=sin(a)*w*.5,dy=cos(a)*w*.5
  ctx.fillStyle=c;ctx.beginPath()
  ctx.moveTo(x-dx,y+dy);ctx.lineTo(x2,y2);ctx.lineTo(x+dx,y-dy);ctx.fill()
}
function rays(x,y,r,amount,t,intensity=1){
  for(let i=0;i<amount;i++){
    const a=hash(i)*tau, dx=cos(a),dy=sin(a)
    const b=r*(.78+hash(321+i)*.76+.06*sin(t*16+i))
    const z=b+60+hash(91+i)*620
    slash(x+z*dx,y+z*dy,x+b*dx,y+b*dy,(i%7===0?10:1+3*hash(i+37))*intensity)
  }
}
function gutter(x,tilt){
  const d='M'+(x+tilt)+' -6L'+(x-tilt)+' 396'
  stroke(d,ink,19);stroke(d,paper,8)
}
function maple(x,y,scale,a,c=red,roll=1){
  at(x,y,a,scale*roll,scale)
  const leaf='M0 16L-15 18L-12 13L-31 1L-25-2L-29-12L-17-10L-16-16L-9-6L-14-29L-6-25L0-44L7-25L14-30L10-6L18-17L19-11L31-14L26-2L32 1L12 13L15 18Z'
  stroke('M0 13Q0 24-5 32',ink,3.8)
  path(leaf,c,ink,2.4)
  if(c===red){
    path('M0 15L-15 18L-12 13L-30 1L-8 9L-17-10L-1 6L0-40Z','#b50618')
    stroke('M0 16L0-29M0 11L-22-6M0 11L22-6M0 7L-9-17M0 7L9-17',ink,1.35)
    stroke('M1 7L1-20M2 12L17 2',paper,.85)
  }else if(c!==ink)stroke('M0 14V-24M0 11L-20-5M0 11L18-3',ink,1.6)
  back()
}
