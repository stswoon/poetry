function foxPose(t,cover=false){
  if(cover)return {x:425,y:400,scale:.54,stretch:1,bend:0,turn:0,tail:.09*sin(t*4)}
  const u=unit((t-cues[8])/(cues[10]-cues[8]))
  const leap=ramp(u,.32,.89)
  const air=sin(Math.PI*leap)
  const bend=sin(Math.PI*ramp(u,.12,.36))+.72*sin(Math.PI*ramp(u,.86,.992))
  const turn=-.2*sin(Math.PI*ramp(u,0,.26))+.23*bend-.14*air
  const scale=.64
  return {x:310+leap*246,y:376-155*scale+scale*bend*44-air*100,
    scale,stretch:air,bend,turn,tail:.19*sin(t*4)+.32*bend}
}
function fox(t,cover=false){
  const {x,y,scale,stretch:f,bend,turn,tail}=foxPose(t,cover)
  const red='#ff8522',rust='#be4916',fur='#ffeeb4',black='#231826',edge='#ffd17c'
  if(!cover){
    at(x,377,0,.93-.34*f,.052);dot(0,0,157,'#080810bb');back()
  }
  at(x,y,0,scale)
  at(-86,0,tail)
  path('M17-13C-63-25-47-107-155-102Q-211-93-267-126C-223-9-180-5-111-10L-126-2Q-72 10-40 6L-61 16Q-17 25 21 15Z',red,edge,2)
  path('M-267-126Q-211-93-155-102L-177-85L-135-85L-160-64L-129-62L-153-36L-131-39L-151-9Q-227-9-267-126Z',fur)
  path('M-148-10Q-85-35-44-11L-8 7L-42 6L-58 15Q-85 21-111-9Z',rust)
  back()
  function leg(front,near){
    const side=front?1:-1
    const hip=side*(near?79:53)
    const foot=side*mix(near?130:68,near?(front?281:245):174,f)
    const bottom=mix(155-44*bend,near?(front?30:71):116,f)
    const knee=mix(hip+side*(near?9:-9)-side*bend*14,side*(near?148:101),f)
    const ankle=mix(foot-(front?3:20),foot-side*49,f)
    const sole=foot+mix(14,side*10,f)
    const legY=mix(77-bend*23,near?30:59,f)
    const sock=`M${ankle} ${bottom-32}L${foot} ${bottom-10}H${sole}`
    const lower=`M${knee} ${legY}L${ankle} ${bottom-32}`
    const thigh=`M${hip} 6Q${hip-side*5} ${legY-6} ${knee} ${legY}`
    stroke(lower,edge,25);stroke(sock,edge,21)
    stroke(lower,black,21);stroke(sock,black,17)
    stroke(thigh,edge,39);stroke(thigh,near?red:rust,36)
    stroke(`M${foot} ${bottom-12}h${(sole-foot)*.9}`,'#664034',2.5)
  }
  leg(false,false);leg(true,false)
  path('M-116-3Q-98-55-12-47Q42-44 97-25L138-35L149 17Q129 65 64 50L-57 43Q-119 54-116-3Z',red,edge,3)
  path('M-77 21Q-17 32 78 13L96 47L-43 42Z',rust)
  path('M-52 36Q10 51 115 24L97 48Q40 56-52 36Z',fur)
  leg(false,true);leg(true,true)
  path('M-104-1C-69-62 7-44 48-31L13-32L30-22Q-42-42-104-1Z','#ffba45')
  at(109,-9,turn)
  at(-599,-231)
  path('M640 195L657 136L683 195Z',black,edge,3)
  path('M662 175L659 157L670 179Z',rust)
  path('M554 221L605 190L578 129Q639 137 656 179L683 185L711 214L748 213L716 239L672 247L630 275L637 257L592 276L607 254L563 253L584 234Z',red,edge,3)
  path('M621 198L586 138Q633 146 645 180Z',black)
  path('M628 188L602 154L632 175Z','#ffd157')
  path('M604 224L641 226L634 215L676 225L697 219L747 213Q721 243 678 246L630 275L637 257L591 276L620 245L591 244Z',fur)
  path('M682 236L722 228L700 235Z',black)
  path('M723 214Q737 204 750 210Q748 221 738 226Z',black,edge,2)
  path('M654 190Q678 187 689 205L668 201Z','#ffbd5b')
  at(669,204,0,1,!cover&&Math.abs(t-cues[8]-.51)<.055?.1:1)
  path('M-19-7L14 0Q6 15-7 5Z',black);dot(4,2,2.6,fur)
  back();back();back();back()
}
