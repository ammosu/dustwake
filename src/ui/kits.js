import {brand,button,icon,iconButton,tr,kitName,medalName,clockTime} from './base.js'
import {jersey} from './art.js'
import {KITS,collection,unlocked} from '../kits.js'
import {MEDALS} from '../judging.js'
import {totalStars,challenges} from '../challenges.js'

function target(m,id){
  const {line,medal}=KITS[id]
  if(KITS[id].challenges)return tr(m,'Finish every trick challenge with a clean landing.','完美落地，完成所有特技挑戰。')+
    `<div class="kit-marks"><span>${icon('star')}<b>${totalStars(m.records)} / ${challenges.length}</b></span></div>`
  if(id===0){
    const runs=m.records.reduce((sum,r)=>sum+r.finishes,0)
    return tr(m,'Original race colours · '+runs+(runs===1?' full run':' full runs'),'經典配色 · 已完成 '+runs+' 趟全程')
  }
  if(!medal){
    const sets=m.records.filter((r,i)=>unlocked(m.records,i+1)).length
    const score=Math.max(...m.records.map(r=>r.score))
    return tr(m,'Collect all 3 line kits and score 93 on any line.',
      '獲得全部三套路線裝備，並在任一路線達到 93 分。')+
      `<div class="kit-marks"><b>${sets}/3 ${tr(m,'kits','套裝備')}</b><span>${tr(m,'Best','最高')} <b>${score.toFixed(1)}</b> ${score<93?'/ 93':icon('check')}</span></div>`
  }
  const record=m.records[line]
  const score=MEDALS[medal-1]
  const achieved=record.medal>=medal
  const requirement=achieved?tr(m,medalName(m,record.medal)+' on '+KITS[id].name,KITS[id].name+' · '+medalName(m,record.medal)):tr(m,'Earn '+medalName(m,medal)+' on '+KITS[id].name+' from the summit.',
    '從山頂出發，在 '+KITS[id].name+' 取得'+medalName(m,medal)+'。')
  return requirement+`<div class="kit-marks">
    <span>${tr(m,'Best','最高')} <b>${record.score.toFixed(1)}</b> ${achieved?'':'/ '+score}</span>
    <span>${icon('clock')}${clockTime(record.time)}</span></div>`
}

export function kits(m){
  const {id}=m.preview
  const owned=collection(m.records)
  const wear=m.settings.kit===id&&owned.includes(id)
  const locked=!owned.includes(id)
  const count=owned.length+' / '+KITS.length
  const choices=KITS.map((kit,i)=>{
    const equipped=i===m.settings.kit&&owned.includes(i)
    const lock=!owned.includes(i)
    const status=equipped?tr(m,'Equipped','使用中'):lock?tr(m,'Locked','未解鎖'):tr(m,'Unlocked','已解鎖')
    const name=kitName(m,i)
    return `<button data-action="preview.${i}" class="swatch ${id===i?'chosen':''}" style="--dye:${kit.colors[0]}"
      aria-label="${name} · ${status}" aria-pressed="${i===id}">
        ${jersey(i)}<span>${name}</span>
        ${equipped?icon('check'):lock?icon('lock'):''}
      </button>`
  }).join('')
  const turn=tr(m,'Rotate','旋轉')
  return `<section class="page kits">
    <div class="orbit" data-orbit></div>
    <header><div class="event-id">${iconButton('back',tr(m,'Back','返回'),'back')}${brand()}</div>
      <div class="locker-count">${tr(m,'Unlocked','已解鎖')} <b>${count}</b></div>
    </header>
    <main>
      <h2>${tr(m,'Rider kit','車手裝備')}</h2>
      <nav class="rack">${choices}</nav>
      <div class="description" aria-live="polite">
        <h3>${kitName(m,id)}</h3>
        ${target(m,id)}
      </div>
    </main>
    <footer>
      ${button(wear?'back':'equip',wear?tr(m,'Done','完成'):locked?tr(m,'Locked','未解鎖'):tr(m,'Equip','穿戴'),
        locked?'lock':'check','action kit-apply',locked?'disabled':'')}
      <div class="turn">${iconButton('left',tr(m,'Rotate left','向左旋轉'),'prev')}
        <span>${icon('spin')}${turn}</span>
        ${iconButton('right',tr(m,'Rotate right','向右旋轉'),'next')}</div>
    </footer>
  </section>`
}

