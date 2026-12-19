const S=CFG.start, endTitle=CFG.finish
const word=n=>CFG.words[n].at(-1)
const sky=layer(()=>{
  box(0,0,W,H,vert(0,795,'#020f29','#053c53','#18a49d','#9be6c5'))
  stars(1030,550)
})
const silks=layer(()=>{
  for(let i=0;i<1220;i++){
    let x=2*i-100,y=170+83*sin(x/287)+40*cos(x/130)+.045*x
    let h=145+65*cos(x/173)+rnd()*55
    let g=lin(x,y,x+62,y-h,'#3affbf00','#00f6951c','#23d7bf00')
    shape(path([[x,y],[x+62,y-h]]),null,g,4+rnd()*10)
  }
})
const mountains=layer(()=>{
  ridge([[0,540],[311,380],[607,555],[874,414],[1100,520],[1404,315],[1711,490],[1920,430]],'#388995',2.4)
  peak(165,218,1.36);peak(645,388,.9);peak(1688,250,1.2);peak(1192,147,1.32)
  box(0,396,W,380,vert(396,770,'#97ffea00','#51b5bd77','#d9fff6'))
},1.6)
const forest=layer(()=>{
  grove([[0,445],[340,510],[552,627],[692,647],[1020,727],[1350,648],[1545,538],[1920,495]],'#135068',40)
  box(0,551,W,215,vert(551,766,'#94f4ff00','#a3e6e5ad'))
  grove([[0,500],[296,590],[693,740],[845,760],[1370,690],[1665,580],[1920,545]],'#07354b',65)
},1.25)
const water=layer(()=>{
  box(0,759,W,321,vert(759,1070,'#52a4af','#12536a','#021729','#020f22'))
  for(let i=0;i<1600;i++){
    let y=760+rnd()*317;box(rnd()*1920,y,rnd()*82,1+rnd()*2,rnd()<.48?'#81ffef23':'#01173435')
  }
})
const nearPines=layer(()=>{
  grove([[0,654],[268,780],[592,873],[839,1110],[1167,1110],[1608,774],[1920,616]],'#021526',155)
  for(let i=0;i<47;i++){
    let x=rnd()*440;pine(i%2?x:W-x,920+rnd()*270,160+rnd()*(780-x*1.41),'#010d1c')
  }
},1.25)
const flashes=Array.from({length:48},()=>[rnd()*W,12+rnd()*354,rnd()*7])
const gleams=Array.from({length:80},()=>[rnd()*155,742+rnd()*15,rnd()])
const paper=layer(()=>{
  const g=c.createImageData(W,H)
  for(let i=0;i<g.data.length;i+=4){
    const v=rnd()>.5?255:0
    g.data[i]=g.data[i+1]=g.data[i+2]=v
    g.data[i+3]=9*rnd()
  }
  c.putImageData(g,0,0)
})
function overhead(t,dark){
  plane(sky)
  c.save()
  c.globalCompositeOperation='screen'
  c.globalAlpha=.72+.23*cos(t*.85)
  plane(silks,1.22,152*sin(.34*t),25*cos(t*.65)+63)
  for(let [x,y,a] of flashes){
    const light=pow(.5+.5*sin(a*7+t*(1+a*.22)),3)
    star(x+8*sin(t*.17),y,2+light*(5+a),'#d0fff2')
  }
  c.restore()
  c.save()
  c.globalAlpha=dark
  box(0,0,W,H,vert(0,750,'#030523b3','#042a5b8c','#12305400'))
  c.restore()
}

// Мягкие слои мглы проходят на разных расстояниях перед елями.
const cloud=layer(()=>{
  for(let i=0;i<125;i++){
    const x=rnd()*W,y=420+rnd()*140
    c.save();c.translate(x,y);c.scale(4,.85)
    halo(0,0,45+rnd()*110,'#cdf4ed24');c.restore()
  }
})
function fog(t,height,strength){
  c.save();c.globalAlpha=strength
  plane(cloud,1.54,420*sin(.34*t),height-438)
  c.restore()
}
function mountainsAndLake(t,p){
  const summit=smooth(t,S[0]-.65,word(0)+.46)*(1-smooth(t,word(1)-.4,S[2]+.38))
  const drop=smooth(t,word(1),word(2)+.32)
  const night=smooth(t,S[1]-.1,word(1)+.26)
  const mist=smooth(t,S[3]-.4,word(3)+.25)
  const drift=sin(.57*t), k=1.04+summit*.53+drop*.11
  const bottom=-drop*206, y=bottom+summit*354
  overhead(t,night)
  plane(mountains,k,24*drift-230*summit,y)
  c.save()
  c.globalAlpha=.65*night
  box(0,0,W,900,lin(0,0,1540,400,'#091734c0','#0b1b3970','#13153833'))
  c.restore()
  fog(t,619+y,.29+.35*mist)
  plane(forest,k+summit*.15,32*drift-summit*310,y)
  const lake=540+219*k+bottom+summit*354
  if(lake<1080){
    box(0,lake,W,H-lake,'#020f22')
    plane(water,k,0,y)
    for(let [offset,h,f] of gleams){
      const x=610+offset+32*drift-310*summit
      const light=(1-night*.55)*(.84+.15*cos(t*2+f*10))
      c.globalAlpha=light
      halo(x,lake+h-759,13,'#ffb75a6b')
      dot(x,lake+h-759,1+1.5*f,'#ffda87')
      box(x-6,lake+6+f*37,11+6*sin(3*t+f*87),1.7,'#ffba598a')
    }
    c.globalAlpha=1
    // Отражение вытягивается к свету, затем распадается на короткие штрихи.
    if(drop>0){
      c.save(); c.globalCompositeOperation='lighter'
      c.globalAlpha=drop*(1-mist*.85)
      let y0=lake+Math.max(28,(lake-p.y)*.65)
      c.save();c.translate(p.x,y0);c.scale(1,2.1);halo(0,0,85,'#ffa42777');c.restore()
      for(let j=0;j<68;j++){
        const d=j*3+12, w=6+14*pow(sin(j*11+t*2),2)+42*Math.exp(-abs(d-y0+lake)/26)
        box(p.x+sin(t*3+j*53)*15-w/2,lake+d,w,1.8,'#ffbc5c85')
      }
      c.restore()
    }
  }
  fog(t,677+bottom+summit*352-96*mist,.18+.52*mist)
  plane(nearPines,1.12+.92*summit+.55*drop,92*drift-385*summit,64*summit-265*drop)
}
