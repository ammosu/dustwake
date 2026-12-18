import {Part,v} from './geometry.js'
import {ink,carbon,iron,alloy,accent,chalk,stripe,lens as visor,shell,chrome} from './surface.js'
import {raceNumber} from './kit.js'

const {sin,cos,abs,PI}=Math

// The helmet centres on the strap, with the face towards -Z.
export function helmet(parent,material) {
  const p=new Part()
  const sides=[-1,1]
  p.loft(ink,[[-.112,.001],[-.111,.098,.105,.038],[-.073,.119,.137,.024],[-.005,.127,.151,.009],[.053,.126,.144,.015],[.111,.09,.11,.008],[.112,.001]],28)
  p.loft(shell,[[-.073,.121,.137,.025],[-.027,.13,.15,.015],[.062,.131,.145,.012],[.098,.119,.132,.016],[.126,.087,.105,.024],[.145,.051,.071,.026],[.154,.001,.001,.027]],32)
  // Chin guard and raised intake at the front.
  p.loft(ink,[[-.161,.001,.001,-.048],[-.161,.078,.134,-.052],[-.147,.095,.159,-.039],[-.086,.119,.163,-.023],[-.047,.12,.144,.004]],26)
  p.loft(accent,[[-.148,.098,.161,-.041],[-.136,.102,.166,-.037],[-.096,.116,.165,-.026],[-.079,.119,.161,-.016]],26)
  p.box(carbon,v(0,-.122,-.195),.066,.057,.026,[.117,0,0])
  for(let i=-2;i<=2;i++) p.box(ink,v(i*.011,-.119,-.207),.006,.035,.007,[.13,0,-i*.21])
  for(const s of sides) {
    p.rod(accent,v(s*.106,-.119,-.019),v(s*.115,-.029,-.051),.024,.023,6)
    p.rod(ink,v(s*.101,-.129,-.064),v(s*.06,-.099,-.168),.014,.011,6)
    p.rod(ink,v(s*.112,-.047,.013),v(s*.135,-.047,.013),.024,.024,10)
    p.rod(iron,v(s*.136,-.047,.013),v(s*.138,-.047,.013),.014,.014,8)
    p.rod(chrome,v(s*.137,-.047,.013),v(s*.139,-.047,.013),.006,.006,6)
    // Rear intake slots and crown vents.
    p.oval(ink,v(.071*s,.085,.131),.012,.017,.038,[.2,.43*s,-.17*s],10)
    p.oval(carbon,v(.074*s,.123,-.02),.018,.012,.065,[-.09,.24*s,-.49*s],10)
    p.oval(ink,v(.097*s,.098,-.041),.014,.01,.042,[-.15,.28*s,-.66*s],10)
    p.rod(ink,v(s*.109,.059,-.068),v(s*.124,.059,-.068),.017,.017,10)
    p.rod(alloy,v(s*.124,.059,-.068),v(s*.126,.059,-.068),.008,.008,8)
  }
  // A broad elastic strap and reflective wraparound lens.
  p.loft(ink,[[-.024,.133,.157,.012],[-.018,.136,.158,.012],[.027,.136,.158,.012],[.032,.133,.157,.012]],32)
  p.loft(accent,[[-.013,.137,.16,.012],[.021,.137,.16,.012]],32)
  raceNumber(p,chalk,(x,y)=>v(sin((x-.5)*.27)*.139,y*.03-.011,.012+cos((x-.5)*.27)*.162))
  const lens=(u,t,gap)=>{
    const x=2*u-1
    const edge=Math.pow(abs(x),5)
    const nose=.016*Math.exp(-x*x*31)
    const y=(t-.5)*(.079-.042*edge)+nose*(1-t)-.002
    return v(.119*x,y,-.168+.083*x*x+.008*(2*t-1)**2-gap)
  }
  p.sheet(ink,28,6,(u,t)=>lens(u*1.077-.0385,t*1.28-.14,0),{reverse:true})
  p.sheet(visor,28,6,(u,t)=>{
    const q=lens(u,t,.007)
    q.shade=.18+.93*t
    return q
  },{reverse:true})
  p.sheet(chrome,17,1,(u,t)=>lens(.082+u*.6,.812+t*.044,.008),{reverse:true})
  // Airfoil peak. Its underside is as visible as its top during a whip.
  function peak(u,t) {
    const a=u*2-1
    return v(a*(.119-.008*t),.059+.053*t+.031*(1-a*a),-.058-.209*t+.057*a*a*t)
  }
  p.sheet(accent,24,5,peak)
  p.sheet(ink,24,5,(u,t)=>peak(u,t).add(v(0,-.007)),{reverse:true})
  p.sheet(carbon,24,1,(u,t)=>peak(u,1).add(v(0,-.007*t)))
  for(const side of sides) {
    p.sheet(ink,5,1,(u,t)=>peak(.5+side*.5,u).add(v(0,-.007*t)),{reverse:side>0})
    p.sheet(chalk,2,5,(u,t)=>peak(.5+side*(.273+.087*u-.11*t),.16+t*.78).add(v(0,.001)),{reverse:side<0})
  }
  p.sheet(ink,5,5,(u,t)=>peak(.409+.182*u,.11+t*.89).add(v(0,.001)))
  p.tube(stripe,[v(0,.086,.149),v(0,.133,.115),v(0,.151,.058),v(0,.154,.022),v(0,.145,-.049),v(0,.122,-.086),v(0,.075,-.121)],.012,26)
  return p.mesh(parent,material,'Full face helmet')
}
