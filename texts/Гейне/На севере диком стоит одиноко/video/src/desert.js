function palm(t,x,y,size) {
  const sway=4*sin(1.65*t)
  const trunk=h=>14*sin(PI*h/94)-h*.15+sway*(h/94)**2
  const put=(color,u,v,w,h)=>rect(color,x+size*u,y+size*v,max(1,w*size),max(1,h*size))
  for(let i=0;i<96;i++){
    const u=trunk(i), w=7-i/33
    put('#422041',u-w,-i,2*w+2,2)
    put(i%7<2?'#7b3441':'#bc5642',u-w+1,-i,w+1,2)
    if(i%7===1)put('#ffb050',u-w,-i,3,2)
  }
  for(let s of [-1,1])for(let j=0;j<5;j++){
    const reach=[17,46,67,55,34][j]+(s===1?4:-2)
    for(let i=0;i<=reach;i++){
      const u=i/reach
      const h=([53,54,36,13,0][j]*u-[25,49,49,42,38][j]*u*u)
      const v=-95-h+u*u*(4*sin(2.4*t+j+s)+s*2)
      const px=trunk(95)+s*i
      const blade=(5+sin(PI*u)*9)*(1-u**4)
      put('#142e41',px,v,2,blade+2)
      put(j%2?'#126051':'#23785c',px,v,2,blade*.7)
      put(s<0?'#bad953':'#67ac53',px,v,2,2)
      if(i%6<3)put('#142e41',px,v+blade*.66,2,blade*.66)
    }
  }
  for(let j=0;j<3;j++)disk(round(x+size*(trunk(95)+j*6-6)),round(y-size*(88+j%2*4)),round(4*size),'#542745')
}

function desert(t,card=false) {
  const [,,,,dream,sun,rock,leaf,end]=cues
  const rise=card?1:ease(t,sun-.35,rock)
  const approach=card?1:ease(t,rock-.8,leaf+.4)
  const retreat=card?1:ease(t,leaf, end-.35)
  const shift=card?0:125*ease(t,dream-.4,sun+1)+75*approach+14*retreat
  sky(['#48204f','#b13d62','#fa6650','#ffb749','#ffe58c'])
  rect(`rgba(255,176,68,${rise*.28})`,0,0,480,165)
  const sx=card?292:147+18*rise, sy=card?61:154-92*rise
  for(let i=0;i<12;i++){
    const u=wrap(i/12+t*.15,1)
    rect('#ffba6280',sx-38-u*62,sy+22+28*u,76+u*124,2)
  }
  disk(sx,round(sy),44,'#ffa446')
  disk(sx,round(sy),40,'#ffec92')
  disk(sx,round(sy)-2,37,'#fff8c5')
  clouds(t,-shift*.2,'#ffdc89','#ff9b55')
  for(let j=0;j<5;j++)for(let x=0;x<480;x++){
    const u=x+shift*(.21+j*.28)+t*(j+1)
    const y=(card?83:111)+j*20+sin(.025*u+1.6*j)*13+sin(.044*u+j)*4
    rect(['#d95846','#f48c39','#ce5340','#a53945','#722643'][j],x,y,1,190)
    rect(['#ffb04e','#ffc75e','#ffad45','#ed6c38','#da5740'][j],x,y,1,3+2*sin(.025*u))
    if(noise(floor(u))>.92)rect('#ffbb5a',x,y+8+noise(x)*10,3)
  }
  const X=card?376:606-279*approach-35*retreat
  const Y=card?122:296-100*approach-37*retreat
  const z=card?.81:1.36-.36*retreat
  for(let i=0;i<360;i++){
    const u=i-93, x=X+u*z, y=Y-3+max(0,abs(u)-34)*.24+max(0,-u-62)*.42+noise(floor(i/6))*2
    const stratum=noise(floor(i/11))
    rect('#541f3b',x,y,2,200)
    rect('#953044',x,y,2,17+stratum*56)
    rect('#cf4d30',x,y,2,11+stratum*23)
    rect('#ea7939',x,y,2,8+stratum*7)
    rect('#ffbe50',x,y-1,2,6)
    rect('#ffed94',x,y-1,2,2)
    if(u>=0 && u<49)rect('#963646',x,y+1,2,4-u*.06)
    if(i%29<3 && i>4)rect('#ffb540',x,y+7,2,round(10+8*sin(i+t*2)))
  }
  palm(t,X,Y,z)
  air(t,true,shift)
}
