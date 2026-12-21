let ctx=document.querySelector('#disc').getContext('2d')
const tau=Math.PI*2, {sin,cos}=Math
const mix=(a,b,u)=>a+(b-a)*u
const unit=x=>Math.max(0,Math.min(1,x))
function ramp(t,a,b){const u=unit((t-a)/(b-a));return u*u*(3-2*u)}
const bounce=Motion.spring({keyframes:[0,1],stiffness:290,damping:25})
const pop=t=>t<=0?0:t>=.8?1:bounce.next(t*1000).value
const gold='#ffc970',ivory='#fff1c8',ink='#14121b'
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
function grad(x,y,a,b,...colors){
  const g=ctx.createLinearGradient(x,y,a,b)
  colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v))
  return g
}
const brass=(x,w)=>grad(x,0,x+w,2,'#674024','#ffe6a9','#dca052','#855134','#513229','#ffdf99','#8b5630')
function print(t,y,font,c){
  ctx.font=font;ctx.textAlign='center';ctx.fillStyle=c;ctx.fillText(t,0,y)
}

// Keep sub-pixel grooves at capture resolution; only the reflections rotate.
function lacquer(){
  const c=document.createElement('canvas')
  c.width=c.height=2200
  const o=c.getContext('2d')
  o.scale(2,2);o.translate(550,550)
  const shade=o.createLinearGradient(-360,-350,320,400)
  ;['#070711','#2c3643','#0e1016','#354250','#111019','#191b22','#06040e'].forEach((v,i)=>shade.addColorStop(i/6,v))
  o.beginPath();o.arc(0,0,544,0,tau);o.fillStyle=shade;o.fill()
  for(let i=0;i<292;i++){
    o.beginPath();o.arc(0,0,535-i*1.6,0,tau)
    o.strokeStyle=i%38<2?'#0c0b13':`rgba(230,233,251,${.1+.08*sin(i*35)})`
    o.lineWidth=i%38<2?2:.66;o.stroke()
  }
  for(let i=0;i<4;i++){
    o.rotate(tau/4)
    const glow=o.createLinearGradient(-90,0,90,0)
    glow.addColorStop(0,'#fff5cf00');glow.addColorStop(.5,'#fff5cf30');glow.addColorStop(1,'#fff5cf00')
    o.fillStyle=glow;o.beginPath();o.arc(0,0,535,-1.98,-1.16);o.lineTo(0,0);o.fill()
  }
  return c
}
const discTexture=lacquer()
function deck(t,title,night){
  box(0,0,960,540,grad(0,0,960,460,'#321a19','#905135','#3d201a'))
  for(let i=0;i<295;i++)stroke(`M0 ${2*i}q450 ${sin(i*276)*13} 970 -4`,i%3?'#1f0f1150':'#ffd89e45',.9)
  const cx=415+title*8,cy=152+title*62
  at(cx,cy)
  dot(0,0,495,'#080810','#d1aa79',2)
  at(0,0,t*.32+.35*sin(t*.4))
  ctx.drawImage(discTexture,-495,-495,990,990)
  for(let i=0;i<45;i++){
    ctx.rotate(tau/45)
    box(0,-486,i%5?2:4,i%5?4:8,'#e6d6ad99')
  }
  back()
  if(night){
    ctx.globalAlpha=night
    dot(0,0,486,'#08132f99')
    for(let i=0;i<70;i++){
      const x=sin(i*47)*360,y=cos(i*13)*155
      dot(x,y,1+.6*sin(3*t+i),ivory)
    }
    ctx.globalAlpha=1
  }
  const r=130+title*71-night*58
  at(0,0,0,r/150)
  dot(0,0,151,grad(0,-150,0,150,'#ff9944','#e94a19','#9e2920'),'#240f15',2)
  if(night){
    ctx.globalAlpha=night
    dot(0,0,151,grad(0,-142,0,146,'#d7e5ef','#9fb8d7','#6581a6'))
    for(let i=0;i<15;i++)dot(sin(29*i)*95,cos(34*i)*89,7+7*sin(i*12),'#d5e6f737')
    ctx.globalAlpha=1
  }
  dot(0,0,144,null,night>.5?'#dde6f2':gold,1.3)
  dot(0,0,134,null,'#47121765')
  at(0,0,t*.72)
  for(let i=0;i<72;i++){ctx.rotate(tau/72);box(0,-142,1.45,i%6===0?7:4,ivory)}
  back()
  if(title>0){
    ctx.globalAlpha=title
    print('ОСЕНЬ',-40,'900 54px "Arial Black",Arial',ivory)
    print('Михаил Юрьевич Лермонтов',-16,'bold 15px "Trebuchet MS",Arial','#361716')
    print('1828',36,'bold 18px "Trebuchet MS",Arial',ivory)
    ctx.globalAlpha=1
  }
  dot(0,0,10,'#210e0b');dot(0,-1,8,brass(-8,16));dot(-1,-4,4,ivory)
  back();back()
}
function needle(t,lift){
  at(918,43,.52+.075*t/duration-.42*lift)
  dot(0,0,54,brass(-54,108),ink,4);dot(0,0,42,'#171722',gold)
  box(-11,-68,22,295,brass(-11,22))
  box(-18,-92,36,68,ink);box(-16,166,32,55,'#1c1c24')
  path('M-15 209H15L27 277L19 312H-19L-27 277Z',brass(-28,56),'#201f26',4)
  box(-17,224,34,65,'#201e25')
  for(const y of [238,271]){dot(0,y,5,brass(-5,10));stroke(`M-3 ${y+2}l6 -4`,ink,1)}
  box(-14,300,28,21,'#ef4a29')
  if(!lift)dot(0,323,2.4,'#fff4c4')
  back()
}
