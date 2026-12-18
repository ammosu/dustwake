export const styles=`
:root{
  --ink:#17191d;--paper:#fff8e8;--punch:#ff4b21;--pollen:#ffd241;--sea:#54e0d3;
  --edge:clamp(22px,4.55vw,110px);--cap:clamp(18px,4.4vh,60px);
  --read:"Segoe UI","Microsoft JhengHei",sans-serif;
  --heavy:"Arial Black","Microsoft JhengHei",sans-serif;
  --poster:Impact,"Arial Black","Microsoft JhengHei",sans-serif;
  font:500 clamp(14px,1.18vw,23px)/1.25 var(--read);color:var(--paper);
}
*{box-sizing:border-box}
body{margin:0;user-select:none;-webkit-user-select:none;touch-action:none;overscroll-behavior:none;overflow:hidden;background:var(--ink)}
button,input{font:inherit;color:inherit;-webkit-tap-highlight-color:transparent}
button{background:none;appearance:none;border:0;padding:0;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:.55em}
button:focus{outline:0}
button:focus-visible{outline:3px solid var(--pollen);outline-offset:5px}
button:disabled{opacity:.45;cursor:default}
button:not(:disabled):active{transform:translateY(2px)}
svg{display:block;flex:none}
.glyph{width:1.15em;height:1.15em}
h1,h2,h3,h4,p,ul,dl,dd{margin:0}
#world{position:fixed;inset:0;width:100%;height:100%;touch-action:none}
#interface{position:fixed;inset:0;pointer-events:none;isolation:isolate}
#interface button,#interface input,#interface [data-hold],#interface [data-scroll]{pointer-events:auto}
.page{position:absolute;inset:0;display:flex;flex-direction:column;padding:var(--cap) var(--edge)}
.page>header,.page>footer{display:flex;align-items:center;justify-content:space-between;flex:none;gap:1em}
.title-page{background:linear-gradient(90deg,rgba(14,13,16,.78),rgba(14,13,16,.58) 19%,rgba(14,13,16,.1) 52%,transparent 70%),
  linear-gradient(0deg,#11101770,transparent 28%,transparent 75%,#13172249)}
.event-id,.tools,.brand,.place,.navigation{display:flex;align-items:center}
.event-id{gap:1.3em}
.brand{font:bold italic 1.46em/1 var(--heavy);letter-spacing:-.055em;text-transform:uppercase;gap:.26em;color:var(--paper)}
.brand svg{width:1.22em;color:var(--punch)}
.place{font-weight:650;gap:.45em;border-left:1px solid #fff7;padding:.12em 0 .14em 1.24em}
.place svg{width:1em}
.tools{gap:clamp(6px,.67vw,18px)}
.tool,.language{height:clamp(38px,3.35vw,66px);min-width:clamp(38px,3.35vw,66px);border-radius:50%;background:#12151cb0;transition:background .18s,color .18s}
.tool .glyph{width:49%;height:49%}
.language{font-size:.93em;padding:0 1.11em;font-weight:700;border-radius:3em;white-space:nowrap}
.ready .tools button.active{color:var(--ink);background:var(--paper);outline:3px solid var(--punch)}
.tool:hover,.language:hover{color:var(--ink);background:var(--paper)}
.title-block{margin:auto 0;display:flex;flex-direction:column;align-items:flex-start;gap:clamp(26px,6.6vh,90px)}
.title-block h1{width:min(44.5vw,82vh);margin-left:-.8vw;filter:drop-shadow(0 .09em .27em rgba(0,0,0,.23))}
.wordmark{display:block;width:100%;overflow:visible}
.menu{display:flex;flex-direction:column;align-items:flex-start;gap:clamp(4px,.64vh,12px)}
.menu-item{
 position:relative;isolation:isolate;justify-content:flex-start;
 font:italic 850 clamp(21px,min(2.08vw,4.5vh),48px)/1 var(--heavy);letter-spacing:-.045em;
 width:12.6em;min-height:2.32em;gap:.62em;padding:0 .99em;
 transition:padding .15s,transform .16s;
}
.menu-item:before{content:"";position:absolute;inset:0;background:var(--punch);z-index:-1;clip-path:polygon(3.6% 0,100% 0,96.4% 100%,0 100%);transform:scaleX(0);transform-origin:left;transition:transform .16s ease-out}
.menu-item .glyph{width:.94em;height:.94em}
.menu-item .glyph:last-child{width:.68em;height:.68em;stroke-width:3;margin-left:auto;visibility:hidden}
.menu-item.active:before,.menu-item:focus-visible:before{transform:scaleX(1)}
.menu-item.active .glyph:last-child,.menu-item:focus-visible .glyph:last-child{visibility:visible}
.menu-item.active{padding-left:1.19em}
.menu-item:hover:not(.active){text-shadow:0 0 .65em #fff9}
.navigation{gap:.55em;font-weight:600;font-size:.92em}
kbd{font:700 .91em/1 var(--read);padding:.38em .54em;border:1px solid #fff9;border-radius:4px;display:inline-flex;align-items:center;justify-content:center;min-width:1.8em}
.navigation kbd:not(:first-child){margin-left:1.12em}
.page>footer{min-height:2.15em}
:lang(zh-Hant) .menu-item{letter-spacing:.02em;font-style:normal}
@media(max-aspect-ratio:11/10){
  .title-page{background:linear-gradient(0deg,#0a0a11ca,#100e1733 68%,#100e1766)}
  .title-block{margin-top:auto;margin-bottom:7vh;gap:4.5vh}
  .title-block h1{width:min(70vw,64vh)}
  .menu-item{font-size:clamp(20px,3.1vh,32px)}
  .title-page .place{display:none}
}
@media(max-width:600px){
  :root{--edge:5vw;--cap:3.25vh}
  .event-id{gap:10px}
  .brand{font-size:1.16em}
  .title-block h1{width:89vw}
  .menu-item{width:min(85vw,14em)}
  .navigation{font-size:.84em}
}
@media(max-aspect-ratio:9/10){
  .title-page{background:linear-gradient(0deg,#0b0c11df,#100e1740 35%,transparent 55%,#100e1755)}
  .title-block{margin-bottom:3.45vh}
  .title-block h1{position:absolute;top:max(11.3vh,calc(var(--cap) + 3.9rem));left:50%;transform:translateX(-50%);margin:0;width:min(86vw,46vh)}
  .title-block .menu-item{font-size:clamp(18px,2.72vh,33px);min-height:2.19em}
}
@media(max-height:530px) and (orientation:landscape){
  :root{--edge:4vw;--cap:3.3vh}
  .title-block{gap:4vh}
  .title-block h1{width:min(50vw,70vh)}
  .menu{gap:1px}
  .menu-item{font-size:clamp(16px,4.7vh,24px);min-height:2.15em}
  .title-page footer{display:none}
  .brand{font-size:1.17em}
}
@media(min-aspect-ratio:901/1000) and (max-aspect-ratio:135/100){
  .title-page{background:linear-gradient(90deg,#080812ad,#0b0c1140 48%,transparent 79%),linear-gradient(0deg,#11101770,transparent 23%,transparent 82%,#13172255)}
  .title-block{margin:auto 0;gap:5vh}
  .title-block h1{width:47vw}
  .title-block .menu-item{font-size:clamp(15px,3.55vw,32px);width:12.6em}
}
@media(prefers-reduced-motion:reduce){*,*:before,*:after{transition:none!important;animation:none!important}}
`
export const routeStyles=`
h2,h3{font:italic 900 clamp(28px,min(4.4vw,8.25vh),92px)/1.02 var(--heavy);letter-spacing:-.065em}
h3{font-size:clamp(21px,min(2.35vw,4.1vh),42px);letter-spacing:-.04em}
:lang(zh-Hant) :is(h2,h3){letter-spacing:.025em;font-style:normal}
.action{
  font:italic 900 clamp(17px,min(1.65vw,3.35vh),33px)/1 var(--heavy);letter-spacing:-.025em;
  background:var(--punch);color:#fff;min-height:2.68em;padding:.75em 1.58em .75em 1.4em;
  clip-path:polygon(.53em 0,100% 0,calc(100% - .53em) 100%,0 100%);
  transition:background .12s,color .12s;
}
.action svg{order:1;width:.9em;height:.9em;stroke-width:3}
.action:hover,.action:focus-visible,.action.active{background:var(--paper);color:var(--ink)}
.action.alt{background:#1a191caa;box-shadow:inset 0 0 0 1px #fff8}
.action.alt:hover,.action.alt:focus-visible,.action.alt.active{background:var(--paper)}
.page.select-page{background:linear-gradient(90deg,#11151afa 0%,#14151ae0 26%,#181517a0 42%,#27191120 72%),linear-gradient(0deg,#15131799,transparent 26%,transparent 74%,#1e151b72)}
.select-page header,.select-page footer{z-index:2}
.choose{display:flex;flex-direction:column;align-items:stretch;gap:clamp(14px,3.4vh,44px);width:36vw;margin:auto 0}
.choose h2{white-space:nowrap}
.routes{display:grid;gap:.14em}
.route{position:relative;gap:.76em;min-height:clamp(48px,8.25vh,114px);padding:.15em 1.2em .15em .86em;isolation:isolate}
.route:before{content:"";position:absolute;z-index:-1;inset:0;clip-path:polygon(2.8% 0,100% 0,97.2% 100%,0 100%);background:var(--route);opacity:0}
.route:not(.active):hover:before{opacity:.25}
.route.active{color:var(--ink)}
.route.active:before{opacity:1}
.route strong{font:italic 900 clamp(18px,min(2.18vw,4.4vh),46px)/1 var(--heavy);letter-spacing:-.055em}
.route span{margin-left:auto;font-size:.97em;font-weight:700;padding-left:.48em}
.route>.glyph{width:1em;stroke-width:3}
.route:not(.active)>.glyph{visibility:hidden}
.rank{width:2em;display:flex;align-items:flex-end;justify-content:flex-start;gap:.19em;transform:skew(-12deg);color:var(--route)}
.rank>i{background:currentColor;width:.39em;height:.86em}
.rank>i:nth-child(2){height:1.12em}
.rank>i:nth-child(3){height:1.44em}
.active>.rank{color:var(--ink)}
.route-info{padding:0 .35em}
.route-info>div,.format,.best{display:flex;gap:.8em;align-items:center}
.route-info>div{font-size:.92em}
.route-info>div i{width:.28em;height:.28em;background:currentColor;border-radius:50%}
.route-info p{margin-top:.64em;max-width:28em;line-height:1.42;color:#f6e9dc;min-height:2.84em}
.best{font-weight:800;margin-left:auto;gap:.4em}
.best .glyph:first-child{color:var(--pollen)}
.best .glyph:not(:first-child){margin-left:.48em}
.format{font-weight:600;padding-left:.32em}
.format .glyph{color:var(--punch)}
.stepper{display:flex;align-items:center;gap:1em;justify-content:space-between;background:#100f1166;padding:.45em .75em}
.stepper div{display:grid;gap:.08em;text-align:center}
.stepper b{font:italic 900 1.32em var(--heavy);letter-spacing:-.045em}
.stepper small{opacity:.82}
.stepper button{width:2.45em;height:2.45em}
.stepper button:hover{color:var(--punch)}
.stepper .glyph{stroke-width:3}
.survey{position:absolute;inset:0;z-index:1}
.survey>svg{pointer-events:auto}
.choose{position:relative;z-index:2}
.survey .trace{opacity:.51}
.survey .trace.chosen{opacity:1}
.trace .halo{stroke:#160f0cd9;stroke-width:6}
.trace.chosen .halo{stroke-width:8}
.trace .road{stroke:var(--trace);stroke-width:2.8}
.trace.chosen .road{stroke-width:4.5}
.trace .hitbox{stroke:transparent;stroke-width:16;cursor:pointer;pointer-events:stroke}
.trace:hover{opacity:1}
.mark[data-action],.survey-pin[data-action]{cursor:pointer;pointer-events:auto}
.mark[data-action]:hover{stroke-width:6;stroke:var(--paper)}
.survey-pin{position:absolute;white-space:nowrap;font:800 .91em var(--read);background:#1a1617dc;transform:translateY(-50%);padding:.33em .68em}
.survey-pin.east{margin-left:2.4em}
.callout.selected{color:var(--line)}
.survey-pin.west{transform:translate(-100%,-50%);margin-left:-2.4em}
.callout:before{content:"";width:1.6em;border-top:1px solid #fffd;position:absolute;top:50%}
.east:before{right:100%}.west:before{left:100%}
.survey-pin.summit,.survey-pin.finish{background:var(--paper);color:var(--ink);font:italic 900 1.02em var(--heavy);letter-spacing:-.04em;transform:translate(-50%,-100%);padding:.4em .8em}
.survey-pin.summit{transform:translate(-50%,0)}
@media(max-height:600px) and (orientation:landscape){
  .choose{gap:2.1vh;width:39vw}
  .choose h2{font-size:clamp(21px,6.7vh,40px)}
  .route{min-height:9vh;gap:.4em}
  .route span{font-size:.85em}
  .route-info p,.format{display:none}
  .route-info>div{font-size:.84em}
  .stepper{padding:0}
  .stepper small{display:none}
  .stepper b{font-size:1em}
  .action{min-height:2em;padding-block:.54em}
}
@media(max-aspect-ratio:106/100){
  .page.select-page{background:linear-gradient(0deg,#101216 25%,#171618d1 49%,#17161800 68%,#120c0c7d)}
  .choose{margin:auto auto 1.7vh;width:min(90vw,540px);gap:1.48vh;z-index:2}
  .choose h2{font-size:clamp(24px,3.8vh,46px)}
  .route{min-height:6.1vh}
  .route strong{font-size:clamp(18px,2.65vh,34px)}
  .route-info p{margin-top:.24em}
  .select-page footer{justify-content:center}
  .select-page .navigation,.select-page .place,.format{display:none}
  .stepper{padding:.18em .4em}
  .stepper div{display:flex;align-items:center;gap:.5em}
  .stepper b{font-size:1em}
  .select-page .action{width:min(90vw,540px)}
  .survey-pin{font-size:.82em}
  .callout{display:none}
}
@media(max-aspect-ratio:106/100) and (max-height:760px){.route-info p{display:none}}
@media(max-width:375px){
  .select-page .brand{font-size:.98em}
  .select-page .language{padding:0 .6em}
  .select-page header{gap:.3em}
  .route-info>div{font-size:.82em;gap:.42em}
}
@media(max-height:600px),(max-aspect-ratio:106/100){
  .select-page .format.second{display:flex;font-size:.9em}
}
`
export const panelStyles=`
.sheet{background:linear-gradient(90deg,#101214f9 25%,#100f11d4 55%,#15111655);gap:3vh;--sheet:min(40vw,67vh)}
.sheet.wide{background:#101114e8}
.sheet>.option-list,.bindings{flex:1;min-height:0;overflow-y:auto;touch-action:pan-y;scrollbar-width:thin;scrollbar-color:var(--punch) #fff1}
.sheet :is(.option-list,.bindings) *{touch-action:pan-y}
.option-list{width:max(var(--sheet),390px);max-width:100%;display:flex;flex-direction:column}
.option{display:flex;align-items:center;flex:1;min-height:36px;background:#fff0;border-bottom:1px solid #ffead626;gap:.45em}
.option [data-nav]{flex:1;justify-content:flex-start;text-align:left;height:100%;font-weight:650;padding-left:.82em}
.option>button:not([data-nav]){width:2.2em;height:100%}
.option>.glyph{margin-right:.52em}
.option:has(.active){background:var(--paper);color:var(--ink)}
.option button:hover{color:var(--punch)}
.option>span{min-width:5.7em;text-align:center;font:900 1em var(--heavy);letter-spacing:-.045em}
.bindings{display:flex;align-items:flex-start;gap:5vw}
.keys{display:grid;grid-template-columns:1.65fr 1fr 1.15fr 1fr;flex:2;white-space:nowrap}
.keys>*{border-bottom:1px solid #fff3;padding:.345em .45em}
.keys b{color:var(--pollen)}
.keys span:nth-child(4n+1){font-weight:700}
@media(min-width:921px){
  .keys{height:100%;max-height:37em;grid-auto-rows:minmax(1.48em,1fr)}
  .keys>*{display:flex;align-items:center;padding-block:0}
}
@media(max-width:375px){
  .keys{white-space:normal}
  .keys>*{padding-inline:.23em}
}
.bindings aside{flex:1;line-height:1.56;max-width:32em}
.bindings p+p{margin-top:1.1em}
.sheet footer{width:max(var(--sheet),390px);max-width:100%}
.aside-menu{background:linear-gradient(90deg,#101115e8,#101115ae 35%,#0e0e1211),linear-gradient(#100e1361,transparent 30%)}
.aside-menu header{font-weight:700}
.profile{position:absolute;right:var(--edge);top:50%;transform:translateY(-50%);width:min(34vw,67vh,34em);min-width:310px;font-size:clamp(13px,min(1.27vw,2.35vh),29px);line-height:1.26;font-weight:600;font-variant-numeric:tabular-nums}
.profile:before{content:"";position:absolute;inset:-22vh calc(-1 * var(--edge)) -22vh -23vw;z-index:-1;background:linear-gradient(270deg,#100f15ee,#100f15a6 62%,transparent);mask-image:linear-gradient(0deg,transparent,#000 20% 80%,transparent)}
.progress-label,.profile-data,.route-note{display:flex;align-items:center;justify-content:space-between}
.progress-label{font:italic 1.6em/1 var(--heavy);letter-spacing:-.045em}
.progress-label b,.elevation,.route-note .glyph{color:var(--tint)}
.elevation{width:104%;margin:.72em -2% .38em}
.profile-data{padding-bottom:1.15em;gap:.35em}
.profile-data span,.route-note small{color:#e3dfd6;font-size:.93em}
.profile-data b{color:var(--paper);font-size:1.12em;margin-left:.23em}
.route-note{border-top:1px solid #fff5;padding:.85em 0;gap:.78em;align-items:flex-start}
.route-note .glyph{width:1.55em;height:1.55em}
.route-note.left .glyph{transform:scaleX(-1)}
.route-note div{flex:1}
.route-note b{font:italic 1.16em/1.35 var(--heavy);letter-spacing:-.025em}
.route-note small{display:block;margin-top:.18em;min-height:1.28em}
.route-note strong{white-space:nowrap;line-height:1.55}
@media(max-width:790px),(max-height:495px){
 .profile{min-width:0;width:38vw;font-size:clamp(11.5px,min(1.85vw,3.3vh),16px)}
 .route-note{padding:.53em 0;gap:.45em}
 .profile-data{padding-bottom:.65em}
 .elevation{margin-top:.29em}
}
@media(max-width:660px),(max-height:350px){.profile{display:none}}
.aside-menu .menu-item[data-action="retry"]{width:min(15.5em,92vw)}
.aside-menu main{margin:auto 0;display:flex;flex-direction:column;gap:3.6vh}
.aside-menu .menu-item{font-size:clamp(18px,min(1.78vw,3.5vh),40px)}
.skip-row{display:flex;gap:2em;padding-left:.65em}
.skip-row button{font-weight:700;min-height:2.45em}
.skip-row button:hover,.skip-row button.active{color:var(--pollen)}
@media(max-width:920px){
  .bindings{display:block}
  .bindings aside{margin-top:1.25em;max-width:unset}
  .keys{font-size:clamp(11px,3.3vw,15px)}
}
@media(max-width:600px) and (orientation:portrait){
  .sheet .brand{display:none}
  .sheet .navigation{display:none}
  .sheet{background:#101215dd}
  .aside-menu header{font-size:.89em}
  .aside-menu .menu-item{min-height:3.1em}
  .aside-menu .menu{gap:.55vh}
}
@media(max-height:530px) and (orientation:landscape){
  .aside-menu footer,.aside-menu:not(.wreck) h2{display:none}
  .aside-menu main{gap:1vh}
  .aside-menu .menu-item{font-size:clamp(14px,4.65vh,20px)}
}
`
