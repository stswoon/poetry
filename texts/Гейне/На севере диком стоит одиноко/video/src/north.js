function pine(t,x,y,size,coat,gust) {
  const lean=sin(1.65*t)*4+gust*8
  const bend=h=>lean*(h/132)**2
  const put=(color,u,v,w,h)=>rect(color,x+size*(u+bend(-v)),y+size*v,max(1,w*size),max(1,h*size))
  for(let h=3;h<112;h++){
    put('#321d46',-7,-h,15,2)
    put('#a95a66',3,-h,4,2)
    if(h%7<3)put('#662e54',1,-h,5,2)
  }
  for(let j=5;j>=0;j--){
    const length=16+j*9, depth=clamp(coat*1.6-.11*j)
    for(let s of [-1,1])for(let i=0;i<length;i++){
      const u=i/length, v=-132+16*j+round(17*u+19*u*u)+floor(noise(i+80*j)*3)
        +round(u*(sin(2.6*t+.6*j)*2+gust*s*4))
      const px=i*s
      put(navy,px,v,2,21)
      put('#104174',px,v,2,17)
      put('#4084ae',px,v,2,10+depth*4)
      put(ice,px,v,2,5+depth*8)
      put(s===1?white:'#90cbff',px,v,2,3+depth*6)
      if(i%11===5)put('#bedfff',px,v+5+depth*6,2,2+depth*4)
    }
  }
  put(white,-1,-135,3,6)
}

function north(t,card=false) {
  const [a,b,d,e,f]=cues
  const climb=card?1:ease(t,a,b+1.1), close=card?0:ease(t,d-.4,d+1)
  const gust=card?0:sin(PI*ease(t,d+.5,e+.3))
  const travel=card?0:65*climb+18*close
  sky([navy,'#493293','#a861c5','#f493ab','#ffe4aa'])
  for(let i=0;i<160;i++){
    const x=wrap(noise(i)*480-travel*.2,480),y=125*noise(i+55)
    if(i%10===0)star(x,y,1+round(1+sin(t*3+i)),white)
    else rect(sin(i+3*t)>.2?white:'#998fd6',x,y)
  }
  const mx=card?(t<cues[0]?288:192):332-25*climb, my=card?53:43+19*climb
  disk(mx,my+2,41,'#ffb585')
  disk(mx,my,39,'#fff5b4')
  for(let i=0;i<10;i++)rect('#ffde9b',mx+22*cos(i*3),my+28*sin(i*3),3+i%5,2)
  if(t<2.8) {
    const x=t*155-25
    for(let j=0;j<21;j++)rect(j<8?white:'#e9a1ea',x-j*2,5+.17*(x-j*2),2)
    star(x,5+.17*x,4,white)
  }
  clouds(t,-travel*.42,'#ffd3ca','#ef95c1')
  for(let j=0;j<3;j++)for(let x=0;x<480;x++){
    const u=floor(x+(j+1)*travel*.55), slope=abs(wrap(u,117+j*32)-58-j*16)
    const y=(card?95:108)+22*j+slope*.65+sin(u*.13)*3+noise(u)*3+(climb-1)*32
    rect(['#9968be','#4259aa',navy][j],x,y,1,230)
    rect(['#ffcccb','#ba97f3','#6575d7'][j],x,y,1,3+noise(u+5)*6)
    if(slope<22)rect(ice,x,y,1,2+noise(u)*3)
  }
  const X=card?136:231+112*(1-climb)-59*close
  const Y=card?123:152+178*(1-climb)**2+30*close
  const z=card?.78:1+.31*close
  for(let x=0;x<480;x++){
    const u=(x-X)/z, y=Y-4+u*u/340*z+noise(floor(u))*2
    rect(navy,x,y,1,200)
    rect('#4259aa',x,y,1,9+noise(floor(u/3))*32)
    rect('#6eb2ec',x,y,1,12)
    rect(ice,x,y,1,8)
    rect(white,x,y-1,1,5)
  }
  pine(t,X,Y,z,card?.3:ease(t,e-.5,e+1.5),gust)
  if(gust>0)for(let i=0;i<55;i++){
    const u=wrap((t-d)*.74+noise(i),1)
    const x=X+z*(i%2?1:-1)*(29+i%4*10)+u*gust*46
    const y=Y-z*(83-i%4*16)+u*u*127
    if(y<Y)rect(i%2?white:ice,x,y,3,3)
  }
  air(t,false,card?0:45*ease(t,d,e)+86*ease(t,e,f))
  if(!card && t>=e){
    const u=ease(t,e+.15,f)
    const x=X+74+(mx-X-74)*u+44*sin(PI*u), y=Y-29+(my-Y+29)*u
    star(x,y,4+round(4*u),'#fffce2')
    for(let j=0;j<4;j++)rect(white,x+(j%2?3:-3),y+(j<2?3:-3),2,2)
  }
}
