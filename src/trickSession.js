import {challenges,completed,example,earnStar,passed,totalStars} from './challenges.js'

// Live in the same session as replay practice. Only the dedicated
// attempts may earn stars. Watching a loop never changes a save.
export function trickSession(m,{open,load,reset,clearEvent,cover,persist,sound}){
  function show(index){
    sound.play(m.screen==='challenges'?'click':'select')
    const previous=m.board?.previous??m.line
    const view=m.board?.view??'pole'
    clearEvent()
    if(!challenges[index])index=Math.max(0,challenges.findIndex(c=>!completed(m.records,c)))
    const c=challenges[index]
    m.auto=false
    m.line=c.line
    m.mode='practice'
    m.cam='drone'
    m.playScreen='ride'
    m.feature=c.gate+1
    const demo=example(c)
    m.board={i:index,c,demo,clock:demo.launch+Math.min(.48,demo.hit.air*.34),view,previous}
    reset()
    open('challenges')
  }
  function begin(){
    const {i,c,demo,view}=m.board
    const tries=m.drill?.tries||0
    load(c.line,c.gate)
    m.cam=view
    m.drill={challenge:c,target:demo,tries:tries+1,gate:c.gate,index:i,timing:{}}
    sound.play('start')
    open('ride')
  }
  function finish(){
    const drill=m.drill
    const {b,card}=m.ride
    const hit=card.landings[0]
    drill.won=!b.crash&&passed(drill.challenge,hit)
    if(drill.won&&earnStar(m.records,drill.challenge,hit)){
      drill.earned=true
      drill.prize=totalStars(m.records)===challenges.length
      persist()
      sound.play('medal')
    }
    open('comparison')
  }
  function action(key,value){
    if(key==='challenges'){show(value!=null?+value:m.board?.i);return true}
    if(!m.board)return false
    const {i,c}=m.board
    const n=challenges.length
    const list=m.screen==='challenges'
    if(key==='toFilm'||key==='nextTarget'){
      show(key==='toFilm'?i:(i+1)%n)
      return true
    }
    if(!list)return false
    if(key==='back'||key==='pause'){sound.play('click');cover()}
    else if(key==='begin'||key==='confirm')begin()
    else if(key==='left'||key==='right'||key==='group'){
      const line=key==='group'?+value:(c.line+(key==='left'?2:1))%3
      let next=challenges.findIndex(q=>q.line===line&&!completed(m.records,q))
      if(next<0)next=challenges.findIndex(q=>q.line===line)
      show(next)
    }else if(['previous','next','up','down'].includes(key)){
      show((i+(['previous','up'].includes(key)?n-1:1))%n)
    }else return false
    return true
  }
  return {show,begin,finish,action}
}
