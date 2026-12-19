// Лист и жилки строятся вокруг одной дуги. Капля и искра делят точку касания.
const dewX=1164, dewY=496, radius=79
function leaf(x,y,turn,k,main){
  c.save(); c.translate(x,y); c.rotate(turn); c.scale(k,k)
  const center=u=>-124*sin(pi*u)
  function vein(u,w){
    const height=pow(Math.max(0,sin(u*pi)),.83)
    return [1150*u,center(u)+w*height]
  }
  let edge=[]
  for(let side of [-1,1]){
    for(let i=0;i<=300;i++){
      const u=side<0?i/300:1-i/300
      edge.push(vein(u,side*(227+3*cos(i*.64)+rnd()*4)-18))
    }
  }
  const border=path(edge)
  shape(border,lin(150,-400,840,180,'#0d3852','#23716e','#378f78','#083745'),
    main?'#a1f3bb':'#479483',4)
  c.clip(border)
  shape(path([...edge.slice(0,301),...edge.slice(301).map((_,i)=>vein(1-i/300,0))]),
    lin(360,-300,690,36,'#4ab494','#165451','#51b79b'))
  for(let side of [-1,1]){
    for(let i=0;i<16;i++){
      const u=i*.058, v=u+.20
      const [x0,y0]=vein(u,0),[x1,y1]=vein(v,side*290)
      const qx=x0+139,qy=y0+side*35-44*cos(u*pi)
      const rib=new Path2D()
      rib.moveTo(x0,y0);rib.quadraticCurveTo(qx,qy,x1,y1)
      shape(rib,null,'#06283372',6)
      shape(rib,null,'#b4fabbba',3)
      for(let j=1;j<11;j++){
        const w=j/11, w0=(1-w)*(1-w),w1=2*w*(1-w)
        const X=w0*x0+w1*qx+w*w*x1,Y=w0*y0+w1*qy+w*w*y1
        shape(path([[X,Y],[X+57,Y+side*18-12*cos(u*pi)]]),null,'#bceec94a',1.8)
      }
    }
  }
  let spine=path(Array.from({length:101},(_,i)=>vein(i/100,0)))
  shape(spine,null,'#062f38a3',13);shape(spine,null,'#caf8a5',6)
  if(main){
    for(let i=0;i<1260;i++){
      dot(1150*rnd(),-372+500*rnd(),rnd()*3.5,'#dcfff53d',.5+rnd()*2)
    }
  }
  c.restore()
}
const twig=layer(()=>{
  shape('M-28 176Q190 174 448 307L444 325Q170 218 -26 254Z',vert(157,304,'#063043','#131c28'),'#458579',4)
  leaf(252,237,-.68,.74,false)
  leaf(340,272,1.52,.68,false)
  leaf(17,219,1.81,.59,false)
  leaf(420,310,.41,1,true)
  for(let [x,y,r] of [[584,271,17],[784,279,28],[876,416,10],[1215,600,17],[1103,292,11]]){
    dot(x,y+5,r,'#06343f9e')
    dot(x,y,r,rad(x+r*.36,y+r*.48,r*1.6,'#beefca','#166361','#135254'))
    dot(x-r*.32,y-r*.46,r*.28,'#e1fff6')
  }
},1.25)
const glints=Array.from({length:82},()=>[rnd()*W,rnd()*H,rnd()*42+8,rnd()*5])
function droplet(t,p){
  c.save(); c.translate(dewX,dewY)
  dot(0,32,105,'#0219267d',61)
  const border=new Path2D()
  border.arc(0,0,radius,0,pi*2);c.clip(border)
  c.drawImage(sky,-142,-85,285,175)
  c.drawImage(mountains,-149,-58,277,173)
  c.drawImage(forest,-136,-57,270,173)
  dot(0,0,radius,rad(0,-4,88,'#16e0df00','#1389bd15','#b8ffe6bb'))
  shape('M-65 -9Q-57 -62 12 -65Q-41 -50 -65 -9','#edfffc')
  dot(-60,8,7,'#efffff')
  dot(28,55,18,'#cfffe7',4)
  c.restore()
  const dist=Math.hypot(p.x-dewX,p.y-dewY)
  if(dist>100)star(dewX+(p.x-dewX)*48/dist,dewY+(p.y-dewY)*48/dist,12,'#fff8bc')
}
function macro(t,p){
  const u=smooth(t,S[5]-.36,S[5]+.4)
  if(u<1)passage(t,p)
  if(u>0){
    c.save();c.globalAlpha=smooth(u,0,.79)
    box(0,0,W,H,lin(590,0,1540,908,'#02142b','#0c4b5c','#063648','#021327'))
    for(let [x,y,r,f] of glints){
      c.globalAlpha=(.36+.2*cos(f+t*.73))*u
      dot(x,y,r,rad(x,y,r,'#74dfc91f','#9bedd253','#b9ffd800'))
    }
    c.restore()
    c.save();c.translate((u-1)*W,-55*(1-u))
    plane(twig)
    c.save();c.globalCompositeOperation='lighter'
    halo(p.x,p.y,370,'#ffb23569')
    c.restore()
    droplet(t,p)
    c.restore()
  }
}
