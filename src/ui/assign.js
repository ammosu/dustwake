import {tr,button,iconButton,brand} from './base.js'
import {DEFAULT_MAP,label} from '../bindings.js'

const actions={
  pedal:['Pedal','踩踏'],front:['Front brake','前煞車'],
  left:['Steer / spin left','左轉／左旋'],right:['Steer / spin right','右轉／右旋'],
  rear:['Rear brake','後煞車'],pump:['Pump / preload','壓車／預壓'],
  backflip:['Lean back / backflip','後傾／後空翻'],frontflip:['Lean forward / frontflip','前傾／前空翻'],
  rollLeft:['Roll left','向左側傾'],rollRight:['Roll right','向右側傾'],
  nohand:['No-hander','放雙手'],onefoot:['One-footer','單腳'],
  barspin:['Barspin','轉把'],tailwhip:['Tailwhip','甩尾繞車'],
  extend:['Full extension','飛身伸展'],camera:['Camera','視角'],
  guide:['Line guide','路線引導'],mute:['Mute','靜音'],
  previous:['Previous feature','上一個地形'],next:['Next feature','下一個地形'],
  retry:['Retry','檢查點重試'],restart:['Restart from top','從山頂重來'],pause:['Pause','暫停']
}
const devices={keys:['Keyboard','鍵盤'],pad:['Gamepad','手把'],mouse:['Mouse','滑鼠']}
const notes={
  keys:['Choose an action, then press a key. Arrow keys, Enter and Esc stay available.','選擇動作後按下新按鍵。方向鍵、Enter 及 Esc 功能固定。'],
  pad:['Choose an action, then press a button. Sticks and menu controls stay the same.','選擇動作後按下新按鈕。搖桿與選單操作不變。'],
  mouse:['Choose an action to cycle buttons. Drag to steer and shift your weight.','點擊動作可輪換按鈕，按住滑鼠拖曳來轉向與移動重心。']
}
export function bindings(m){
  const d=m.mapDevice||'keys',map=m.settings.bindings[d]
  function actionName(name){
    if(m.settings.invert){
      if(name==='backflip')return tr(m,'Lean back / frontflip','後傾／前空翻')
      if(name==='frontflip')return tr(m,'Lean forward / backflip','前傾／後空翻')
    }
    return tr(m,...actions[name])
  }
  const tabs=Object.entries(devices).map(([key,title])=>
    button('device.'+key,tr(m,...title),'','',`aria-pressed="${d===key}"`)).join('')
  const rows=Object.entries(map).map(([name,code])=>{
    const custom=DEFAULT_MAP[d][name]!==code
    const changed=m.changed?.includes(name)
    return `<button data-nav data-action="assign.${name}" class="${custom?'custom':''} ${changed?'changed':''}">
      <b>${actionName(name)}</b><kbd>${label(m,d,name)}</kbd></button>`
  }).join('')
  const pending=m.capture
  const prompt=pending?`<div class="pending" role="dialog" aria-modal="true">
    <div><p>${actionName(pending.name)}</p>
      <h3>${d==='pad'?tr(m,'Press a button','按下手把按鈕'):tr(m,'Press a key','按下新鍵')}</h3>
      <p>${pending.invalid?tr(m,'Reserved key. Try a letter or number.','保留鍵。請改用字母或數字鍵。'):
      tr(m,'If it is already in use, the two actions swap.','若按鍵已在使用中，兩個動作會互換。')}</p>
      ${button('cancel',tr(m,'Cancel','取消')+' · '+(d==='pad'?'Menu':'Esc'),'back','action alt')}</div>
    </div>`:''
  return `<section class="page sheet wide mapping">
    <header><div class="event-id">${iconButton('back',tr(m,'Back','返回'),'back')}
      <h3>${tr(m,'Customize controls','自訂操作')}</h3></div>${brand()}</header>
    <div class="device-chooser"><nav>${tabs}</nav><p>${tr(m,...notes[d])}</p></div>
    <div class="keypad" data-scroll>${rows}</div>
    <footer>${button('back',tr(m,'Done','完成'),'check','action')}
    ${button('defaults',tr(m,'Reset '+devices[d][0].toLowerCase(),devices[d][1]+'恢復預設'),'replay','action alt','data-nav')}</footer>
    ${prompt}</section>`
}
export const mapStyles=`
.mapping{gap:2.2vh}
.mapping .device-chooser,.device-chooser nav{display:flex;align-items:center}
.device-chooser{gap:3vw}
.device-chooser p{color:#fffa;max-width:39em}
.device-chooser button{padding:.69em 1.8em;background:#fff1;font-weight:700}
.device-chooser [aria-pressed=true]{background:var(--punch)}
.device-chooser button:hover{color:var(--pollen)}
.mapping .keypad{display:grid;grid-template-columns:1fr 1fr;align-content:start;column-gap:4vw;overflow-y:auto;flex:1;scrollbar-color:var(--punch) #ffffff18;scrollbar-width:thin}
.mapping .keypad,.mapping .keypad *{touch-action:pan-y}
.keypad button{padding:0 1em;height:clamp(28px,5.05vh,75px);border-bottom:1px solid #fff3;justify-content:space-between}
@media(pointer:coarse){.mapping .keypad button{min-height:41px}}
.keypad kbd{min-width:3.5em}
.keypad button.custom kbd{color:var(--pollen);border-color:currentColor}
.keypad button.changed kbd{background:var(--pollen);color:var(--ink)}
.keypad button:hover{background:#ffffff1f}
.keypad button.active,.keypad button:focus-visible{background:var(--paper);color:var(--ink);outline:none}
.keypad button.active kbd,.keypad button:focus-visible kbd{background:var(--ink);color:var(--paper)}
.mapping footer,.sheet.wide footer{width:100%;max-width:100%}
.sheet .action.alt.active{background:var(--paper);color:var(--ink)}
.pending{pointer-events:auto;position:absolute;inset:0;display:grid;place-items:center;background:#0f1114a1;z-index:1}
.pending>div{background:var(--ink);padding:2em;max-width:min(32em,90vw);border-left:.36em solid var(--punch)}
.pending h3{margin:.42em 0 .79em}
.pending p:first-child{font-weight:650;color:var(--pollen)}
.pending .action{margin-top:1.84em;font-size:1em}
@media(max-width:805px){
  .mapping{gap:1.7vh}
  .device-chooser{flex-direction:column;gap:.85em}
  .device-chooser nav{width:100%}
  .device-chooser button{padding:.86em .34em;flex:1}
  .device-chooser p{font-size:.94em;align-self:flex-start}
  .keypad button{padding-inline:.54em;font-size:.9em}
  .sheet.wide footer .action{font-size:clamp(13px,2.7vw,17px)}
}
@media(max-width:600px){
  .mapping .keypad{grid-template-columns:1fr}
  .keypad button{height:44px;font-size:1em}
  .sheet.wide footer{gap:.3em}
  .sheet.wide footer .action{padding-inline:1.32em;min-height:40px}
}
@media(max-height:440px) and (orientation:landscape){
  .device-chooser p{display:none}
  .device-chooser button{padding:.53em 1.6em}
  .mapping .keypad{grid-template-columns:1fr 1fr}
  .keypad button{height:34px;font-size:.86em}
}
`
