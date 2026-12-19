const W=1920, H=1080, pi=Math.PI, {sin,cos,pow,abs}=Math
const frame=document.getElementById('landscape')
let c=frame.getContext('2d')
const clamp=x=>Math.min(1,Math.max(0,x))
const mix=(a,b,u)=>a+(b-a)*u
function smooth(t,a,b){
  const u=clamp((t-a)/(b-a))
  return u*u*(3-2*u)
}

// Лес и грани скал рисуем один раз, отдельно от движущегося света.
function layer(draw,k=1){
  const canvas=document.createElement('canvas'), screen=c
  canvas.width=W*k; canvas.height=H*k
  c=canvas.getContext('2d'); c.scale(k,k)
  draw()
  c=screen
  return canvas
}
function plane(img,k=1,x=0,y=0){
  c.drawImage(img,x-W*(k-1)/2,y-H*(k-1)/2,W*k,H*k)
}
let seed=47
function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
function grad(a,...cols){cols.forEach((v,i)=>a.addColorStop(i/(cols.length-1),v));return a}
function lin(x,y,u,v,...cols){return grad(c.createLinearGradient(x,y,u,v),...cols)}
function vert(y,v,...cols){return lin(0,y,0,v,...cols)}
function rad(x,y,r,...cols){return grad(c.createRadialGradient(x,y,0,x,y,r),...cols)}
function box(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
function dot(x,y,r,col,ry=r){c.fillStyle=col;c.beginPath();c.ellipse(x,y,r,ry,0,0,pi*2);c.fill()}
function shape(d,col,stroke,width=1){let p=typeof d=='string'?new Path2D(d):d;if(col){c.fillStyle=col;c.fill(p)}if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke(p)}return p}
function path(a){let p=new Path2D();a.forEach(([x,y])=>p.lineTo(x,y));return p}
function halo(x,y,r,col){dot(x,y,r,rad(x,y,r,col,col.slice(0,7)+'00'))}
function star(x,y,r,col){
  c.save();c.translate(x,y);c.scale(r,r)
  shape('M0 -1Q.04 -.08 .78 0Q.06 .06 0 1Q-.06 .06 -.78 0Q-.04 -.08 0 -1',col);c.restore()
}
function stars(n,maxy){for(let i=0;i<n;i++){
  let x=rnd()*W,y=rnd()*maxy,r=.4+pow(rnd(),6)*2.1
  c.globalAlpha=.35+.64*rnd();dot(x,y,r,'#eaffff')
  if(i%57==0){halo(x,y,18,'#b2ffff66');star(x,y,6+10*rnd(),'#fffbe3')}
}c.globalAlpha=1}
function rough(anchors,amp,step=3){
  let a=[anchors[0]]
  function split(x,y,u,v){if(abs(u-x)<step){a.push([u,v]);return}
    let m=(x+u)/2,b=(y+v)/2+amp*pow(abs(u-x),.68)*(rnd()-.5)
    split(x,y,m,b);split(m,b,u,v)}
  for(let i=1;i<anchors.length;i++)split(...anchors[i-1],...anchors[i])
  return a
}
function ridge(a,col,amplitude=1.5){
  const top=rough(a,amplitude), p=path([...top,[a.at(-1)[0],1200],[a[0][0],1200]])
  shape(p,col);return top
}
function pine(x,y,h,col){
  c.save();c.translate(x,y);c.scale(h/100,h/100)
  let a=[[0,-100]]
  for(let k of [-1,1]){let row=[]
    for(let i=0;i<15;i++){let b=-99+i*6,w=(.9+i)*(.68+rnd()*.6)
      row.push([k*w*.34,b+1],[k*w,b+6+rnd()*3],[k*w*.6,b+7])}
    if(k==1)row.reverse()
    a.push(...row,...(k<0?[[-1.1,0],[1.1,0]]:[[0,-100]]))
  }
  shape(path(a),col);box(-.9,-80,1.8,80,col);c.restore()
}
function grove(points,col,h){
  let line=ridge(points,col,1.1)
  for(let i=1;i<line.length;i+=2){let [x,y]=line[i];pine(x,y+5,h*(.2+.8*rnd()),col)}
}
function peak(x,y,k){
  c.save();c.translate(x,y);c.scale(k,k)
  let top=ridge([[-490,360],[-300,228],[-230,181],[-204,183],[-108,95],[-89,93],[0,0],[53,63],[77,65],[150,144],[178,135],[214,170],[244,163],[429,330]],vert(0,400,'#407d91','#15435d','#0d2f47'),1.67)
  c.save();c.clip(path([...top,[429,500],[-490,500]]))
  for(let i=0;i<top.length;i+=3){
    let [a,b]=top[i],len=15+pow(rnd(),2)*200
    let dir=a>0?-1.24:-.72
    shape(path([...rough([[a-6,b-4],[a+dir*len,b+len]],1.24),[a+dir*len*.26+7,b+len*.25],[a+10,b-3]]),rnd()<.6?'#12324c99':'#b9faf999')
  }
  for(let i=0;i<top.length;i+=2){
    let [a,b]=top[i],len=10+pow(rnd(),3)*(a>0?55:130)
    if(a>0&&rnd()<.68)continue
    shape(path([...rough([[a-5,b-3],[a-len*1.35,b+len]],1.15),[a-6,b+13],[a+9,b-10]]),a>0?'#84c1cfbb':'#b3f3f1cd')
  }
  shape(path(rough([[0,0],[19,87],[56,154],[88,174],[135,270],[400,358],[470,-30]],2.1)),'#09223f96')
  c.restore();shape(path(top),null,'#b5fcf6bb',2);c.restore()
}
