import {pose} from './camera.js'
import {spawn} from './physics.js'
import {damp} from './math.js'
import {Ride,replayState} from './run.js'
import {example,challenges} from './challenges.js'
import {clearance} from './filming.js'

const rightBank=new Set([186,337,749,936,222,560,737,891,194,585])

// Film each challenge on the actual landing. A side-on sweep keeps the
// rider in the open part of the page even through two complete rotations.
export function displayChallenge(camera,bike,board,dt,hero=false){
  const {demo,c}=board
  if(board.clock>=demo.stop+.12)board.clock=demo.launch-.38
  board.clock+=dt*.34
  const b=replayState(demo.frames,board.clock)
  const t=(board.clock-demo.launch)/demo.hit.air
  const heading=b.heading, side=rightBank.has(c.feature.s)?1:-1
  const angle=heading+side*(2.48-1.73*t+(c.feature.s===410?.14:0))
  const x=b.x+Math.sin(angle)*5.93,s=b.s+Math.cos(angle)*5.93
  const y=Math.max(b.y+1.42-.7*Math.sin(t*Math.PI),clearance(b,x,s)+.13)
  b.director={x,y,s}
  pose(camera,bike,b,'track',0,false)
  const w=innerWidth,h=innerHeight,portrait=w/h<=1.1
  const range=camera.position.distanceTo(bike.root.position)
  // Leave room above the tyres for the header in a full extension.
  const high=c.feature.s===471
  const span=portrait?Math.max(high?8.88:7.46,4.66*h/w):Math.max(high?5.94:5.12,6.88*h/w)
  camera.lookAt(b.x,b.y+.78,-b.s)
  camera.fov=360/Math.PI*Math.atan(span/(2*range))
  if(hero){
    const compact=w/h<=.9
    const field=compact?Math.max(7.6,4.7*h/w):Math.max(4.57,6.7*h/w)
    camera.fov=360/Math.PI*Math.atan(field/(2*range))
    camera.setViewOffset(w,h,compact?0:-w*(w/h<1.35?.228:.198),compact?.024*h:.03*h,w,h)
  }else camera.setViewOffset(w,h,portrait?0:-w*.205,portrait?.207*h:.111*h,w,h)
  return b
}

// Preview the actual riding mesh on the timber apron, clear of the
// start gate and its rails. Keep the view offset out of riding cameras.
export function displayKit(camera,bike,m,dt){
  const p=m.preview
  const optimum=1.21
  if(!p.actor){
    p.actor=spawn(0,11.75)
    p.actor.crank=1.51
    p.actor.steer=.07
    p.actor.shift=.3
    p.elapsed=0
    p.az=optimum
  }
  const b=p.actor
  p.elapsed+=dt
  b.time=p.elapsed
  b.shift=.3+.11*Math.sin(b.time*1.24)
  b.steer=.06+.03*Math.sin(b.time*.73)
  b.compression=.034+.027*Math.cos(b.time*1.84)
  const target=p.angle??(optimum+.37*Math.sin(.36*p.elapsed))
  p.az=dt?damp(p.az,target,14,dt):target
  const a=p.az
  pose(camera,bike,b,'pole',0,false)
  const w=innerWidth,h=innerHeight
  const portrait=w/h<=1.1
  const r=4.25
  camera.position.set(b.x-r*Math.sin(a),b.y+1.07-.19*Math.cos(a),-b.s+r*Math.cos(a))
  const forward=.5-.5*Math.cos(a)
  camera.lookAt(b.x,b.y+.81-.15*forward,-b.s)
  // Framing follows the available space, including a portrait phone.
  const span=portrait?Math.max(4.47,2.7*h/w):Math.max(2.56,4.32*h/w)
  camera.fov=360/Math.PI*Math.atan(span/(2*r))
  camera.setViewOffset(w,h,portrait?0:-w*.185,portrait?.126*h:0,w,h)
  return b
}


// Cache small films at the real gates on first viewing. The cuts change
// only the camera and rider. The menu and the chosen route stay put.
let plunge
const films=new Map()
export function displayTitle(camera,bike,m){
  const time=m.titleTime%36
  const s=m.settings
  if(time<12||time>=19&&time<29){
    let b
    if(time<12)b=replayState(m.ride.frames,5.78+time*.23)
    else{
      if(!plunge){
        const c=challenges.find(c=>c.feature.s===886)
        plunge=new Ride(c.line,c.gate)
        plunge.simulate(5)
      }
      b=replayState(plunge.frames,.64+(time-19)*.413)
    }
    return {b,warp:pose(camera,bike,b,'helmet',s.distortion,s.shake)}
  }
  const lip=time<19?194:1126
  if(!films.has(lip)){
    const c=challenges.find(c=>c.feature.s===lip)
    films.set(lip,{c,demo:example(c)})
  }
  const board=films.get(lip)
  const {launch,hit}=board.demo
  const progress=(time-(time<19?12:29))/7
  board.clock=launch-.23+progress*(hit.air+.53)
  return {b:displayChallenge(camera,bike,board,0,true),warp:0}
}
