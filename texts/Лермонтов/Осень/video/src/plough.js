function ploughman(t){
  const u=(t-cues[6])/(cues[8]-cues[6])
  const push=.5-.5*cos(u*tau*2)
  const wood=ink,shirt=paper,boot=ink
  at(407,347,0,1.28)
  at(68,0,0,1,.065);dot(0,0,186,ink);back()
  // Both feet stay planted. Rotate the shirt about the waist, the plough about its blade.
  path('M7-104L43-80L56-62L53-19H29L22-55L-10-71Z',dark,ink,2)
  path('M-25-103L14-91L-20-54L-45-17L-66-29L-48-70Z',grey,ink,2)
  path('M25-50L58-52L55-17Q84-15 80-1H27L31-18Z',boot,ink,2)
  path('M-55-53L-26-41L-47-17Q-24-11-25-1H-80L-77-15Z',boot,ink,2)
  stroke('M-62-44L-34-33M31-42L54-43',paper,4)
  const tilt=.05*push,lean=.19+.19*push
  const far=[-80,-139],near=[-143,-99]
  at(210,0,tilt)
  for(const [x,y] of [far,near]){
    const handle=`M${x-16} ${y-3}l32 6L12 -15`
    stroke(handle,wood,10);stroke(handle,paper,2)
  }
  path('M-56-43Q-28-8 38-19L63-4Q-32 19-56-43Z',grey,ink,3)
  back()
  function arm(sx,sy,[hx,hy],sleeve){
    const x=sx*cos(lean)-sy*sin(lean),y=-89+sx*sin(lean)+sy*cos(lean)
    const handX=210+hx*cos(tilt)-hy*sin(tilt),handY=hx*sin(tilt)+hy*cos(tilt)
    // Intersect fixed-length upper arm and forearm arcs, choosing the lower elbow.
    const upper=54,fore=48,dx=handX-x,dy=handY-y,d=Math.hypot(dx,dy)
    if(d>=upper+fore||d<=Math.abs(upper-fore))throw new RangeError('Plough grip out of reach')
    const along=(upper*upper-fore*fore+d*d)/(2*d)
    const down=Math.sqrt(upper*upper-along*along)
    const ex=x+(dx*along-dy*down)/d,ey=y+(dy*along+dx*down)/d
    const line=`M${x} ${y}L${ex} ${ey}L${handX} ${handY}`
    stroke(line,ink,26);stroke(line,sleeve,22)
    at(ex,ey,Math.atan2(handY-ey,handX-ex))
    stroke('M-7 0L3 4L-2 8M33-10V10',ink,2)
    back()
    at(handX,handY,tilt)
    dot(0,0,10,paper,ink,2.7)
    stroke('M-7-3L-2 1M-3-6L2-2',ink,1.7)
    back()
  }
  arm(21,-65,far,grey)
  at(0,-89,lean)
  path('M-32-66Q-16-93 22-82L36-49L33-14L46 10L-45 12L-33-15Z',shirt,ink,2)
  path('M-28-58L-2-71L-14-13L-33-16Z',light)
  stroke('M-33-12L32-14',ink,11)
  stroke('M-27 4L37 2M17-76L30-29',paper,4)
  path('M-29-34L-10-19L-29-25ZM-21-66L10-69L-14-61Z',ink)
  at(7,-90,-lean*.66+.06*sin(u*13))
  dot(-3,-8,32,ink,ink,2)
  path('M-15-28L23-27L27-10L37-1L27 3L22 19Q-20 23-15-28',paper,ink,1.8)
  path('M-17-12L0-4Q8 10 29 4L28 21L13 36L12 30L0 35L-17 16Z',ink)
  dot(-9,-5,7,paper)
  dot(16,-11,3.8,ink);dot(17,-12,1.3,paper)
  stroke('M6-18L20-20',ink,3)
  stroke('M11 5Q17 0 29 6',ink,5)
  path('M-33-24Q-36-55-10-56H14Q24-55 27-27Z',grey,ink,2)
  stroke('M-32-33L26-34',ink,8)
  stroke('M-46-23L44-27',ink,10)
  stroke('M-9 13L4 25M8 16L13 28M18 18L17 24',paper,1.5)
  back();back()
  arm(-13,-61,near,paper)
  for(let i=0;i<19;i++){
    const dust=(u*4+i*.31)%1
    dot(206-dust*(39+i*5),-Math.abs(sin(dust*Math.PI))*(10+i*2),3*(1-dust),ink)
  }
  back()
}
