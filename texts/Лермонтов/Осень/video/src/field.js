// All the landscapes share one horizon, drawn in alternating ink and screen tone.
function ridge(t,y,h,fill,drift){
  const p=new Path2D()
  p.moveTo(-20,480)
  for(let i=0;i<94;i++){
    const u=i*.37+t*drift
    p.lineTo(i*11-18,y-h*(.75*sin(u*.4)+.32*sin(u)+.14*sin(u*3.1)+.18*hash(i)))
  }
  p.lineTo(1000,480);p.closePath()
  paint(p,fill,ink,1.8)
}
function wind(t,y,c){
  for(let i=0;i<36;i++){
    const x=(hash(i)*1300+t*(87+i%4*32))%1300-335,Y=y+hash(i+55)*155
    slash(x,Y,x+75+hash(i+78)*235,Y-12-17*sin(t+i),i%4?1:3.1,c)
  }
}
function pine(x,y,s,lean,fill){
  at(x,y,lean,s)
  path('M-3 5L0-212L5 5Z',ink)
  for(let i=0;i<8;i++){
    at(0,-195+20*i,0,.4+.14*i)
    path('M0-40L9-13L7-14L17-4L13-5L28 10L18 8L34 23L14 17L19 24L3 15L-6 21L-5 16L-25 28L-19 18L-40 29L-19 10L-31 13L-14-4L-18-2L-5-21Z',fill)
    if(i>2)path('M-26 15L-3-7L-10 6L1 3L-13 12L-9 5Z',fill===ink?dark:paper)
    back()
  }
  back()
}
function pineRow(t,y,s,count,fill,v){
  for(let i=0;i<count;i++){
    const x=(i*1110/count-t*v%1110+1110)%1110-72
    pine(x,y+21*hash(i+98),s*(.55+.45*hash(i+7)),.06*sin(t*2+i)+.1,fill)
  }
}
function grass(t,y,height,c,offset=0){
  for(let i=0;i<145;i++){
    const x=hash(i+11)*1000-35,Y=y+26*hash(i+365)
    if(x>offset&&x<960-offset)continue
    const h=(.25+hash(i+51))*height
    const w=h*(.38+.23*sin(x*.016-t*4)+.08*cos(4*i))
    slash(x,Y,x+w,Y-h,h*.065,c)
    slash(x,Y,x-w*.42,Y-h*.62,h*.047,c)
    if(i%3===0)for(let j=0;j<6;j++){
      slash(x+w*(.84+j*.03),Y-h*(.84+j*.03),x+w*(.84+j*.03)+(j%2?7:-3),Y-h*(1+j*.03),h*.03,c)
    }
  }
}
function furrows(t,night=false){
  const y=night?259:260,top=night?600:545+60*sin(t*.9)
  box(0,y,960,180,night?ink:paper)
  for(let i=-16;i<=15;i++){
    const x=i*112+40*sin(t*.9),a=top+(x-top)*.083
    path('M'+a+' '+y+'L'+x+' 410h74Z',night?(i%2?grey:dark):(i%2?light:grey))
    slash(x,410,a,y,night?8:5,night?paper:ink)
  }
  for(let i=0;i<165;i++){
    const x=hash(i)*991,y1=y+hash(i+47)*135
    slash(x,y1,x+(top-x)*.065,y1-(y1-y)*.06,2.4,night?paper:ink)
  }
}
function prairie(t){
  box(0,0,960,408,light)
  path('M-10 152L237 79L178 118L486 22L319 105L997-26V289H-10Z',paper)
  dot(723-23*(t-3),114,68,paper,ink,1.6)
  wind(t,23,ink)
  ridge(t,229,50,grey,.66);ridge(t,244,28,dark,.91)
  pineRow(t,254,.35,40,ink,31)
  furrows(t)
  grass(t,364,81,ink,970)
  grass(t,393,47,ink,970)
  const gust=ramp(t,cues[1]-.32,cues[2])
  for(let i=0;i<33;i++){
    const k=hash(i+17),a=i*4.3+t*.77+gust*4
    const x=(k*1220+61*t+gust*460)%1220-110
    const y=204+80*sin(a)+65*cos(i+t*.5)-42*gust
    maple(x,y,.19+.39*hash(i+5),a*1.6,x/960>(t-cues[0])*.58?ink:paper,.64+.34*sin(a))
  }
}
function grove(t){
  const k=ramp(t,cues[2],cues[4]),shade=ramp(t,cues[3]-.6,cues[3]+.6)
  box(0,0,960,420,light)
  path('M-1 214L521-30L257 157L807-6L671 76L980 2V432H-1Z',paper)
  pineRow(t,348,1.25,28,grey,21)
  pineRow(t,367,1.66,17,dark,48)
  wind(t,127,paper)
  for(let i=0;i<7;i++){
    const x=i*223-353*k+11
    pine(x,419,1.67+.55*hash(74+i),.08+.22*shade+.09*sin(t*2+i),ink)
  }
  ridge(t,351,26,ink,1.3)
  grass(t,355,51,ink,970)
  wind(t,218,paper)
  for(let i=0;i<5;i++){
    const x=i*384-510*k-112
    at(x,420,.15+.04*sin(t+i),.53+.67*hash(i+122))
    path('M-63 2L-27-195L-30-304L-14-502H27L31-284L108-345L39-261L40-145L63 2Z',ink)
    for(let j=0;j<21;j++)slash(39+hash(j)*9,-372+19*j,18,-437+19*j,2.5,paper)
    back()
  }
}
function bloom(t,x,y,size,seed){
  at(x,y,.12+.17*sin(t*3+seed),size)
  stroke('M-4 30Q17-33 0-80',ink,4)
  path('M7-20Q39-46 44-60Q17-58 7-20M6-37Q-15-40-18-67Q-5-67 6-37',ink)
  at(0,-84,.4*sin(seed)+t*.16)
  for(let j=0;j<8;j++){
    const loose=(j+seed)%5===0?ramp(t,cues[5]+hash(j)*.25,cues[6]-.15):0
    at(loose*161,-98*loose+23*sin(4*loose),j*tau/8+loose*6)
    path('M0-2Q-22-31-3-30L1-27Q19-36 6-7Z',paper,ink,2.4)
    slash(-1,0,-4,-23,2)
    back()
  }
  dot(0,0,9,grey,ink,3);back();back()
}
function rock(t){
  const u=ramp(t,cues[4],cues[5]),zoom=ramp(t,cues[5]-.22,cues[6])
  box(0,0,960,420,light)
  wind(t,21,ink);ridge(t,236,64,grey,.5)
  pineRow(t,307,.75,25,ink,21)
  ridge(t,290,38,paper,.4)
  at(-80+98*u,0,0,1+.22*zoom)
  path('M-80-30H594L634 47L567 109L519 107L432 156L346 138L260 171L229 254L277 334L-80 396Z',ink)
  path('M-31-30H554L598 42L520 91L486 88L413 121L321 100L227 157L153 259L2 311Z',grey)
  path('M3-6L246 29L178 123L280 46L435 82L582 36L478 94L417 113L317 95L195 155L80 274Z',dark)
  path('M210-10L72 152L170 9M455-10L333 68L547 13M91 313L209 199L130 310Z',paper)
  path('M287-4L225 89L265 71L191 157L275 81L301 48L249 81L327-5Z',ink)
  for(let j=0;j<71;j++){
    const x=hash(j)*516,y=45+hash(j+122)*53
    slash(x,y,x-25-hash(j+15)*74,y+33,hash(j+10)*3+.6)
  }
  back()
  grass(t,353,64,ink,970)
  for(let j=0;j<14;j++){
    const size=.6+hash(13+j)*1.12+zoom*(j%3===0?1.26:.41)
    bloom(t,j*82-34-91*zoom,382-24*hash(j),size,j)
  }
}
function work(t){
  box(0,0,960,389,paper)
  const x=663+57*sin(t)
  dot(x,131,82,light,ink,2)
  wind(t,30,ink)
  ridge(t,229,30,light,.61)
  pineRow(t,261,.33,39,grey,12)
  furrows(t)
  grass(t,367,83,ink,183)
  for(let i=0;i<16;i++){
    const u=((t-cues[6])*.9+i/16)%1
    slash(687+u*177,351-46*sin(u*3.14),720+u*201,339-72*sin(u*3.14),4*(1-u))
  }
}
function moonlight(t){
  const u=ramp(t,cues[10],cues[11]),mist=ramp(t,cues[11]-.16,cues[12])
  box(0,0,960,415,ink)
  for(let i=0;i<120;i++)dot(hash(i)*969,hash(i+76)*240,.4+hash(i+917)*.85,paper)
  at(632-53*u,203-102*u,0,.75+.25*u)
  dot(0,0,96,dark);dot(0,0,83,ink);dot(0,0,75,paper);dot(-25,-15,72,ink)
  back()
  ridge(t,244,45,dark,.17);pineRow(t,265,.56,36,ink,9)
  furrows(t,true)
  for(let i=0;i<3;i++){
    at((i%2?-1:1)*(mist*159+i*27),121+i*63,.018*sin(i+t))
    path('M-400 17Q-63-7 190 6T603 10Q785-9 1313 7L1201 21Q716 9 439 25T-400 37Z',i===1?light:grey)
    path('M-300 22Q-77-5 261 19T1231 11Q734 42 310 23T-300 28Z',paper)
    back()
  }
  grass(t,401,138,ink,268)
  for(let j=0;j<77;j++){
    const x=100+hash(j)*806,y=263+101*hash(144+j)
    slash(x,y,x+14+(19+16*sin(t*3+j))*mist,y-2,1.1+2*mist,paper)
  }
}
