export const hudStyles=`
.ready{background:linear-gradient(#15151a65,transparent 23%,transparent 44%,#14141b80 77%,#0d0d0fb5)}
.leader{position:absolute;top:var(--cap);left:50%;translate:-50% 0;
 display:flex;gap:.58em;align-items:center;background:#101116ae;padding:0 1.15em;font-weight:700;border-radius:2em;
 white-space:nowrap;min-height:clamp(38px,3.35vw,66px)}
.leader b{font:italic 900 1.18em var(--heavy);margin-left:.35em}
.leader .glyph{color:var(--line)}
@media(max-width:660px){
 .leader{font-size:.93em;top:calc(var(--cap) + 46px);min-height:35px}
}
@media(max-width:660px) and (max-height:425px){
 .ready:has(.leader) header b{display:none}
 .leader{top:var(--cap);left:41%;font-size:.8em}
}
.pace-toggle{position:absolute;top:var(--cap);left:50%;translate:-50% 0;
 min-height:clamp(38px,3.35vw,66px);padding:0 1em;white-space:nowrap;border-radius:2em;
 background:#12151cb8;font-weight:700}
.pace-toggle b{font-variant-numeric:tabular-nums;border-left:1px solid #fff7;padding-left:.8em;margin-left:.3em}
.pace-toggle .glyph:last-child{width:.83em}
.pace-toggle.enabled{color:var(--sea)}
.pace-toggle:hover,.pace-toggle.active{color:var(--ink);background:var(--paper)}
.pace-toggle.active{outline:3px solid var(--punch)}
#place:not([hidden]),#pace:not([hidden]){position:absolute;right:0;top:calc(100% + .55em);padding:.3em .68em;display:flex;gap:.45em;
 align-items:center;background:#12151ccb;color:#ffe1b3;white-space:nowrap;text-shadow:none}
#pace.ahead{color:var(--sea)}
#place:not([hidden]){font-size:.94em;font-weight:650;color:var(--paper);padding:.21em .8em .21em .6em;gap:.67em;
 clip-path:polygon(.33em 0,100% 0,calc(100% - .33em) 100%,0 100%)}
#place b{color:var(--pollen);font:italic 900 1.1em var(--heavy)}
#place.first b,#place.first span{color:var(--sea)}
@media(max-width:568px){#pursuit{display:none}}
@media(max-width:375px){#place:not([hidden]){display:none}}
@media(max-width:565px){
 .pace-toggle{font-size:.92em;top:calc(var(--cap) + 48px);min-height:34px}
}
@media(max-width:565px) and (max-height:410px){
 .pace-toggle{top:var(--cap);font-size:.82em}
 .ready:has(.pace-toggle) header b{display:none}
}
.get-set{margin:auto auto 2.8vh;display:flex;flex-direction:column;align-items:center;gap:3.2vh}
.get-set h2{color:var(--line);text-shadow:.04em .065em #15151690;text-align:center}
.ready-cue{font-weight:800;letter-spacing:.025em;text-shadow:0 1px 4px #171418,0 0 2em #1e1009;text-align:center;margin-bottom:.44em}
.get-set .action{min-width:11.7em}
.action kbd{margin-right:.55em;border:1.7px solid currentColor;vertical-align:middle;font-size:.7em}
.in-ride{
  position:absolute;inset:0;--x:clamp(18px,2.7vw,70px);--y:clamp(16px,4.6vh,72px);
  font-variant-numeric:tabular-nums;text-shadow:0 1px 4px #1e1009b8;
  background:radial-gradient(ellipse 36% 23% at 0 0,#17171b8a,transparent),
    radial-gradient(ellipse 28% 19% at 100% 0,#1514199c,transparent),
    radial-gradient(ellipse 27% 31% at 0% 100%,#15141991,transparent)
}
.approach,.ticker,.speed-box{position:absolute;z-index:2}
.approach,.ticker{top:var(--y);display:flex;align-items:center;gap:.85em}
.approach{left:var(--x)}
.ticker{right:var(--x);text-align:right;gap:1.1em}
.approach strong,.ticker strong,.speed-line strong,#move{font:italic 900 1.82em/1 var(--heavy);letter-spacing:-.04em}
.overline{display:flex;align-items:center;gap:.72em;margin-bottom:.28em;font-size:.88em;font-weight:750;text-transform:uppercase;letter-spacing:.065em}
#dist{border-left:1px solid #fff8;padding-left:.72em;letter-spacing:0;text-transform:none}
#terrain{width:3.16em;aspect-ratio:1;display:grid;place-items:center;background:var(--line);color:var(--ink);clip-path:polygon(13% 0,100% 0,87% 100%,0 100%)}
#terrain svg{width:62%;height:62%;stroke-width:2.45}
#terrain.turn-left svg{transform:scaleX(-1)}
#advice{position:absolute;top:calc(100% + .68em);background:#171514ba;font-weight:700;font-size:.97em;padding:.33em .77em;border-left:3px solid var(--line);white-space:nowrap}
#advice:empty{display:none}
#advice{max-width:calc(100vw - var(--x) * 2);width:max-content;white-space:normal}
#advice.urgent{background:#321309e6;color:#ffe099;border-color:var(--punch)}
#speed.fast{color:#ffe099}
.ticker .overline{justify-content:flex-end}
#points{font-size:2.15em}
.speed-box{left:var(--x);bottom:var(--y);display:grid;gap:.58em;width:9.5em}
.speed-line{display:flex;align-items:baseline;gap:.5em}
.speed-line strong{font-size:4.2em;line-height:.85;letter-spacing:-.07em}
.speed-line span{font-size:1.06em;font-weight:750;font-style:italic}
.meter{height:.32em;background:#131119a8;transform:skew(-21deg);position:relative}
#effort{display:block;transform-origin:left;background:var(--line);height:100%}
#target{position:absolute;top:-.21em;bottom:-.21em;background:var(--sea);box-shadow:0 0 0 1px #1516198f}
#loaded{position:absolute;left:0;bottom:calc(100% + .72em);background:#141217e6;color:var(--paper);padding:.36em .68em .5em;border-radius:2px;font-weight:700;min-width:7em}
#loaded i{position:absolute;left:0;bottom:0;transform-origin:left;width:100%;height:.26em;background:var(--pollen)}
.mobile #loaded{top:calc(100% + .65em);bottom:auto;font-size:1.3em}
.speed-box time{font-weight:650;font-size:1.15em;letter-spacing:.01em}
#combo{position:absolute;left:50%;top:13.4%;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;gap:.35em;width:max-content;max-width:75vw;text-align:center;text-wrap:balance}
#move{font-size:2.3em;text-shadow:.05em .07em .05em #28151088,0 0 .45em #141112ab}
#grade:not(:empty){font:bold italic 1.23em var(--heavy);letter-spacing:-.035em;background:var(--paper);color:var(--ink);text-shadow:none;padding:.22em .97em;clip-path:polygon(.4em 0,100% 0,calc(100% - .4em) 100%,0 100%)}
#grade.clean{background:var(--sea)}
#grade.heavy{background:var(--pollen)}
#grade.sketchy{background:var(--punch);color:white}
#grade.release{background:var(--pollen)}
@media(prefers-reduced-motion:no-preference){
 .in-ride:not(.still) #grade:is(.clean,.heavy,.sketchy){animation:land .27s ease-out}
 #points:is(.clean,.heavy,.sketchy){display:inline-block}
 .in-ride:not(.still) #points:is(.clean,.heavy,.sketchy){animation:credit .47s ease-out}
 #points.clean{--grade:var(--sea)}
 #points.heavy{--grade:var(--pollen)}
 #points.sketchy{--grade:#ff946d}
}
@keyframes land{from{scale:1.14;translate:0 3px}58%{scale:.96}to{scale:1;translate:0 0}}
@keyframes credit{0%,33%{scale:1.15;color:var(--grade)}to{scale:1;color:var(--paper)}}
.pad{--button:clamp(42px,min(6.4vw,13vh),82px);--gap:clamp(5px,1.2vh,12px);font-size:clamp(11px,1.62vw,19px);font-weight:750}
.pad button{border:1.4px solid #fff9;background:#1412158a;width:var(--button);height:var(--button);border-radius:50%;touch-action:none;text-shadow:0 1px 2px #0007}
.pad button.held{background:var(--punch);border-color:#fff;color:#fff}
.pad>div{position:absolute;bottom:var(--y);display:flex;gap:var(--gap)}
.pad .pad-left{left:var(--x);display:grid}
.movement{display:flex;gap:var(--gap)}
.movement button{font-size:1.65em;position:relative}
.movement button[data-swipe="1"]:after,.movement button[data-swipe="-1"]:after{
 content:"360° →";position:absolute;bottom:109%;left:50%;transform:translateX(-50%);
 font:800 12px var(--read);white-space:nowrap;background:var(--pollen);padding:.22em .55em;color:var(--ink);text-shadow:none
}
.movement button[data-swipe="-1"]:after{content:"← 360°"}
.pad button.steer{width:auto;border-radius:99px;justify-content:space-between;padding:0 1em;position:relative}
.pad .steer.held{background:#110d1180}
.steer i{position:absolute;width:calc(var(--button)*.83);height:83%;border-radius:50%;left:calc(50% + var(--steer,0)*36%);transform:translateX(-50%);background:#fff}
.held.steer i,.pad button.pedal{background:#fa4923d4}
.pad .pad-right{right:var(--x);display:grid;grid-template-columns:auto auto}
.pad .air-buttons{right:var(--x);bottom:calc(var(--y) + var(--button)*2 + var(--gap)*2)}
.pad button.pedal{grid-row:2;grid-column:2}
.pad .pad-right button[data-hold="front"]{grid-row:2;grid-column:1}
.pad button.pedal.held{background:#fff;color:var(--ink);text-shadow:none}
.mobile .speed-box{top:var(--y);bottom:auto;left:50%;transform:translateX(-50%);font-size:.58em}
.mobile .speed-box time{display:none}
.mobile #combo{top:24%}
:lang(zh-Hant) #move{letter-spacing:0;font-style:normal}
@media(max-height:550px),(max-width:820px){
  .in-ride{font-size:clamp(10px,1.56vw,14px)}
  #move{font-size:1.72em}
  .get-set .navigation{display:none}
  .mobile .tool{min-width:34px;height:34px}
}
@media(max-width:600px) and (orientation:portrait){
  .in-ride{--x:14px;--y:22px;font-size:11px}
  .ticker{gap:.45em}
  .approach{gap:.5em}
  .approach strong{font-size:1.48em}
  .overline{font-size:.83em}
  #combo,.mobile #combo{top:19%;max-width:96vw;text-align:center;white-space:normal}
  .mobile .speed-box{top:auto;bottom:calc(2 * var(--y) + 120px);left:calc(var(--x) + 3.56em);font-size:.77em}
  .mobile #loaded{top:auto;bottom:calc(100% + .72em)}
  .pad{--button:clamp(40px,11.2vw,58px);--gap:5px}
  .pad .air-buttons{flex-direction:column;align-items:flex-end}
  .get-set{margin-bottom:10vh}
}
@media(max-height:370px){.pad{--button:38px}.mobile #combo{top:20%}}
`
