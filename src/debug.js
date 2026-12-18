import {recordResult} from './storage.js'
import {pilot,DT} from './physics.js'
import {optics} from './camera.js'
import {createReplay} from './replay.js'
import {clamp} from './math.js'
import {LINES} from './course.js'
import {demonstrate} from './lesson.js'
import {KITS} from './kits.js'
import {challengeInput,exampleInput,challenges} from './challenges.js'

export function instruments({m,game,scene,sound,input,params,probe,draw,reset,ui}) {
  function seek(t=0,line=m.line,cam=m.cam,feature=0) {
    m.stack=[]
    game.load(clamp(Math.trunc(line)||0,0,2),Math.trunc(feature)||0)
    m.cam=cam
    m.ride.simulate(t,m.pilot)
    game.open('ride')
    draw(0)
  }
  // Stage a miss with real inputs so the wheels, impact and replay all
  // agree. An explicit t can still be used for a fall anywhere on course.
  function miss(line,reason){
    const gap=LINES[line].features.findLastIndex(f=>!!f.span)
    const short=reason==='gap'&&gap>=0
    game.load(line,short?gap:0)
    const b=m.ride.b
    if(!short)m.ride.simulate(reason==='ridge'?2.5:4)
    for(let i=0;i<10/DT&&!b.crash;i++){
      const u=pilot(b)
      if(short){
        u.front=Number(b.speed>11)
        u.pedal=Number(b.speed<11)
        u.pump=false
      }else if(reason==='ridge')u.steer=1
      else if(b.airTime>.09){
        if(reason==='hold')u.grab='extend'
        else if(reason==='side')u.steer=Number(b.airTime<.49)
        else u.shift=-Number(b.airTime<.54)
      }
      m.ride.advance(u)
    }
  }
  function display(screen,o={}){
    const line=clamp(Math.trunc(o.line??m.line)||0,0,2),cam=o.cam||m.cam
    if(o.lang)m.settings.locale=o.lang
    if(['off','guide','best'].includes(o.ghost))m.settings.ghost=o.ghost
    if(screen!=='kits'&&Number.isInteger(o.kit))m.settings.kit=clamp(o.kit,0,KITS.length-1)
    if(o.mode)m.mode=o.mode
    if(o.hud!==undefined)m.hud=!!o.hud
    if(o.tricks!==undefined)m.pilot.tricks=o.tricks
    m.feature=clamp(Math.trunc(o.feature)||0,0,LINES[line].features.length)
    m.drill=null
    m.board=null
    m.stack=[]
    m.reels=[]
    m.capture=null
    m.recap=0
    m.attempt=1
    m.newBest=null
    m.runs=[]
    m.line=line
    if(screen==='title'){game.cover();m.titleTime=o.t||0}
    else if(['challenges','challenge','verdict'].includes(screen)){
      const index=clamp(Math.trunc(o.challenge||1)-1,0,challenges.length-1)
      if(o.award&&m.testing)for(const c of challenges){
        const stars=m.records[c.line].stars
        if(c!==challenges[index]&&!stars.includes(c.feature.s))stars.push(c.feature.s)
      }
      game.action('challenges.'+index)
      const {c,demo}=m.board
      if(screen==='challenges'){
        if(o.t!=null)m.board.clock=demo.launch+o.t
      }else{
        game.action('begin')
        const r=m.ride
        const ticks=(screen==='verdict'?10:o.t||0)/DT
        for(let i=0;i<ticks&&!r.practiceDone(c.feature);i++){
          const u=o.case==='miss'?{}:exampleInput(c,r.b)
          r.advance(challengeInput(c,r.b,u,m.drill.timing))
        }
        if(screen==='verdict')game.finish()
      }
    }
    else if(screen==='kits'){
      game.cover()
      game.action('kits.'+(o.kit??m.settings.kit))
      m.preview.angle=o.angle
    }
    else if(screen==='tutorial'||screen==='trained'){
      game.learn(clamp(Math.trunc(o.lesson)||1,1,3)-1)
      if(screen==='trained'){
        demonstrate(m)
        game.open('trained')
      }else if(o.stage)demonstrate(m,o.stage)
    }
    else if(['results','replay','runout','comparison'].includes(screen)){
      m.attempt=m.mode==='competition'&&o.attempt===2?2:1
      if(m.attempt===2){
        game.load(o.firstLine??line)
        m.ride.simulate(120)
        m.runs.push(m.ride.result())
        m.reels.push({ride:m.ride,best:null})
      }
      game.load(line)
      m.ride.simulate(120,{tricks:true})
      m.runs.push(m.ride.result())
      m.newBest=o.award&&m.testing?recordResult(m,m.runs.at(-1)):null
      m.recap=m.attempt-1
      m.reels.push({ride:m.ride,best:m.newBest})
      if(screen==='runout'){
        m.cam=cam
        m.elapsed=clamp(o.t??.91,0,1.8)
      }
      if(screen==='replay'||screen==='comparison'){
        m.film=createReplay(m.ride)
        m.film.time=clamp(o.t||0,0,m.film.duration)
        m.film.override=o.override||''
        if(screen==='comparison'){
          m.film.time=o.t??m.film.highlight
          m.film.paused=true
          game.open('replay')
          game.action('practiceJump')
          for(let i=0;i<12/DT&&!m.ride.practiceDone(m.drill.target.feature);i++){
            const u=pilot(m.ride.b,{tricks:!!o.tricks})
            if(o.case==='hold'&&m.ride.b.airTime>.1)u.grab='extend'
            m.ride.advance(u)
          }
        }
      }
      game.open(screen)
    }else{
      const t=o.t??(screen==='pause'||screen==='crash'?5.97:0)
      if(screen==='crash'&&o.t==null&&!o.reason)miss(line,o.case)
      else {
        game.load(line,Math.max(0,m.feature-1))
        m.ride.simulate(t,m.pilot)
      }
      m.cam=cam
      if(screen==='crash'){
        const b=m.ride.b
        b.crash=o.reason||b.crash||'Impact'
        b.crashTime=o.crashTime??1.05
      }
      if(['controls','settings','bindings'].includes(screen))m.stack.push('title')
      if(screen==='bindings'){
        m.mapDevice='keys'
        m.stack.push('controls')
      }
      if(screen==='start')screen='ready'
      game.open(['select','settings','controls','bindings','ready','ride','crash','pause','trained'].includes(screen)?screen:'ride')
    }
    draw(0)
  }
  const debug={optics,
    state:()=>scene.frame,model:()=>m,
    seek,
    cam(c){m.cam=c;draw(0)},
    freeze(f=true){m.frozen=f},
    auto(f=true,tricks=m.pilot.tricks){m.auto=f;m.pilot.tricks=tricks},
    info:()=>scene.renderer.info.render,
    memory:scene.memory,
    tally:()=>scene.tally(ui),
    audio:()=>sound.status,
    controls:()=>input.read({...m.settings,grounded:m.ride.b.grounded}),
    action(a){game.action(a);draw(0)},
    photo(o={}){
      if(o.tricks!==undefined)m.pilot.tricks=o.tricks
      if(o.view)display(o.view,o)
      else if(o.cam==='director'){
        if(!m.film||m.screen!=='replay'||m.line!==o.line){
          display('replay',o)
        }else{
          m.film.time=clamp(o.t||0,0,m.film.duration)
          draw(0)
        }
      }
      else seek(o.t,o.line,o.cam,Math.max(0,(o.feature||0)-1))
      return scene.canvas
    },
    view:display,
    benchmark(){
      seek(0)
      reset()
      m.auto=true
      m.frozen=false
      probe.start()
    },
    report:()=>probe.report()
  }
  const screen=params.get('view')||(['autopilot','t','line','cam','feature'].some(k=>params.has(k))?'ride':'title')
  display(screen,{mode:params.get('mode')==='competition'?'competition':'practice',
    tricks:m.pilot.tricks,
    t:params.has('t')?Math.max(0,Number(params.get('t'))||0):undefined,
    kit:params.has('kit')?+params.get('kit'):undefined,award:params.get('award')==='1',
    case:params.get('case'),crashTime:params.has('crashTime')?+params.get('crashTime'):undefined,
    feature:+params.get('feature')||0,attempt:+params.get('attempt'),
    lesson:+params.get('lesson'),stage:+params.get('stage'),challenge:+params.get('challenge')})
  return debug
}
