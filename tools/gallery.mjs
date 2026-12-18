// Generate an offline index of the photographs already in out/.
// Each filmstrip is a grid of 4 × 4 frames. Use the original pixels for
// both the whole sheet and the individual frame, including its caption.
import fs from 'node:fs'
import {run} from './ride.mjs'
import {LINES} from '../src/course.js'

const fileList=dir=>fs.readdirSync('out/'+dir).filter(p=>p.endsWith('.png')).sort().map(p=>dir+'/'+p)
const timeline=fileList('timeline')
const picks=[
  ['shots/contact.png','Vesper Mesa · 16 views'],
  ['timeline/1520_title.png','Dustwake • Opening shot'],
  ['timeline/1520_face.png','The three lines'],
  ['shots/summit.png','Summit deck'],
  ['shots/crest.png','Crow’s Walk'],
  ['timeline/1520_drop.png','Heading for Sun Skip'],
  ['shots/sun-skip.png','First flight'],
  ['shots/fork.png','Split Horn'],
  ['shots/first-light.png','Honeycomb • First Light'],
  ['timeline/1506_wear.png','Honeycomb • Sweet Spot'],
  ['shots/flint-flume.png','Splinter • Flint Flume'],
  ['shots/dry-creek.png','Splinter • Dry Creek'],
  ['shots/dead-air.png','Gravewind • Dead Air'],
  ['shots/divide.png','Gravewind • The Divide'],
  ['shots/black-bell.png','Gravewind • Black Bell'],
  ['timeline/1537_whip.png','Tailwhip and 360 over Black Bell'],
  ['timeline/1501_profile.png','Reading the approach'],
  ['shots/the-mouth.png','Gravewind • The Mouth'],
  ['training/c3.png','Learning the gap combo'],
  ['timeline/1510_canyon.png','Reviewing a short landing'],
  ['timeline/1432_guide.png','Following a ghost'],
  ['shots/runout.png','Curtain Call'],
  ['shots/finish.png','Through the tape'],
  ['timeline/1514_pick.png','The judges’ marks'],
  ['timeline/1514_target.png','Back to the jump'],
  ['challenges/earned.png','The last reward']
].filter(([p])=>fs.existsSync('out/'+p))
const sets=[
  {key:'photos',label:'Highlights',items:picks,count:picks.length},
  {key:'timeline',label:'Timeline',items:timeline.map(p=>[p,p.slice(9,-4).replace(/^(\d\d)(\d\d)_/,'$1:$2  /  ').replaceAll('_',' ')]),count:timeline.length}
]
for(const [id,director] of [[0],[1],[2],[2,true]]){
  const line=LINES[id],key=director?'director':line.name.toLowerCase()
  const label=director?'Director':line.name
  const count=1+Math.floor(2*(run(id,{tricks:true}).time+(director?1.7:0)))
  const items=fileList(director?'film/director':'film').filter(p=>p.includes('/line'+id+'-'))
  if(items.length!==Math.ceil(count/16))throw Error('Missing film pages for '+label)
  sets.push({key,label,count,items,film:true,ink:line.color})
}
function viewer(data){
  const find=s=>document.querySelector(s)
  const deck=find('#frame'),pad=n=>String(n).padStart(2,'0')
  const play=find('#play'),range=find('input'),grid=find('#sheet')
  let group,n=0,whole=false,timer,source,loaded=new Image()
  function stop(){
    clearTimeout(timer)
    timer=null
    play.setAttribute('aria-label','Play')
    play.classList.remove('playing')
  }
  function position(){
    const count=group.count
    const index=group.film?Math.floor(n/16):n
    const file=group.film?group.items[index]:group.items[n][0]
    if(source!==file){
      source=file
      deck.src=file
      find('#file').href=file
      const next=group.items[index+1]
      if(next)loaded.src=group.film?next:next[0]
    }
    const cell=!!group.film&&!whole
    find('main').classList.toggle('film',!!group.film)
    find('main').classList.toggle('zoom',cell)
    const x=n%4,y=Math.floor(n%16/4)
    deck.style.transform=cell?'translate('+(-25*x)+'%,'+(-25*y)+'%)':'none'
    let label
    if(group.film){
      const t=n*.5
      label=(group.key==='director'?'Gravewind / Director':group.label+' / Helmet')+' • '+
        (whole?'Sheet '+(index+1):Math.floor(t/60)+':'+pad(Math.floor(t%60))+(n%2?'.5':'.0'))
    }else label=group.items[n][1]
    find('#caption').textContent=label
    find('#num').textContent=whole?(index+1)+' / '+group.items.length:(n+1)+' / '+count
    range.max=whole?group.items.length-1:count-1
    range.value=whole?index:n
    range.style.setProperty('--pct',100*Number(range.value)/Number(range.max)+'%')
    grid.hidden=!group.film
    grid.textContent=whole?'Single frame':'Full sheet'
  }
  function step(dir){
    const delta=whole?16:1
    n+=delta*dir
    if(n>=group.count)n=0
    if(n<0)n=whole?16*Math.floor((group.count-1)/16):group.count-1
    position()
  }
  const alternate=key=>key==='director'?'gravewind':key==='gravewind'?'director':''
  function select(hash){
    const [key,time]=hash.split('/')
    const sameRun=group&&key===alternate(group.key)
    const cursor=Number.isFinite(Number(time))?Math.round(+time*2):sameRun?n:0
    const keepGrid=!!sameRun&&time===undefined&&whole
    stop()
    group=data.find(g=>g.key===key)||data[0]
    document.documentElement.style.setProperty('--tone',group.ink||'#ff582c')
    for(const a of document.querySelectorAll('nav a')){
      if(a.hash==='#'+group.key){a.setAttribute('aria-current','page');a.scrollIntoView({inline:'nearest',block:'nearest'})}
      else a.removeAttribute('aria-current')
    }
    n=group.film?Math.min(group.count-1,Math.max(0,cursor)):0
    whole=keepGrid
    if(whole)n-=n%16
    position()
  }
  for(const g of data){
    const link=document.createElement('a')
    link.href='#'+g.key
    link.textContent=g.label
    if(alternate(g.key))link.title='Change camera at the same time · C'
    find('nav').append(link)
  }
  find('#prev').onclick=()=>{stop();step(-1)}
  find('#next').onclick=()=>{stop();step(1)}
  grid.onclick=()=>{
    stop()
    whole=!whole
    if(whole)n-=n%16
    position()
  }
  find('#picture').onclick=e=>{
    if(whole){
      stop()
      const r=e.currentTarget.getBoundingClientRect()
      const cell=(v,size)=>Math.max(0,Math.min(3,Math.floor(4*v/size)))
      n=Math.min(group.count-1,n+4*cell(e.clientY-r.top,r.height)+cell(e.clientX-r.left,r.width))
      whole=false
      position()
    }else play.click()
  }
  range.oninput=()=>{
    stop()
    n=Number(range.value)*(whole?16:1)
    position()
  }
  play.onclick=()=>{
    if(timer)return stop()
    const delta=whole?16:1
    if(n+delta>=group.count){n=0;position()}
    play.setAttribute('aria-label','Pause')
    play.classList.add('playing')
    const tick=()=>{
      if(n+delta>=group.count)return stop()
      step(1)
      schedule()
    }
    const schedule=()=>timer=setTimeout(tick,group.film&&!whole?500:group.key==='timeline'?1450:2900)
    schedule()
  }
  addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey)return
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault()
      stop()
      step(e.key==='ArrowLeft'?-1:1)
    }else if(e.code==='KeyC'&&alternate(group.key)){
      e.preventDefault()
      location.hash=alternate(group.key)
    }else if(e.code==='Space'){
      e.preventDefault()
      play.click()
    }
  })
  addEventListener('hashchange',()=>select(location.hash.slice(1)))
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
  select(location.hash.slice(1))
}
const page=`<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Dustwake · Film room</title>
<style>
*{box-sizing:border-box}
:root{color-scheme:dark;--paper:#fff8e8;--dark:#141519;--tone:#ff582c;font:600 clamp(13px,1.04vw,23px)/1.3 "Segoe UI",sans-serif;color:var(--paper);background:var(--dark)}
body{margin:0;height:100vh;height:100dvh;display:grid;grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(0,1fr) auto}
button,a{color:inherit;cursor:pointer;text-decoration:none;font:inherit;background:none;border:0;padding:0}
button:hover,a:hover{color:var(--tone)}
button[hidden]{display:none}
header,nav,footer,footer>div,.stamp,.jump{display:flex;align-items:center}
header,footer{padding:1.08em 2.6vw;justify-content:space-between;gap:1.5em}
header{border-bottom:1px solid #ffffff24}
.stamp{font:italic 900 1.48em/1 "Arial Black",sans-serif;letter-spacing:-.06em}
.stamp:before{content:'';width:1em;height:1em;background:#ff4b21;clip-path:polygon(0 100%,62% 0,87% 0,47% 58%,100% 16%,73% 100%,45% 100%,58% 67%,21% 100%);margin-right:.34em}
nav{gap:2vw}
nav a{position:relative;padding:.4em 0;color:#e9e3daaf}
nav a[aria-current]{color:var(--paper)}
nav a[aria-current]:after{content:'';position:absolute;inset:auto 0 -.45em;height:.21em;background:var(--tone)}
.jump{font:italic 900 1.04em "Arial Black",sans-serif;letter-spacing:-.03em;background:var(--paper);color:#141519;padding:.54em 1.24em;clip-path:polygon(.4em 0,100% 0,calc(100% - .4em) 100%,0 100%)}
.jump:hover{background:var(--tone);color:var(--dark)}
main{min-width:0;min-height:0;background:#0b0b0e;display:grid;place-items:center;container-type:size;overflow:hidden}
#picture{display:block;overflow:hidden;width:100%;height:100%;cursor:pointer}
.film #picture{width:min(100cqw,177.7778cqh);height:min(100cqh,56.25cqw)}
#frame{display:block;width:100%;height:100%;object-fit:contain}
.zoom #frame{width:400%;height:400%}
footer{border-top:1px solid #ffffff1a;gap:1.75em}
footer>div{gap:.64em}
footer button{display:grid;place-items:center;min-width:2.4em;height:2.6em}
footer svg{width:1.38em;fill:currentColor}
#play{border-radius:50%;background:var(--tone);color:#131419;width:3em;height:3em}
#play:hover{background:var(--paper)}
.playing .on,#play:not(.playing) .off{display:none}
#caption{min-width:14em;max-width:22em;font-weight:750;letter-spacing:-.017em}
#num{color:#d6d3cd;min-width:5.15em;text-align:right;font-variant-numeric:tabular-nums}
#sheet,#file{white-space:nowrap;font-size:.95em}
input{min-width:2em;flex:1;cursor:pointer;appearance:none;height:2.5em;background:transparent}
input::-webkit-slider-runnable-track{height:.34em;background:linear-gradient(to right,var(--tone) var(--pct),#ffffff38 var(--pct))}
input::-webkit-slider-thumb{appearance:none;width:1.16em;height:1.16em;margin-top:-.41em;border-radius:100%;background:var(--paper)}
input::-moz-range-track{height:.34em;background:linear-gradient(to right,var(--tone) var(--pct),#ffffff38 var(--pct))}
input::-moz-range-thumb{background:var(--paper);border:none}
@media(max-width:960px){
 header{flex-wrap:wrap;gap:.7em;padding-block:.82em;min-width:0}
 nav{order:3;width:100%;justify-content:space-between;gap:1.25em;overflow:auto;padding-bottom:.4em}
 nav a{white-space:nowrap}
 footer{display:grid;grid-template-columns:auto minmax(0,1fr) auto auto;gap:.48em .72em;min-width:0}
 footer>div{grid-area:2/1/3/2}
 input{grid-area:2/2/3/3;margin:0}
 #caption{grid-area:1/1/2/4;min-width:0}
 #num{grid-area:1/4/2/5}
 #file{grid-area:2/4/3/5}
 #sheet{grid-area:2/3/3/4}
 input{width:100%}
 footer>div{gap:.1em}
}
@media(max-width:374px){
 footer{gap:.48em .45em;font-size:12px}
 footer button{min-width:2em}
 footer>div{gap:0}
}
@media(max-height:530px){
 header{flex-wrap:nowrap;gap:1.1em;padding-block:.48em}
 nav{order:0;min-width:0;gap:1em;scrollbar-width:none}
 .jump{white-space:nowrap}
 footer{display:flex;padding-block:.38em;font-size:.91em}
 input{flex:1;min-width:1em}
 #caption{display:none}
 #num{min-width:4.25em}
}
</style>
<header><span class="stamp">DUSTWAKE</span><nav aria-label="Collection"></nav><a href="../dist/index.html" class="jump">Play game ↗</a></header>
<main><div id="picture"><img id="frame" alt="Freeride Descent game capture"></div></main>
<footer>
<div>
<button id="prev" aria-label="Previous" title="Previous · Left arrow"><svg viewBox="0 0 24 24"><path d="M4 5h2v14H4zM19 4 7 12l12 8z"/></svg></button>
<button id="play" aria-label="Play" title="Play or pause · Space"><svg viewBox="0 0 24 24"><path class="on" d="M6 3v18l15-9Z"/><path class="off" d="M5 4h5v16H5zM14 4h5v16h-5z"/></svg></button>
<button id="next" aria-label="Next" title="Next · Right arrow"><svg viewBox="0 0 24 24"><path d="M18 5h2v14h-2zM5 4v16l12-8Z"/></svg></button>
</div><span id="caption"></span><input type="range" min="0" aria-label="Frame"><span id="num"></span><button id="sheet">Full sheet</button><a id="file" target="_blank" rel="noopener">Open PNG ↗</a>
</footer>
<script>(${viewer.toString()})(${JSON.stringify(sets)})</script>
</html>`
fs.writeFileSync('out/review.html',page)
console.log('Gallery ready.',sets.map(g=>g.label+' '+g.count).join(', '))
