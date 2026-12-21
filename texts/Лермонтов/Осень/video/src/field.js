function leaf(x,y,scale,a,c){
  at(x,y,a,scale)
  path('M-1 16L0 6L-12 8L-10 4L-21-5L-15-6L-16-13L-7-8L-10-24L-4-20L0-33L5-20L10-24L7-8L17-13L15-6L21-5L11 4L12 8L1 6L1 16Z',c,'#ffc970',.8)
  stroke('M0 7L0-23M0 3L-13-6M0 3L13-6','#753718',1)
  back()
}
function leaves(t,title,night){
  const gust=ramp(t,cues[1]-.4,cues[1]+1.6)
  const big=(1-ramp(t,cues[2]-.5,cues[2]+.35))*(1-title)
  const hue=['#ffab25','#f25216','#ffdc6b','#e67519']
  for(let i=0;i<32;i++){
    const u=(i*.382+t*.065+gust*.34)%1
    const x=u*1120-70
    const a=3.1*i+t*1.7+gust*5
    const y=197+115*sin(a*.62)+54*cos(i*67+t*.67)
    if(title && x>243 && x<609)continue
    leaf(x,y,(.23+.18*(i%3)+big*(i%4)*.26)*(1-night*.62),a,night>.55?'#bfcee4':hue[i%4])
  }
  if(big){
    const p=ramp(t,cues[0]-.7,cues[2]+.25)
    const x=275+424*p+93*sin(2*t),y=192+82*cos(3*p*tau)
    leaf(x,y,big*(2.5+.57*cos(t*4)),p*11,p>.25?'#ffcd25':'#81a34d')
  }
}
function pine(x,y,s,lean,shade,light){
  at(x,y,lean,s)
  box(-2,-95,4,95,shade)
  for(let i=6;i>=0;i--){
    const w=10+i*3,tip=-120+i*13
    at(0,tip)
    path(`M0 0Q${-w*.45} 20 -${w} 32L0 23Z`,shade)
    path(`M0 0Q${w*.45} 20 ${w} 32L0 23Z`,light)
    stroke(`M${-w*.72} 27L0 16L${w*.72} 27`,'#ffecac66',1)
    back()
  }
  back()
}
function forest(t,title,night){
  const dark=ramp(t,cues[2]-.4,cues[2]+1)*(1-ramp(t,cues[7],cues[8]))
  const wind=ramp(t,cues[2],cues[3])*(1-ramp(t,cues[3],cues[4]))
  const near=1-ramp(t,cues[4]-.42,cues[4]+.35)+ramp(t,cues[8]-.25,cues[8]+.28)
  for(let j=0;j<2;j++){
    for(let i=0;i<33;i++){
      const x=(i*33+(1500-t*(j?37:16)))%1089-65
      const edge=unit(Math.abs(x-418)/395)
      const rise=pop(t-cues[2]+.53-x*.0015)
      let size=(.26+edge**2*1.24+.14*sin(i*31))*(j?1:.76)
      size*=1+rise*dark*1.25
      size*=(j?near:1)*(1+title*.32)
      if(size<.04)continue
      const c=night>.5?['#243960','#5383a0']:dark>.4?['#104740','#25826a']:['#a16738','#edb768']
      ctx.globalAlpha=j?1:.6
      pine(x,340+22*j+10*sin(x*.009),size,.052*sin(t*3+i)+wind*.35,...c)
      ctx.globalAlpha=1
    }
  }
}
function field(t,night){
  const change=ramp(t,cues[0]+.1,cues[1]-.14)
  const glint=ramp(t,cues[11],cues[12]-.3)
  const goldLight=['#ffbd50','#d37b29','#ef9435']
  for(let i=0;i<11;i++){
    const y=316+7*i
    const silver=night*(.4+.6*ramp(glint,(10-i)/15,(14-i)/15))
    const x=510+90*sin(t+i*.13)
    stroke(`M12 ${y}Q${x} ${y+42} 949 ${y-8}`,
      night>.4?`rgba(173,218,248,${silver})`:['#64392c','#bd753a','#e29542'][i%3],2.1)
  }
  if(t<cues[2]+.52 || night>.2){
    const grow=(1-ramp(t,cues[2]-.45,cues[2]+.5))*.86+night
    for(let i=0;i<92;i++){
      const x=24+i*10
      const h=(46+23*sin(i*7)+17*sin(i*1.35))*grow
      const wind=sin(x*.012+t*3.7)*.23
      const c=night>.2?'#99b2ce':change>x/980?goldLight[i%3]:'#73964c'
      at(x,352+13*sin(i*17),.31+wind)
      stroke(`M0 0V-${h}`,c,1.8)
      for(let j=0;j<5;j++){
        at(0,-h+j*5,0,.5)
        path('M0 3Q-10 1-8-12Q0-8 0 3Q10 1 8-12Q0-8 0 3Z',c)
        back()
      }
      back()
    }
  }
}
function flowers(t){
  const enter=ramp(t,cues[4]-.4,cues[4]+.55)
  const pan=ramp(t,cues[5]+.25,cues[6]+.46)
  const drop=ramp(t,cues[5]+.28,cues[6]+.15)
  at(-640*(1-enter)-238*pan,0)
  path('M-18 50L272 62L430 126L478 184L318 201L205 250L146 366L-20 369Z',grad(0,90,90,366,'#dfa356','#70432f','#33222b'),gold,2)
  path('M0 92L210 121L280 165L478 184L298 201L174 260L47 380H0','#532e2b')
  path('M27 133L219 150L303 186L138 220L41 337Z','#97603f')
  stroke('M53 107L151 112L309 173L253 116L390 161M21 176L120 188L53 243','#fac47b',3)
  for(let i=0;i<21;i++){
    const x=180+i*17,y=360+sin(i*25)*8,h=35+18*sin(i*3.9)
    at(x,y,.27*sin(4*t+i*.45)+.46*drop)
    stroke(`M0 0Q-5 -24 0 -${h}`,'#9bba64',2)
    path('M0-12Q-14-14-17-24Q-6-25 0-12Q3-23 13-27Q12-16 0-12','#8d9f51')
    for(let j=0;j<6;j++){
      const fly=j===2?drop:0
      dot(7*cos(tau*j/6)+120*fly,7*sin(tau*j/6)-h-fly*(40+i*3),4.8,i%2?ivory:'#ff7961')
    }
    dot(0,-h,5,gold)
    back()
  }
  back()
}
function mist(t,night){
  for(let i=0;i<9;i++){
    const x=(i*317+t*(30+i*3))%1360-220
    const y=199+61*sin(i*25.8+t*.56)+i*14
    at(x,y,.027*sin(i),1,.1)
    ctx.globalAlpha=night*.55
    const g=ctx.createRadialGradient(0,0,1,0,0,275)
    g.addColorStop(0,'#e2f5ff');g.addColorStop(1,'#e2f5ff00')
    dot(0,0,275,g)
    back()
  }
}
