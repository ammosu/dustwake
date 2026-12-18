import {clamp,mix,smooth,curve,noise} from './math.js'

export const FINISH = 1200
export const SUMMIT = 340
export const FORK = 100
export const MERGE = 1080

// Coordinates are metres. s increases down the face, x to rider's right.
// Knots are station, elevation (or horizontal position), local grade.
function landmark(name,kind,s) { return {name,kind,s,wood:0} }
function berm(name,s,turn) { return {...landmark(name,'berm',s),turn} }
function jump(name,s,y,rise=.22,table=12,wood=0) {
  return {name,kind:'jump',s,wood,rise,table,knots:[
    [s-18,y+.4,-.19],[s-10,y-1.15,0],[s,y,rise],
    [s+1.5,y-.35,-.24],[s+table-3,y-.82,0],[s+table+4,y-2.45,-.45],
    [s+table+26,y-12.35,-.35],[s+table+36,y-14.6,-.15]
  ]}
}
// A long transition into a steep face. The low table has a rounded
// knuckle so riders carrying speed can catch the downslope, while a
// slower rider can roll away after a short, heavier landing.
function kicker(name,s,h,rise,table,bank,exit,wood=0) {
  return {name,kind:'jump',s,wood,rise,table,knots:[
    [s-21,h-1,-.2],[s-12,h-6*rise,0],[s,h,rise],
    [s+1.7,h-.57,-.38],[s+8,h-1.35,.03],[s+table,h-.84,0],
    [s+table+7,h-.84-3.5*bank,-bank],[s+table+23,h-.84-19.5*bank,-bank],
    [s+table+39,exit,exit===0?0:-.15]
  ]}
}
function drop(name,s,y,fall,wood=0,runout=19.5) {
  const reach=15*Math.sqrt(2*fall/10.8)
  const bank=.55*Math.sqrt(fall/7)
  return {name,kind:'drop',s,wood,fall,knots:[
    [s-12,y+1,-.15],[s,y,-.04],[s+.7,y-fall*.46,-1.4],
    [s+reach*.48,y-fall*.51,-.12],[s+reach,y-fall,-bank],
    [s+reach*1.55,y-fall-bank*reach*.55,-bank],
    [s+52,y-fall-runout,runout<15?0:-.21]
  ]}
}
function gap(name,s,y,span,wood,approach,preload=false) {
  const lip=preload?.255:.15
  return {name,kind:'gap',s,wood,span,approach,preload,signLead:span===18?28:26,knots:[
    [s-18,y+1,-.24],[s-9,y-.8,0],[s,y,lip],
    [s+1,y-7,-4],[s+span*.55,y-17,.02],[s+span-2,y-9,2.5],
    [s+span,y-5,-.22],[s+span+22,y-16.5,-.48],[s+span+36,y-21,-.21]
  ]}
}

const commonStart = [
  landmark('Crow’s Walk','ridge',26),
  jump('Sun Skip',48,332,.16,9),
  landmark('Split Horn','ridge',100)
]
const commonEnd = [
  kicker('Curtain Call',1126,16.2,.503,13.5,.57,0,11),
  landmark('Dust Bowl','rollers',1186)
]
const early = [[-10,SUMMIT],[8,SUMMIT],[16,338.65,-.21],[28,333,-.36],[100,314,-.35],[125,303,-.45]]
const late = [[1046,25,-.12],[1080,21,-.2],[1180,0,0],[1183,.25,0],[1187,0,0],[1190,.19,0],[1195,0,0],[1255,0]]
const commonX = [[0,0],[18,0],[35,-1.8,-.035],[73,1.8,.1],[90,2.5],[100,2]]
const endX = [[1080,0],[1120,0],[1270,0]]

function route(id,name,color,x,knots,features) {
  const list=[...commonStart,...features,...commonEnd]
  const elevation=[...early,...knots,...late,...list.flatMap(f=>f.knots||[])].sort((a,b)=>a[0]-b[0])
  return {id,name,color,features:list,path:[...commonX,...x,...endX],elevation}
}
export const LINES = [
  route(0,'Honeycomb','#ffd241',[
    [148,-16,-.46],[188,-28,-.14],[258,-37.8,-.14],
    [303,-51,-.46],[334,-61,0],[389,-61,0],[417,-56.5,.18],[473,-46.42,.18],
    [535,-52,-.4],[584,-69,-.16],[645,-78.8,-.16],[700,-82,.28],
    [748,-60,.34],[819,-35.86,.34],[853,-32,-.18],
    [919,-45,-.1],[973,-48,0],[1032,-24,.62]
  ],[
    [140,297,-.39],[244,268,-.32],[294,244,-.34],[401,215,-.23],
    [491,194,-.14],[551,169,-.33],[650,148,-.24],[707,119,-.37],
    [841,83,-.27],[900,65,-.27],[1010,37,-.34]
  ],[
    jump('First Light',186,285,.25,14),
    berm('Ocher Bend',278,-1),
    jump('Waxwing',337,234,.25,15,7),
    // Bring the grade back to level before The Orchard, leaving a roller
    // that can be pumped or pedalled over even after a brake check.
    drop('Stepwell',422,212,6,0,13.5),
    landmark('The Orchard','chute',531),
    kicker('Sweet Spot',591,165.6,.5,14,.56,149.4),
    jump('Twin Suns',749,110,.24,15),
    berm('Brush Hook',836,-1),
    jump('Moon Gate',936,60,.31,17)
  ]),
  route(1,'Splinter','#54e0d3',[
    [137,7,.26],[172,8,-.24],[211,-4,-.26],[271,-19.6,-.26],
    [306,-16,.5],[345,6,.34],[404,10,-.27],[457,-8,-.27],
    [508,-9,.36],[548,11.2,.15],[560,13,.15],[612,20.8,.15],[654,19,-.39],
    [700,-4,-.58],[738,-12,.13],[796,-4.46,.13],[840,10,.58],
    [891,23,-.12],[956,15.2,-.12],[1010,-5,-.32],[1040,-7,.15]
  ],[
    [141,296,-.32],[174,281,-.66],[188,272,-.34],[283,235,-.13],
    [329,229,-.25],[371,198,-.55],[471,162,-.18],[514,157,-.19],
    [628,122,-.24],[662,100,-.6],[696,88,-.21],[813,56,-.13],
    [843,52,-.25],[970,30,-.14],[1012,26,-.12]
  ],[
    landmark('Flint Flume','chute',169),
    drop('Shear Line',222,267,8),
    berm('Blind Elbow',285,1),
    landmark('Slate Slide','chute',354),
    drop('The Needle',410,193,7,6),
    jump('Cut Glass',560,150,.21,11),
    landmark('Shale Fan','chute',665),
    gap('Dry Creek',737,82,13,0,[57,62]),
    berm('Echo Gate',819,1),
    kicker('Talon',891,46.1,.429,11.5,.5,30.4)
  ]),
  route(2,'Gravewind','#ff592f',[
    [151,28,.56],[192,42,.18],[256,53.52,.18],[308,61,-.12],
    [369,53.68,-.12],[420,62,.56],[472,87,.21],[534,100.02,.21],
    [581,95,-.33],[645,73.88,-.33],[688,68,.27],[732,80,.14],
    [793,88.54,.14],[831,78,-.48],[885,57,-.33],[957,33.24,-.33],
    [1012,24,-.39]
  ],[
    [144,294,-.35],[264,245,-.34],[382,200,-.17],[431,188,-.28],
    [553,145,-.35],[655,109,-.25],[686,96,-.36],[803,60,-.12],
    [853,55,-.25],[983,27,-.1],[1028,25,-.08]
  ],[
    drop('Dead Air',194,284,13,8),
    gap('The Divide',310,231,18,10,[63,68]),
    berm('Wake Wall',395,1),
    drop('Black Bell',471,179,15),
    kicker('Rift Rider',585,136.93,.552,15,.63,120.4),
    drop('Widow Peak',728,87,11,7),
    landmark('Rust Knife','ridge',831),
    gap('The Mouth',886,50,21,11,[61,66],true),
    berm('Last Chance',1007,-1)
  ])
]

export const center=(line,s)=>curve(LINES[line].path,s)
export const altitude=(line,s)=>curve(LINES[line].elevation,s)
// Catch the wheel tracks from a range of launch speeds, then taper the
// pad back into the spine. The approach and lip stay narrow.
const aprons=[
  [[422,.39]],
  [[410,.19],[560,.64],[737,.54]],
  [[471,.32],[728,.45]]
]
export function width(line,s) {
  if(s<16)return mix(3.4,1.14,smooth(8,16,s))
  const fork=smooth(75,99,s)*(1-smooth(108,135,s))
  const trail=[1.95,1.2,1.52][line]+.25*Math.sin(s*.041)+.22*Math.sin(s*.063)
  let pad=.84*smooth(53,61,s)*(1-smooth(74,93,s))
  for(const [lip,extra] of aprons[line]){
    const d=s-lip
    if(d>4&&d<54)pad+=extra*smooth(4,16,d)*(1-smooth(34,54,d))
  }
  const middle=pad+mix(1.14,trail,smooth(105,134,s)*(1-smooth(1020,1080,s)))
  return middle+fork*1.15+smooth(1040,1100,s)*.86+smooth(1168,1200,s)*3
}

export function closest(x,s) {
  if(s<=FORK||s>=MERGE)return 0
  const a=Math.abs(x-center(0,s)), b=Math.abs(x-center(1,s)), c=Math.abs(x-center(2,s))
  return a<=b&&a<=c?0:b<=c?1:2
}

// Cross-sections are evaluated at the same stations as the mesh. The three
// built trails cut through a common bed of eroded rock. Each approach blends
// back into that bed over a different distance on the two sides.
const divide=[
  [-64,276],[0,245,-.45],[150,211,-.22],[310,162,-.26],
  [520,112,-.27],[760,38,-.18],[980,2,-.09],[1160,-4],[1400,-4]
]
const knife=[
  [[0,1],[20,.82],[31,1],[46,.73],[53,.94],[70,.6],[90,.96],[111,.2],
   [150,.16],[172,.4],[190,.48],[217,.22],[284,.05],[341,.4],[376,.1],
   [419,.78],[450,.56],[490,.16],[543,.09],[601,.29],[653,.14],[719,.31],
   [758,.45],[785,.1],[815,.03],[853,.03],[891,.23],[964,.06],[1030,.1],[1090,0]],
  [[125,.47],[165,.3],[185,.65],[221,.94],[248,.72],[289,.18],[316,.3],
   [354,.12],[382,.55],[415,.97],[456,.63],[489,.37],[545,.7],[591,.8],
   [655,.13],[680,.28],[713,.65],[743,.95],[775,.25],[838,.1],[890,.38],[974,.17],[1050,.05]],
  [[125,.14],[158,.43],[192,.95],[228,.71],[265,.32],[310,1],[330,1],[376,.5],
   [423,.17],[466,.9],[478,1],[510,.65],[546,.3],[589,.56],[645,.15],[703,.34],
   [727,.92],[765,.62],[830,.75],[884,1],[910,.94],[945,.24],[1000,.1],[1050,.08]]
]
const easeSide=(s,l)=>smooth(119,150,s)*(1-smooth(1005,1046,s))*(l===0?0:1)
function section(l,s){
  const x=center(l,s), y=altitude(l,s), w=width(l,s)
  const separate=easeSide(s,l)
  const exposure=mix(curve(knife[0],s),curve(knife[l],s),separate)
  // On the outside of a bend the trail rises into the berm.
  let bank=clamp((2*x-center(l,s-7)-center(l,s+7))*.85,-1,1)
  bank*=smooth(125,147,s)*(1-smooth(1020,1046,s))
  let cut
  for(const f of LINES[l].features) {
    if(f.knots)bank*=smooth(9,19,Math.abs(s-f.s))
    if(f.span){
      const d=s-f.s-f.span
      if(d>-.7*f.span&&d<15)cut={
        d, bend:smooth(-.7*f.span,-4,d)*(1-smooth(3,15,d)),
        out:f.s===886?-1:1
      }
    }
  }
  return {x,y,w,bank,exposure,l,cut}
}
let cachedS=NaN, row
export function crossSection(s) {
  if(s!==cachedS) {
    cachedS=s
    const shared=s<=FORK||s>=MERGE
    const first=section(0,s)
    row={s,tracks:shared?[first]:[first,section(1,s),section(2,s)],base:curve(divide,s)}
  }
  return row
}
function crown(q,dx){
  const outside=Math.max(0,Math.sign(q.bank)*dx)
  return q.y+Math.abs(q.bank)*.6*outside*outside/q.w/q.w
}

// Irregular terraces in the bedrock. The smooth steep faces are exposed
// where the surface crosses a hard bed, with talus fans in the soft beds.
export function beds(y,x,s) {
  const a=y+.85*noise(x*.048,s*.049)+.4*noise(x*.3,s*.35)+x*.017+s*.012
  const band=a/15
  const phase=band-Math.floor(band)
  const h=y+(smooth(.44,.64,phase)-phase)*7.3
  const bench=a/4.7
  const p=bench-Math.floor(bench)
  return h+(smooth(.51,.72,p)-p)*1.35
}
function ground(x,s,section) {
  const {tracks,base}=section
  let nearest=1e5
  for(const q of tracks) {
    const dx=x-q.x, off=Math.abs(dx)-q.w
    if(off<=0)return crown(q,dx)
    nearest=Math.min(nearest,off)
  }

  const fine=noise(x*1.35,s*1.31)-.5
  const small=noise(x*.41,s*.34)-.5
  const medium=noise(x*.15,s*.13)-.5
  const broad=noise(x*.053,s*.046)-.5
  let massif=base-8+19*broad+7*medium+29*noise(x*.013,s*.02)
  let local=0, total=0,channel=1e4
  for(const q of tracks){
    const dx=x-q.x, off=Math.abs(dx)-q.w, sign=dx<0?-1:1
    // Irregular hard shoulders. The low, nearly flat patches under the
    // crew leave room for takeoff reinforcement and photographers.
    const bankNoise=noise(q.l*7+sign*9,s*.025)
    const apart=smooth(110,142,s)*(1-smooth(1020,1080,s))
    const common=noise(sign*13,s*.047)
    const side=mix(common,bankNoise,apart)
    const knife=q.exposure
    const spine=smooth(.55,.95,knife)
    // The opposite wall crosses the ravine obliquely. Follow its strike
    // where the corner has broken away, leaving one projecting buttress
    // on the harder side. The packed pad stays on the measured profile.
    let relief=0,rib=0
    if(q.cut&&off<22){
      const {bend,out,d}=q.cut
      const edge=bend*(1-smooth(12,22,off))
      const hard=sign===out
      const reach=smooth(.06,2.84,off)
      const skew=hard?1.39:-1.15
      const breakage=.96*medium+.59*small+.27*fine
      const angle=skew+breakage+.45*broad
      const move=angle*reach*Math.min(1.31,.53*off)+
        (-.46+.53*breakage)*smooth(.04,.82,off)*(1-reach)
      const dy=altitude(q.l,s+move)-q.y
      rib=edge*smooth(-6,-1.5,d)*(hard?1:.21)
      relief=edge*dy+rib*reach*(.76+breakage*2.6)
    }
    const crest=q.y+relief
    const width=1.04+Math.max(0,.53-knife)*7+side*1.38-spine*(.74+medium*.68)+1.86*rib
    const run=Math.max(0,off-width)
    const drop=(.26+knife*1.18)*off+(knife*2.5+side*.86)*Math.min(run,6)
    const backSlope=clamp((side-.5)*3.4)*(1-knife)
    const bank=Math.max(0,sign*q.bank)
    const hill=(.73*backSlope+bank*.22)*Math.min(run,12)
    const depth=mix(drop,-hill,backSlope)+Math.max(0,run-9)*.78
    massif=Math.max(massif,crest-depth+Math.min(run,24)*(.88*broad+.3*medium))
    // Where a higher spur spills across a low trail, channel its talus
    // down to the side of the trail before blending in the last few metres.
    const fan=Math.max(0,off-1.35)
    const rate=.49+.42*side+.71*medium+.22*broad
    channel=Math.min(channel,crest+.8+fan*(rate+fan*.062)+small*1.28)
    if(off<10) {
      const weight=(1-smooth(.2,10,off))/(off*off+.0001)
      const lip=crown(q,sign*Math.min(q.w*1.3,Math.abs(dx)))+relief
      const edge=2.45+spine*(side*1.8-1.73)+medium*.28
      const ledge=spine*(side-.5)*1.37
      const shoulder=lip+Math.min(off*.16,.11)+smooth(.25,edge,off)*(
        .72*small+medium*1.58+broad*2+bank*.22+ledge+hill-depth*.78)
      local+=weight*shoulder
      total+=weight
    }
  }
  let crag=Math.min(channel,massif+medium*3.8+small*1.1+fine*.4)
  crag=beds(crag,x,s)+small*.28+fine*.23
  const floor=-7+6*noise(x*.01,s*.02)+medium*.5
  let y=Math.max(floor,crag)
  if(total>0)y=mix(local/total+fine*.075*smooth(0,1,nearest),y,smooth(2,9.5,nearest))
  // The paddock is cut level into the valley floor.
  if(s>1110)y=mix(y,tracks[0].y,smooth(1110,1165,s)*(1-smooth(32,78,Math.abs(x))))
  return y
}
export function height(x,s) {
  return ground(x,s,crossSection(s))
}

export function surface(x,s) {
  const l=closest(x,s), d=Math.abs(x-center(l,s))/width(l,s)
  if(d>1) return d>1.85?'rock':'loose'
  if(s<=16 || LINES[l].features.some(f=>f.wood && s<=f.s && s>=f.s-f.wood))return 'wood'
  return 'dirt'
}
export function grade(x,s,yaw=0) {
  const dx=.16*Math.sin(yaw), ds=.16*Math.cos(yaw)
  return (height(x+dx,s+ds)-height(x-dx,s-ds))/.32
}
