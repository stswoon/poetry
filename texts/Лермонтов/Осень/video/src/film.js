const captions=document.querySelectorAll('.verse span')

function chase(t){
  const first=t<cues[0],last=t>=cues[12]
  if(last)t=31.7
  const {x,y,stretch:f}=foxPose(t)
  const split=first?380-151*ramp(t,1.3,2.7):last?737:768-418*ramp(t,21.71,23.93)
  box(0,0,960,407,paper)
  path('M-80-30H490L311 36L439 24L-16 244ZM-10 321L445 234L318 296L756 278L842 400H-10Z',light)
  rays(x+42,y-7,214,124,t,.7+f*.42)
  for(let i=0;i<42;i++){
    const X=(i%2?-1:1)*(122+hash(i+57)*225),Y=hash(i+7)*400
    slash(X<0?X:960+X,Y+30,X<0?x-125+65*sin(i+t*21):x+153+42*sin(i+t*19),Y-16,2+hash(i)*12)
  }
  pineRow(t,377,.62,22,ink,first?179:65)
  const side=first?'0':'960'
  mask('M'+side+' -1H'+(split+85)+'L'+(split-85)+' 396H'+side+'Z')
  box(0,0,960,400,paper)
  if(first||last||t<22.2){
    eye(t,first?split-186:last?split+128:split+128+433*ramp(t,21.42,22.2),first?79:166,first?.61:last?.62:.67,!first)
  }
  if(!first&&!last&&t>21.5){
    const approach=ramp(t,21.5,22.91)
    at(0,395*(1-approach))
    pineRow(t,344,1.42,18,grey,65)
    pineRow(t,372,1.57,9,ink,117)
    back()
  }
  back()
  gutter(split,85)
  if(!first&&!last){
    path('M-10 349L174 330L344 341L496 334L638 345L851 333L1000 348V403H-10Z',paper,ink,4)
    for(let i=0;i<55;i++){
      const X=hash(i+7)*1009,Y=349+hash(i)*31
      slash(X,Y,X+43,Y-5,hash(i+39)*4)
    }
    const s=ramp(t,24.26,24.92)
    for(let i=0;i<23;i++){
      const X=695+sin(i)*184*s
      slash(X,342,X+30*s*sin(i),342-125*hash(i)*sin(Math.PI*s),6*(1-s))
    }
  }
  if(t<2.61||(!first&&!last))journey(t)
  fox(t)
}
function captionStrip(title){
  path('M-10 386L970 371V550H-10Z',paper,ink,9)
  path('M0 395L189 392L-2 489ZM960 539H632L960 429Z',fleck)
  path('M0 408L134 394L0 447ZM960 530L780 540L960 491Z',ink)
  if(!title)return
  at(232,459,-.044)
  path('M-244-55L142-55L187-8L132 48L-244 48Z',ink)
  path('M-242 62L134 50L-240 55ZM-247-76L134-65L-242-59Z',ink)
  ctx.fillStyle=paper;ctx.textAlign='center'
  ctx.font='italic 900 79px "Arial Black",Arial'
  ctx.fillText('ОСЕНЬ',-5,24,280)
  back()
  at(644,445,-.022)
  ctx.fillStyle=ink;ctx.textAlign='center'
  ctx.font='italic 900 34px Arial'
  ctx.fillText('Михаил Юрьевич Лермонтов',0,0,432)
  ctx.font='bold italic 24px Arial'
  ctx.fillText('1828',0,35)
  slash(-198,25,-40,24,4);slash(198,24,40,25,4)
  back()
}
function journey(t){
  if(t<.866)return
  let x,y,s,a
  if(t<3.36){
    const u=ramp(t,1.27,2.92),swipe=t-2.91
    x=64+432*u+164*Math.max(0,swipe)
    y=320-44*u+12*sin(5*t)-47*ramp(t,2.52,2.91)
    s=.57+.48*u+37*Math.pow(1-unit(Math.abs(swipe)/.4),3)
    a=1.2+u*5.2
  }else if(t<cues[2]){
    const u=ramp(t,3.36,cues[1]),spin=ramp(t,cues[1],cues[2])
    x=570+178*u-285*spin+140*sin(tau*spin)
    y=221-67*u-63*sin(6*u)+93*sin(tau*spin)
    s=1.05+u*.36+.46*sin(spin*Math.PI);a=6.4+u*3.1+spin*8
  }else if(t<cues[4]){
    const u=ramp(t,cues[2],cues[4])
    x=463+311*u+110*sin(u*tau*2);y=171+81*sin(u*tau*1.6);s=1.3-.46*u;a=17.5+u*8
  }else if(t<cues[6]){
    const u=ramp(t,cues[4],cues[6])
    x=774-530*u+48*sin(10*u);y=106+86*u+63*sin(u*tau);s=.84+.55*u;a=25.5+6*u
  }else if(t<cues[8]){
    const u=ramp(t,cues[6],cues[8])
    const high=ramp(u,.04,.32)*(1-ramp(u,.63,.94))
    x=218+526*u+46*sin(u*tau);y=mix(192-111*u,29,high)
    s=mix(1.39-.61*u,.55,high);a=31.5+u*8
  }else if(t<cues[10]){
    const u=ramp(t,cues[8],cues[10]),leap=ramp(t,23.08,24.86)
    x=744-627*ramp(t,20.26,21.98)+205*leap
    y=81-28*sin(Math.PI*u)+78*leap;s=.78+.38*leap;a=39.5+u*9
  }else if(t<cues[12]){
    const u=ramp(t,cues[10],cues[12])
    x=322+44*u+124*sin(u*tau);y=159+111*u-95*sin(Math.PI*u)
    s=1.16-.58*u;a=48.5+u*5
  }else{
    x=79+9*sin(2*t);y=227+11*sin(2.6*t);s=1.38;a=.76+.12*sin(3*t)
  }
  maple(x,y,s,a,red,.86+.14*cos(a*3))
}
function frame(t){
  ctx.setTransform(2,0,0,2,0,0)
  ctx.lineJoin='round';ctx.lineCap='round'
  const title=t<cues[0]||t>=cues[12]
  if(t<.866){
    box(0,0,960,540,paper)
    eye(t,458,169,1.34+.34*ramp(t,0,.84))
  }else if(title||t>=cues[8]&&t<cues[10])chase(t)
  else if(t<cues[2])prairie(t)
  else if(t<cues[4])grove(t)
  else if(t<cues[6])rock(t)
  else if(t<cues[8])work(t)
  else moonlight(t)
  if(t>=cues[6]&&t<cues[8]){
    journey(t)
    ploughman(t)
  }else if(t>=2.61&&(t<cues[8]||t>=cues[10]))journey(t)
  captionStrip(title)
  captions.forEach((s,i)=>{
    const dx=Math.round(24*(pop(t-cues[i])-1))
    s.style.transform=dx?'translateX('+dx+'px)':'none'
  })
}
