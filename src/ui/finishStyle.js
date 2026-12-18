export const finishStyles=`
.eyebrow{font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--line)}
.wreck .menu-item{width:min(15em,90vw)}
.wreck .eyebrow{margin-bottom:.92em;color:var(--punch);line-height:1.43;max-width:min(33em,75vw)}
.wreck h2{font-size:clamp(30px,3.66vw,83px)}
.wreck p{margin-top:1em;max-width:min(29em,77vw);line-height:1.46;font-size:1.06em}
.finish-tape{
  position:absolute;left:50%;top:12%;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;gap:.36em;
  text-shadow:0 .12em .32em #100b0b96
}
.finish-tape>div{display:flex;gap:.43em;align-items:center;font:italic 900 1.65em var(--heavy);letter-spacing:-.055em;text-transform:uppercase;background:var(--punch);clip-path:polygon(.4em 0,100% 0,calc(100% - .4em) 100%,0 100%);padding:.3em 1.1em;text-shadow:none}
.finish-tape strong{font:italic 900 clamp(40px,9.6vh,122px)/1 var(--heavy);letter-spacing:-.08em}
.finish-tape span{font-weight:750;font-size:1.23em}
.finish-tape.tall{top:3vh;font-size:min(1em,2vh)}
.finish-tape.tall strong{font-size:min(8.3vh,122px)}
.results{background:linear-gradient(107deg,#131519f5 18%,#191515bd 69%,#120d10cf);gap:4vh}
.results main{min-height:0;flex:1;overflow-y:auto;scrollbar-width:thin;display:grid;grid-template-columns:.97fr 1.1fr;gap:7vw;align-content:safe center;align-items:center}
.results main,.results main *{touch-action:pan-y}
.results .place{font-size:1.16em}
.run-id{display:flex;align-items:center;gap:1em;justify-content:space-between}
.switch-run{padding:.47em .8em;font-size:.94em;font-weight:700;background:#ffffff1a;gap:.36em}
.switch-run .glyph{order:1;width:.85em}
.switch-run.active,.switch-run:hover,.switch-run:focus-visible{background:var(--paper);color:var(--ink)}
.final-score,.medal,.stats,.stats span,.mark-row,.tiers,.line-record{display:flex;align-items:center}
.final-score{gap:1.4em;margin-top:1.3vh}
.final-score>b{font:900 italic clamp(48px,min(8vw,14.6vh),176px)/1 var(--heavy);letter-spacing:-.087em}
.final-score>div{display:grid;gap:.4em;font-size:1.16em}
.medal{gap:.32em;font-style:normal;font-weight:700}
.tier1{color:#fcaa77}.tier2{color:#d3ddef}.tier3{color:var(--pollen)}.tier4{color:#7cefe4}
.stats{margin:1.2em 0 2.88em;gap:1.35em}
.stats span{gap:.52em;font-weight:650;white-space:nowrap}
.stats:has(small){flex-wrap:wrap;row-gap:.6em}
.stats small{font-size:.84em;color:#fabc8a}
.stats .quicker{color:var(--sea)}
.stats .glyph{color:var(--line)}
.breakdown{display:grid;gap:1.35em}
.mark-row{gap:.7em}
.judge-note{display:flex;justify-content:flex-start;width:100%;text-align:left;font-size:.98em;gap:.94em;border-top:1px solid #fff5;margin-top:1.6em;padding:1em .35em 0 0;font-weight:650}
.judge-note .glyph{font-size:1.4em}
.judge-note b,.judge-note .glyph{color:var(--line)}
.judge-note small{font-size:.97em;display:block;margin-top:.21em;font-weight:500;opacity:.94}
.judge-note:hover,.judge-note.active,.judge-note:focus-visible{border-color:var(--line);color:var(--line);outline-offset:0}
.results .mark-card:has(.judge-note) .breakdown{row-gap:1.06em}
.results .mark-card:has(.judge-note) .stats{margin-bottom:1.69em}
@media(max-height:750px),(max-aspect-ratio:11/10){
 .results .mark-card:has(.judge-note) .breakdown{row-gap:.72em}
 .results .mark-card:has(.judge-note) .stats{margin-bottom:1.1em}
 .judge-note{margin-top:1.1em;padding-top:.72em}
}
@media(max-height:545px),(max-height:710px) and (max-aspect-ratio:11/10){
 .results .mark-card:has(.judge-note) .breakdown{row-gap:.58em}
 .results .mark-card:has(.judge-note) .stats{margin-bottom:.76em}
 .judge-note{margin-top:.79em;padding-top:.6em}
}
.mark-row span{width:8.2em;font-weight:650}
.mark-row div{height:.42em;background:#fff3;transform:skew(-20deg);flex:1}
.mark-row i{display:block;height:100%;background:var(--line)}
.mark-row strong{width:2.5em;text-align:right;font:900 italic 1.18em var(--heavy);letter-spacing:-.038em}
.mark-row small{width:2.3em;opacity:.7}
.leaderboard h3,.personal h3{margin-bottom:.65em}
.leaderboard h3{display:flex;justify-content:space-between;align-items:center}
.leaderboard h3 span{color:var(--line);font:700 .58em var(--read);letter-spacing:normal}
.leaderboard ul{padding:0;list-style:none}
.leaderboard li{display:grid;grid-template-columns:1fr 3fr repeat(3,1.55fr);text-align:right;align-items:center;gap:.4em;border-bottom:1px solid #fff3;padding:.54em .88em;font-weight:600;font-variant-numeric:tabular-nums}
.leaderboard li b,.leaderboard li i,.leaderboard li span:first-child{text-align:left}
.leaderboard li i{font:italic 900 .95em var(--heavy)}
.ranking-title{color:#fff9e9cf}
.leaderboard .you{background:var(--line);color:var(--ink)}
.line-record{display:grid;grid-template-columns:2fr 1.42fr .92fr 1.5fr;border-bottom:1px solid #fff3;gap:.6em;padding:1.25em 0}
.line-record>b{font:italic 900 1.24em var(--heavy);letter-spacing:-.05em;color:var(--route)}
.line-record>.medal{justify-content:flex-end}
.personal p{margin:1.6em 0;color:#fff3e0ca}
.tiers{display:flex;gap:.9em;font-size:.95em;flex-wrap:wrap}
.results footer{justify-content:flex-start;gap:1.15em}
.results .action:not(.active){background:#ffffff13;color:var(--paper)}
.results .action.active,.results .action:hover{color:white;background:var(--punch)}
@media(max-height:655px){
  .results{gap:2.3vh}
  .results main{font-size:clamp(10px,2.71vh,15px);gap:5vw}
  .stats{margin:.66em 0 1em}
  .breakdown{gap:.71em}
  .leaderboard h3,.personal h3{margin-bottom:.42em}
  .leaderboard li{padding:.24em .6em}
  .results .action{font-size:clamp(14px,3.1vh,20px);min-height:2.45em}
}
@media(max-height:366px) and (min-aspect-ratio:11/10){
  .results{gap:1.2vh;--cap:2.6vh}
  .results .leaderboard h3,.results .personal h3{font-size:5.55vh;margin-bottom:.31em}
  .results .leaderboard li{padding:.14em .54em}
  .switch-run{padding:.33em .68em}
  .results .breakdown{gap:.57em}
  .results .final-score>b{font-size:4.42em}
  .results .stats{margin:.5em 0 .77em}
  .results .mark-row strong{line-height:1.06}
}
@media(max-aspect-ratio:11/10){
  .results{gap:1.58vh;--cap:2.62vh;background:#131519de}
  .results main{display:flex;flex-direction:column;align-items:stretch;font-size:clamp(12px,1.59vh,19px);gap:1.88vh}
  .results .switch-run{white-space:nowrap;padding-inline:.62em;min-height:2.6em}
  .results .eyebrow{letter-spacing:.025em}
  .results .run-id{gap:.3em}
  .results .place{display:none}
  .final-score>b{font-size:5em}
  .stats{margin:.56em 0 1.1em}
  .breakdown{gap:.56em}
  .leaderboard li{padding:.19em .64em}
  .results .mark-card:has(.judge-note) .breakdown{row-gap:.45em}
  .results .mark-card:has(.judge-note) .stats{margin:.58em 0 .84em}
  .judge-note{margin-top:.81em;padding-top:.6em}
  .line-record{padding-inline:.4em}
  .results footer{gap:.25em}
  .results .action{font-size:clamp(12px,3.24vw,18px);padding-inline:1.12em;flex:auto;min-height:3.5em}
  .results .action svg{display:none}
  .line-record{gap:.35em}
  .line-record>b{font-size:1.04em}

}
@media(max-aspect-ratio:11/10) and (max-height:700px){
  .results{gap:1.37vh;--cap:2.12vh}
  .results .run-id{font-size:.92em}
  .stats{margin:.5em 0 .9em}
  .line-record{padding:.88em 0}
  .personal p{margin:1em 0}
}
`
