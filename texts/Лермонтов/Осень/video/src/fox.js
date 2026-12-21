function foxPose(t){
  if(t<cues[0]){
    const p=unit((t-.86)/1.92),u=ramp(p,0,1)
    const f=sin(Math.PI*(.18+.59*p))
    return {x:286+414*u,y:241-85*sin(Math.PI*p),scale:.62+.36*f*f,
      stretch:f,bend:0,turn:-.22+.25*p,tail:.18*sin(5*p)-.12}
  }
  if(t>=cues[12])return {x:387,y:190,scale:.92,stretch:1,bend:0,turn:-.08,tail:-.07+.04*sin(t*4)}
  const u=unit((t-cues[8])/(cues[10]-cues[8]))
  const leap=ramp(u,.32,.875),air=sin(Math.PI*leap)
  const bend=sin(Math.PI*ramp(u,.12,.36))+.72*sin(Math.PI*ramp(u,.86,.992))
  const turn=-.2*sin(Math.PI*ramp(u,0,.26))+.23*bend-.14*air
  const scale=.75+.21*air
  return {x:301+leap*382,y:345-155*scale+scale*bend*44-air*48,
    scale,stretch:air,bend,turn,tail:.13*sin(t*4)+.32*bend-.22*air}
}
function fox(t){
  const {x,y,scale,stretch:f,bend,turn,tail}=foxPose(t)
  const fur=paper,black=ink,edge=ink
  if(t>=cues[8]&&t<cues[10]){
    at(x,346,0,1-.48*f,.05);dot(0,0,166,ink);back()
  }
  at(x,y,0,scale)
  at(-86,0,tail)
  const brush='M17-13C-63-25-47-107-155-102Q-211-93-267-126C-223-9-180-5-111-10L-126-2Q-72 10-40 6L-61 16Q-17 25 21 15Z'
  stroke(brush,paper,12);path(brush,paper,ink,4)
  path('M-257-116Q-200-90-167-97L-186-78L-144-82L-163-62L-128-66L-150-36L-131-40L-155-11Q-216-14-257-116Z',light,ink,3)
  path('M-218-40Q-183-10-113-20L-117-13L-64-23L-85-16L-25-20L14 12L-9 13L-45 19L-36 6L-120-3L-108-11Q-177 3-218-40Z',ink)
  for(let i=0;i<13;i++)slash(-104+5*i,-25+i,-127+5*i-26*hash(i),-42+i,1.3)
  back()
  function leg(front,near){
    const side=front?1:-1
    const hip=side*(near?79:53)
    const foot=side*mix(near?130:68,near?(front?281:245):174,f)
    const bottom=mix(155-44*bend,near?(front?66:71):(front?137:116),f)
    const knee=mix(hip+side*(near?9:-9)-side*bend*14,side*(near?148:101),f)
    const ankle=mix(foot-(front?3:20),foot-side*49,f)
    const sole=foot+mix(14,side*10,f)
    const legY=mix(77-bend*23,near?(front?52:30):(front?76:59),f)
    const sock=`M${ankle} ${bottom-32}L${foot} ${bottom-10}H${sole}`
    const lower=`M${knee} ${legY}L${ankle} ${bottom-32}`
    const thigh=`M${hip} 6Q${hip-side*5} ${legY-6} ${knee} ${legY}`
    stroke(lower,paper,33);stroke(sock,paper,28)
    stroke(lower,ink,25);stroke(sock,ink,19)
    stroke(thigh,ink,42);stroke(thigh,near?paper:dark,35)
    const tuft='M'+(knee-17)+' '+(legY-8)+'l3 15 8 -6 8 12 4 -11 8 5 4 -16'
    path(tuft,near?paper:dark,ink,2)
    if(near){
      stroke(lower,paper,2.1)
      slash(foot,bottom-13,sole,bottom-13,3,paper)
    }
  }
  leg(false,false);leg(true,false)
  const body='M-116-3Q-98-55-12-47Q42-44 97-25L138-35L149 17Q129 65 64 50L-57 43Q-119 54-116-3Z'
  stroke(body,paper,10);path(body,paper,ink,4)
  path('M-77 21Q-17 32 78 13L96 47L-43 42Z',light)
  path('M-53 40Q10 51 115 24L97 48Q40 56-53 40Z',ink)
  leg(false,true);leg(true,true)
  path('M-92-19Q-54-56 44-28L95 3L65 14L-51 9L-84 6Z',paper)
  path('M-104-1C-69-62 7-44 48-31L13-32L30-22Q-42-42-104-1Z',light)
  path('M-111 8Q-89-50-24-45Q-79-40-111 8ZM-3-47L61-29L30-31L52-22Z',ink)
  for(let i=0;i<18;i++)slash(-95+i*2,-16-i*.8,-90+i*2,3+hash(i)*9-i*.7,1.1)
  at(109,-9,turn)
  at(-599,-231)
  path('M640 195L657 136L683 195Z',black,edge,3)
  path('M662 175L659 157L670 179Z',grey)
  stroke('M557 221L605 190L578 129Q639 137 656 179L683 185L711 214L748 213',paper,10)
  path('M554 221L605 190L578 129Q639 137 656 179L683 185L711 214L748 213L716 239L672 247L630 275L637 257L592 276L607 254L563 253L584 234Z',paper,edge,4)
  path('M621 198L586 138Q633 146 645 180Z',black)
  path('M628 188L602 154L632 175Z',paper)
  path('M579 232L622 225L610 231L660 225L634 250L586 251L598 236Z',grey)
  path('M604 224L641 226L634 215L676 225L697 219L747 213Q721 243 678 246L630 275L637 257L591 276L620 245L591 244Z',fur,ink,2.5)
  path('M682 236L722 228L700 235Z',black)
  path('M723 214Q737 204 750 210Q748 221 738 226Z',black,edge,2)
  path('M654 190Q678 187 689 205L668 201Z',grey)
  at(669,204,0,1,Math.abs(t-cues[8]-.51)<.055?.1:1)
  path('M-19-7L14 0Q6 15-7 5Z',black);dot(3,2,5.3,red,ink,1.2);dot(5,1,1.7,fur)
  back();back();back();back()
}
