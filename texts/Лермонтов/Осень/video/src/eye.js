function eye(t,x,y,size,mirror=false){
  const snap=ramp(t,.19,.32),focus=ramp(t,.32,.82)
  at(x,y,-.08,mirror?-size:size,size)
  path('M-570-230L-253-55L-341-140L-205-83L-247-144L-15-41L-42-190L458-160V-400H-560Z',light)
  path('M-570 100L-261 21L-368 87L-200 53L-237 119L-96 77L39 144L94 111L361 125L209 146L509 187V370H-560Z',grey)
  rays(14,3,226,250,t,.77)
  // Tapered tufts, in the direction of the cheek and brow.
  for(let i=0;i<55;i++){
    const u=i/55,b=hash(80+i),k=hash(90+i)
    const X=-243+u*370,Y=-95+65*u+22*sin(u*4)-43*b
    slash(X,Y,X-40-99*k,Y-17-52*b,1.2+3*k)
    slash(70+u*175,100-80*u+42*k,155+u*238,66-90*u+30*k,1.5+3*b)
  }
  path('M-251-158Q-124-82 124-50L74-48Q175-36 233-88L208-51L288-74L232-37L283-50Q221-7 119-16Q-137-33-251-158Z',ink)
  path('M-278-146Q-168-28 33-46L-47-57Q-91-59-178-111L-140-73Z',paper)
  path('M-212-18Q-193-1-169 3Q-34 134 107 82Q40 144-84 91L-55 114L-136 61L-125 87Z',fleck)
  const open=1-.32*(1-snap)+.06*sin(t*4)
  at(0,0,0,1,open)
  const shape='M-185-77C-85-7 8-50 196-21Q159-10 120 48Q40 149-82 61Q-136 21-185-77Z'
  path(shape,paper)
  mask(shape)
  path('M-195-84L224-50L149 24Q43-8-98 5Z',grey)
  at(4+32*snap+3*sin(t*5),8)
  dot(0,0,87,red,ink,8)
  path('M-83-9Q-19 38 83-8A84 84 0 0 0-83-9','#a00013')
  for(let i=0;i<137;i++){
    const a=tau*i/137,r=49+hash(i+58)*26
    slash(82*cos(a),82*sin(a),r*cos(a),r*sin(a),.8+3*hash(i+11),i%4?ink:'#ff8276')
  }
  at(8,0,0,1-.28*focus,1)
  path('M-5-69C-59-47-60 39 2 77C51 33 60-48-5-69Z',ink)
  back()
  path('M-59 30Q-21 99 59 44Q-16 109-59 30Z','#ffb8a4')
  dot(-32,-13,20,'#fff');dot(-55,9,5,paper);dot(40,38,7,paper)
  slash(60,12,-9,45,4,paper)
  back();back()
  path('M-237-133Q-139-43-48-49Q117-49 167-38Q235-36 283-87L215-21L259-42Q179 9 127 61Q172-6 166-14C58-36-54 15-159-46Q-126 51-6 95Q-143 79-206-70L-188-63Z',ink)
  path('M-144 5Q-10 155 109 52Q5 180-144 5Z',ink)
  path('M-125 51Q-49 111 53 99Q-29 135-125 51Z',ink)
  path('M106 68Q149 11 246-2L211 9L286 16Q177 6 106 68Z',ink)
  back()
  for(let i=0;i<32;i++){
    const u=i/32,xx=-92+199*u,yy=88+33*sin(u*2.7)
    slash(xx,yy,xx+14+hash(i)*12,yy+8+hash(i+1)*22,.8+hash(i+6)*1.6)
  }
  path('M-221 91L-159 65L-214 103L-155 76L-182 102L-53 152L-169 126L-98 157Z',ink)
  back()
}
