export const kitStyles=`
.prize{margin-left:auto;line-height:1.16;padding:.48em 1.17em;font-size:.92em;
  background:#fff1;border:1px solid #fff5;gap:.8em}
.prize span{display:grid;gap:.17em;text-align:left}
.prize .jersey{height:2.15em}
.prize b{color:var(--pollen)}
.prize .jersey+.jersey{margin-left:-1.18em}
.prize.active,.prize:hover{background:var(--paper);color:var(--ink)}
.prize.active b,.prize:hover b{color:var(--ink)}
@media(max-width:720px){
 .results:has(.prize) .place{display:none}
 .results:has(.prize) header{gap:.34em}
 .prize{font-size:11px;padding:.39em .57em;gap:.5em}
 .prize b{font-size:.91em}
 .prize .jersey+.jersey{display:none}
}
@media(max-width:370px){
 .prize>.glyph,.prize .jersey{display:none}
}
.kit-entry{position:absolute;bottom:var(--cap);right:var(--edge);font-weight:700;gap:.68em;padding:.75em 1.25em;
  background:#151820cb;clip-path:polygon(.55em 0,100% 0,calc(100% - .55em) 100%,0 100%)}
.kit-entry .jersey{height:1.56em}
.kit-entry b{font:900 italic .92em/1 var(--heavy);opacity:.86}
.kit-entry.active,.kit-entry:hover,.kit-entry:focus-visible{color:var(--ink);background:var(--paper)}
.title-page .tools .active{background:var(--paper);color:var(--ink);outline:3px solid var(--punch)}
.kits{background:linear-gradient(90deg,#101017ee,#18151ae0 21%,#18151ab5 32%,#20192014 56%,transparent 74%),
  linear-gradient(0deg,#15111496,transparent 17%,transparent 82%,#14151836)}
.kits .orbit{position:absolute;inset:0;z-index:-1;pointer-events:auto;cursor:grab}
.kits .orbit:active{cursor:grabbing}
.locker-count{display:flex;align-items:center;gap:.75em;font-weight:650;text-shadow:0 1px .3em #151417a8}
.locker-count b{font:italic 900 1.35em/1 var(--heavy);letter-spacing:-.04em}
.kits main{margin:auto 0;width:min(34vw,28em);display:flex;flex-direction:column;gap:2.35vh}
.kits h2{font-size:clamp(29px,min(4.65vw,7.6vh),96px)}
.rack{display:grid;gap:.32vh}
.swatch{width:100%;position:relative;isolation:isolate;min-height:clamp(42px,7.05vh,100px);justify-content:flex-start;
  padding:0 1.05em;gap:.96em;font:900 italic clamp(16px,min(1.84vw,3.45vh),39px)/1 var(--heavy);letter-spacing:-.04em}
.swatch:before{content:"";position:absolute;inset:0;z-index:-1;clip-path:polygon(.49em 0,100% 0,calc(100% - .49em) 100%,0 100%)}
.swatch:hover:before{background:#ffffff1c}
.swatch.chosen{color:var(--ink)}
.swatch.chosen:before{background:var(--paper);border-left:.6em solid var(--dye)}
.swatch .jersey{width:1.92em;filter:drop-shadow(1px 1px 1px #110b0b50)}
.swatch .glyph{width:.9em;margin-left:auto}
.kits .description{min-height:4em;font-weight:600;line-height:1.45}
.description h3{display:none}
.kit-marks{display:flex;align-items:center;gap:1.42em;margin-top:.55em}
.kit-marks span{display:inline-flex;align-items:center;gap:.37em}
.kit-marks b{color:var(--pollen)}
.kits .turn{display:flex;align-items:center;gap:1.13em;margin-inline:auto}
.kits .turn span{display:flex;align-items:center;gap:.45em;font-weight:700;text-shadow:0 1px 4px #18141a}
.kits .turn span svg{width:1.55em;height:1.55em}
.kits .turn{position:absolute;bottom:var(--cap);left:68.5%;transform:translateX(-50%)}
.kits .kit-apply{min-width:10.75em}
.kit-apply:disabled{opacity:1;background:#ffffff23}
.kit-apply:disabled svg{width:1.16em;height:1.16em}
:lang(zh-Hant) .swatch{letter-spacing:0}
@media(max-height:580px) and (min-aspect-ratio:11/10){
  .kit-entry{font-size:12px}
  .kits{--cap:3.4vh}
  .kits main{gap:1.2vh;width:40vw}
  .kits h2{font-size:7.2vh}
  .swatch{font-size:clamp(13px,4vh,20px);min-height:7.7vh}
  .swatch .jersey{width:1.54em}
  .kits .description{font-size:clamp(11px,2.95vh,14px);min-height:3.88em}
  .kit-marks{margin-top:.17em}
  .kits .tool{min-width:32px;height:32px}
  .kits .kit-apply{font-size:14px;min-height:2.4em;padding-block:.48em}
}
@media(max-aspect-ratio:11/10){
  .kits{background:linear-gradient(0deg,#141518 2%,#141518ee 31%,transparent 52%,transparent 82%,#14151859)}
  .kits main{margin:auto 0 0;width:100%;gap:1.6vh}
  .kits h2{position:absolute;left:var(--edge);top:calc(var(--cap) + 46px);font-size:clamp(23px,min(7vw,3.8vh),40px)}
  .locker-count{font-size:.88em}
  .rack{display:flex;gap:1.45vw}
  .swatch{width:16%;height:clamp(48px,8.9vh,96px);padding:0;justify-content:center}
  .swatch:not(.chosen):before{background:#191b20cc}
  .swatch .jersey{width:clamp(30px,10vw,68px)}
  .swatch span{display:none}
  .swatch .glyph{position:absolute;right:11%;bottom:6%;width:.73em;height:.73em}
  .kits .description{font-size:clamp(12px,min(3.6vw,2vh),19px);min-height:15.8vh}
  .description h3{display:block;margin:.24em 0 .32em;font-size:clamp(22px,3.8vh,48px)}
  .kits .turn{position:static;transform:none;margin:0;gap:.42em}
  .kits .turn span{font-size:.86em}
  .kits .turn span svg{display:none}
  .kits .kit-apply{min-width:37vw;font-size:clamp(14px,4.1vw,22px)}
  .title-page .kit-entry{font-size:12px;bottom:calc(var(--cap) - .4em)}
}
@media(max-width:490px) and (max-aspect-ratio:11/10){
  .title-page .kit-entry b{display:none}
  .title-page .navigation{font-size:10px;gap:.36em}
  .title-page .navigation kbd:not(:first-child){margin-left:.35em}
}
`

