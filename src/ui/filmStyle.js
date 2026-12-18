export const filmStyles=`
.reveal{position:absolute;inset:0}
.replay{justify-content:space-between;background:linear-gradient(#11141980,transparent 22%,transparent 62%,#10101536 72%,#101017da)}
.replay header .event-id>b{padding:.39em .97em;text-transform:uppercase;background:var(--punch);font:900 italic 1.03em var(--heavy);letter-spacing:-.02em}
.replay header .event-id{font-weight:700;gap:1.1em;text-shadow:0 1px .59em #111}
#film-readout{position:absolute;left:var(--edge);top:calc(var(--cap) + max(45px,4.25vw));display:flex;align-items:center;gap:1.17em;padding:.59em 1.06em .7em;background:#0c1018ca;font-weight:650;font-size:.89em;clip-path:polygon(.49em 0,100% 0,calc(100% - .49em) 100%,0 100%)}
#film-readout[hidden]{display:none}
#film-readout strong{font-style:italic;white-space:nowrap}
#film-readout b{font:italic 1.76em/1 var(--heavy);font-variant-numeric:tabular-nums}
#film-readout span{position:relative;min-width:3.35em;padding-bottom:.52em}
#film-readout span:before,#film-readout i{content:"";display:block;position:absolute;inset:auto 0 0;height:.3em;background:#fffa;transform-origin:left}
#film-readout i{background:var(--sea)}
#film-readout span:nth-of-type(2) i{background:var(--punch)}
#film-readout span:nth-of-type(3) i{background:var(--pollen)}
@media(max-width:680px){#film-readout{display:none}}
#practice-clip{gap:.54em;min-height:2.76em;padding:.38em .96em;background:#10131cbb;font-weight:650;clip-path:polygon(.42em 0,100% 0,calc(100% - .42em) 100%,0 100%)}
#practice-clip[hidden]{display:none}
#practice-clip kbd{font-size:.84em;border:1px solid currentColor;padding:.16em .32em}
#practice-clip b{font-style:italic;color:var(--pollen)}
#practice-clip:hover{background:var(--ink)}
#slow{color:var(--pollen);font:bold italic 1.35em var(--heavy)}
.replay footer,.film-track,.film-controls,.film-modes{display:flex;align-items:center}
.replay footer{gap:1.4em}
.film-controls{gap:.22em}
.film-controls .tool:not(:hover){background:transparent}
.film-controls .tool[data-action=pause]{background:var(--paper);color:var(--ink)}
.film-controls .tool[data-action=pause]:hover{background:var(--pollen)}
.film-controls .tool[data-action=pause] svg{fill:currentColor}
.replay .best-move svg{fill:var(--pollen);stroke:var(--pollen);filter:drop-shadow(0 1px 3px #1115)}
.film-controls .best-move:hover svg{fill:var(--ink);stroke:var(--ink);filter:none}
.film-modes{gap:.8em}
.film-modes button{font-weight:700;min-height:2.8em;gap:.42em}
.film-modes button:hover{color:var(--pollen)}
.camera-mode{min-width:7em}
.rate{min-width:5.1em}
.film-modes svg{width:1.48em;height:1.48em}
.film-track{flex:1;gap:1.18em;min-width:4em}
.replay #time{font-variant-numeric:tabular-nums;min-width:3.2em;text-align:right}
.seek{position:relative;flex:1}
#transport{display:block;appearance:none;background:transparent;min-width:36px;height:2.75em;cursor:pointer;margin:0;width:100%;touch-action:none}
#transport::-webkit-slider-runnable-track{height:.3em;background:linear-gradient(to right,var(--punch) var(--pct),#fff6 var(--pct))}
#transport::-moz-range-track{height:.3em;background:linear-gradient(to right,var(--punch) var(--pct),#fff6 var(--pct))}
#transport::-webkit-slider-thumb{appearance:none;margin-top:-.4em;background:var(--paper);width:1.1em;height:1.1em;border-radius:100%;box-shadow:0 1px 5px #1117}
#transport::-moz-range-thumb{background:var(--paper);width:1.1em;height:1.1em;border-radius:100%;border:0;box-shadow:0 1px 5px #1117}
.seek-points{position:absolute;left:.55em;right:.55em;bottom:50%}
.seek-mark{position:absolute;width:clamp(14px,5%,34px);height:1.65em;bottom:.81em;translate:-50% 0}
.seek-mark:after{content:'';position:absolute;bottom:.28em;width:.53em;height:.53em;background:var(--paper);rotate:45deg;box-shadow:1px 1px 2px #0004}
.seek-mark.best-move:after{width:.74em;height:.74em;background:var(--pollen)}
.seek-mark.miss:after{background:var(--punch)}
.seek-mark.now:after,.seek-mark:hover:after,.seek-mark:focus-visible:after{outline:1px solid var(--paper);outline-offset:.23em}
.seek-mark span{position:absolute;bottom:1.81em;white-space:nowrap;padding:.36em .72em;font-weight:700;background:var(--ink);visibility:hidden}
.seek-mark:first-child span{left:-1em}
.seek-mark:last-child span{right:-1em}
.seek-mark:hover span,.seek-mark:focus-visible span{visibility:visible}
#shot-caption{margin:0 0 2.5em .62em;text-shadow:0 2px .45em #100b09f0}
#shot-caption:empty{display:none}
#shot-caption div{display:flex;align-items:center;gap:.9em;font-weight:650}
#shot-caption b{text-transform:uppercase;letter-spacing:.065em;font-weight:800}
#shot-caption span{border-left:1px solid #fff9;padding-left:.9em}
#shot-caption strong{color:var(--pollen)}
#shot-caption svg{fill:var(--pollen);stroke:var(--pollen);margin-right:-.39em}
#shot-caption h3{font:italic 900 clamp(22px,2.22vw,52px)/1.25 var(--heavy);letter-spacing:-.025em;margin-top:.22em}
@media(max-width:900px){
  .replay{--edge:3.2vw;--cap:3.25vh}
  .replay footer,.film-track{gap:.8em}
  .film-controls{gap:0}
  .film-modes{gap:.36em}
  .film-modes button{min-width:4em;gap:.25em}
  .camera-mode span{display:none}
}
@media(max-width:680px){
  #practice-clip{position:absolute;right:var(--edge);top:calc(var(--cap) + 43px);font-size:.93em}
  .replay footer{display:grid;grid-template-columns:1fr auto;gap:0 .4em}
  .film-track{grid-area:1/1/2/3}
  #shot-caption{margin:0 0 1.7em .3em}
  .film-modes .camera-mode{min-width:2.8em}
}
@media(max-width:450px){
  #shot-caption{font-size:clamp(11px,3.15vw,14px)}
  #shot-caption div{gap:.6em}
  #shot-caption span{padding-left:.6em}
  .replay header .event-id{gap:.58em;font-size:.91em}
  .seek-mark span{font-size:.87em}
}
@media(max-height:480px) and (orientation:landscape){
  #shot-caption{font-size:.85em;margin-bottom:1.34em}
  #shot-caption h3{font-size:1.52em}
  .replay .tool{height:34px;min-width:34px}
}
`
