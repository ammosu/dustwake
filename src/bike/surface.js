import * as T from 'three'

export const ink=0x11121a, carbon=0x1e2229, rubber=0x17151a, iron=0x424552, alloy=0x999eac
export const chrome=0xe3e4e1, bronze=0xf6ac50, cobalt=0x086ad1, chalk=0xfff2dc

// The columns run from the original through Honeycomb, Splinter, Gravewind
// Fire Opal and Night Flight. Slot zero leaves hardware unchanged.
const palettes=Array.from({length:6},()=>[new T.Color()])
function swatch(...colors){
  const slot=palettes[0].length
  colors.forEach((hex,i)=>palettes[i].push(new T.Color(hex)))
  return {slot,base:colors[0]}
}

export const accent   = swatch(0xf32913, 0xffab00, 0x00ece0, 0xff4711, 0x108972, 0x784afa)
export const cloth    = swatch(0x212431, 0x313236, 0x556881, 0x211e4b, 0x1a4244, 0x181633)
export const seam     = swatch(0x981523, 0x9a5d09, 0x046c89, 0x791448, 0xf3bb79, 0xffbf1d)
export const stripe   = swatch(0xff4c20, 0xffdd39, 0xe3fdff, 0xff9470, 0xffdb94, 0xffca32)
export const number   = swatch(ink,      0xffcc1f, 0x083556, 0xff9352, 0x104f57, 0xffce32)
export const bib      = swatch(chalk,    0x242425, 0xdcecf6, 0x201951, 0xfff4ee, 0x151334)
export const yoke     = swatch(0xf32913, 0xffab00, 0x00ece0, 0xff4711, 0x108972, 0x7545fe)
export const trim     = swatch(0xf32913, 0xffb400, 0x00def1, 0xff4711, 0x168174, 0x6843e8)
export const panel    = swatch(chalk,    0x252729, 0xd5e4f0, 0x282064, 0xfff6e9, 0x231c48)
export const backhand = swatch(0xf32913, 0xffb405, 0x00e5ee, 0x352372, 0xffeee1, 0x2e1b68)
export const emblem   = swatch(chalk,    0xfff5bc, 0x163552, 0xff6626, 0x0e7160, 0xbaedff)
export const shell    = swatch(chalk,    0x252525, 0x04d7e4, 0x282159, 0xf5f4ea, 0x171439)
export const lens     = swatch(bronze,   0xffaf19, 0x21b6ff, 0xff4829, 0xcca8ff, 0xffb126)
export const paint    = swatch(0x03ad9d, 0xffae00, 0x43eaff, 0xff3913, 0xe8ffef, 0x5831c9)
export const mint     = swatch(0x73f7d9, 0xffc300, 0x0cebea, 0xff4c1f, 0xffc375, 0xffca32)
export const bar      = swatch(carbon,   0x443422, 0x067c9d, 0x372974, 0x148477, 0x352077)

// Gloss and metal content are stored per vertex, so hardware, paint and
// fabric can share the same draw and still catch the sun differently.
const finishes=new Map([
  [ink,[.3,.1]], [carbon,[.49,.19]], [rubber,[.05,0]],
  [iron,[.64,.63]], [alloy,[.73,.69]], [chrome,[.92,.82]],
  [paint,[.78,.24]], [mint,[.55,.13]], [bronze,[.8,.78]], [cobalt,[.61,.46]],
])
const matte=[.12,0]
export const finish=color=>finishes.get(color) || finishes.get(color.base) || matte

// Unroll the two halves of a sleeve, jersey or helmet in the vertex shader.
// Working in the rest pose keeps the print attached while joints stretch.
const unwrap=`
  paper=position.xy;
  if(kitId>0 && dye>0){
    vColor=dyes[dye]*coat.w;
    float x=max(abs(position.x),.00001);
    if(dye==${bib.slot} || dye==${yoke.slot}){
      float mid=.023*sin(3.14159*position.y)-.01;
      paper=vec2(.147*atan(.79*x,position.z-mid),position.y*.554);
    } else if(dye==${trim.slot} || dye==${panel.slot}){
      paper=vec2(.057*atan(x,position.z),.294*position.y);
    } else if(dye==${shell.slot}){
      paper=vec2(.122*atan(x,position.z-.013),position.y);
    } else if(dye==${backhand.slot}){
      paper=position.xz+vec2(0.,.42*position.y);
    } else if(dye==${paint.slot}){
      paper=position.xy+position.z*vec2(.12,-.49);
    }
  }`

// Keep the numeral field quiet at distance and leave small piping, decals
// and hardware in solid colours.
const print=`
  if(kitId>0 && (dye==${bib.slot} || dye==${yoke.slot} || dye==${backhand.slot} ||
                  dye==${trim.slot} || dye==${panel.slot} || dye==${shell.slot} || dye==${paint.slot})) {
    float width=length(fwidth(paper));
    float detail=1.-smoothstep(.005,.026,width);
    if(dye==${bib.slot}) detail*=.17+.83*smoothstep(.04,.16,paper.x);
    if(dye==${paint.slot}) detail*=.72;
    if(kitId==1) {
      // Nearest of two staggered rows gives a regular hexagon lattice.
      vec2 p=paper*29., period=vec2(1.,1.732051);
      vec2 a=mod(p,period)-period*.5;
      vec2 b=mod(p+period*.5,period)-period*.5;
      vec2 cell=abs(dot(a,a)<dot(b,b)?a:b);
      float wall=max(cell.x,dot(cell,vec2(.5,.866025)));
      float outline=smoothstep(.398,.495,wall);
      bool dark=dye==${bib.slot} || dye==${panel.slot} || dye==${shell.slot};
      vec3 rim=dark ? vec3(.41,.17,.01) : vec3(.19,.047,.002);
      diffuseColor.rgb=mix(diffuseColor.rgb,rim,outline*detail*(dark?.39:.62));
    } else if(kitId==2) {
      vec2 p=vec2(paper.x*15.+paper.y*19.,paper.y*12.);
      vec2 grid=floor(p), uv=fract(p);
      float hash=fract(dot(grid,vec2(.2681,.5807)));
      float slice=step(uv.x,uv.y);
      float piece=fract(hash+slice*.347);
      vec3 shard=piece<.32 ? vec3(.008,.18,.32) : piece>.83 ? vec3(.86,.995,1.) : vec3(.035,.92,1.);
      diffuseColor.rgb=mix(diffuseColor.rgb,shard,detail*(dye==${bib.slot} || dye==${panel.slot} ? .29 : .47));
    } else if(kitId==3) {
      // Oblique ember traces turn back sharply at the centre of the bib.
      float wave=paper.y+.63*abs(paper.x)+.013*sin(66.*paper.x+16.*paper.y);
      float scar=fract(wave*14.);
      vec3 color=dye==${yoke.slot} || dye==${trim.slot} || dye==${paint.slot} ?
        vec3(.21,.009,.25) : vec3(.98,.059,.006);
      diffuseColor.rgb=mix(diffuseColor.rgb,color,detail*.68*smoothstep(.761,.984,scar));
    } else if(kitId==4) {
      // A thin opalescent finish that changes hue at grazing angles.
      float edge=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
      vec3 prism=.5+.5*cos(vec3(0.,2.094,4.189)+6.*edge+dot(paper,vec2(9.,6.)));
      diffuseColor.rgb*=.58+.56*prism;
      float ring=fract(24.*length(paper*vec2(.86,1.)+vec2(.04,.06))+.18*sin(48.*paper.x));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.95,.57,.25),detail*.58*smoothstep(.84,.96,ring));
      diffuseColor.rgb+=.18*prism*edge;
      roughnessFactor*=.74;
    } else {
      // Night Flight. A pinprick sky over a violet horizon, with a larger
      // winged star sweeping outwards from the chest and helmet centre.
      vec3 gold=vec3(1.,.58,.027), ice=vec3(.49,.855,1.);
      vec2 sky=paper*vec2(17.,21.);
      float seed=fract(dot(floor(sky),vec2(.357,.746)));
      vec2 star=abs(fract(sky)-.24-.52*fract(vec2(5.3,8.6)*seed));
      float ray=star.x+star.y+2.9*min(star.x,star.y);
      float spark=1.-smoothstep(.037,.08+.19*seed,ray);
      diffuseColor.rgb=mix(diffuseColor.rgb,ice,detail*spark*(.36+.6*seed));
      if(dye==${bib.slot} || dye==${shell.slot}){
        bool jersey=dye==${bib.slot};
        vec2 uv=jersey ? vec2((.462-paper.x)/.197,(paper.y-.326)/.207)
                       : vec2(paper.x/.245,(paper.y-.094)/.068);
        float x=abs(uv.x);
        float y=uv.y-x*(.13+.42*x);
        float aa=clamp(width*(jersey?2.8:5.5),.009,.11);
        float pin=.063-.051*x-abs(y);
        float plume=.063-.077*x-abs(y+.168);
        float tail=.061-.103*x-abs(y+.316);
        float wing=smoothstep(-aa,aa,min(x-.14,max(pin,max(plume,tail))));
        float flash=.185-x-.76*abs(uv.y)-2.4*min(x,abs(uv.y));
        wing=max(wing,smoothstep(-aa,aa,flash));
        float rim=1.-smoothstep(.03,.62,abs(uv.y+.36));
        diffuseColor.rgb+=vec3(.091,.033,.4)*rim*rim;
        if(!jersey && paper.y>0.){
          float band=smoothstep(.056,.073,paper.y);
          diffuseColor.rgb=mix(vec3(.012,.011,.016),diffuseColor.rgb,band);
          roughnessFactor=mix(.655,roughnessFactor,band);
          metalnessFactor=mix(.1,metalnessFactor,band);
        }
        diffuseColor.rgb=mix(diffuseColor.rgb,y<-.093&&plume>=tail&&x>.14?ice:gold,wing);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.97,.83),smoothstep(.066,.13,flash));
        roughnessFactor-=.26*wing;
      } else if(dye==${backhand.slot}){
        float edge=.038+.52*abs(paper.x)-paper.y;
        diffuseColor.rgb=mix(diffuseColor.rgb,gold,smoothstep(-.002,.001,edge));
        diffuseColor.rgb=mix(diffuseColor.rgb,ice,1.-smoothstep(.0008,.002,abs(edge+.005)));
      } else {
        // Gold piping circles the lavender wash on the frame and yoke.
        float sweep=fract(paper.y*9.4-paper.x*3.7);
        float line=1.-smoothstep(.016,.042,abs(sweep-.14));
        float haze=1.-smoothstep(.0,.33,abs(sweep-.295));
        diffuseColor.rgb+=vec3(.085,.024,.32)*haze;
        if(dye!=${panel.slot})diffuseColor.rgb=mix(diffuseColor.rgb,gold,line*detail);
        if(dye==${paint.slot}){
          float edge=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
          diffuseColor.rgb+=vec3(.135,.091,.25)*edge*edge;
          roughnessFactor=.232;
          metalnessFactor=.37;
        }
      }
    }
  }
  // Perforated running fabric and the two rows of overlock stitching
  // are only resolved on the nearest sleeves. Fade out at a distance.
  if(dye==${panel.slot} || dye==${trim.slot} || dye==${backhand.slot}){
    bool glove=dye==${backhand.slot};
    vec2 uv=glove?vPart.xz+vec2(0.,.42*vPart.y):vec2(.052*atan(vPart.x,vPart.z),vPart.y);
    vec2 dots=uv*vec2(138.,175.);
    float aa=length(fwidth(dots));
    float keep=1.-smoothstep(.29,.88,aa);
    dots.x+=.5*floor(dots.y);
    vec2 st=fract(dots)-.5;
    float vent=1.-smoothstep(.083,.172+aa*.32,length(st));
    float cuff=smoothstep(.134,.18,abs(uv.y));
    float thread=1.-smoothstep(.004,.008,abs(abs(uv.x)-.052));
    thread*=step(.25,fract(uv.y*102.+.2));
    diffuseColor.rgb*=1.-keep*(vent*(glove?.61:.47)+thread*cuff*.32);
    if(glove){
      float rib=abs(uv.x)*.51+uv.y;
      float stripe=1.-smoothstep(.0015,.003,abs(rib-.051));
      diffuseColor.rgb*=1.-.41*stripe;
    }
  }
  if(kitId==5 && (dye==${panel.slot} || dye==${cloth.slot})){
    // A small embroidered diamond on each upper arm and thigh.
    bool leg=dye==${cloth.slot};
    vec2 badge=leg ? vec2(vPart.x,.403*(paper.y-.488))
                   : vec2(paper.x-.086,paper.y-.145);
    float press=leg ? smoothstep(.065,.073,-vPart.z) : smoothstep(.058,.066,length(vPart.xz));
    vec2 d=abs(badge);
    float rim=d.x+.82*d.y;
    float aa=clamp(length(fwidth(badge))*.46,.001,.008);
    float stitch=1.-smoothstep(.043-aa,.043+aa,rim);
    float flash=1.-smoothstep(.036-aa,.036+aa,rim+2.8*min(d.x,d.y));
    vec3 field=mix(vec3(.019,.006,.118),vec3(.42,.18,1.),smoothstep(.03,.039,rim));
    diffuseColor.rgb=mix(diffuseColor.rgb,mix(field,vec3(1.,.62,.03),flash),stitch*press);
  }`

export function kitMaterials() {
  const lit=new T.MeshStandardMaterial({vertexColors:true})
  const kitId={value:0}, dyes={value:palettes[0]}
  function kit(id){
    const selected=Number.isInteger(id)&&palettes[id]?id:0
    kitId.value=selected
    dyes.value=palettes[selected]
  }
  lit.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{kitId,dyes})
    shader.vertexShader=shader.vertexShader.replace('#include <common>',`
      #include <common>
      attribute vec4 coat;
      uniform int kitId;
      uniform vec3 dyes[${palettes[0].length}];
      flat varying int dye;
      varying vec2 paper;
      varying vec2 vCoat;
      varying vec3 vPart;`).replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vCoat = coat.xy;
      dye = int(coat.z);
      ${unwrap}
      vPart = position * vec3(1., length(modelMatrix[1].xyz), 1.);`)
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`
      #include <common>
      uniform int kitId;
      flat varying int dye;
      varying vec2 paper;
      varying vec2 vCoat;
      varying vec3 vPart;`).replace('#include <metalnessmap_fragment>',`
      #include <metalnessmap_fragment>
      roughnessFactor = .85 - .650 * vCoat.x;
      metalnessFactor = vCoat.y;
      vec2 weave = (vPart.xy + vPart.z * vec2(.92, -.30)) * 1950.;
      vec2 fade = vec2(1.) - smoothstep(vec2(.4), vec2(3.), fwidth(weave));
      diffuseColor.rgb *= 1. + .07 * (1.-vCoat.x) * dot(sin(weave), fade);`)
      .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+print)
      .replace('#include <opaque_fragment>',`
      // A two-tone desert reflection in metal, with a thin bright horizon.
      vec3 ray = reflect(-normalize(vViewPosition),normal);
      float elevation = inverseTransformDirection(ray,viewMatrix).y;
      vec3 sky = mix(vec3(.5,.28,.15), vec3(.37,.60,.98), smoothstep(-.23,.15,elevation));
      sky += 1.1 * (1. - smoothstep(.0,.14,abs(elevation-.06)));
      vec3 tint = mix(vec3(.058),diffuseColor.rgb,vCoat.y);
      outgoingLight += sky * tint * vCoat.x;
      #include <opaque_fragment>`)
  }
  // Main and shadow passes use the same camera layer mask. Keep hidden
  // helmet parts in that mask, but omit their depth and colour writes.
  const shadowOnly=new T.MeshBasicMaterial({colorWrite:false,depthWrite:false})
  return {lit,shadowOnly,kit}
}
