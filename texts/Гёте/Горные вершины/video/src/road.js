// Горный серпантин. Один и тот же изгиб задаёт обочины и путь искры.
function lane(u){
  return [947+sin(u*9-.2)*(87+483*u),383+705*u*u]
}
const bank=layer(()=>{
  ridge([[0,331],[178,174],[458,239],[820,384],[1350,174],[1460,200],[1610,108],[1920,223]],'#15516b',2.45)
  box(0,160,W,400,vert(160,450,'#88f2ef00','#69b5bd'))
  grove([[0,198],[621,345],[925,402],[1110,346],[1367,268],[1920,157]],'#10415a',94)
  grove([[0,245],[451,338],[899,400],[1208,380],[1920,277]],'#082c3f',140)
  box(0,291,W,200,vert(291,478,'#9bfff100','#79bdb8ae','#30767800'))
  ridge([[0,319],[530,395],[926,383],[1355,398],[1920,277]],vert(362,996,'#266364','#0b373e','#021c2f','#021021'),.6)
  // Тесные группы иголок, низкая трава и камни помогают оценить скорость.
  for(let i=0;i<6000;i++){
    let u=rnd(),x=rnd()*W,y=407+676*u,h=2+rnd()*u*22
    const light=rnd()>.6?'#5ea7964d':'#001a29a8'
    shape(path([[x,y],[x+(rnd()-.5)*h,y-h],[x+1+3*u,y]]),light)
    if(i%18==0){
      let r=4+u*rnd()*44
      dot(x,y,r,'#02182d',r*.48)
      dot(x-2,y-r*.22,r*.78,'#194351',r*.26)
      dot(x-1,y-r*.42,r*.5,'#488584',r*.065)
    }
  }
  let left=[],right=[]
  for(let i=0;i<=320;i++){
    let u=i/320,[x,y]=lane(u),w=5+355*u*u
    left.push([x-w-rnd()*u*20,y]);right.push([x+w+rnd()*u*20,y])
  }
  shape(path([...left,...right.reverse()]),vert(380,1080,'#acf1de','#76a2a3','#30546b','#0e293d'),'#6aafa079',4)
  for(let i=0;i<1300;i++){
    let u=rnd(),[x,y]=lane(u)
    box(x+(5+350*u*u)*(2*rnd()-1),y,2+rnd()*30*u,1+u*2,i%3?'#3a687955':'#d9ffea55')
  }
  for(let dir of [-1,1]){
    for(let i=0;i<90;i++){
      const d=(i+rnd())/90
      const x=950+dir*(287+730*d+124*rnd()),y=400+350*d*d+80*rnd()*d
      const h=46+700*d*d+rnd()*(80+397*d)
      dot(x,y,h*.41,'#02132180',h*.045)
      pine(x,y,h,d>.65?'#02182b':d>.3?'#072d3d':'#134552')
    }
  }
  for(let x of [70,182,1753,1910])pine(x,934,1330,'#020f20')
},1.25)
function roadCamera(t){
  const u=smooth(t,S[4]-.31,S[5]+.34)
  return [1.035+.19*u,15-127*u,5-36*u]
}
function road(t){
  overhead(t,.91)
  plane(mountains,1.08,-30,-24)
  plane(bank,...roadCamera(t))
  fog(t,353,.28)
}
function passage(t,p){
  const cut=S[4]-.06, cross=smooth(t,cut-.58,cut+.51)
  if(t<cut)mountainsAndLake(t,p)
  else road(t)
  if(cross>0 && cross<1){
    const y=1780-cross*2360
    fog(t,y,.92)
    fog(t,y-140,.91)
    const v=smooth(t,cut-.34,cut)*smooth(t,cut+.29,cut)
    c.globalAlpha=v
    box(0,0,W,H,vert(0,H,'#478896','#86bcbf','#93c4c6','#447784'))
    c.globalAlpha=1
    fog(t,450,v*.72)
  }
}
