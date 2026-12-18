import * as T from 'three'
import {random} from './math.js'

// Four botanical silhouettes are grown from strokes, branching stems and
// leaves, then crossed at varied radii and angles to make each crown.
function brushAtlas(){
  const w=512
  const sheet=document.createElement('canvas')
  sheet.width=sheet.height=w*2
  const c=sheet.getContext('2d'), rng=random(4532)
  const tint=(palette)=>palette[Math.floor(rng()*palette.length)]
  const twig=['#6d4b31','#927353','#795e41','#a38662']
  const sage=['#656849','#b7b993','#a8b191','#76765e','#677858','#d7d1ad']
  const straw=['#e0ae55','#bd9044','#f6d584','#d3b568','#b89155','#ede0a1']
  const blade=['#6f703b','#9d8744','#b4ab72','#e4cd87','#957746']
  function stem(x,y,a,b,r,v,color){
    c.fillStyle=color
    const th=Math.atan2(b-y,a-x)+Math.PI/2
    const u=Math.cos(th),t=Math.sin(th)
    c.beginPath()
    c.moveTo(x-r*u,y-r*t)
    c.lineTo(a-v*u,b-v*t)
    c.lineTo(a+v*u,b+v*t)
    c.lineTo(x+r*u,y+r*t)
    c.fill()
  }
  function limb(x,y,dx,dy,level,leaves){
    const a=x+dx,b=y+dy
    stem(x,y,a,b,level*1.18,level*.73,tint(twig))
    if(level>1){
      for(const side of [-1,1]) {
        const sign=side*(.15+.42*rng())
        const r=.53+.28*rng()
        limb(a,b,dx*r+dy*sign,dy*r-dx*sign,level-1,leaves)
      }
    }else{
      for(let k=0;k<17;k++){
        const p=rng(),u=p*dx+x,v=p*dy+y
        const theta=.42+2.18*rng(),reach=8+rng()*19
        stem(u,v,u+Math.cos(theta)*reach,v-Math.sin(theta)*reach,1.51+rng()*1.94,.49,tint(leaves))
      }
    }
  }
  for(let type=0;type<4;type++){
    c.save()
    c.translate(w*(type%2),w*Math.floor(type/2))
    c.beginPath()
    c.rect(2,2,508,508)
    c.clip()
    if(type<2){
      for(let i=0;i<18;i++) {
        const a=(rng()-.5)*2.5,r=80+72*rng()
        limb(256+(rng()-.5)*65,491,Math.sin(a)*r*.61,-Math.cos(a)*r,4,type===0?sage:straw)
      }
      // Sparse seed stalks above the denser, darker crown. Vary their
      // sweep so the heads do not make a flat edge against the sky.
      const shoot=random(3329+type)
      for(let i=0;i<31;i++){
        const a=(shoot()-.5)*2.38
        const dx=Math.sin(a)*(.31+.19*shoot()),dy=-Math.cos(a)*.83
        const length=260+shoot()*240
        const x=256+(shoot()-.5)*91,y=498
        const u=x+dx*length,v=y+dy*length
        stem(x,y,u,v,1.16,.67,'#a49271')
        const col=type?(shoot()>.6?'#f6db8a':'#c9a858'):(shoot()>.6?'#d4cb9f':'#92a288')
        for(let j=0;j<7;j++){
          const g=shoot()*47,d=4+shoot()*11
          const q=j%2?d:-d
          stem(u-dx*g,v-dy*g,u-dx*g+q,v-dy*g-d,1.15,1.7,col)
        }
      }
    }else{
      for(let i=0;i<160;i++){
        const a=(rng()-.5)*2.55
        const h=84+rng()*270
        const x=256+(rng()-.5)*54,y=497
        const dx=h*Math.sin(a)*.69,dy=-h*Math.cos(a)
        const color=tint(type===2?straw:blade)
        stem(x,y,x+dx*.42,y+dy*.64,type===2?2:7,type===2?1.8:6,color)
        stem(x+dx*.42,y+dy*.64,x+dx,y+dy, type===2?2:6,.2,color)
        if(type===2&&rng()>.46)stem(x+dx,y+dy,x+dx*1.09,y+dy-23,3,.6,'#ffe1a1')
      }
    }
    c.restore()
  }
  const tex=new T.CanvasTexture(sheet)
  tex.colorSpace=T.SRGBColorSpace
  tex.anisotropy=2
  return tex
}

let atlas
export function brushMaterial(){
  const mat=new T.MeshLambertMaterial({
    map:atlas??=brushAtlas(),side:T.DoubleSide,alphaTest:.29,alphaToCoverage:true,
    vertexColors:true,shadowSide:T.DoubleSide
  })
  // The cards represent a crown with leaves facing every direction.
  // Keep the soft outward normals for both sides of each branch.
  mat.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <alphatest_fragment>',`
        // Edge-on planes would otherwise make an opaque vertical crease.
        vec3 plane=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));
        diffuseColor.a*=smoothstep(.025,.25,abs(dot(plane,normalize(vViewPosition))));
        #include <alphatest_fragment>`)
      .replace('#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\nnormal *= faceDirection;')
  }
  return mat
}
export class BrushBatch {
  constructor(){this.pos=[];this.col=[];this.uv=[];this.ix=[];this.norm=[]}
  grow(pt,size,kind,rng){
    const {x,y,z}=pt
    const count=kind<2?5:3
    const angle=rng()*3
    const u=(kind%2)*.5,v=kind<2?.5:0
    const light=.64+rng()*.47
    for(let i=0;i<count;i++){
      const a=angle+(i+.32*rng())*Math.PI/count
      const radius=size*(.45+.28*rng())
      const h=size*(.78+.39*rng())
      const cos=Math.cos(a),sin=Math.sin(a)
      const dx=cos*radius,dz=sin*radius
      const lean=(i%2?1:-1)*size*(.1+rng()*.32)
      const head=lean*.47
      const offset=this.pos.length/3
      const tint=light*(.65+.55*rng())
      for(let k=0;k<4;k++){
        const side=k%2===0?-1:1,top=Number(k>=2)
        const depth=top?lean:head*.5
        this.pos.push(x+side*dx+depth*sin,y-.22*size+h*top,z+side*dz-depth*cos)
        this.uv.push(u+(k%2)*.5,v+.5*top)
        this.norm.push(.42*sin,.9,-.42*cos)
        const f=top?tint:.13
        this.col.push(f,f,f*.95)
      }
      this.ix.push(offset,offset+1,offset+2,offset+2,offset+1,offset+3)
    }
  }
  mesh(mat){
    if(!this.pos.length)return null
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3))
    g.setAttribute('color',new T.Float32BufferAttribute(this.col,3))
    g.setAttribute('normal',new T.Float32BufferAttribute(this.norm,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
    g.setIndex(this.ix)
    const mesh=new T.Mesh(g,mat)
    mesh.receiveShadow=mesh.castShadow=true
    return mesh
  }
}
