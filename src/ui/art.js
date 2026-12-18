import {random} from '../math.js'
import {KITS} from '../kits.js'

const cuts={
  F:[61,'M0 0H61V21H25V41H55V61H25V100H0Z'],
  R:[70,'M0 0H54L68 14V46L56 59L71 100H45L33 64H25V100H0ZM25 20V44H39L44 39V24L40 20Z'],
  E:[61,'M0 0H61V21H25V39H55V59H25V79H61V100H0Z'],
  I:[25,'M0 0H25V100H0Z'],
  D:[69,'M0 0H53L69 16V84L53 100H0ZM25 21V79H39L44 74V26L39 21Z'],
  S:[67,'M13 0H53L67 14V32H43V24L39 20H28L24 24V34L29 38L56 45L67 56V86L53 100H13L0 87V67H24V76L28 80H39L43 76V66L39 62L11 55L0 44V13Z'],
  C:[67,'M15 0H53L67 14V36H42V25L38 21H29L25 25V75L29 79H38L42 75V63H67V86L53 100H15L0 85V15Z'],
  N:[72,'M0 0H24L49 50V0H72V100H48L23 50V100H0Z'],
  T:[65,'M0 0H65V22H45V100H20V22H0Z']
}

function word(text,y,width){
  let offset=0,s=''
  for(const ch of text){
    const [advance,path]=cuts[ch]
    s+='<path transform="translate('+offset+' 0)" d="'+path+'"/>'
    offset+=advance+5
  }
  return '<g fill-rule="evenodd" transform="translate(0 '+y+') scale('+(width/(offset-5))+' 1)">'+s+'</g>'
}

function wordmark(){
  const rng=random(58237)
  let grit=''
  for(let k=0;k<1620;k++){
    const x=Math.round(rng()*565),y=Math.round(rng()*210)
    const w=Math.round((.35+Math.pow(rng(),6)*4)*10)/10
    const h=Math.round((.35+rng()*1.9)*10)/10
    grit+='M'+x+' '+y+'l'+w+' -'+h+' -.5 '+h+'z'
  }
  for(let k=0;k<52;k++){
    const x=rng()*530|0,y=rng()*205|0,w=2+(rng()*28|0)
    grit+='M'+x+' '+y+'l'+w+' -2 -'+(w*.7|0)+' 3z'
  }
  return `<svg class="wordmark" viewBox="0 0 563 209" role="img" aria-label="Freeride Descent">
    <defs><mask id="ink-wear" maskUnits="userSpaceOnUse" x="0" y="0" width="580" height="220">
      <rect width="580" height="220" fill="white"/><path fill="black" d="${grit}"/>
    </mask></defs>
    <g mask="url(#ink-wear)" fill="currentColor">
    <g transform="translate(43 1) skewX(-11.5)">${word('FREERIDE',0,518)}${word('DESCENT',107,518)}</g>
    </g></svg>`
}
export const titleArt=wordmark()
export const crest=`<svg viewBox="0 0 100 100" fill="currentColor" aria-hidden="true"><path d="M0 96L66 2H92L46 65L100 23L73 96H50L62 71L27 96ZM1 68L26 13H46Z"/></svg>`
const paths={
  ghost:'M5 21V10a7 7 0 0 1 14 0v11l-3.5-3-3.5 3-3.5-3-3.5 3ZM10 10v2m4-2v2',
  lock:'M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3M12 14v3',
  spin:'M4 16c-3-2-2-5 2-6 4-1.6 10-1.6 14 .4 4 2 1 6-4 7M6 13l-2 4 5 1M12 4v9',
  head:'M4 19V11a8 8 0 0 1 16 0v4H9L6 19H4ZM10 19h10v-4M13 11h7M16 7l6-1',
  volume:'M4 9h4l5-4v14l-5-4H4zM16.5 9a5 5 0 0 1 0 6m2.8-9a9 9 0 0 1 0 12',
  muted:'M3 9h4l5-4v14l-5-4H3zM16 10l5 5m0-5-5 5',
  settings:'M6 5h12l4 7-4 7H6l-4-7 4-7ZM12 9a3 3 0 1 1 0 6 3 3 0 1 1 0-6Z',
  sliders:'M3 5h5m4 0h9M8 3v4h4V3H8ZM3 12h11m4 0h3m-7-2v4h4v-4ZM3 19h3m4 0h11M6 17v4h4v-4Z',
  back:'M20 12H4m7-7-7 7 7 7',
  next:'M8 4l8 8-8 8',
  prev:'M16 4l-8 8 8 8',
  flag:'M5 21V4l5-1 6 2 5-1v10l-5 1-6-2-5 1M10 3v10m6-8v10',
  mountains:'M1 19l8-14 5 9 3-5 6 10H1ZM6 11l3 1 2-2',
  ride:'M1 17a4 4 0 1 1 8 0 4 4 0 1 1-8 0ZM15 17a4 4 0 1 1 8 0 4 4 0 1 1-8 0ZM5 17l4-9 4 9H5l11-8 3 8m-3-8-2-4h4M6 8h5',
  learn:'M3 7l9-4 9 4-9 4-9-4ZM6 9v7l6 3 6-3V9M21 7v8',
  medal:'M5 3l4 7m10-7-4 7m-5-7 3 5M12 9a6 6 0 1 1 0 12 6 6 0 1 1 0-12ZM10 15l1.5 1.5 2.5-3',
  clock:'M12 5a8 8 0 1 1 0 16 8 8 0 0 1 0-16Zm0 3v5l3 2M10 2h4m5 4 1-1',
  pause:'M8 5v14m8-14v14',
  replay:'M3 4v6h6M3 10a9 9 0 1 1 2 8M11 9v6l5-3Z',
  camera:'M4 7h3l2-3h6l2 3h3v12H4ZM12 10a3 3 0 1 1 0 6 3 3 0 1 1 0-6Z',
  close:'M5 5l14 14M19 5 5 19',
  go:'M6 4l14 8-14 8V4Z',
  skipBack:'M5 5v14M19 5 9 12l10 7Z',
  skipNext:'M19 5v14M5 5l10 7-10 7Z',
  speed:'M2 17v-4a10 10 0 0 1 20 0v4M6 18h12M11 14l5-6M5 12h1m12 0h1M9 7l-1-1',
  star:'m12 2 3.1 6.4 6.9 1-5 4.9 1.2 6.9-6.2-3.3-6.2 3.3L7 14.3 2 9.4l6.9-1z',
  hide:'M2 2l20 20M10 5c5-1 9 2 12 7l-3 4M6 7l-4 5q5 9 15 6M9 10q-2 6 5 5',
  map:'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2V5Zm6-2v16m6-14v16',
  sun:'M12 6a6 6 0 1 1 0 12 6 6 0 1 1 0-12ZM12 1v2m0 18v2M1 12h2m18 0h2M4 4l1 1m14 14 1 1M4 20l1-1M19 5l1-1',
  wind:'M1 8h12a2.5 2.5 0 1 0-2-4m-9 8h17a3 3 0 1 0-2-5M4 16h10a2.5 2.5 0 1 1-2 4',
  check:'M4 13l5 5L20 6',
  pin:'M12 22q-8-8-8-12a8 8 0 1 1 16 0q0 4-8 12ZM12 7a3 3 0 1 1 0 6 3 3 0 1 1 0-6Z',
  jump:'M2 18h4l6-8v8m4-7 5-5M15 6h6v6',
  drop:'M2 6h8v12h11M17 3v11m-4-4 4 4 4-4',
  gap:'M1 17l6-6v7m10 0v-7l6 6M5 7q7-6 14 0',
  chute:'M3 5l16 14m-7 0h7v-7M3 12l9 8',
  berm:'M6 21v-6a7 7 0 0 1 7-7h7m-5-5 5 5-5 5',
  ridge:'M2 19l5-9 3 4 5-10 7 15Z',
  rollers:'M2 15q4-9 7 0q4-9 7 0q3-9 6 0'
}
export function icon(name){
  return `<svg class="glyph" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="${name==='pause'?4:2}" stroke-linejoin="round" stroke-linecap="round"><path d="${paths[name]||paths.flag}"/></svg>`
}
export function brand(){
  return `<span class="brand">${crest}<b>Dustwake</b></span>`
}


export function jersey(id){
  const [main,bib,ink]=KITS[id].colors
  return `<svg class="jersey" viewBox="0 0 64 56" aria-hidden="true">
    <path fill="${main}" d="M23 2H41L53 7 63 27 51 33 47 26 48 54H16L17 26 13 33 1 27 11 7Z"/>
    <path fill="${bib}" d="M16 14H48L46 42H18ZM4 20 14 26 11 31 2 26ZM60 20 50 26 53 31 62 26Z"/>
    <path fill="#242128" d="M23 2H41L38 6 32 8 26 6Z"/>
    <path fill="${ink}" d="M24 19H30L27 35H22L24 24H21ZM32 19H44L43 23 34 35H28L38 23H31ZM16 50H48V54H16Z"/>
    <path fill="#15151b" opacity=".27" d="M17 9 17 29 13 33 10 31ZM47 9 47 29 51 33 54 31Z"/>
  </svg>`
}

