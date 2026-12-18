import * as T from 'three'
import {clamp,mix,hash,smooth,random} from './math.js'
import {makeScarp} from './bedding.js'

// Wrapping value noise, shared by the landscape surfaces and the valley floor.
function field(x,y,n) {
  x*=n
  y*=n
  const i=x|0,j=y|0
  const u=smooth(0,1,x-i),v=smooth(0,1,y-j)
  const a=(i+1)%n,b=(j+1)%n
  return mix(mix(hash(i,j),hash(a,j),u),mix(hash(i,b),hash(a,b),u),v)
}
export function stoneTile() {
  const n=512
  const data=new Uint8Array(n*n*4)
  const rng=random(88179)
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=4*(x+y*n)
    const u=x/n, v=y/n
    const sub=field(u,v,64)*.46+field(u,v,128)*.32+field(u,v,256)*.22
    const grain=rng()
    const f=field(u,v,4)*.36+field(u,v,8)*.23+field(u,v,16)*.16+field(u,v,32)*.11+sub*.14
    data[i]=clamp((f-.5)*1.94+.5)*255
    data[i+1]=clamp((sub-.5)*1.52+.5)*255
    data[i+2]=128
    data[i+3]=grain*255
  }
  // One repeat represents 3.4 m of scree. Project light and occlusion onto
  // elliptical chips from fine grains to loose fragments three fingers wide.
  for(let k=0;k<18000;k++){
    const x=rng()*n,y=rng()*n
    const r=.4+rng()**5*5
    const h=r*(.39+rng()*.57)
    const a=rng()*Math.PI, cs=Math.cos(a),sn=Math.sin(a)
    const grit=.24+rng()*.66
    const b=Math.ceil(r*1.5)
    for(let j=-b;j<=b;j++)for(let i=-b;i<=b;i++){
      const u=i*cs+j*sn,v=i*sn-j*cs
      const d=u*u/(r*r)+v*v/(h*h)
      const shade=((u+.38*r*sn)/r)**2+((v-.64*h*cs)/h)**2
      if(d>1&&shade>1.35)continue
      const q=4*((Math.floor(x)+i+n)%n+n*((Math.floor(y)+j+n)%n))+2
      const light=d<1?clamp(grit+.44*(j*.87-i*.27)/r-.18*d):.08+.14*shade
      data[q]=light*255
    }
  }
  const tex=new T.DataTexture(data,n,n,T.RGBAFormat)
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.generateMipmaps=true
  tex.anisotropy=4
  tex.magFilter=T.LinearFilter
  tex.minFilter=T.LinearMipmapLinearFilter
  tex.needsUpdate=true
  return tex
}

// Physical scale is shared between all sections. The trail coordinates
// follow the packed dirt, so tread bends around switchbacks with the rider.
const stoneSource=`
uniform sampler2D strata;
uniform sampler2D plates;
uniform sampler2D ledges;
varying vec3 land;
varying vec4 trail;
varying vec4 traffic;
float tire(vec2 p,float dv){
  float x=p.x;
  float cover=1.-smoothstep(.035,.058,abs(x));
  float r=fract(p.y*16.+.24*(step(.0,x)-.5)+abs(x)*7.);
  float lugs=smoothstep(.1,.24,r)*(1.-smoothstep(.52,.66,r));
  float wear=1.-smoothstep(.068,.18,abs(x));
  return (.24*cover+cover*lugs*.55+.16*wear)*(1.-smoothstep(.018,.084,dv));
}
vec3 sandstone(inout vec3 normal){
  vec3 p=land;
  vec2 base=p.xz;
  vec2 cliff=vec2(p.x+p.z*.7,p.y+p.z*.063);
  float d=length(vViewPosition);
  vec3 face=normalize(cross(dFdx(land),dFdy(land)));
  float slope=1.-abs(face.y);
  float wall=smoothstep(.22,.68,slope);
  float vertical=smoothstep(.13,.49,slope);
  float across=smoothstep(.14,.72,face.x*face.x);
  vec4 macro=texture2D(strata,base*.014);
  vec4 field=texture2D(strata,base*.078+p.y*.009);
  vec4 tile=texture2D(strata,base*.297);
  vec4 cut=texture2D(strata,cliff*vec2(.085,.23));
  vec4 small=texture2D(strata,base*1.37);
  // Project joints and bedding along both cliff axes. A top projection
  // here stretches the grit into vertical scratches.
  float level=p.y+.019*p.x-.013*p.z;
  vec2 uvX=vec2(p.z,level),uvZ=vec2(p.x,level);
  vec2 stagger=vec2(.016,.012)*(cut.rg-.5);
  vec2 scale=vec2(.039,.082);
  vec4 patina=vec4(.5),flint=tile;
  vec3 dx=dFdx(p),dy=dFdy(p);
  if(vertical>0.){
    // Provide derivatives before the branch to preserve stable mip levels
    // across triangles and skip all four wall samples under the tyres.
    patina=mix(textureGrad(plates,uvZ*scale+stagger,dx.xy*scale,dy.xy*scale),
      textureGrad(plates,uvX*scale+stagger,dx.zy*scale,dy.zy*scale),across);
    flint=mix(textureGrad(strata,uvZ*.27,dx.xy*.27,dy.xy*.27),
      textureGrad(strata,uvX*.27,dx.zy*.27,dy.zy*.27),across);
    tile=mix(tile,flint,vertical);
    small=mix(small,flint.yzxw,vertical);
    field=mix(field,cut,vertical*.94);
    macro=mix(macro,vec4(patina.a),vertical*.57);
  }
  float scree=mix(tile.b-.5,cut.b-.5,wall);
  float chips=mix(tile.g-.5,cut.g-.5,wall);
  float rough=small.b-.5;
  float grit=small.a-.5;
  float y=level+1.21*(macro.r-.5)+.25*(field.g-.5);
  float stratum=sin(y*.39+.5)+.6*sin(y*.71-2.4)+.47*sin(y*1.32);
  float seam=sin(y*2.47+cut.r*1.4)+sin(y*5.7+cut.g)*.61;
  float flake=abs(fract(y*.15)-.4);
  float fine=1.-smoothstep(250.,660.,d);
  float tan=smoothstep(235.,326.,p.y);
  vec3 cap=mix(vec3(.33,.119,.057),vec3(.46,.296,.165),tan);
  vec3 chalk=mix(vec3(.56,.29,.157),vec3(.74,.544,.335),tan);
  // Cool, friable clay caps the upper beds. Heat-stained sandstone
  // shows through where the softer material has washed down the face.
  float clay=smoothstep(246.,326.,y)*smoothstep(.16,.64,macro.r*.79+field.r*.36+stratum*.085);
  float dusty=clay*(1.-.72*wall);
  chalk=mix(chalk,vec3(.661,.574,.49),dusty);
  cap=mix(cap,vec3(.383,.32,.254),dusty*.94);
  float strength=clamp(.18+stratum*.26+(field.r-.5)*.35+wall*.48,0.,1.);
  vec3 rock=mix(chalk,cap,strength);
  rock=mix(rock,vec3(.19,.056,.03),smoothstep(.65,1.44,stratum)*.56);
  rock*=1.-.32*wall;
  rock*=1.+fine*(seam*.075-.2*(1.-smoothstep(.011,.068,flake)));
  float light=(macro.r-.5)*.56+(field.g-.5)*.37+(field.r-.5)*.64
    +mix(tile.r-.5,cut.r-.5,wall)*.49+chips*.49+scree*1.17+rough*.52+grit*.24;
  float joints=mix(patina.r-.5,patina.b-.5,smoothstep(.5,.86,patina.a));
  float bedding=joints*1.13+(patina.g-.5)*.91+(flint.g-.5)*.54;
  // Restrict fractured bedding to the steep inner walls. Both axes use
  // the same height coordinates to keep the layers joined around corners.
  float exposed=traffic.x*smoothstep(.33,.56,slope)*(1.-smoothstep(96.,220.,d));
  rock*=max(.18,1.+light*(1.-.45*vertical-.14*exposed)+vertical*bedding);
  rock=mix(rock,rock*vec3(.53,.58,.66),wall*(1.-smoothstep(.01,.29,patina.b))*.66);
  if(exposed>.001){
    vec2 lens=vec2(1./11.2,1./9.6);
    vec2 warp=(cut.rg-.5)*vec2(.009,.003);
    vec4 front=textureGrad(ledges,uvZ*lens+warp,dx.xy*lens,dy.xy*lens);
    vec4 side=textureGrad(ledges,uvX*lens+warp,dx.zy*lens,dy.zy*lens);
    vec4 bed=mix(front,side,across);
    vec3 relief=vec3((front.r-.5)*(1.-across),bed.g-.5,(side.r-.5)*across);
    // Smaller cavities and platelets are visible during a close pass.
    float nearWall=1.-smoothstep(12.,31.,d);
    if(nearWall>0.){
      vec2 chip=vec2(.39,.67);
      vec2 bend=(flint.rg-.5)*vec2(.059,.018);
      vec4 a=textureGrad(ledges,uvZ*chip+bend,dx.xy*chip,dy.xy*chip);
      vec4 b=textureGrad(ledges,uvX*chip+bend,dx.zy*chip,dy.zy*chip);
      vec4 flakes=mix(a,b,across);
      relief+=nearWall*.46*vec3((a.r-.5)*(1.-across),flakes.g-.5,(b.r-.5)*across);
      bed.b*=1.+nearWall*((flakes.b-.81)*.64+(flakes.a-.53)*.53);
    }
    relief-=face*dot(face,relief);
    normal=normalize(normal-3.85*exposed*(mat3(viewMatrix)*relief));
    vec3 tint=mix(vec3(.57,.45,.4),vec3(1.19,1.18,1.16),bed.a);
    float dry=1.+.44*(flint.g-.5)+.28*(flint.r-.5);
    rock*=mix(vec3(1.),tint*(.19+bed.b)*dry,exposed);
  }
  // Watered dirt dries in patches. The outside bank takes several wide
  // braking lines while the exit funnels the prints back towards centre.
  float x=trail.y;
  float z=-p.z;
  float bank=trail.w;
  float shoulder=.42*(field.r-.5)+.6*(macro.r-.5);
  float scarp=clamp(.56+.55*(tile.r-.5)+shoulder,0.,1.);
  float veil=smoothstep(.54,.79,.33*macro.g+.34*tile.r+.33*field.g+.2*(field.r-.5));
  float outer=smoothstep(.29,.91,abs(x));
  float off=trail.x+outer*clamp(.91*(field.r-.5)+.69*(tile.r-.5)+.55*(tile.g-.5)+.25*rough+
    (macro.g-.5)*.64+.46*veil,-.56,.72);
  float inside=1.-smoothstep(-.22,.16,off);
  inside*=1.-smoothstep(.23,.52,slope);
  float edge=smoothstep(-1.02,.22,off);
  float thin=1.-smoothstep(.06,1.26,abs(off));

  // The dry side of the groove catches light. Takeoff and braking
  // tracks converge, then fan apart through each of the berms.
  float rut=x-.31*sin(z*.114)-.13*sin(z*.19+.2)-.36*bank;
  vec2 marks=vec2(rut*.62,p.z*.074);
  vec2 du=dFdx(marks),dv=dFdy(marks);
  vec3 pixel=fwidth(z*vec3(1.,.955,1.02));
  // The outer edge can wander at most 56 cm towards the rock. Beyond
  // that and the 1.26 m dusty margin, the trail contributes no colour.
  if(trail.x>=1.82)return rock*trail.z;
  float exit=x+.39*sin(z*.12)-bank*.61+.41;
  float split=x-.45+.29*sin(z*.31)+bank*.19;
  vec4 drag=textureGrad(strata,marks,du,dv);
  float scrape=smoothstep(.36,.64,.64*drag.r+.36*field.r);
  float channel=mix(.048,.13,scrape);
  float rim=abs(rut+.026*(tile.r-.5))-.86*channel;
  float polish=smoothstep(-.048,.014,rim)*(1.-smoothstep(.014,.052,rim));
  float bevel=polish*sign(rut)*.18*scrape*(1.-smoothstep(5.,16.,d));
  float dusk=smoothstep(.18,.83,field.r*.55+.45*macro.r+.16*bank);
  vec3 dirt=mix(vec3(.323,.122,.069),vec3(.302,.151,.083),tan);
  dirt=mix(dirt,chalk*.93,dusk*.29+edge*.19+tan*.063);
  dirt=mix(dirt,chalk*.77,.41*clay*smoothstep(.28,.67,drag.r*.42+macro.g*.58));
  float damp=1.-smoothstep(.06,.64,abs(rut)+.42*(drag.r-.5)+.19*rough);
  float groove=1.-smoothstep(.019,.083,abs(exit+.19));
  float skid=groove*smoothstep(.12,.58,abs(bank))*.25;
  float print=tire(vec2(rut,z),pixel.x)*.37+tire(vec2(exit,z*.955),pixel.y)*.29
    +tire(vec2(split,z*1.02),pixel.z)*.21;
  print*=.28+.83*smoothstep(.18,.63,drag.r+.27*(tile.g-.5));
  float dry=(macro.r-.5)*.21+(field.r-.5)*.36+(drag.g-.5)*.32+(drag.r-.5)*.176;
  float ruts=.11*damp+.118*exp(-abs(exit)*8.)+skid+.13*scrape*(1.-smoothstep(-.04,.012,rim));
  float gritLight=(tile.r-.5)*.295+(tile.g-.5)*.31+grit*.28;
  // Riders rarely leave a print on the table. Deep compression darkens
  // the next few metres, spreading into a fan of short, skidded marks.
  float vacant=traffic.y;
  float pressure=traffic.z;
  float braking=traffic.w;
  float churn=.66*braking+pressure;
  float groove2=abs(split+.072*sin(z*.78)+.38+.014*rough);
  float trailSide=abs(exit-.28-.084*sin(z*.82)+.023*grit);
  vec2 scrapeEdge=vec2(groove2,trailSide)+vec2(.037,-.031)*(drag.g-.5);
  vec2 scuff=1.-smoothstep(vec2(0.),vec2(.078,.09),scrapeEdge);
  float grooves=dot(scuff,vec2(.29,.19))+.12*(1.-smoothstep(.01,.092,abs(split)));
  float skidMark=grooves*churn*smoothstep(.22,.54,.6*drag.r+.4*small.g);
  float trafficShade=(ruts+print-bevel)*(1.+.24*churn)+skidMark;
  float packed=1.-smoothstep(.32,1.12,abs(x-.37*bank)+.24*(tile.r-.5));
  dirt=mix(dirt,chalk*.76,.36*vacant);
  dirt*=max(.18,1.+dry+gritLight+rough*.41+scree*(.23+edge*.92)
    -.16*packed*churn-trafficShade*(1.-.95*vacant));
  dirt+=.18*chalk*smoothstep(.23,.48,scree)*(.27+edge);
  float spill=smoothstep(.53,.86,scarp+.17*grit+.61*scree);
  float debris=spill*edge*(.48+.29*veil);
  vec3 ground=mix(rock,dirt,inside*(1.-debris));
  float fragments=smoothstep(.075,.29,scree+grit*.23+chips*.34);
  ground+=chalk*.48*thin*fragments*(.54+veil);
  ground*=1.+thin*((tile.b-.5)*.49+.39*(tile.g-.5)-.08);
  return ground*trail.z;
}`

export function groundMaterial(tile,beds) {
  const mat=new T.MeshLambertMaterial()
  const ledges=makeScarp(tile)
  mat.onBeforeCompile=shader=>{
    shader.uniforms.strata={value:tile}
    shader.uniforms.plates={value:beds}
    shader.uniforms.ledges={value:ledges}
    shader.vertexShader='attribute vec4 ground; attribute vec4 outcrop; varying vec4 traffic; varying vec4 trail; varying vec3 land;\n'+
      shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nland=position;trail=ground;traffic=outcrop;')
    shader.fragmentShader=shader.fragmentShader.replace('void main() {',stoneSource+'\nvoid main() {')
      .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\ndiffuseColor.rgb=sandstone(normal);')
  }
  return mat
}
