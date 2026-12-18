import {label} from '../bindings.js'
import {tr,button} from './base.js'

const lessons=[['First flight','首次騰空'],['Backflip','後空翻'],['Gap combo','飛越缺口']]
export function teachingButton(m){
  const back=m.settings.invert?'frontflip':'backflip'
  return [
    ['pedal','steer','front','pump','pump','nohand','nohand'],
    ['pump','pump',back,back],
    ['pedal','pump','barspin','steer','steer']
  ][m.lesson][m.stage]
}
export function lessonText(m){
  const touch=m.touch,pad=m.device==='gamepad',mouse=m.device==='mouse'
  const keyFor=(name,en,zh)=>touch?tr(m,en,zh):label(m,pad?'pad':mouse&&name!=='nohand'?'mouse':'keys',name)
  const pedal=keyFor('pedal','Pedal','踩踏'),pump=keyFor('pump','Pump','預壓')
  const grab=keyFor('nohand','Hands','放手')
  const invert=m.settings.invert
  const flip=touch?(invert?'↷':'↶'):pad?(invert?'LS ↑':'LS ↓'):label(m,'keys',invert?'frontflip':'backflip')
  const spin=touch?tr(m,'Slide →','右滑'):pad?'LS →':label(m,'keys','right')
  const bars=touch?tr(m,'Bars','轉把'):label(m,pad?'pad':'keys','barspin')
  const land=['✓','Let the wheels settle onto the slope.','讓車輪平順落在斜坡上。']
  const data=m.lesson===1?[
    [pump,'Hold through takeoff for more air.','預壓直到起飛，讓車子跳得更高。'],
    [pump,'Release now. You’re airborne.','已經離地，現在放開。'],
    [flip,'Hold for a backflip. Watch the front wheel.','按住後空翻，注意前輪位置。'],
    [flip,'Release now to finish the turn.','現在放開，完成一圈。'],
    land
  ]:m.lesson===2?[
    [pedal,'Pedal into the speed zone at 61–66 km/h.','踩踏加速至 61–66 km/h。'],
    [pump,'Hold through takeoff to clear 21 metres.','保持預壓直到起飛，跨越 21 公尺缺口。'],
    [bars,'Hold to start a barspin.','按住開始轉把。'],
    [spin,'Hold right to add a 360 to the barspin.','向右按住，轉把時加上 360° 旋轉。'],
    [spin,'Release now. Point down the landing.','現在放開，對準下坡著陸。'],
    land
  ]:[
    [pedal,'Hold to pedal off the deck.','按住踩踏，騎出起點。'],
    [touch||mouse?tr(m,'Slide','滑動'):pad?'LS ↔':label(m,'keys','left')+' '+label(m,'keys','right'),'Tap left or right, then let go.','輕按左或右，隨即放開。'],
    [keyFor('front','Brake','前煞'),'Tap the front brake on the descent.','在下坡處輕按前煞車。'],
    [pump,'Hold to load the suspension. Keep pedalling.','按住壓縮避震器，繼續踩踏。'],
    [pump,'Release at the lip for more height.','到跳台邊緣時放開，跳得更高。'],
    [grab,'Hold in the air for a no-hander.','騰空時按住，做出放雙手特技。'],
    [grab,'Release now to catch the grips.','現在放開，接回車把。'],
    land
  ]
  const [key,en,zh]=data[m.stage]||land
  const next=m.lesson<2?button('drill.'+(m.lesson+1),tr(m,'Next','下一課'),'next'):button('skip',tr(m,'Skip','略過'),'next')
  return `<aside><small>${m.lesson+1} · ${tr(m,...lessons[m.lesson])} &nbsp;&nbsp; ${m.stage+1} / ${data.length}</small>
    <div><kbd>${key}</kbd> ${tr(m,en,zh)}</div>
    ${next}</aside>`
}
export function trained(m){
  const next=m.lesson+1,hit=m.ride.card.landings.at(-1)
  const tips=[
    ['Take the left fork for Honeycomb. Your next jump is First Light.','靠左進入 Honeycomb 路線，下一個跳台是 First Light。'],
    ['Release just before one turn. On a bigger jump you can hold for two.','接近一圈時放開。跳得更高時，可以繼續按住完成兩圈。'],
    ['You cleared The Mouth. Vary your tricks to impress the judges.','成功跨越 The Mouth。嘗試不同特技來提高評分。']
  ]
  const action=next===3?button('select',tr(m,'Choose a line','選擇路線'),'map','action','data-nav'):
    button('drill.'+next,tr(m,['','Try a backflip','Try a combo'][next],['','練習後空翻','練習組合技'][next]),'next','action','data-nav')
  const air=hit?hit.air.toFixed(2)+' s &nbsp; / &nbsp; '+Math.round(hit.length)+' m':''
  return `<section class="page lesson-done"><div>
    <b>${tr(m,'Lesson','教學')} ${next} · ${tr(m,'Landed','著陸成功')} &nbsp;&nbsp; ${air}</b>
    <h2>${tr(m,...lessons[m.lesson])}</h2>
    <p>${tr(m,...tips[m.lesson])}</p>
    <nav>${action}
    ${button('skip',tr(m,'Continue practice','繼續練習'),'go','action alt','data-nav')}
    ${button('title',tr(m,'Exit to title','返回主畫面'),'back','action alt','data-nav')}</nav>
    </div></section>`
}
export const lessonStyles=`
#lesson{position:absolute;bottom:12%;left:50%;transform:translateX(-50%);max-width:98vw}
#lesson aside{background:#131319e8;padding:.9em 6em .9em 1.3em;border-left:.35em solid var(--punch);min-width:24em;font-size:1.06em}
#lesson aside>div{display:flex;align-items:center;gap:.8em;white-space:nowrap;font-weight:650}
#lesson small{display:block;font-weight:750;color:var(--pollen);margin-bottom:.6em;letter-spacing:.046em}
#lesson button{position:absolute;right:1em;top:0;height:100%;font-weight:600;font-size:.92em;gap:.28em}
#lesson button:hover{color:var(--pollen)}
#lesson kbd{white-space:nowrap;flex:none}
.pad button.prompt{box-shadow:0 0 0 3px var(--pollen),0 0 0 5px #1118}
.lesson-done{justify-content:center;text-align:center;background:#11131aa6}
.lesson-done p{margin:1em auto 2em;line-height:1.55;text-wrap:balance}
.lesson-done nav{display:flex;align-items:center;justify-content:center;gap:.7em}
.lesson-done b{display:block;color:var(--pollen);margin-bottom:1.04em;letter-spacing:.045em}
.mobile #lesson{bottom:auto;top:24%}
[data-screen="tutorial"] .in-ride:not(.mobile) #combo{top:5%}
[data-screen="tutorial"] .in-ride:not(.mobile) #lesson{bottom:6%}
[data-screen="tutorial"] .mobile #combo{display:none}
[data-screen="tutorial"] .mobile #advice{display:none}
@media(max-width:630px) and (orientation:portrait){
  #lesson,.mobile #lesson{width:88vw;top:17%;bottom:auto;font-size:13px}
  #lesson aside{min-width:0;padding-inline:1em 5.2em}
  #lesson aside>div{white-space:normal}
  .lesson-done nav{flex-direction:column}
  .lesson-done .action{font-size:16px;width:15em}
  .lesson-done p{max-width:25em}
}
@media(max-height:540px){
  .mobile #lesson{top:27%}
  .lesson-done .action{font-size:14px}
  #lesson aside{padding-block:.56em}
}
@media(orientation:landscape){
  .mobile #lesson{left:var(--x);top:22%;transform:none;width:34vw;font-size:clamp(11px,1.56vw,21px)}
  .mobile #lesson aside{min-width:0;padding:.91em 1em 1em}
  .mobile #lesson button{top:.18em;height:2.5em}
  .mobile #lesson aside>div{white-space:normal;margin-top:.88em}
  .mobile #lesson kbd{padding:.35em}
}
@media(orientation:portrait){
  .mobile #lesson{top:13.5%}
}
`
