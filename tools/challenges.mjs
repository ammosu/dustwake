// Drive a real-time keyboard session through every takeoff. No input
// injection into the simulation and no credit written to the local save.
import {renderJob} from './host.mjs'
import {challenges,example} from '../src/challenges.js'
import {DEFAULT_MAP} from '../src/bindings.js'

const dist=process.argv.includes('--dist')
const keys={...DEFAULT_MAP.keys,spin:'KeyD',table:'KeyZ'}
const steps=[{waitFor:'window.game && game.ready'}]
for(const [i,c] of challenges.entries()){
  const {timing}=example(c)
  const buttons=Object.keys(timing).sort((a,b)=>timing[a][0].end-timing[b][0].end)
  if(i)steps.push({press:'ArrowDown'})
  steps.push({press:'Enter'},{waitFor:'game.debug.model().screen==="ride" && game.debug.model().ride.b.airTime>.073'})
  for(const name of buttons)steps.push({keyDown:keys[name]})
  for(const name of buttons){
    const t=timing[name][0].end
    steps.push({waitFor:'game.debug.state().airTime>'+t+' || game.debug.model().screen==="comparison"'},{keyUp:keys[name]})
  }
  steps.push({waitFor:'game.debug.model().screen==="comparison"'},{eval:`(()=>{
    const m=game.debug.model(),d=m.drill,h=m.ride.card.landings[0]
    return {id:m.board.i+1,name:d.challenge.feature.name,won:d.won,
      grade:m.ride.b.crash||h?.grade,moves:h?.moves.map(move=>move.name),times:d.timing,
      stars:m.records.reduce((sum,r)=>sum+r.stars.length,0),kit:!!d.prize}
  })()`})
  if([0,12,16,17,18].includes(i))steps.push({shot:'out/challenges/trial-'+(i+1)+'.png'})
  if(i===18)steps.push({press:'ArrowUp'},{press:'Enter'},
    {waitFor:'game.debug.model().screen==="kits"'},{press:'Enter'},
    {waitFor:'game.debug.model().settings.kit===5'},{wait:200},
    {shot:'out/challenges/earned.png'},{press:'Escape'},
    {waitFor:'game.debug.model().screen==="comparison"'})
  steps.push({press:'Escape'},{waitFor:'game.debug.model().screen==="challenges"'})
}
const answer=await renderJob({url:(dist?'/dist':'')+'/index.html?view=challenges',size:[1280,720],steps,timeoutMs:260000})
const rows=answer.steps.map(step=>step.result).filter(r=>r?.name)
const {ok,ms,console:logs,errors,failedRequests}=answer
console.log({ok,ms,logs,errors,failedRequests})
for(const [i,r] of rows.entries()){
  console.log(r.id,r.name,r.grade,r.stars,r.won?'star':'miss',r.kit?'kit':'')
  if(!r.won||i!==r.id-1)console.log(JSON.stringify(r))
}
if(!ok||errors?.length||rows.length!==19||!rows.at(-1).kit){
  console.log(answer.steps.filter(step=>step.error))
  process.exitCode=1
}
