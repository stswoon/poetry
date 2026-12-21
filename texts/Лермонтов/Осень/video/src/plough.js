function ploughman(t){
  const u=(t-cues[6])/(cues[8]-cues[6])
  const push=.5-.5*cos(u*tau*2)
  const wood='#e5a159', shirt='#f66531',boot='#32212a'
  at(442,374)
  at(68,0,0,1,.065);dot(0,0,186,'#080818d9');back()
  // Both feet stay planted. Rotate the shirt about the waist, the plough about its blade.
  path('M7-104L43-80L56-62L53-19H29L22-55L-10-71Z','#516177',gold,2)
  path('M-25-103L14-91L-20-54L-45-17L-66-29L-48-70Z','#75808a',gold,2)
  path('M25-50L58-52L55-17Q84-15 80-1H27L31-18Z',boot,gold,2)
  path('M-55-53L-26-41L-47-17Q-24-11-25-1H-80L-77-15Z',boot,gold,2)
  stroke('M-62-44L-34-33M31-42L54-43','#cf6438',4)
  const tilt=-.17*push
  const hx=(x,y)=>[210+(x-210)*cos(tilt)-y*sin(tilt),(x-210)*sin(tilt)+y*cos(tilt)]
  const [a,b]=hx(111,-143),[d,e]=hx(77,-109)
  at(210,0,tilt)
  stroke('M-113-146L-92-140L12-15M-150-112L-126-106L12-15',wood,10)
  stroke('M-113-146L-92-140L12-15M-150-112L-126-106L12-15','#ffd897',2)
  path('M-56-43Q-28-8 38-19L63-4Q-32 19-56-43Z',brass(-50,105),ivory,2)
  back()
  const lean=.12+push*.34, shoulder=16+66*sin(lean),sy=-89-66*cos(lean)
  function arm(x,y,elbow,ey,toX,toY,sleeve){
    const d=`M${x} ${y}L${elbow} ${ey}L${toX} ${toY}`
    stroke(d,'#491e21',26);stroke(d,sleeve,22)
    stroke(`M${toX-15} ${toY+5}L${toX-11} ${toY+4}`,ivory,23)
    dot(toX,toY,10,'#ffc586','#592b21',2)
    stroke(`M${toX-1} ${toY-4}l5 4`,'#ba623d',2)
  }
  arm(shoulder,sy,a-27,b+13,a,b,'#ce3d22')
  at(0,-89,lean)
  path('M-32-66Q-16-93 22-82L36-49L33-14L46 10L-45 12L-33-15Z',shirt,gold,2)
  path('M-28-58L-2-71L-14-13L-33-16Z','#c13d20')
  stroke('M-33-12L32-14','#531f22',11)
  stroke('M-27 4L37 2M17-76L30-29',ivory,4)
  at(7,-90,-lean*.66+.06*sin(u*13))
  dot(-3,-8,32,'#58301e',gold,2)
  path('M-15-28L23-27L27-10L37-1L27 3L22 19Q-20 23-15-28','#ffd19b')
  path('M-17-12L0-4Q8 10 29 4L28 21L13 36L12 30L0 35L-17 16Z','#883f21')
  dot(-9,-5,7,'#f3a570')
  dot(16,-11,3.8,ink);dot(17,-12,1.3,ivory)
  stroke('M6-18L20-20','#55291e',3)
  stroke('M11 5Q17 0 29 6','#582315',5)
  path('M-33-24Q-36-55-10-56H14Q24-55 27-27Z','#e4a449',gold,2)
  stroke('M-32-33L26-34','#ae3619',8)
  stroke('M-46-23L44-27',gold,10)
  back();back()
  arm(-15+55*sin(lean),sy+5,9+30*push,-86+7*push,d,e,'#ffb24c')
  for(let i=0;i<10;i++){
    const dust=(u*4+i*.31)%1
    dot(206-dust*(39+i*5),-Math.abs(sin(dust*Math.PI))*(10+i*2),3*(1-dust),'#f4b65d')
  }
  back()
}
