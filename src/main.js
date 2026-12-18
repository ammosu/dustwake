import {model,session,riding} from './session.js'
import {stage} from './stage.js'
import {instruments} from './debug.js'
import {createProbe} from './probe.js'
import {createAudio} from './audio.js'
import {createInput} from './input.js'
import {createUI} from './ui/index.js'
import {replayView,rollOut} from './replay.js'
import {lessonRate,tutorialTick} from './lesson.js'
import {DT,pilot} from './physics.js'
import {clamp} from './math.js'
import {challengeInput} from './challenges.js'

const params=new URLSearchParams(location.search)
const m=model(params)
const scene=stage(m,params)
const probe=createProbe(scene.renderer)
const sound=createAudio()
const ui=createUI(m,action)
const input=createInput({action,unlock:sound.unlock,settings:m.settings,capture:()=>m.capture})
const game=session(m,{ui,sound,reframe:scene.resize,reset,redraw})
const still=matchMedia('(prefers-reduced-motion: reduce)')
let modified=true,prev=0,acc=0,contextLost=false

function action(name){
  const change=m.device!==input.device
  m.device=input.device
  const swapFilm=m.screen==='replay'&&!m.film.seeking&&name!=='scrub'
  if(change&&(swapFilm||['title','ready','select','pause','crash','challenges'].includes(m.screen)))ui.draw(true)
  game.action(name)
}
function reset(){
  scene.reset()
  prev=performance.now()
  acc=0
}
function redraw(){modified=true}
function resize(){
  scene.resize()
  if(m.screen)ui.draw(true)
  redraw()
}
function draw(dt){
  let actor=m.ride.b
  if(m.screen==='runout'||m.screen==='results'&&actor.finished)actor=rollOut(actor,m.screen==='results'?1.8:m.elapsed)
  if(m.screen==='replay'){
    const film=replayView(m.film,dt,sound)
    actor=film.b
    m.cam=film.view
    if(m.film.time>=m.film.duration&&!m.film.paused&&!m.film.seeking){
      m.film.paused=true
      m.film.hidden=false
      ui.draw()
    }
  }
  scene.draw(actor,dt,ui)
  modified=false
}

function read(b){
  return input.read({...m.settings,grounded:b.grounded})
}
function simulate(dt){
  const ride=m.ride,b=ride.b
  const learning=m.screen==='tutorial'
  const controls=m.auto?null:read(b)
  let rate=1
  if(learning&&!b.crash)rate=lessonRate(m.stage,b,controls,m.lesson)
  acc+=dt*rate
  while(acc>=DT){
    acc-=DT
    if(learning&&!b.crash&&!lessonRate(m.stage,b,controls,m.lesson)){acc=0;break}
    const u=m.auto?pilot(b,m.pilot):m.drill?.challenge?challengeInput(m.drill.challenge,b,controls,m.drill.timing):controls
    // The starter holds the bike until the drop-in action. The first
    // strokes carry the tyres to the fall line even on a brief tap.
    if(!learning&&!m.auto&&b.s<8.5&&!u.front&&!u.rear)u.pedal=1
    const events=learning?tutorialTick(m,controls):ride.advance(u)
    for(const e of events){
      if(e.type==='branch'){
        m.line=e.line
        m.pace=m.pacer.attach(m)
        ui.changeLine()
      }else sound.play(e)
    }
    if(learning&&!b.crash&&b.grounded&&b.landing){
      game.open('trained')
      break
    }
    if(m.drill&&ride.practiceDone(m.drill.target.feature)){
      game.finish()
      break
    }
    if(b.crash&&b.crashTime>1.05){
      game.open('crash')
      break
    }else if(b.finished){
      m.elapsed=0
      game.finish(true)
      break
    }
  }
}
function frame(now){
  if(contextLost){requestAnimationFrame(frame);return}
  const cpuStart=performance.now()
  const dt=clamp((now-prev)*.001,0,.1)
  prev=now
  input.poll(m.screen)
  if(m.device!==input.device && (input.device==='gamepad'||input.device==='keyboard'||riding(m.screen)&&input.device!=='mouse')){
    m.device=input.device
    ui.draw(true)
    redraw()
  }
  const active=riding(m.screen)
  const demo=m.screen==='title'&&!still.matches
  const movie=m.screen==='replay'&&!m.film.paused
  const arrival=m.screen==='runout'
  const preview=(m.screen==='kits'||m.screen==='challenges')&&!still.matches
  const running=!m.frozen&&(active||demo||movie||arrival||preview)
  if(arrival&&running){
    m.elapsed+=dt
    if(m.elapsed>=1.8)game.open('results')
  }
  if(running&&active)simulate(dt)
  if(running&&demo)m.titleTime+=dt
  if(running||modified){
    draw(running?dt:0)
    probe.sample(scene.frame,cpuStart)
  }
  const audioScreen=m.screen==='replay'&&(m.film.paused||m.film.seeking)?'pause':m.screen==='runout'?'results':m.screen
  sound.update(scene.frame,dt,{...m.settings,screen:audioScreen,camera:m.cam})
  requestAnimationFrame(frame)
}
addEventListener('resize',resize)
scene.canvas.addEventListener('webglcontextlost',()=>{
  contextLost=true
  input.clear()
  if(riding(m.screen))action('pause')
  sound.update(scene.frame,0,{...m.settings,screen:'pause',sound:false})
})
scene.canvas.addEventListener('webglcontextrestored',()=>{
  contextLost=false
  reset()
  redraw()
})
document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&riding(m.screen)&&!m.auto)action('pause')
  prev=performance.now()
})
resize()
const debug=instruments({m,game,scene,sound,input,params,probe,draw,reset,ui})
window.game={ready:true,debug}
document.getElementById('entry')?.remove()
input.poll(m.screen)
prev=performance.now()
requestAnimationFrame(frame)
