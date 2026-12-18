import {Part, v, turn} from './geometry.js'
import {ink, carbon, rubber, iron, chalk, accent, stripe, seam,
  cloth, bib, number, backhand, emblem, yoke, trim, panel} from './surface.js'

const {cos,sin,abs,PI}=Math
const sides=[-1,1]

// Parametric fabric tubes let colour bands and printed details follow folds.
// Height runs from one joint (0) to the next (1).
function clothBand(p, color, shape, from, to, rows=4, columns=18) {
  p.sheet(color,columns,rows,(u,t)=>shape(turn*u,from+(to-from)*t),{closed:true})
}

function knit(angle,h,w,d,folds=1) {
  const gather=folds*(.044*sin(59*h+3*sin(angle*2))+.018*sin(36*h+angle*3))
  const p=v(sin(angle)*w*(1+gather), h, cos(angle)*d*(1+gather))
  p.shade=1+gather*2.6
  return p
}

// Slanted bib numerals projected onto a curved garment or shell.
export function raceNumber(p,color,project) {
  function stroke(x,y,w,h,slant=0) {
    p.sheet(color,5,6,(u,t)=>{
      const py=y+t*h, px=x+u*w+t*slant
      return project(px+(py-.5)*.12,py)
    })
  }
  stroke(.155,0,.165,1)
  stroke(.024,.703,.16,.16,.04)
  stroke(.441,.822,.535,.178)
  stroke(.487,0,.18,.84,.302)
}

export function jersey(parent,material) {
  const p=new Part()
  function shape(a,h,offset=0) {
    const shoulders=Math.max(0,1-abs(.895-h)*3)
    const w=.143+.054*shoulders+.008*h+offset
    const d=.112+.02*shoulders+offset
    const point=knit(a,h,w,d,Math.max(.14,1.26-h*2.2))
    point.z+=.023*sin(PI*h)-.01
    return point
  }
  clothBand(p,cloth,shape,-.09,.025)
  clothBand(p,seam,shape,.025,.062)
  clothBand(p,yoke,shape,.062,.226,7)
  clothBand(p,ink,shape,.226,.259,2)
  clothBand(p,bib,shape,.259,.875,14,32)
  clothBand(p,yoke,shape,.875,1.005,5,32)
  p.sheet(yoke,32,1,(u,t)=>t===0?shape(turn*u,1.005):v(.149*sin(turn*u),1.06,.088*cos(turn*u)-.01),{closed:true})
  p.loft(yoke,[[1.06,.149,.088,-.01],[1.107,.069,.064],[1.1,.005,.005]],32)
  p.loft(ink,[[1.046,.088,.083],[1.09,.082,.083],[1.125,.071,.074],[1.14,.004,.004]],20)
  // Jersey numerals and short rank stripes below the yoke.
  raceNumber(p,number,(x,y)=>shape((x-.5)*1.34,.355+y*.398,.004))
  for(let i=0;i<3;i++) {
    p.sheet(i===0?accent:number,4,1,(u,t)=>shape((i-1)*.225+(u-.5)*.159+t*.074,.783+t*.054,.005))
  }
  for(const side of sides){
    for(let i=0;i<2;i++) {
      p.sheet(i===0?accent:number,4,16,(u,t)=>shape(side*(1.55+.26*i-t*.505+(u-.5)*.16),.261+t*.594,.004),
        {reverse:side<0})
    }
  }
  return p.mesh(parent,material,'Number 17')
}

export function hips(parent,material) {
  const p=new Part()
  p.loft(cloth,[[-.102,.008,.008],[-.09,.135,.09],[-.028,.164,.126,.015],[.039,.156,.11],[.061,.135,.099],[.061,.012,.014]])
  p.loft(ink,[[.004,.16,.12],[.046,.16,.12],[.049,.145,.106]])
  p.box(accent,v(0,.025,.118),.072,.029,.008)
  return p.mesh(parent,material,'Waist')
}

export function upperArm(parent,material) {
  const p=new Part()
  const shape=(a,h)=>knit(a,h,.084-h*.023,.087-h*.025,.84)
  p.loft(trim,[[-.156,.001],[-.144,.046],[-.087,.069],[.035,.084]])
  clothBand(p,trim,shape,.025,.24,5)
  clothBand(p,ink,shape,.24,.31,3)
  clothBand(p,panel,shape,.31,.68,8)
  clothBand(p,cloth,shape,.68,1,6)
  p.loft(ink,[[.793,.067],[.845,.07],[.995,.069],[1.121,.052],[1.181,.02],[1.18,.002]])
  return p.mesh(parent,material,'Elbow guard')
}

// In a wide helmet view the near plane can cut through the upper arm.
// Continue the elbow pad past the edge of the lens in this view only.
export function elbowPad(parent,material) {
  const p=new Part()
  p.loft(ink,[[-.06,.015],[-.041,.049],[0,.063],[.11,.068],[.28,.072],[1,.081]])
  p.loft(cloth,[[.268,.073],[.312,.073],[.336,.0725]])
  p.loft(panel,[[.346,.074],[.765,.081]])
  const pad=p.mesh(parent,material,'Near elbow guard')
  pad.castShadow=false
  return pad
}

export function sleeve(parent,material,side) {
  const p=new Part()
  function shape(a,h,offset=0) {
    const r=.062-.026*h+.007*sin(h*PI*1.35)+offset
    return knit(a,h,r*.927,r,Math.max(.12,.96-h))
  }
  clothBand(p,ink,shape,-.05,.091)
  clothBand(p,trim,shape,.091,.383,11)
  clothBand(p,seam,shape,.383,.417,2)
  clothBand(p,panel,shape,.417,.78,12)
  clothBand(p,cloth,shape,.78,.876,4)
  // Oblique racing stripes and contrast overlock seams.
  for(let i=0;i<3;i++){
    const h=.464+i*.076
    p.sheet(i===2?accent:number,13,3,(u,t)=>shape((u-.5)*1.97,h+t*.036+(u-.5)*.067*side,.0017))
  }
  for(const s of sides) {
    p.sheet(s===side?ink:seam,3,24,(u,t)=>shape(s*1.256+u*.073,t*.646+.115,.0014))
  }
  p.loft(ink,[[.835,.037],[.868,.039],[.987,.037],[1.039,.036],[1.06,.005]])
  p.loft(accent,[[.869,.0392],[.888,.0392]])
  p.loft(ink,[[.895,.0393],[.909,.041],[.98,.0396],[.986,.0371]])
  p.sheet(chalk,4,1,(u,t)=>v(.041*sin((u-.5)*.57),.921+t*.036,.041*cos((u-.5)*.57)))
  return p.mesh(parent,material,'Jersey sleeve')
}

export function glove(parent,material,side) {
  const p=new Part()
  const point=(x,y,z)=>v(x*side,y,z)
  // The origin of the glove is the centre of the grip.
  p.oval(ink,point(0,.012,.03),.05,.026,.052,[-.49,0,0])
  p.oval(backhand,point(0,.027,.026),.052,.026,.06,[-.43,0,.12*side],18)
  p.oval(backhand,point(.001,.044,.061),.039,.027,.036,[-.3,0,.1*side])
  p.tube(ink,[point(-.028,.018,.058),point(-.043,.006,.021),point(-.053,-.01,.003),point(-.042,-.015,-.019)],.014,12,8)
  p.oval(seam,point(-.04,.014,.033),.017,.018,.032,[-.59,-side*.27,0])
  // Three fingers close around the grip, with one covering the brake.
  for(let i=0;i<3;i++){
    const x=-.011+i*.021, span=i===2?.023:.029
    const finger=[point(x,.034,.015),point(x,.027,-.009),point(x,.011,-span),point(x,-.01,-.026),point(x,-.018,-.01)]
    p.tube(i===2?accent:stripe,finger.slice(0,3),.0118-i*.00058,7,8)
    p.tube(ink,[finger[2],finger[3],finger[4],point(x,-.018,.007)],.0122-i*.00058,7,7)
    p.oval(ink,finger[2],.012,.012,.012,undefined,8)
    p.oval(accent,point(x,.031,.006),.013,.013,.022,[-.34,0,0],9)
    p.oval(seam,point(x,.039,.007),.009,.005,.012,[-.34,0,0],8)
  }
  p.tube(accent,[point(-.029,.031,.016),point(-.036,.026,-.019),point(-.039,.014,-.04)],.0128,8,8)
  // Woven backhand logo follows the knuckle arc.
  for(let i=0;i<3;i++){
    p.sheet(i===0?ink:emblem,4,4,(u,t)=>{
      const x=(i-1)*.016+(u-.5)*.011+.009*(t-.5)
      const z=.05-.027*t
      const y=.057+.40*(z-.026)-6.5*x*x-3.4*(z-.031)**2
      return point(x,y+side*x*.06,z)
    },{reverse:side<0})
  }
  const hand=p.mesh(parent,material,'Brake glove')
  const finger=new Part()
  finger.oval(accent,v(),.013,.013,.013,undefined,8)
  finger.tube(accent,[v(),point(-.002,-.007,-.012),point(.002,-.026,-.031)],.0128,6,8)
  finger.tube(ink,[point(.002,-.024,-.031),point(.005,-.035,-.043),point(.006,-.046,-.035)],.0129,8,7)
  const index=finger.mesh(hand,material,'Brake finger')
  index.position.copy(point(-.039,.014,-.04))
  return {hand,brakeFinger:index}
}

export function thigh(parent,material,side) {
  const p=new Part()
  const shape=(a,h,offset=0)=>knit(a,h,.095-h*.029+offset,.109-h*.032+offset,.85)
  clothBand(p,cloth,shape,-.037,.708,18)
  clothBand(p,ink,shape,.708,1,9)
  p.sheet(cloth,18,2,(u,t)=>{
    const point=shape(turn*u,-.037)
    return point.multiplyScalar(t).add(v(0,-.126*(1-t)))
  },{closed:true})
  p.sheet(ink,6,14,(u,t)=>shape(-side*1.45+(u-.5)*.7,t*.52+.06,.003))
  for(let i=0;i<3;i++) p.sheet(i?accent:chalk,6,3,(u,t)=>shape(-side*1.45+(u-.5)*.68,.39+i*.058+t*.032+u*.024,.004))
  return p.mesh(parent,material,'Riding pants')
}

export function shin(parent,material) {
  const p=new Part()
  const shape=(a,h)=>knit(a,h,.058-h*.021,.069-h*.026,.51)
  clothBand(p,cloth,shape,.17,.78,15)
  p.loft(ink,[[-.146,.001],[-.11,.047,.061],[-.045,.074,.074],[.088,.072,.08],[.29,.059,.068],[.332,.052,.057]])
  p.loft(carbon,[[-.109,.008,.025,.044],[-.04,.064,.051,.043],[.068,.065,.042,.056],[.239,.032,.019,.063],[.255,.006,.004,.065]])
  p.loft(rubber,[[.249,.06,.074],[.266,.06,.073],[.297,.059,.07]])
  p.loft(ink,[[.734,.048,.05],[.791,.046,.048],[1.054,.038,.038]])
  p.loft(accent,[[.801,.0463,.0484],[.856,.046,.048]])
  return p.mesh(parent,material,'Knee guard')
}

export function boot(parent,material) {
  const p=new Part()
  const rounded=(pt,a)=>{
    pt.x*=1+.26*cos(a)**2
    if(pt.z<0) pt.x*=1.08
  }
  p.loft(rubber,[[.01,.002,.002],[.01,.048,.127,.029],[.021,.054,.139,.029],[.032,.054,.139,.029]],18,rounded)
  p.loft(0xc1a583,[[.032,.054,.139,.029],[.04,.055,.138,.029],[.046,.054,.137,.029]],18,rounded)
  p.loft(carbon,[[.046,.054,.137,.029],[.063,.054,.136,.03],[.076,.051,.123,.038],[.102,.047,.074,.075],[.122,.046,.054,.094],[.122,.001,.001,.094]],18,rounded)
  for(const s of sides) p.rod(accent,v(.053*s,.047,.008),v(.048*s,.088,.067),.01,.012,5)
  for(let i=0;i<4;i++) {
    const y=.077+i*.008,z=-.05+i*.02
    p.rod(i===3?accent:iron,v(-.031,y,z),v(.031,y+.004,z+.008),.004,.004,5)
  }
  return p.mesh(parent,material,'Flat shoe')
}
