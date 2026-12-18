import {LINES} from './course.js'
import {challenges,totalStars} from './challenges.js'

// Unlock state is derived from the scores. Older saves immediately get
// credit and an interrupted write cannot leave two lists out of sync.
export const KITS=[
  {name:'Summit Red',zh:'山巔紅',colors:['#ff4227','#fff7eb','#2c3037']},
  {name:LINES[0].name,line:0,medal:1,colors:['#ffc31f','#232029','#ffe064']},
  {name:LINES[1].name,line:1,medal:2,colors:['#13e3dc','#e0f2ff','#1678bd']},
  {name:LINES[2].name,line:2,medal:3,colors:['#ff5428','#271951','#fb624e']},
  {name:'Fire Opal',zh:'火蛋白石',colors:['#73dec6','#fff1dd','#177369']},
  {name:'Night Flight',zh:'夜航',challenges:true,colors:['#784afa','#151334','#ffca32']}
]

export function unlocked(records,id){
  if(!Number.isInteger(id)||!KITS[id])return false
  if(id===0)return true
  const kit=KITS[id]
  if(kit.challenges)return totalStars(records)===challenges.length
  if(kit.medal)return records[kit.line].medal>=kit.medal
  return LINES.every(({id})=>unlocked(records,id+1))&&records.some(r=>r.medal===4)
}

export function collection(records){
  return KITS.map((k,i)=>i).filter(id=>unlocked(records,id))
}
