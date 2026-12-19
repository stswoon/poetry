// Опорные точки пути: начало строки и слово, в которое меняется план.
const beats=[
  [-1.25,-96,33],[0,397,114],[.84,863,221],[1.82,693,431],[2.65,1030,459],
  [S[0],1320,329],[word(0),1146,152],[S[1],734,241],
  [word(1),450,165],[S[2],685,129],[mix(S[2],word(2),.62),882,260],
  [word(2),772,419],[S[3],1190,458],[word(3),1304,315],
  [S[4]-.14,937,351]
]
for(let i=0;i<13;i++){
  const t=mix(S[4],S[5]-.24,i/12), [k,dx,dy]=roadCamera(t)
  const [x,y]=lane(.03+i*.053)
  beats.push([t,960+(x-960)*k+dx,540+(y-540)*k+dy])
}
const touch=word(7)
beats.push([S[5]+.15,843,550],[word(5),1508,341],
  [S[6],1276,168],[word(6),864,229],[S[7],953,376],
  [mix(S[7],touch,.55),1140,354],[touch,dewX,dewY],[touch+.33,dewX,dewY])
for(let i=1;i<beats.length;i++)if(beats[i][0]<=beats[i-1][0])throw Error('Порядок опорных точек: '+i)

function pose(t){
  if(t>=touch)return {x:dewX,y:dewY,r:mix(34,18,smooth(t,touch,touch+.5))}
  const i=Math.max(1,beats.findIndex(b=>b[0]>t))
  const a=beats[i-1], b=beats[i], prev=beats[i-2]||a,next=beats[i+1]||b
  const dt=b[0]-a[0],u=clamp((t-a[0])/dt)
  function coord(j){
    const out=dt*(b[j]-prev[j])/(b[0]-prev[0])
    const into=b[0]===touch?0:dt*(next[j]-a[j])/(next[0]-a[0])
    return mix(a[j],b[j],u*u*(3-2*u))+u*(1-u)*((1-u)*out-u*into)
  }
  return {x:coord(1),y:coord(2),r:mix(38+9*cos(t*3.4)+14*smooth(t,S[5],S[6]),34,smooth(t,S[7],touch))}
}
const dust=Array.from({length:190},()=>[rnd(),rnd()-.5,rnd()])
function spark(p,t){
  c.save()
  c.globalCompositeOperation='lighter'
  const fade=smooth(t,touch+.45,touch-.1)
  const life=(1.87+2.2*(1-smooth(t,2.7,4.35))-.98*smooth(t,S[4]-.8,S[4])+.52*smooth(t,S[5],S[5]+.5))*fade
  if(life>.02){
    const trail=Array.from({length:96},(_,i)=>pose(t-life*(1-i/95)))
    c.lineJoin='round';c.lineCap='round'
    c.globalAlpha=fade*(1-.82*smooth(t,S[4]-.4,S[4]))+.73*fade*smooth(t,S[5],S[5]+.2)
    for(let i=0;i<12;i++){
      const pathPart=path(trail.slice(i*8,i*8+9).map(d=>[d.x,d.y]))
      const k=(i+.5)/12
      c.save();c.globalAlpha*=k
      for(const [w,col] of [[85,'#ff9b150b'],[48,'#ff902716'],[24,'#ff8b1933'],[9,'#ffbd4970'],[4,'#ffce67e3']]){
        shape(pathPart,null,col,w*(.3+.7*k))
      }
      c.restore()
    }
    const scatter=1-smooth(t,S[4]-.42,S[4])+smooth(t,S[5],S[5]+.34)
    for(let [age,off,f] of dust){
      const u=(age+t*(.4+f*.23))%1,pt=trail[Math.floor((1-u)*95)]
      const x=pt.x+off*73*u,y=pt.y+off*(u*160+22)+15*sin(3*t+age*250)
      c.save();c.globalAlpha*=(1-u)*scatter
      if(f>.9)star(x,y,5+f*10,'#fff09a')
      else dot(x,y,.8+f*2.7,'#ffc763')
      c.restore()
    }
  }
  c.globalAlpha=1
  const {x,y,r}=p
  halo(x,y,r*3.3,'#ff882ba0');halo(x,y,r*1.52,'#ffbd39c9')
  // На светлом тумане и снегу держим золотой контур, не выбеливая середину.
  c.globalCompositeOperation='source-over'
  c.translate(x,y)
  c.rotate(.23*sin(t*4)*fade)
  star(0,0,r*1.35,'#ffc252')
  star(0,0,r*1.24,'#fffefa')
  dot(0,0,r*.235,'#fffff8')
  c.restore()
}
