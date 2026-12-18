import * as T from 'three'
import {LINES,FINISH,FORK,center,height} from './course.js'

// Small strips following the surface. Depth testing hides the far side
// of blind crests and keeps the markings behind the bike and the crew.
function paint(line) {
  const p=[],uv=[],indices=[],strips=[]
  for(let s=11;s<FINISH;s+=5.5){
    const split=s>FORK-8&&s<FORK+33
    if(!split&&s%11)continue
    const reach=split?2.58:1.42, half=split?.91:.62
    if(line.features.some(f=>f.knots&&s+reach>=f.s&&s<f.s+(f.span||f.table||f.fall)))continue
    strips.push({s,first:indices.length})
    const wood=s<=16||line.features.some(f=>f.wood&&s+reach>=f.s-f.wood&&s<=f.s)
    for(let j=0;j<=6;j++){
      const station=s+reach*j/6
      for(let i=0;i<=4;i++){
        const x=center(line.id,station)+half*(i*.5-1)
        const k=p.length/3
        p.push(x,height(x,station)+(wood?.079:.048),-station)
        uv.push(i*.5-1,j/6)
        if(i&&j)indices.push(k-6,k-5,k,k,k-1,k-6)
      }
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(indices)
  const ink=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{color:{value:new T.Color(line.color)},station:{value:0}},
    vertexShader:`
      uniform float station;
      varying vec2 coord;
      varying float distanceAhead;
      void main(){
        coord=uv;
        distanceAhead=-position.z-station;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 coord;
      varying float distanceAhead;
      uniform vec3 color;
      void main(){
        float x=abs(coord.x);
        float y=abs(coord.y-.753+.608*x);
        float sd=max(y-.125,x-.82);
        float aa=max(.006,.62*fwidth(sd));
        float fade=smoothstep(3.,6.5,distanceAhead)*(1.-smoothstep(24.,38.,distanceAhead));
        float alpha=(1.-smoothstep(.042-aa,.042+aa,sd))*fade;
        float inner=1.-smoothstep(-.025-aa,-.025+aa,sd);
        gl_FragColor=vec4(mix(vec3(.009),color*.83,inner),alpha*.86);
        #include <colorspace_fragment>
      }`
  })
  const mesh=new T.Mesh(g,ink)
  mesh.name='Course guide'
  mesh.visible=false
  function update(b,enabled){
    mesh.visible=enabled&&line.id===b.line&&b.grounded&&!b.crash
    if(!mesh.visible)return
    const begin=strips.findIndex(row=>row.s>b.s+1)
    if(begin<0){mesh.visible=false;return}
    let last=begin
    while(last<strips.length&&strips[last].s<b.s+38)last++
    const first=strips[begin].first
    g.setDrawRange(first,(strips[last]?.first??indices.length)-first)
    ink.uniforms.station.value=b.s
  }
  return {mesh,update}
}

export function createGuide(scene){
  const guides=LINES.map(paint)
  for(const g of guides)scene.add(g.mesh)
  return (b,enabled)=>{for(const g of guides)g.update(b,enabled)}
}
