import * as THREE from 'three';
import { Batch, cream, ink, red, steel } from './geometry.js';

const skin = [0x965c40, 0xd48758, 0x754434, 0xe8a674, 0xe7b687, 0xaf714c, 0xf0b284];
const shirts = [ink, 0xe4ddd0, 0x2e5659, 0xc8964f, 0x95412f, 0xfcf3dd, 0x32363a, 0x868880,
  0x6f7b83, 0x166c84, 0x6d4738, 0x211f22, 0x506047, 0xb1b9a8, 0xcb4932];
const pants = [0x333236, 0x46413d, 0x2d4354, 0x807361, 0x25272a, 0xa48463, 0x3d5046];
const hair = [0x47302a, 0x271e1b, 0x4d3a2f, 0x171617, 0xb68253, 0xe3be82];
const boots = [0x442919, 0x1d1c20, 0x6f4634, 0x624637];
const black = 0x121118;

// Per-vertex offsets use the rider's distance for a travelling wave of
// raised arms, nodding heads and jumping feet, shared by the depth pass.
export function crowdMaterial(riderTime,art) {
  const mat = new THREE.MeshLambertMaterial({vertexColors:true,map:art?.mat.map||null});
  const depth = new THREE.MeshDepthMaterial({depthPacking: THREE.RGBADepthPacking});
  mat.onBeforeCompile = depth.onBeforeCompile = shader => {
    shader.uniforms.riderTime = riderTime;
    shader.vertexShader = 'attribute vec4 response; uniform vec3 riderTime;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', `
        #include <begin_vertex>
        float crowdPhase = response.w;
        float cheer = 1.0 - smoothstep(7.0, 48.0, length(position.xz - riderTime.xy));
        float crowdTime = riderTime.z * (6.6 + crowdPhase * 0.13) + crowdPhase;
        transformed += response.xyz * (cheer*(0.59 + 0.41*sin(crowdTime)) +
                        0.058 * sin(crowdTime*0.31));
      `);
  };
  return {mat, depth};
}

export class People extends Batch {
  constructor(art) {
    super(Boolean(art));
    this.art=art;
    this.response = [];
  }
  mesh({mat, depth}, name) {
    const mesh = super.mesh(mat, name);
    mesh.geometry.setAttribute('response', new THREE.Float32BufferAttribute(this.response, 4));
    mesh.customDepthMaterial = depth;
    return mesh;
  }
}

function head(b, rand, face, accent, role, q, pony) {
  const n = [5, 7, 12][q];
  const hairColor = rand.pick(hair);
  const brim = role === 'digger' || (role === 'cheer' && rand() < .25);
  const hasHat = brim || role === 'camera' || role === 'starter' || rand() < .62;
  const shades = hasHat || q > 0 || rand() < .64;
  const hat = brim ? 0xd2b381 : rand.pick([accent,ink,cream,0x49433a]);

  b.push([0,1.48,.064], rand.range(-.19,.19), rand.range(-.08,.08));
  if (!q) {
    b.loft(face,[[.011,.065,.065,0,0,.48],[.147,.097,.108,0,.021],[.238,.103,.103,0,.013,.88]],5,false);
    b.rod(hasHat?hat:hairColor,[0,.218,.012],[0,.302,.011],.123,.084,5);
    if (hasHat) b.rod(hat,[0,.216,.042],[0,.228,.042],brim?.171:.129,brim?.168:.128,5);
    if (shades) b.box(black,[0,.193,.114],.149,.036,.017);
    b.pop();
    return;
  }
  b.loft(face, [[.03,.069,.063,0,0,.45],[.14,.063,.06,0,.01,.65]], n, false);
  b.loft(face, [[.095,.047,.061,0,.063,.45], [.156,.086,.102,0,.018,.88],
    [.252,.089,.102,0,.013,.8], [.291,.065,.076,0,.018,.61]], n);
  b.loft(hairColor, [[.124,.063,.041,0,-.039,.4],[.224,.091,.092,0,-.005,.66],
    [.28,.088,.099,0,.009],[.306,.055,.067,0,.011]], n);
  b.loft(face, [[.157,.019,.017,0,.117,.5],[.171,.016,.022,0,.114],[.206,.009,.01,0,.107]], 5);
  if(pony) {
    b.loft(hairColor,[[-.162,.043,.033,.03,-.156,.57],[.078,.058,.064,.019,-.125,.71],
      [.17,.058,.069,0,-.082]],6);
    b.rod(ink,[0,.14,-.101],[0,.157,-.089],.064,.065,6);
  }
  if (q === 2) {
    for (const side of [-1,1]) {
      b.oval(face,[side*.085,.174,.005],.015,.031,.018,6);
      b.box(black,[side*.082,.199,.055],.009,.011,.108);
      b.box(0x634437,[side*.043,.216,.106],.066,.01,.018);
    }
    b.box(0x77392e,[0,.137,.121],.041,.005,.009);
    if (!pony && rand()<.46) {
      b.loft(hairColor, [[.073,.039,.049,0,.047,.4],[.107,.065,.081,0,.034,.63],
        [.136,.069,.069,0,.028,.8]], 10);
    }
    // Over-ear crew headset and earcup trim.
    for(const j of [-1,1]) {
      b.oval(0x262524,[j*.102,.175,.003],.026,.054,.049,9);
      b.oval(0x514f4d,[j*.12,.175,.003],.012,.037,.038,8);
      b.rod(black,[j*.111,.196,.003],[j*.097,.305,.009],.009,.012,6);
      b.rod(black,[j*.097,.305,.009],[0,.332,.009],.012,.013,6);
    }
  }
  if (shades) {
    const tint = rand.pick([black,0x193445,0x14171d]);
    b.box(black,[0,.201,.107],.153,.021,.022);
    for (const sign of [-1,1]) {
      b.push([sign*.042,.189,.109], sign*.28);
      b.oval(tint,[0,0,0],.042,.024,.013,6);
      if (q===2) b.box(0x516577,[0,.009,.012],.046,.005,.003);
      b.pop();
    }
  }

  if (hasHat) {
    b.loft(hat, [[.224,.102,.119,0,.015,.58],[.282,.099,.113,0,.012],
      [.322,.056,.074,0,.01]],n);
    if (brim) {
      b.rod(hat,[0,.223,0],[0,.238,0],.198,.187,n+2);
      b.rod(0x594032,[0,.23,0],[0,.249,0],.114,.112,n);
    } else {
      b.loft(hat, [[.208,.093,.073,0,.123,.56],[.221,.092,.07,0,.119,.86]],n);
      if (q===2) {
        b.rod(hat,[0,.324,.01],[0,.331,.01],.013,.01,6);
        b.box(accent,[0,.265,.132],.052,.032,.005);
        if(b.art)b.quad(0xffffff,[-.018,.248,.136],[.018,.248,.136],[.018,.282,.136],[-.018,.282,.136],b.art.mark);
      }
    }
  }
  b.pop();
}

function cameraRig(b, q, portable, groundAt) {
  b.push([0,1.586,portable?.326:.43], 0, -.075);
  b.box(black, [0,0,0], .216,.154,.31);
  b.box(0x3f4141,[.139,.016,.016], .069,.086,.157);
  b.box(black, [0,.096,0], .074,.055,.125);
  b.rod(0x38373a,[0,0,.15],[0,0,.299], .075,.088,12);
  b.rod(black,[0,0,.278],[0,0,.42], .093,.114,12);
  b.rod(0x13262c,[0,0,.412],[0,0,.424], .077,.076,12);
  b.oval(0x285160,[-.021,.028,.422],.028,.019,.006,9);
  b.oval(0x6b9fac,[-.026,.035,.427],.015,.008,.003,7);
  if (q > 0) {
    for (const z of [.158,.182,.224,.255,.293,.33]) {
      b.rod(z===.224?red:black, [0,0,z],[0,0,z+.012], .094,.094,12);
    }
    b.rod(black,[-.086,.092,-.05],[-.098,.137,.125],.016,.014,6);
    b.rod(black,[-.086,.128,.056],[-.086,.128,.332],.048,.052,9);
    b.rod(0x727373,[-.086,.128,.114],[-.086,.128,.291],.058,.062,9);
    b.box(0xbb3c20, [.084,.054,.158],.019,.015,.009);
  }
  if(q===2) {
    // Focus marks, battery, tally lamp and the concentric front element.
    b.box(0x252526,[0,.011,-.213],.159,.143,.114);
    b.box(0x4b4c48,[.11,.087,-.015],.079,.107,.125);
    b.box(ink,[.118,.088,.051],.074,.082,.011);
    b.box(red,[.118,.105,.057],.051,.019,.009);
    b.rod(0x54463e,[0,0,.397],[0,0,.408],.116,.115,18,false);
    b.rod(0x1e3038,[0,0,.424],[0,0,.428],.078,.072,18);
    b.rod(black,[0,0,.429],[0,0,.431],.049,.048,16);
    b.oval(0x5093a5,[-.022,.03,.433],.022,.014,.003,10);
    b.oval(0xf0e5c9,[-.034,.034,.436],.004,.004,.001,6);
    for(let k=-5;k<6;k++){
      b.push([0,0,0],0,0,k*.274);
      b.box(cream,[0,.091,.197],.005,.007,k%3?.01:.022);
      b.pop();
    }
    b.rod(ink,[.079,-.095,-.051],[.249,-.239,-.332],.01,.01,5);
    b.rod(black,[.249,-.239,-.332],[.322,-.301,-.448],.025,.027,7);
  }
  b.pop();
  if (portable) return;
  for (let i=0; i<3; i++) {
    const a = i*Math.PI*2/3+.61;
    const foot = [.51*Math.sin(a),-.09,.43+.51*Math.cos(a)];
    foot[1]=groundAt(foot[0],foot[2])-.074;
    b.rod(black,[0,1.45,.43],foot,.023,.013,6);
    b.rod(steel,[0,1.42,.43],[foot[0]*.49,.683,.43+(foot[2]-.43)*.49],.026,.021,6);
    if(q===2) {
      const at=k=>[foot[0]*k,1.45+(foot[1]-1.45)*k,.43+(foot[2]-.43)*k];
      b.rod(0x35383a,at(.483),at(.555),.034,.033,6);
      b.rod(red,at(.527),at(.54),.0345,.0345,6);
      b.rod(steel,at(.556),at(.862),.018,.017,6);
      b.rod(black,at(.862),at(.912),.026,.024,6);
      b.rod(ink,at(.948),at(.996),.028,.031,7);
    }
  }
  b.rod(black,[0,1.365,.43],[0,1.515,.43],.064,.042,9);
}

function shovel(b, groundAt) {
  const dy = groundAt(.356,.36);
  b.rod(0xa4784d,[.356,.18+dy,.36],[.26,1.47,.299],.021,.019,7);
  b.push([0,dy,0]);
  b.rod(black,[.357,.172,.36],[.347,.35,.355],.033,.026,6);
  b.loft(0x4d4e4e, [[-.054,.035,.022,.369,.404,.3],[.07,.106,.019,.355,.382],
    [.212,.119,.016,.353,.35]],7);
  b.pop();
  b.rod(0x494541,[.262,1.26,.306],[.257,1.486,.298],.024,.022,7);
}

// q = 0 for the back rows, 1 for the rail and ridge, 2 at the start deck.
export function person(b, pos, yaw, rand, role = 'cheer', q = 1, ground) {
  const start = b.positions.length / 3;
  const portable=role==='portable';
  const dig = role === 'digger', camera = role === 'camera'||portable, starter = role === 'starter';
  const crew = dig || camera || starter;
  const near = q===2 || (q===1 && crew && !!ground);
  const n = near ? 9 : q ? 6 : 4;
  const face = rand.pick(skin);
  const shirt = starter ? red : camera ? 0x262829 : dig ? rand.pick([0x566253,0x867152,0x935237]) : rand.pick(shirts);
  const shorts = rand.pick(pants);
  const shoes = crew ? rand.pick(boots) : rand.pick([ink,ink,cream,0x49322a]);
  const longPants = crew || rand() > .62;
  const pony=!crew && rand()<.33, sleeveless=!crew && rand()<.26;
  const height = rand.range(.90,1.07)*(pony?.951:1);
  const width = rand.range(.88,1.12)*(pony?.91:1);
  const stance = rand.range(.13,.231);
  const index = t => t.positions.length / 3;
  const cx = Math.cos(yaw), sz = Math.sin(yaw);
  function groundAt(x,z) {
    if (!ground) return 0;
    const h = ground(pos[0]+(cx*x+sz*z)*height,-pos[2]+(sz*x-cx*z)*height);
    return (h-pos[1]-(near?.022:.037))/height;
  }
  b.push(pos,yaw,0,0,height);

  for (const j of [-1,1]) {
    const foot = stance*j;
    const step = j*rand.range(.022,.109);
    const knee = .135*j;
    const rise=groundAt(foot,step);
    if (q) {
      b.push([foot,rise,step],j*.22);
      b.loft(shoes, [[0,.067,.149,0,.051,.28],[.065,.065,.14,0,.052],
        [.128,.058,.075,0,-.008,.74]], n);
      if (q===2) {
        b.loft(0xc4b29b, [[-.003,.071,.151,0,.052,.31],[.025,.069,.15,0,.052,.6]], n);
        for (const z of [.042,.061,.08]) b.box(cream,[0,.121-z*.46,z],.059,.006,.008);
      }
      b.pop();
    }
    const shin = longPants ? shorts : face;
    const lower = [[(q?.071:0)+rise,longPants?.077:.042,longPants?.083:.05,foot,step,.41],
      [.35+rise*.33,longPants?.082:.063,.07,foot*.52+knee*.48,step*.41,.94]];
    const upper = [[.49,.091,.092,knee,.046,.79],[.818,.101,.109,.087*j,-.011,.95],
      [.933,.081,.085,.063*j,-.017,.35]];
    if (!q) {
      b.loft(shin,[lower[0],[.55,.077,.082,knee,.045,.86]],4,false);
      b.loft(shorts,[upper[0],[.912,.116,.134,.088*j,-.011,.65]],4,false);
    } else if (longPants) b.loft(shin,[...lower,...upper], n, false);
    else {
      b.loft(shin,[...lower,[.555,.068,.073,knee,.045,.73]],n,false);
      b.loft(shorts,upper,n);
    }
    if (q===2) b.box(shorts,[j*.196,.701,.003],.037,.127,.115);
  }

  const waist = index(b);
  if(!q) b.loft(shirt,[[.837,.244,.168,0,0,.67],[1.346,.236*width,.143,0,.032],
      [1.492,.159,.108,0,.046,.86]],6);
  else {
    const folds=near?[[.903,.207,.152,.006,-.015,.73],[.924,.213,.156,-.004,-.016,.94],
      [.94,.207,.153,.003,-.016,.84]]:[];
    b.loft(shirt, [[.836,.234,.166,0,-.015,.65],...folds,[.96,.197*width,.135,0,-.018,.81],
      [1.175,.182*width,.121,0,.009,.9],[1.396,.228*width,.139,0,.032,1],
      [1.475,.193*width,.097,0,.04,.88],[1.5,.083,.088,0,.056,.76]], n+1);
  }
  if (q) {
    b.rod(crew?black:shirt, [0,1.49,.059],[0,1.509,.059], .102,.094,8);
    b.push([.084,1.343,.149],.29,-.11);
    b.box(rand.pick([ink,cream,red]),[0,0,0],q===2?.115:.066,q===2?.032:.026,.015);
    if (q===2 && b.art) b.quad(0xffffff,[-.057,-.016,.009],[.057,-.016,.009],
       [.057,.016,.009],[-.057,.016,.009], b.art.dark);
    b.pop();
  }
  if (near || starter) {
    for (const sign of [-1,1]) {
      b.rod(ink,[.081*sign,1.495,.129],[.054*sign,1.397,.174],.006,.006,5);
      b.rod(ink,[.054*sign,1.397,.174],[0,1.228,.159],.006,.006,5);
    }
    b.box(cream,[0,1.17,.159],.091,.126,.012);
    b.box(ink,[0,1.202,.167],.085,.036,.007);
    b.box(red,[0,1.123,.167],.085,.016,.007);
    if (b.art) {
      b.quad(0xffffff,[-.041,1.189,.171],[.041,1.189,.171],[.041,1.216,.171],[-.041,1.216,.171],b.art.dark);
      b.quad(0xffffff,[-.022,1.134,.168],[.022,1.134,.168],[.022,1.18,.168],[-.022,1.18,.168],b.art.mark);
    }
  }
  if(near && crew && b.art) {
    // Lay a printed crew patch on the two rear facets of the shirt.
    const [u,v,U,V]=b.art.dark;
    function onBack(side,t){
      const r=.182+.046*t;
      const a=side*Math.PI/5;
      return [width*r*Math.sin(a),1.175+.221*t,
        .009+.023*t-(.121+.018*t)*Math.cos(a)-.005];
    }
    for(let k=0;k<2;k++){
      const x=1-k;
      b.quad(0xffffff,onBack(x,.54),onBack(x-1,.54),
        onBack(x-1,.827),onBack(x,.827),
        [u+(U-u)*k*.5,v,u+(U-u)*(k+1)*.5,V]);
    }
  }
  head(b,rand,face,shirt,role,q,pony);

  const arms = [];
  for (const j of [-1,1]) {
    const banner = role==='flag' && j===1;
    const raised = banner || (role==='cheer' && (j===1 || rand() > .32));
    let elbow = [.308*j,1.078,.122], wrist = [.271*j,.868,.263];
    if (raised) {
      elbow = [j*rand.range(.391,.449),rand.range(1.49,1.58),rand.range(.057,.178)];
      wrist = [j*rand.range(.30,.48),elbow[1]+.222,elbow[2]+rand.range(.026,.16)];
    } else if (role==='phone') {
      elbow = [.234*j,1.246,.32];
      wrist = [.069*j,1.506,.469];
    } else if (role==='placard') {
      elbow = [.373*j,1.631,.178];
      wrist = [.236*j,1.922,.189];
    } else if (camera) {
      elbow = [.286*j,1.278,.273];
      wrist = [.125*j,1.509,.384];
    } else if (dig && j===1) {
      elbow = [.352,1.144,.118];
      wrist = [.277,1.304,.306];
    } else if (starter && j===-1) {
      elbow = [-.342,1.163,.253];
      wrist = [-.165,1.465,.207];
    } else if (role==='watch') {
      elbow = [.29*j,1.12,.168];
      wrist = [.048*j,1.273,.298];
    } else if (role==='rest') {
      elbow = [.327*j,1.113,.033];
      wrist = [.166*j,.976,.124];
    }
    const shoulder = [.189*j*width,1.384,.041];
    const sleeve = shoulder.map((a,k)=> a*.23+elbow[k]*.77);
    const upper = index(b);
    const cover=sleeveless?face:shirt;
    if(q) {
      b.rod(cover,shoulder,sleeve,sleeveless?.074:.098,sleeveless?.064:.079,n);
      if(near) {
        const seam = shoulder.map((v,k)=>v*.12+sleeve[k]*.88);
        b.rod(0x2f2926,seam,sleeve,.084,.081,n);
        b.rod(q===1&&camera?red:cream,seam,seam.map((v,k)=>v*.73+sleeve[k]*.27),.085,.084,n);
      }
      b.oval(cover,shoulder,.086,.071,.083,n);
      b.rod(face,sleeve,elbow,.06,.063,n,false);
      b.oval(face,elbow,.063,.059,.063,n);
    } else b.rod(cover,shoulder,elbow,.091,.069,n);
    b.rod(face,elbow,wrist,.064,.038,n);
    if (q||raised) b.oval(dig ? ink : face,wrist,.052,.068,.053,n);
    if (q===2) b.oval(dig ? ink : face,[wrist[0]-.037*j,wrist[1]+.014,wrist[2]+.009],.025,.041,.032,n);
    if (q===2 && starter && j===-1) {
      for(let k=0;k<4;k++) b.oval(face,[-.145,1.432+k*.021,.247],.041,.012,.013,6);
    }
    if (q && raised) {
      b.rod(face,wrist,[wrist[0]-.037*j,wrist[1]+.111,wrist[2]],.017,.012,5);
      b.rod(face,[wrist[0]+.033*j,wrist[1],wrist[2]],
        [wrist[0]+.066*j,wrist[1]+.095,wrist[2]],.016,.011,5);
    }
    if (near || (q===1 && raised)) {
      const p = wrist.map((a,k)=> elbow[k]*.29+a*.71);
      const t = wrist.map((a,k)=> elbow[k]*.18+a*.82);
      b.rod(j>0?red:black,p,t,.052,.05,n);
      if (starter && j===1 && q===2) {
        b.oval(ink,[t[0]+.011,t[1]+.012,t[2]+.038],.033,.036,.015,8);
        b.oval(0x54747a,[t[0]+.011,t[1]+.012,t[2]+.046],.026,.026,.011,8);
      }
    }
    if (banner) {
      // The cloth waves with the wrist. Its bent fly edge catches the sun.
      const [x,y,z]=wrist;
      b.push([x,y,z],rand.range(-.65,.56),rand.range(-.07,.18),-.16);
      b.rod(0xa78d65,[0,-.14,0],[0,1.13,0],.016,.012,5,false);
      const [u,v,U,V]=rand()<.54 ? b.art.mark : b.art.number;
      for(let k=0;k<3;k++){
        const point=(n,h)=>[n*.188,h+n*.014,.08*Math.sin(n*1.682)];
        const a=point(k,.523),d=point(k+1,.523),e=point(k+1,1.089),f=point(k,1.089);
        const uv=[u+(U-u)*k/3,v,u+(U-u)*(k+1)/3,V];
        b.quad(0xffffff,a,d,e,f,uv);
        b.quad(0xffffff,d,a,f,e,uv);
      }
      b.pop();
    }
    if (raised || role==='watch') arms.push({upper,end:index(b),j,raised});
  }
  if (role==='placard' && b.art) {
    b.box(cream,[0,2.107,.198],.488,.483,.017);
    b.quad(0xffffff,[-.236,1.873,.208],[.236,1.873,.208],[.236,2.344,.208],[-.236,2.344,.208],
      rand()<.68 ? b.art.number : b.art.mark);
  }
  if (role==='phone') {
    b.box(black,[0,1.529,.477],.152,.083,.012);
    b.box(0x536775,[.052,1.547,.485],.022,.022,.008);
  }
  const bodyEnd = index(b);
  if (starter) {
    b.rod(ink,[-.15,1.413,.218],[-.116,1.596,.183],.026,.034,8);
    b.oval(0x363739,[-.116,1.596,.183],.038,.041,.04,9);
    b.rod(steel,[-.122,1.544,.194],[-.121,1.551,.193],.035,.034,8);
  }
  if (camera) cameraRig(b,near?2:q,portable,groundAt);
  if (dig) shovel(b,groundAt);
  b.pop();

  const phase = rand()*21;
  const cheer = role==='cheer'||role==='placard'||role==='flag';
  const jump = cheer ? rand.range(.065,.139) : .008;
  const sway = cheer ? rand.range(-.11,.11) : .008;
  for (let i=start; i<index(b); i++) {
    let x=0, y=0;
    if (i >= waist && i < bodyEnd) {
      x = sway;
      y = jump;
      for (const arm of arms) if (i>=arm.upper && i<arm.end) {
        if (arm.raised) {
          const k = Math.max(0, Math.min(1,(b.positions[i*3+1]-pos[1])/height*2.5-3.42));
          x += arm.j*.123*k;
          y += .134*k;
        } else {
          // Keep the shoulders still and bring both hands together.
          const dx=b.positions[i*3]-pos[0],dz=b.positions[i*3+2]-pos[2];
          const k=Math.max(0,Math.min(1,(dx*sz+dz*cx)/height*5.1-.521));
          x+=arm.j*.151*k;
          y+=.062*k;
        }
      }
    } else if (i<waist) {
      const k = Math.max(0, Math.min(1,(b.positions[i*3+1]-pos[1])/height));
      y = jump*k;
      x = sway*k;
    }
    b.response.push(x*cx,y,-x*sz,phase);
  }
  return {height,shirt,shorts,face};
}

// In the upper rows the eye sees silhouettes, hats and moving arms.
// Use open sections inside the clothing to keep the tiered crowd cheap.
export function terraceFan(b,pos,yaw,rand,active=true) {
  const start=b.positions.length/3;
  const skinTone=rand.pick(skin), shirt=rand.pick(shirts), shorts=rand.pick(pants);
  const cap=rand()<.7, hat=cap ? rand.pick([ink,cream,cream,shirt,red,0xb5804d]) : rand.pick(hair);
  const cheering=active && rand()<.51;
  const height=rand.range(.862,1.084),width=rand.range(.80,1.15);
  b.push(pos,yaw,0,0,height);
  for (const k of [-1,1]) {
    b.loft(shorts,[[0,.068,.096,k*.164,.021*k,.4],[.924,.123,.139,k*.085,0,.64]],3,false);
  }
  const body=b.positions.length/3;
  b.loft(shirt,[[.824,.259*width,.207,0,-.016,.61],[1.368,.303*width,.194,0,.041,1],
    [1.485,.107,.096,0,.069,.87]],4,false);
  b.loft(skinTone,[[1.439,.071,.084,0,.076,.5],[1.705,.135,.141,0,.064]],4,false);
  b.loft(hat,[[1.674,.148,.144,0,.062,.63],[1.793,.107,.114,0,.069]],4);
  if (cap) {
    const w=rand()<.27?.189:.122;
    b.quad(hat,[-w,1.672,.236],[w,1.672,.236],[w,1.702,-.009],[-w,1.702,-.009]);
  }
  if (cap||height<.957) {
    for(const side of [-1,1]) {
      const left=side<0?-.091:0,right=side>0?.091:0;
      b.quad(black,[left,1.605,.196-Math.abs(left)*.89],[right,1.605,.196-Math.abs(right)*.89],
        [right,1.649,.211-Math.abs(right)*.88],[left,1.649,.211-Math.abs(left)*.88]);
    }
  }
  const arms=b.positions.length/3;
  for(const k of [-1,1]) {
    const wave=cheering && (k<0||rand()>.443);
    const a=wave ? rand.range(1.365,1.618) : 1.105;
    const d=wave ? rand.range(.321,.443) : .262;
    const wrist=wave?[k*rand.range(.219,.533),a+rand.range(.237,.318),rand.range(.12,.34)]:
      [k*rand.range(.081,.241),rand.range(.9,1.33),rand.range(.179,.34)];
    const elbow=[k*d,a,.108];
    b.rod(shirt,[k*.164,1.355,.043],elbow,.11,.078,3,false);
    b.rod(skinTone,elbow,wrist,.079,.047,3,false);
    if(wave) {
      const [x,y,z]=wrist;
      b.loft(skinTone,[[y-.026,.067,.073,x,z,.63],[y+.083,.061,.058,x,z+.013]],3);
    }
  }
  b.pop();
  const phase=rand()*23, sway=rand.range(-.114,.114),bounce=cheering?rand.range(.098,.192):.035;
  for(let i=start;i<b.positions.length/3;i++) {
    const h=(b.positions[3*i+1]-pos[1])/height;
    const a=i<arms?0:Math.max(0,h-1.374);
    const rock=(i<body?sway*h:sway)+a*.281;
    b.response.push(rock*Math.cos(yaw),bounce*Math.min(h,1)+a*.249,-rock*Math.sin(yaw),phase);
  }
  return {height,shirt,shorts,face:skinTone};
}
