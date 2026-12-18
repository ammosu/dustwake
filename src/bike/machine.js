import * as T from 'three'
import {Part, group, limb, turn, v} from './geometry.js'
import {ink, carbon, rubber, iron, alloy, chrome, paint, mint, bronze, cobalt, chalk,
  accent, bar as handle} from './surface.js'
import {suspension} from './contact.js'

const sides=[-1,1]
const axle=v(0,.36,.63), pivot=v(0,.373,.174)
const front=v(0,.36,-.63), crown=v(0,1,-.308)
const forkBottom=v().subVectors(front,crown)
const headsetCenter=v(0,.922,-.345)
const rake=.411, wheelAxis=[0,turn/4,0]
const {sin,cos}=Math
const steererAxis=v(0,cos(rake),sin(rake))
const wheelPoint=(x,r,a)=>v(x,r*cos(a),r*sin(a))

function wheel(parent,material,rear) {
  const p=new Part()
  p.ring(rubber,v(),.323,.032,wheelAxis,72,12)
  p.ring(carbon,v(),.289,.015,wheelAxis,64)
  p.rod(iron,v(-.071),v(.071),.015)
  for(const s of sides){
    p.rod(paint,v(.019*s),v(.035*s),.018,.032)
    p.rod(ink,v(.035*s),v(.038*s),.032)
    p.ring(0x61514a,v(.029*s),.312,.0017,wheelAxis,52,4)
    for(let sector=0;sector<3;sector++) for(let mark=0;mark<3;mark++){
      const a=sector*turn/3+mark*.071
      p.sheet(mark?chalk:paint,3,1,(u,t)=>wheelPoint(.0152*s,.281+t*.017,a+u*.042+t*.029),{reverse:s>0})
    }
  }
  for(let i=0;i<32;i++){
    const a=turn*i/32, side=i&1?1:-1
    p.rod(i%4?iron:alloy,wheelPoint(side*.036,.028,a+(i%4<2?.48:-.48)),wheelPoint(0,.282,a),.0011,.0011,4)
  }
  // Alternating central blocks, open channels and shoulder lugs.
  const firstBlock=p.verts.length
  for(let i=0;i<54;i++){
    const a=turn*i/54, offset=(i%2)*.004
    for(const s of sides){
      p.box(0x252429,wheelPoint(s*(.007+offset),.354-offset*.6,a),.012,.012,.018,[a,s*.25,s*-.26,'XYZ'])
      p.box(0x201f24,wheelPoint(s*.024,.346,a+.049),.014,.011,.023,[a+.049,s*.14,-s*.78,'XYZ'])
    }
  }
  // Dust sticks to the leading faces of the central tread. Leave
  // deep channels and the outside of the shoulder lugs in black rubber.
  for(let j=firstBlock;j<p.verts.length;j+=3){
    const x=Math.abs(p.verts[j]),y=p.verts[j+1],z=p.verts[j+2]
    const r=Math.hypot(y,z)
    const cap=Math.max(0,(y*p.normals[j+1]+z*p.normals[j+2])/r)
    const wear=T.MathUtils.smoothstep(r,.345,.357)*(1-.58*T.MathUtils.smoothstep(x,.012,.03))
    const dust=wear*(.18+.82*cap)*(.095+.013*sin(y*128+z*191))
    p.colors[j]+=dust
    p.colors[j+1]+=.73*dust
    p.colors[j+2]+=.49*dust
  }
  // Floating rotor with six bent steel arms on the non-drive side.
  const x=-.048
  p.ring(alloy,v(x),.098,.0045,wheelAxis,42,5)
  p.ring(iron,v(x),.088,.003,wheelAxis,42,4)
  for(let i=0;i<6;i++) {
    const a=i*turn/6
    p.rod(iron,wheelPoint(x,.014,a),wheelPoint(x,.093,a+.34),.009,.005,5)
    p.rod(iron,wheelPoint(x,.054,a+.28),wheelPoint(x,.091,a+.021),.004,.004,4)
    p.rod(bronze,wheelPoint(x-.004,.084,a+.319),wheelPoint(x+.004,.084,a+.319),.004,.004,6)
  }
  if(rear) {
    for(let i=0;i<7;i++) {
      const x=.037+i*.004, r=.094-i*.009
      p.rod(i%2 ? iron : carbon, v(x),v(x+.003),r,r,24)
      p.ring(i===5?chrome:alloy,v(x+.001),r,.0017,wheelAxis,24,4)
    }
  }
  return p.mesh(parent,material,rear?'Rear wheel':'Front wheel')
}

function bolt(p,center,r) {
  p.rod(alloy,center,center.clone().add(v(0,r*.5)),r,r,9)
  p.rod(ink,center.clone().add(v(0,r*.5)),center.clone().add(v(0,r*.57)),r*.61,r*.61,6)
}

function controls(parent,material) {
  const bar=new Part()
  const blades=[]
  // Steerer, integrated upper crown and the four-bolt bar clamp.
  bar.rod(ink,v(0,-.138,-.060),v(0,.013,.006),.024,.021,16)
  bar.rod(carbon,v(-.063,-.011,-.028),v(.063,-.011,-.028),.021,.021,10)
  bar.rod(iron,v(0,.005,.002),v(0,.017,.007),.018,.017,16)
  bolt(bar,v(0,.017,.007),.008)
  bar.rod(handle,v(-.115,.04,-.066),v(.115,.04,-.066),.017,.017,20)
  for(const s of sides){
    const a=(x,y,z)=>v(x*s,y,z)
    const clamp=a(.026,.040,-.066)
    bar.rod(ink,a(.014,.04,-.066),a(.039,.04,-.066),.023,.023,16)
    bar.rod(alloy,a(.039,.04,-.066),a(.041,.04,-.066),.021,.021,14)
    bar.rod(carbon,a(.044,-.008,-.016),clamp,.016,.021,8)
    for(const z of [-.084,-.048]){
      bar.box(carbon,a(.027,.041,z),.024,.029,.012)
      bolt(bar,a(.027,.055,z),.005)
    }
    // Oil adjustment dials, pinch bolts and exposed stanchions.
    bar.rod(ink,a(.063,-.026,-.053),a(.063,.006,-.039),.024,.024,14)
    bar.rod(alloy,a(.063,.005,-.039),a(.063,.01,-.037),.018,.018,12)
    bar.rod(s<0?cobalt:bronze,a(.063,.009,-.037),a(.063,.017,-.034),.014,.012,8)
    bar.box(chrome,a(.063,.017,-.034),.003,.002,.016,[.41,0,0])
    bolt(bar,a(.048,.005,-.021),.004)
    bar.rod(bronze,a(.063,-.005,-.044),a(.063,-.429,-.229),.018,.018,14)
    bar.rod(ink,a(.063,-.109,-.089),a(.063,-.14,-.103),.023,.023,12)
    bar.rod(carbon,a(0,-.125,-.055),a(.063,-.125,-.096),.018,.018,8)
    // A low rise bar with eight degrees of backsweep.
    bar.tube(handle,[a(.109,.04,-.066),a(.128,.042,-.067),a(.162,.06,-.069),a(.182,.064,-.066)],.015,10,12)
    bar.rod(handle,a(.175,.064,-.067),a(.39,.063,-.037),.014,.011,14)
    for(let i=0;i<3;i++) {
      bar.rod(i===0?mint:chalk,a(.054+i*.016,.04,-.066),a(.062+i*.016,.04,-.066),.0172,.0172,14)
    }
    // Rubber grips, locking collars and the lever master cylinders.
    bar.rod(rubber,a(.273,.064,-.053),a(.404,.063,-.034),.016,.016,12)
    for(const x of [.271,.405]) {
      const z=x===.271?-.054:-.034
      bar.rod(iron,a(x-.006,.064,z),a(x+.006,.064,z+.001),.018,.018,12)
      bar.rod(paint,a(x-.003,.064,z+.00025),a(x,.064,z+.0005),.0185,.0185,12)
    }
    bar.rod(iron,a(.215,.064,-.061),a(.234,.064,-.058),.018,.018,12)
    bar.box(ink,a(.225,.055,-.078),.021,.022,.051,[-.28,-.12*s,0])
    bar.rod(carbon,a(.216,.049,-.093),a(.255,.037,-.126),.013,.011,9)
    bar.rod(iron,a(.249,.027,-.126),a(.249,.046,-.126),.011,.011,10)
    bolt(bar,a(.249,.046,-.126),.005)
    bar.rod(alloy,a(.215,.051,-.088),a(.193,.047,-.099),.006,.006,8)
    const lever=new Part()
    lever.tube(iron,[v(),a(.02,-.001,.004),a(.056,.006,.013),a(.09,.009,.013),a(.101,.006,.007)],.006,14,7)
    lever.oval(iron,a(.101,.006,.007),.007,.007,.008,undefined,8)
    const blade=lever.mesh(parent,material,'Brake lever')
    blade.position.copy(a(.249,.038,-.126))
    blades.push(blade)
    const hose=[a(.203,.048,-.093),a(.154,.039,-.128),a(.061,.031,-.193),a(-.05,-.011,-.197),a(-.09,-.114,-.121),a(-.034,-.185,-.085)]
    if(s===1) {
      hose[2].y+=.025
      hose[3].z-=.024
      hose[4].x-=.014
      hose[5].set(-.077,-.343,-.176)
    }
    bar.tube(rubber,hose,.0033,20,6)
    bar.rod(iron,hose[1],v().lerpVectors(hose[1],hose[2],.35),.004,.004,6)
  }
  // Number board. Thin slanted numerals are cut directly into the geometry.
  bar.box(ink,v(0,-.066,-.119),.179,.117,.011,[.33,0,0])
  bar.box(chalk,v(0,-.067,-.126),.17,.103,.006,[.33,0,0])
  bar.box(accent,v(0,-.03,-.116),.17,.013,.008,[.33,0,0])
  bar.box(ink,v(.025,-.07,-.132),.012,.072,.004,[.33,0,-.14])
  bar.box(ink,v(.031,-.043,-.123),.015,.012,.006,[.33,0,.14])
  bar.box(ink,v(-.022,-.042,-.122),.041,.011,.006,[.33,0,0])
  bar.box(ink,v(-.024,-.071,-.132),.012,.072,.006,[.33,0,.52])
  bar.mesh(parent,material,'Cockpit')
  return blades
}

function fork(parent,material) {
  const lower=new Part()
  for(const s of sides) {
    const leg=(y)=>v(.063*s,y,y*.438)
    lower.rod(paint,leg(-.014),leg(.36),.018,.025,12)
    lower.rod(ink,leg(.351),leg(.376),.027,.026,12)
    lower.rod(ink,leg(.18),leg(.299),.024,.025,12)
    for(let i=0;i<3;i++) lower.rod(i===2?mint:chalk,leg(.19+i*.031),leg(.205+i*.031),.025,.025,12)
  }
  lower.rod(iron,v(-.086),v(.086),.013)
  lower.rod(ink,v(-.089),v(-.086),.01,.01,6)
  lower.tube(paint,[v(-.063,.323,.14),v(-.062,.375,.086),v(-.046,.39,.035),
    v(0,.396,.016),v(.046,.39,.035),v(.062,.375,.086),v(.063,.323,.14)],.016,18,10)
  lower.box(ink,v(-.053,.059,.079),.033,.052,.059,[-.72,0,0])
  lower.tube(rubber,[v(-.065,.065,.075),v(-.088,.12,.111),v(-.083,.242,.128),v(-.078,.348,.151)],.003)
  lower.mesh(parent,material,'Fork lowers')
}

function frame(parent,material) {
  const p=new Part()
  const seat=v(0,.624,.252), head=v(0,.923,-.342)
  p.rod(paint,v(0,.85,-.373),v(0,.985,-.315),.034,.029,14)
  p.rod(paint,head,seat,.034,.02,10)
  p.rod(paint,v(0,.868,-.364),v(0,.365,.077),.044,.034,10)
  p.rod(paint,v(0,.38,.069),pivot,.035,.035)
  p.rod(ink,v(0,.391,.069),v(0,.358,.142),.038,.035)
  p.rod(paint,pivot,seat,.028,.022)
  p.rod(paint,v(0,.555,.233),v(0,.684,.143),.022,.024)
  p.rod(ink,seat,v(0,.767,.305),.016,.016)
  p.rod(iron,v(0,.635,.256),v(0,.661,.266),.024,.024)
  p.rod(ink,v(0,.88,-.346),v(0,.789,-.264),.046,.044,10)
  for(let i=0;i<3;i++) {
    const t=.34+i*.088
    const point=a=>v(0,.868-.503*a,-.364+.441*a)
    p.rod(i?ink:mint,point(t),point(t+.055),.046-t*.01,.045-t*.01,10)
  }
  // Saddle rails and rear suspension clevis.
  for(const s of sides){
    p.tube(iron,[v(s*.02,.768,.197),v(s*.024,.739,.282),v(s*.043,.756,.381)],.005,8)
    p.rod(ink,v(s*.03,.556,.207),v(s*.035,.602,.317),.024,.019,6)
    p.rod(iron,v(s*.03,.602,.317),v(s*.047,.602,.317),.012,.012,8)
  }
  p.oval(ink,v(0,.778,.349),.07,.024,.081,[-.05,0,0])
  p.oval(carbon,v(0,.77,.237),.037,.02,.095)
  p.rod(alloy,v(-.047,pivot.y,pivot.z),v(.047,pivot.y,pivot.z),.034)
  p.mesh(parent,material,'Front triangle')
}

function drivetrain(parent,material) {
  const p=new Part()
  for(const s of sides){
    p.rod(ink,v(.034*s),v(.07*s,-.022,.454),.021,.015,8)
    p.rod(carbon,v(.034*s,.196,.115),v(.07*s,-.022,.454),.017,.011,8)
    p.rod(paint,v(.034*s,.196,.115),v(.034*s),.014,.022,8)
    p.rod(alloy,v(.063*s,-.013,.456),v(.08*s,-.013,.456),.01,.01,6)
  }
  p.box(ink,v(-.059,.047,.38),.036,.036,.061,[.76,0,0])
  p.rod(iron,v(-.05,.066,.039),v(.05,.066,.039),.016)
  // Chain guide, upper and return runs, jockey wheels.
  p.ring(ink,v(.057),.067,.007,wheelAxis,36,6)
  p.ring(alloy,v(.057),.077,.004,wheelAxis,36,5)
  p.ring(iron,v(.065,-.076,.479),.024,.004,wheelAxis,20,5)
  p.ring(carbon,v(.069,-.158,.426),.021,.005,wheelAxis,20,5)
  p.rod(iron,v(.075,.003,.457),v(.076,-.078,.478),.013,.017,6)
  p.rod(ink,v(.076,-.078,.478),v(.072,-.158,.426),.013,.009,6)
  p.rod(alloy,v(.057,.077),v(.057,.045,.46),.004,.004,5)
  p.rod(iron,v(.057,-.074,-.016),v(.064,-.18,.427),.004,.004,5)
  p.rod(iron,v(.064,-.18,.427),v(.063,-.06,.5),.004,.004,5)
  p.mesh(parent,material,'Rear triangle and chain')
}

function pedals(parent,material) {
  const p=new Part()
  p.rod(carbon,v(-.083),v(.083),.021)
  const platforms=[]
  for(const s of sides) {
    const spindle=v(s*.117,0,-s*.165)
    p.rod(iron,v(.073*s),v(.083*s,0,spindle.z),.019,.013,7)
    p.rod(iron,v(.081*s,0,spindle.z),spindle,.01)
    const box=new Part()
    for(const edge of sides) {
      box.box(paint,v(edge*.046),.011,.017,.11)
      box.box(paint,v(0,0,edge*.045),.081,.016,.014)
      box.box(iron,v(0,0,edge*.042),.08,.023,.003)
    }
    box.box(iron,v(),.091,.018,.016)
    const platform=box.mesh(parent,material,'Pedal')
    platform.position.copy(spindle)
    platforms.push(platform)
  }
  for(let i=0;i<4;i++) p.rod(iron,v(.057),wheelPoint(.057,.066,i*turn/4),.012,.007,6)
  p.mesh(parent,material,'Cranks')
  return platforms
}

function damper(parent,material) {
  const p=new Part()
  p.rod(iron,v(),v(0,1),.017,.017,8)
  p.rod(ink,v(0,.18),v(0,.68),.028,.028,10)
  for(let i=0;i<9;i++) p.rod(bronze,v(0,i*.073+.105),v(0,i*.073+.14),.036,.036,10)
  return p.mesh(parent,material,'Coil shock')
}

export function machine(root,material) {
  const tumble=group(root,'Tumble',v(0,.547))
  const chassis=group(tumble,'Suspension',v(0,-.547))
  const headset=group(chassis,'Headset',crown)
  const bars=group(headset,'Steerer')
  const lower=group(bars,'Sliders',forkBottom)
  const whip=group(chassis,'Tailwhip',headsetCenter)
  const triangle=group(whip,'Frame',v().sub(headsetCenter))
  const rearEnd=group(triangle,'Swingarm',pivot)
  const crank=group(triangle,'Drivetrain',pivot)
  const blades=controls(bars,material)
  const frontTire=wheel(lower,material,false)
  fork(lower,material)
  frame(triangle,material)
  const rearTire=wheel(rearEnd,material,true)
  rearTire.position.subVectors(axle,pivot)
  drivetrain(rearEnd,material)
  const shoes=pedals(crank,material)
  const shock=damper(triangle,material)
  const settle=suspension(root,chassis,rearEnd,lower,frontTire,rearTire)
  const attachment=v(),anchor=v(0,.708,.105)

  function update(state,barspin,tailwhip,helmet) {
    const {grounded=true,front=0,rear=0,steer=0,speed=0,crank:angle=0,
           wheel=0,frontWheel=wheel,rearWheel=wheel,time=0,s=0}=state
    const flutter=grounded ? Math.min(1,speed*.09)*(.003*sin(s*4.1)+.002*sin(time*52)) : 0
    const bail=state.crash?Math.min(state.crashTime||0,1.4):0
    const coast=speed*bail*(1-bail/2.8)/.36
    const knock=bail ? .45*sin(bail*19)*Math.exp(-bail*3.1) : 0
    crank.rotation.x=-angle
    whip.quaternion.setFromAxisAngle(steererAxis,turn*tailwhip)
    headset.rotation.x=rake
    bars.rotation.set(-rake,-steer*(.25-.1*Math.min(1,speed/20))-turn*barspin+flutter+knock,0,'YXZ')
    settle(state,helmet)
    frontTire.rotation.x=-frontWheel-coast*(1-front*.8)
    rearTire.rotation.x=-rearWheel-rearEnd.rotation.x-coast*(1-rear*.92)
    blades[0].rotation.y=front*.36
    blades[1].rotation.y=-rear*.36
    shoes[0].rotation.x=angle-.21*sin(angle)+.07
    shoes[1].rotation.x=angle+.21*sin(angle)+.07
    attachment.set(0,.066,.039).applyQuaternion(rearEnd.quaternion).add(pivot)
    limb(shock,anchor,attachment)
  }
  return {tumble,bars,shoes,frontTire,rearTire,triangle,update,
    // The rider can absorb 57 mm of upward frame movement before the
    // saddle and bars also need to carry the hips and shoulders upward.
    get riderLift(){return Math.max(0,chassis.position.y+.547-.057)}
  }
}
