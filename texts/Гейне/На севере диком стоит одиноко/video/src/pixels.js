const screen2d = document.querySelector('#world').getContext('2d')
const {round, floor, sin, cos, abs, sqrt, min, max, PI} = Math
const navy = '#101235', ice = '#bdf6ff', white = '#fff8f1'
const wrap = (x, period) => (x % period + period) % period
const clamp = x => min(1, max(0, x))
function ease(t, a, b) {
  const u = clamp((t-a)/(b-a))
  return u*u*(3-2*u)
}
function noise(i) {
  const a = sin(i*127.1+32.3)*43758.5453
  return a-floor(a)
}
function rect(color,x,y,w=1,h=1) {
  screen2d.fillStyle=color
  screen2d.fillRect(round(x),round(y),round(w),round(h))
}
function disk(x,y,r,color) {
  for(let i=-r;i<=r;i++){
    const w=round(sqrt(r*r-i*i))
    rect(color,x-w,y+i,2*w+1)
  }
}
function star(x,y,r,color) {
  rect(color,x-r,y,r*2+1)
  rect(color,x,y-r-1,1,r*2+3)
  if(r>=4)rect(color,x-1,y-1,3,3)
}
function sky(stops) {
  const g=screen2d.createLinearGradient(0,0,0,190)
  stops.forEach((f,i)=>g.addColorStop(i/(stops.length-1),f))
  rect(g,0,0,480,270)
}
function clouds(t,offset,light,shade) {
  for(let i=0;i<48;i++){
    const x=wrap(560*noise(i)+t*(2+i%4)+offset,560)-76
    const y=67+noise(i+300)*75, w=15+noise(i+21)*54
    rect(shade,x,y,w,2+i%3)
    rect(light,x+5,y-1,w*.62)
    if(i%3===0)rect(light,x-9,y+6,w/3)
  }
}
function air(t,sand,wind=0) {
  for(let i=0;i<150;i++){
    const z=1+i%3
    const x=wrap(505*noise(i*3)+t*(sand?32:6)*z+wind*z+7*sin(t*2+i),505)-18
    const y=sand?196-65*noise(i)-14*sin(t*2+i):wrap(noise(i+1)*255+t*z*9+5*sin(t+i),255)-12
    const side=z===3?2:1
    rect(sand?['#ffcc6d','#fff4ba','#e48743'][i%3]:i%4?white:ice,x,y,sand?z+1:side,sand?1:side)
    if(!sand && i%18===0)star(x,y,2,white)
  }
}
