export const challengeStyles=`
.title-extras{display:flex;position:absolute;bottom:var(--cap);right:var(--edge);align-items:center;gap:.42em}
.title-page .title-extras .kit-entry{position:static;min-height:3.25em}
.title-extras .kit-entry .glyph{color:var(--pollen);width:1.32em;height:1.32em}
.title-extras .kit-entry:is(.active,:hover) .glyph{color:var(--ink)}
.trials{background:linear-gradient(90deg,#101016f0,#101016ce 25%,#16141515 56%,transparent 80%),
  linear-gradient(0deg,#0f0d10f2,#140f15b2 15%,transparent 44%,transparent 78%,#11121582)}
.trials main{margin:auto 0;width:min(36vw,56vh)}
.trials h2{font-size:clamp(25px,min(3.65vw,6.36vh),92px);margin-bottom:3.1vh}
.star-count,.star-count b,.claim,.trials .browse,.trick-request,.has-star .eyebrow{display:flex;align-items:center}
.star-count{gap:.71em;text-shadow:0 1px 4px #111b}
.star-count small{font-weight:650;font-size:.91em}
.star-count b{font:900 italic 1.27em var(--heavy);gap:.4em;margin-left:.18em}
.star-count svg{color:var(--pollen)}
.star-count .jersey,.claim .jersey{height:1.9em}
.browse{justify-content:space-between;gap:1em;color:var(--line);border-bottom:2px solid;padding:.27em .12em .68em}
.browse strong{font:italic 900 clamp(17px,min(2.14vw,3.46vh),48px)/1 var(--heavy);letter-spacing:-.055em}
.browse .tool{width:2.47em;height:2.47em;min-width:0;background:#ffffff18}
.browse .tool:hover{background:var(--paper)}
.jump-list nav{display:grid;gap:.38vh;margin-top:.74vh}
.spot{min-height:5.54vh;padding:.28em .95em;gap:1.28em;clip-path:polygon(.5em 0,100% 0,calc(100% - .5em) 100%,0 100%)}
.spot i{font:italic 900 .94em/1 var(--heavy);opacity:.73;font-variant-numeric:tabular-nums}
.spot b{font:italic 900 clamp(15px,min(1.53vw,2.89vh),34px)/1 var(--heavy);letter-spacing:-.03em}
.spot svg{margin-left:auto;color:#ffffff7a}
.spot.earned svg,.star-count b svg,.has-star .eyebrow svg{fill:var(--pollen);color:var(--pollen)}
.spot:hover{background:#fff2}
.spot.selected{background:var(--line);color:var(--ink)}
.spot.selected svg{color:var(--ink);opacity:.56}
.spot.earned.selected svg{opacity:1;fill:currentColor}
.example{position:absolute;bottom:calc(var(--cap) + 3.78em);right:var(--edge);width:49vw;text-align:right;text-shadow:0 2px 5px #120c09b8}
.example h3{font-size:clamp(22px,min(3.13vw,5.33vh),72px);line-height:1.12;margin:.3em 0 .34em}
.slow{font-weight:800;font-size:.94em;text-transform:uppercase;letter-spacing:.1em}
.combination{font-weight:750;font-size:1.16em;display:flex;align-items:center;justify-content:flex-end;gap:.45em;flex-wrap:wrap}
.combination span{display:flex;gap:.37em;align-items:center}
.combination small{font-size:.84em}
@media(max-aspect-ratio:11/10){.combination{justify-content:center}}
@media(max-width:450px){.combination{font-size:min(3.54vw,1.1em);gap:.27em}}
.combination kbd,.trick-request kbd{padding:.36em .6em;min-width:2.17em;background:#14131aaa;white-space:nowrap}
.combination kbd.pressed,.trick-request kbd.pressed{color:var(--ink);background:var(--pollen);border-color:var(--pollen);text-shadow:none}
.air-track{width:14em;height:.23em;background:#fff3;margin:1em 0 .65em auto}
.air-track i{display:block;background:var(--line);height:100%;transform-origin:left}
.example p{font-size:1.04em;font-weight:650;text-wrap:balance}
.trick-request{gap:.39em;font-weight:700;flex-wrap:wrap}
.trick-request span{display:flex;align-items:center;gap:.52em}
.trick-request kbd{order:1}
.in-ride .trick-request{white-space:nowrap}
.in-ride .trick-request .caught{color:var(--sea)}
.in-ride .trick-request .caught kbd{background:var(--sea);color:var(--ink);border-color:transparent;text-shadow:none}
.in-ride .trick-request b:after{content:" ✓";visibility:hidden}
.in-ride .trick-request .caught b:after{visibility:visible}
@media(min-aspect-ratio:11/10) and (max-width:920px){
 .in-ride:has(.trick-request) .ticker .overline{display:none}
 .in-ride:has(.trick-request) .ticker{gap:.5em}
 .in-ride .trick-request span{gap:.19em}
}
.jump-title .trick-request{color:var(--pollen);margin:1em 0}
.jump-title .eyebrow{display:flex;gap:.62em;align-items:center}
.has-star .eyebrow{color:var(--pollen)}
.claim{margin-top:1em;font-weight:700}
.claim:is(:hover,.active){color:var(--pollen);outline:2px solid currentColor;outline-offset:4px}
.match-head,.pair-key,.air-time,.trace-line,.move-row span{display:flex;align-items:center}
.match-head{justify-content:space-between;gap:1.2em}
.match-head h3{margin-top:.22em}
.pair-key{gap:1.3em}
.pair-key b:before{content:"";display:inline-block;width:.64em;height:.64em;margin-right:.51em;background:var(--paper)}
.pair-key b+b:before,.trace-line:last-child i{background:var(--pollen)}
.move-row{margin-top:1.14em;padding-top:.83em;box-shadow:0 -1px #ffffff42}
.move-row span{font-weight:750;gap:.59em;margin-bottom:.47em}
.move-row span svg{color:var(--sea);stroke-width:3}
.trace-line{gap:.4em;font-variant-numeric:tabular-nums}
.trace-line b{min-width:4.2em;text-align:right;font-size:.9em}
.trace-line:last-child b{color:var(--pollen)}
.trace-line div{flex:1;height:.49em;background:#fff2;position:relative;overflow:hidden}
.trace-line i{position:absolute;height:100%;background:var(--paper);min-width:1px}
.air-time{justify-content:space-between;margin-top:.4em;margin-right:4.2em;font-weight:600;color:#fffc}
@media(max-height:550px),(max-width:455px){
 .timings{font-size:clamp(11px,2.82vh,13px)}
 .timings h3{font-size:1.37em}
 .move-row{margin-top:.56em;padding-top:.48em}
 .move-row span{margin-bottom:.2em}
 .jump-title .trick-request{margin:.6em 0}
 .comparison:has(.timings) footer{gap:.4em}
 .comparison:has(.timings) .action{padding:.68em 1em}
}
.in-ride .trick-request{position:absolute;left:50%;top:var(--y);transform:translateX(-50%);width:max-content;max-width:46vw;justify-content:center;padding:.59em 1.12em;background:#121319c7;border-bottom:2px solid var(--line)}
.in-ride:has(.trick-request) .speed-box,.in-ride:has(.trick-request) .pad-right,.in-ride:has(.trick-request) #advice{display:none}
.in-ride:has(.trick-request) #combo{top:calc(var(--y) + 4.37em)}
.in-ride:has(.trick-request) .air-buttons{bottom:var(--y)}
@media(max-width:850px) and (min-aspect-ratio:11/10),(max-height:595px) and (min-aspect-ratio:11/10){
 .trials{--cap:3.4vh;font-size:clamp(10px,2.75vh,15px)}
 .trials header .tool{min-width:30px;height:30px}
 .trials main{width:36vw}
 .trials h2{font-size:min(3.7vw,6.1vh);margin-bottom:1.56vh}
 .trials .action{font-size:1.24em}
 .jump-list nav{gap:.05em}
 .spot{min-height:5.58vh;gap:1.03em;padding-block:.22em}
 .spot b{font-size:clamp(11px,3.2vh,18px)}
 .spot i{font-size:.9em}
 .browse{padding-block:.05em .4em}
 .browse strong{font-size:1.42em}
 .example{bottom:calc(var(--cap) + 3.1em);width:51vw}
 .example h3{font-size:min(3.36vw,5.26vh);margin:.17em 0 .29em}
 .air-track{margin:.55em 0 .33em auto}
 .in-ride .trick-request{max-width:44vw;font-size:.97em}
}
@media(max-aspect-ratio:11/10){
 .title-page .navigation{display:none}
 .title-page .title-extras{left:var(--edge);justify-content:space-between;bottom:calc(var(--cap) - .4em)}
 .trials{background:linear-gradient(0deg,#101015 10%,#111017f8 36%,#120e13b0 52%,transparent 66%,transparent 82%,#0d0b11af);
   --cap:3vh;font-size:clamp(11px,1.72vh,18px)}
 .trials main{width:100%;margin:auto 0 1.5vh;display:flex;flex-direction:column}
 .trials h2{position:absolute;left:var(--edge);top:calc(var(--cap) + 49px);font-size:clamp(22px,3.28vh,42px);text-shadow:0 1px 4px #12121988}
 .star-count{gap:.36em}
 .star-count .jersey{height:1.67em}
 .star-count small{display:none}
 .example{position:static;order:-1;width:100%;text-align:center;margin-bottom:1.13vh}
 .example h3{font-size:min(5.6vw,3.18vh);margin:.17em auto .39em}
 .air-track{margin:.6em auto .47em}
 .example p{font-size:1em}
 .jump-list nav{grid-template-columns:1fr 1fr;gap:.48vh 2vw}
 .spot{min-height:4.9vh;gap:.59em;padding:.28em .68em}
 .spot b{font-family:var(--read);font-size:min(3.59vw,1.98vh);font-weight:800;white-space:nowrap;letter-spacing:-.042em}
 .spot i{font-size:.84em}
 .spot svg{width:.98em}
 .trials footer .action{width:100%;font-size:1.22em}
 .trials .navigation{display:none}
 .in-ride .trick-request{max-width:93vw;top:calc(var(--y) + 4em)}
 .in-ride:has(.trick-request) #combo{top:calc(var(--y) + 10.1em)}
 .in-ride .trick-request span{flex-direction:column;gap:.6em}
 .in-ride .trick-request span:not(:last-child){margin-right:.47em}
 .in-ride .trick-request span:not(:first-child){margin-left:.47em}
}
@media(max-aspect-ratio:11/10) and (max-height:710px){
  .example .slow,.spot i{display:none}
  .trials h2{top:calc(var(--cap) + 40px)}
  .trials header .tool{min-width:29px;height:29px}
  .trials .star-count{font-size:.95em}
  .trials .browse strong{font-size:1.35em}
}
@media(max-height:530px) and (orientation:landscape){
 .title-page .title-extras{flex-direction:column-reverse;align-items:flex-end;font-size:11px}
 .title-page .title-extras .kit-entry{min-height:2.56em;padding:.44em 1.06em}
}
@media(max-width:374px){
 .title-page .title-extras .kit-entry{font-size:11px;gap:.47em}
}
`
