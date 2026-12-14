import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
const V=(...a)=>new T.Vector3(...a)
const tau=Math.PI*2
import {tile} from './art.js'
export function dragon(id,style){
  const root=new T.Group(),parts=new Map(),skinMap=tile(0),leather=tile(1)
  const mat=(color,extra={})=>new T.MeshStandardMaterial({color,roughness:.46,...extra})
  const skin=mat(style.body,{map:skinMap,bumpMap:skinMap,bumpScale:.075,metalness:.15})
  const shell=mat(style.scale,{roughness:.32,metalness:.19,bumpMap:skinMap,bumpScale:.05})
  const gold=mat(id===0?0xd5dcff:0xf5b540,{metalness:.34})
  const bone=mat(style.horn,{bumpMap:skinMap,bumpScale:.04}),dark=mat(0x160a13)
  const eye=mat(style.eye,{emissive:style.eye,emissiveIntensity:1.4})
  const sail=mat(style.wing,{map:leather,bumpMap:leather,bumpScale:.125,side:T.DoubleSide,emissiveMap:leather,emissive:style.wing,emissiveIntensity:.36,vertexColors:true})
  function part(geo,m){
    if(!parts.has(m))parts.set(m,[])
    parts.get(m).push(geo.index?geo.toNonIndexed():geo)
  }
  function oval(m,x,y,z,w,h,d,a=0,b=0){
    part(new T.SphereGeometry(1,14,10).scale(w,h,d).rotateX(a).rotateZ(b).translate(x,y,z),m)
  }
  function spike(m,p,q,r,end=0){
    const dir=V(...q).sub(V(...p))
    const geo=new T.CylinderGeometry(end,r,dir.length(),9)
    geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),dir.normalize()))
    part(geo.translate(...p.map((v,i)=>(v+q[i])/2)),m)
  }
  // Cross-sections from muzzle to tail. The spine doubles as a guide for the armour.
  const profile=[[-2.53,.36,.04,.04],[-2.46,.37,.17,.12],[-2.17,.42,.20,.15],[-1.94,.50,.32,.255],[-1.7,.51,.31,.28],[-1.48,.43,.245,.22],[-1.1,.21,.25,.26],[-.64,.06,.39,.38],[-.28,0,.51,.46],[.28,-.07,.44,.41],[.8,-.1,.33,.31],[1.26,-.15,.24,.22],[1.78,-.29,.17,.17],[2.4,-.34,.115,.12],[3.12,-.21,.08,.08],[3.65,-.14,.015,.018]]
  const path=new T.CatmullRomCurve3(profile.map(([z,y,w])=>V(z,y,w)))
  const cross=new T.CatmullRomCurve3(profile.map(([z,y,w,h])=>V(z,y,h)))
  const positions=[],uv=[],ids=[]
  for(let i=0;i<=88;i++){
    const f=i/88, p=path.getPoint(f), h=cross.getPoint(f).z
    for(let j=0;j<=32;j++){
      const a=j*tau/32
      positions.push(Math.sin(a)*p.z,p.y-h*Math.cos(a),p.x)
      uv.push(j/32,1-f)
      const k=i*33+j
      if(i && j) ids.push(k-34,k-33,k,k-34,k,k-1)
    }
    if(i%3===0 && i>12 && i<84){
      const r=p.z
      spike(i%6?gold:bone,[0,p.y+h*.88,p.x],[0,p.y+h+r*.86,p.x+r*.99],r*.27)
      for(const d of [-1,1])oval(shell,d*r*.51,p.y+h*.74,p.x,r*.33,r*.18,r*.75,.08,-d*.54)
    }
  }
  const body=new T.BufferGeometry()
  body.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  body.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  body.setIndex(ids);body.computeVertexNormals();part(body,skin)
  oval(gold,0,-.24,-.24,.415,.285,.80,-.19)
  oval(shell,0,.303,-2.21,.181,.076,.31)
  for(const d of [-1,1]){
    oval(dark,d*.247,.525,-2.06,.064,.07,.125,0,d*.48)
    oval(eye,d*.285,.533,-2.067,.046,.046,.081)
    oval(shell,d*.236,.617,-1.966,.117,.08,.264,.31,-d*.32)
    oval(dark,d*.108,.445,-2.39,.034,.034,.064)
    // Species-specific crown geometry.
    if(id===1){
      const curve=new T.CatmullRomCurve3([[.19,.67,-1.9],[.42,.92,-1.58],[.65,.98,-1.19],[.78,.62,-1.02],[.76,.27,-1.17],[.66,.24,-1.42]].map(([x,y,z])=>V(x*d,y,z)))
      for(let k=0;k<20;k++)spike(k%5===4?gold:bone,curve.getPoint(k/20).toArray(),curve.getPoint((k+1)/20).toArray(),.16*(1-k/20),.16*(1-(k+.85)/20))
    }
    if(id===2){
      spike(bone,[d*.2,.67,-1.9],[d*.48,1.32,-1.2],.095,.045)
      for(let k=0;k<3;k++)spike(bone,[d*(.29+.09*k),.87+k*.21,-1.71+.23*k],[d*(.75+.08*k),1.22+k*.21,-1.43+.27*k],.06)
      spike(bone,[d*.48,1.32,-1.2],[d*.61,1.63,-.91],.049)
      part(new T.TubeGeometry(new T.CatmullRomCurve3([V(.15*d,.4,-2.35),V(.68*d,.24,-2.2),V(1*d,.1,-1.48)]),14,.015,5,false),gold)
    }
    for(let i=id===0?0:1;i<3;i++){
      const start=[d*(.184+i*.047),.67-i*.117,-1.85+i*.035]
      const mid=[d*(.31+i*.092),.9-i*.19,-1.52]
      spike(gold,start,mid,.103-i*.016,.071-i*.011)
      spike(bone,mid,[d*(.365+i*.135),1.07-i*.26,-.98-i*.084],.075-i*.011)
    }
    for(const a of [-.58,.65]){
      const h=a>0?.22:.15
      oval(skin,d*.33,-.23,a,h,h,.38,.54)
      spike(shell,[d*.4,-.37,a+.22],[d*.33,-.47,a+.69],h*.61,.074)
      for(let n=-1;n<=1;n++) spike(bone,[d*.33+n*.047,-.47,a+.66],[d*.32+n*.083,-.54,a+.86],.035)
    }
    for(let k=0;k<12;k++){
      const t=k/12, f=path.getPoint(.34+t*.37), r=f.z
      const z=f.x
      spike(k%3===0?gold:shell,[d*r*.7,f.y+r*.59,z],[d*r*1.32,f.y+r*.98,z+.235],r*.22)
    }
    spike(shell,[0,-.23,2.94],[d*.27,-.11,3.53],.115)
    spike(gold,[0,-.15,3.31],[d*.03,-.07,3.96],.088)
  }
  for(let i=0;i<4;i++){
    const band=new T.TorusGeometry(.446-i*.012,.021,6,32)
    band.scale(1.08,1,1).translate(0,0,-.49+i*.07)
    part(band,i%2?gold:dark)
  }
  oval(eye,0,.46,-.37,.081,.085,.148)
  const tails=[]
  for(const [m,geos] of parts){
    const geo=mergeGeometries(geos)
    root.add(new T.Mesh(geo,m))
    const p=geo.attributes.position
    const moving=[]
    for(let i=0;i<p.count;i++){
      const z=p.getZ(i)
      if(z>1.14)moving.push([i,p.getX(i),p.getY(i),z])
    }
    if(moving.length) tails.push({p,moving})
  }
  const wings=[]
  for(const d of [-1,1]){
    const shoulder=new T.Group()
    root.add(shoulder);shoulder.position.set(.3*d,.14,-.56)
    const wrist=V(d*1.69,id===1?.63:.49,-.59)
    const tips=[[0,0,0],[.08,-.12,1.58],[1.38,-.2,2.16],[2.58,-.31,2.02],[3.57,-.29,1.55],[4.5,-.12,.59],[4.91,.05,-.3]].map(([x,y,z])=>V(x*d,y,z))
    for(let k=2;k<tips.length;k++){
      tips[k].z*=id===0?.92:id===1?1.15:1.03
      if(k===6 && id===2)tips[k].z+=1.15
    }
    const pos=[],uv=[],index=[],colors=[]
    for(let i=0;i<tips.length-1;i++){
      for(let u=0;u<=12;u++){
        const f=u/12
        const edge=tips[i].clone().lerp(tips[i+1],f)
        edge.lerp(wrist,Math.sin(f*Math.PI)*.145)
        for(let j=0;j<=10;j++){
          const t=j/10
          const p=wrist.clone().lerp(edge,t)
          p.y+=Math.sin(f*Math.PI)*Math.sin(Math.PI*t*.85)*.14
          const edgeTone=Math.pow(t,11)
          const tone=.11+.52*t+edgeTone*1.5+.26*Math.sin(f*Math.PI)
          colors.push(tone,tone,tone)
          pos.push(...p.toArray());uv.push(f,t)
          const k=pos.length/3-1
          if(u&&j) index.push(k-12,k-11,k,k-12,k,k-1)
        }
      }
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    geo.setAttribute("color",new T.Float32BufferAttribute(colors,3))
    geo.setIndex(index);geo.computeVertexNormals()
    shoulder.add(new T.Mesh(geo,sail))
    parts.clear()
    for(let i=0;i<tips.length;i++)spike(i===0?skin:shell,wrist.toArray(),tips[i].toArray(),i===0?.128:.063,i===0?.17:.009)
    for(let k=2;k<tips.length;k++){
      const v=tips[k]
      spike(id===1?dark:gold,v.toArray(),v.clone().lerp(wrist,-.088).toArray(),.048)
    }
    for(let k=0;k<8;k++){
      const p=wrist.clone().lerp(tips[6],k/8)
      oval(skin,p.x,p.y,p.z,.265,.096,.115,0,-d*.16)
      spike(k%2?bone:gold,p.toArray(),[p.x+.08*d,p.y+.065,p.z-.15],.047)
    }
    oval(shell,...wrist.toArray(),.155,.115,.177)
    spike(bone,wrist.toArray(),[1.91*d,.63,-.986],.083)
    for(let i=1;i<=8;i++){
      const v=wrist.clone().multiplyScalar(i/9)
      spike(gold,v.toArray(),[v.x+d*.03,v.y+.12,v.z-.19],.068)
    }
    for(const [m,geos] of parts)shoulder.add(new T.Mesh(mergeGeometries(geos),m))
    // Flex the outer wing bones and skin together with a small delay at the tips.
    const flex={value:0}
    const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide})
    for(const mesh of shoulder.children){
      mesh.material=mesh.material.clone()
      mesh.customDepthMaterial=depth
      mesh.material.onBeforeCompile=depth.onBeforeCompile=shader=>{
        shader.uniforms.flexion=flex
        shader.vertexShader='uniform float flexion;\n'+shader.vertexShader
          .replace('#include <begin_vertex>', '#include <begin_vertex>\n float span=max(0.,abs(position.x)-1.55); transformed.y+=flexion*span*span; transformed.z+=.045*span*span*abs(flexion);')
      }
    }
    wings.push({d,shoulder,flex,membrane:shoulder.children[0].material})
  }
  root.traverse(node=>{
    if(node.isMesh)node.castShadow=node.receiveShadow=true
  })
  let phase=0,turn=0,lift=0
  return {root,pose(time,fold,heat,bank,vy,dt){
    // Integrate cadence so a sudden change of climb rate never skips a beat.
    turn=T.MathUtils.damp(turn,bank,6,dt)
    lift=T.MathUtils.damp(lift,T.MathUtils.clamp(vy/10,-1,1),7,dt)
    const climb=Math.max(0,lift)
    phase+=dt*(4.3+1.65*climb+.48*Math.abs(turn)-.86*fold)
    const glide=T.MathUtils.smoothstep(Math.sin(time*1.13-.95),.37,.94)*(1-climb)*(1-Math.abs(turn))
    const effort=(1-.88*glide)*(1-fold)
    const stroke=phase-.21*Math.cos(phase)
    const beat=Math.sin(stroke)
    root.position.y-=.085*beat*effort
    root.rotation.x+=.027*Math.cos(stroke)*effort
    for(const {p,moving} of tails){
      for(const [i,x,y,z] of moving){
        const v=(z-1.14)/3
        p.setXY(i,x+v*v*(Math.sin(3*time-z*1.8)*(.56-.34*fold)+turn*1.17),
          y+v*(.18*Math.sin(phase-z)*effort-.54*lift*v))
      }
      p.needsUpdate=true
    }
    for(const {d,shoulder,flex,membrane} of wings){
      flex.value=-.078*Math.cos(stroke)*effort-.019*glide-.025*fold
      membrane.emissiveIntensity=.28+heat*.59
      shoulder.rotation.order='YXZ'
      const recovery=Math.max(0,Math.cos(stroke))*effort
      shoulder.rotation.y=-d*(fold*1.07+.13*recovery+.09*glide)
      shoulder.rotation.x=.09*beat*effort-.11*lift
      shoulder.rotation.z=d*(.1+.28*fold+beat*effort*(.34+.13*climb)-.07*d*turn)
      shoulder.scale.x=1-fold*.29-.064*recovery
    }
    gold.emissive.set(style.wing).multiplyScalar(.76*heat)
  }}
}

