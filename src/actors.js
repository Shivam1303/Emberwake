import {river,heading} from './route.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {tile} from './art.js'
import {inReach} from './flight.js'

const tau=2*Math.PI
const vector=(...a)=>new T.Vector3(...a)
function add(parent,geometry,material,x=0,y=0,z=0){
  const mesh=new T.Mesh(geometry,material)
  parent.add(mesh);mesh.position.set(x,y,z)
  return mesh
}
const group=parent=>{const g=new T.Group();parent.add(g);return g}
function batch(parent,material,parts){
  return add(parent,mergeGeometries(parts.map(g=>g.index?g.toNonIndexed():g)),material)
}
function spike(a,b,r,end=.006){
  const d=vector(...b).sub(vector(...a))
  const g=new T.CylinderGeometry(end,r,d.length(),8)
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(vector(0,1,0),d.normalize()))
  return g.translate(...a.map((n,i)=>(n+b[i])/2))
}
function hatchling(parent,skin,gilt){
  const body=group(parent)
  const solid=[new T.SphereGeometry(.3,10,8).scale(1,.85,2.2),
    new T.SphereGeometry(.24,10,8).translate(0,.22,-.57),
    spike([0,0,.31],[0,-.23,1.42],.21)]
  for(const d of [-1,1]){
    solid.push(spike([.1*d,.37,-.53],[.28*d,.63,-.33],.071))
    solid.push(spike([.15*d,-.08,.06],[.27*d,-.25,.51],.098))
  }
  batch(body,skin,solid)
  const wings=[]
  for(const d of [-1,1]){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute([.14*d,0,-.4,.8*d,.27,-.6,1.77*d,.08,-.17,1.07*d,.02,.08,.87*d,0,.53,.4*d,0,.39,.13*d,0,.55],3))
    g.setIndex([0,1,6,1,2,3,1,3,4,1,4,5,1,5,6])
    g.setAttribute('uv',new T.Float32BufferAttribute([.02,.15,.5,0,.97,.92,.76,.88,.53,1,.24,.86,.02,.95],2))
    g.computeVertexNormals()
    const wing=add(body,g,gilt)
    batch(wing,skin,[spike([.13*d,0,-.34],[.8*d,.27,-.6],.077,.051),
      spike([.8*d,.27,-.6],[1.77*d,.08,-.17],.061),
      spike([.8*d,.27,-.6],[.87*d,0,.53],.043),
      spike([.8*d,.27,-.6],[.13*d,0,.55],.049)])
    wings.push(wing)
  }
  return {body,flap(t){wings[0].rotation.z=Math.sin(t*8)*.56;wings[1].rotation.z=-wings[0].rotation.z}}
}
function halo(){
  const c=document.createElement('canvas')
  c.width=c.height=128
  const g=c.getContext('2d'),r=g.createRadialGradient(64,64,0,64,64,64)
  r.addColorStop(0,'#fff');r.addColorStop(.21,'#ffffff99');r.addColorStop(.5,'#ffffff33');r.addColorStop(1,'#ffffff00')
  g.fillStyle=r;g.fillRect(0,0,128,128)
  return new T.CanvasTexture(c)
}
export function actors(scene,s){
  const map=tile(3),rock=tile(2)
  const metal=new T.MeshStandardMaterial({map,color:0xffcf78,metalness:.34,roughness:.38,bumpMap:map,bumpScale:.15})
  const black=new T.MeshStandardMaterial({color:0x54416c,map:rock,bumpMap:rock,bumpScale:.18,metalness:.3})
  const glow=color=>new T.MeshBasicMaterial({color,fog:false,side:T.DoubleSide})
  const silk=glow(0x61ffec),danger=glow(0xff3248),white=glow(0xfffbd0)
  const tint=glow(s.weapon.color),power=glow(s.dragon.wing),foe=glow(s.rival.wing)
  const young=new T.MeshStandardMaterial({color:0x30d5cc,map:tile(1),emissive:0x147274,emissiveIntensity:.74,side:T.DoubleSide})
  const tex=halo()
  const shine=(parent,color,size)=>{
    const sprite=new T.Sprite(new T.SpriteMaterial({map:tex,blending:T.AdditiveBlending,depthWrite:false,color,transparent:true}))
    sprite.scale.set(size,size,1)
    parent.add(sprite)
    return sprite
  }
  const offset=at=>river(s.region,at)
  const objects=s.enemies.map(e=>{
    const root=group(scene),spin=group(root)
    const ring=(r,w,m,z=0)=>add(spin,new T.TorusGeometry(r,w,8,48),m,0,0,z)
    const boss=e.kind==='boss',cage=e.kind==='prison'
    let baby,core
    if(cage){
      const bars=[]
      for(let k=0;k<8;k++){
        const a=k*tau/8,x=Math.sin(a)*2,z=Math.cos(a)*2
        bars.push(spike([x,-1.59,z],[x,1.28,z],.059,.059),spike([x,1.28,z],[0,2.27,0],.066,.041))
      }
      for(const y of [-1.61,1.26])bars.push(new T.TorusGeometry(2,.145,6,28).rotateX(Math.PI/2).translate(0,y,0))
      batch(spin,metal,bars)
      core=add(spin,new T.OctahedronGeometry(.46),silk,0,2.43,0)
      for(const y of [-1.72,1.39]){
        const hoop=ring(2,.048,silk);hoop.rotation.x=Math.PI*.5;hoop.position.y=y
      }
      for(let i=0;i<6;i++){
        const a=i*tau/6
        const gem=add(spin,new T.OctahedronGeometry(.235),silk,Math.cos(a)*2,-1.63,Math.sin(a)*2)
        gem.scale.y=1.72
      }
      baby=hatchling(root,metal,young)
      baby.body.rotation.y=2.1
      shine(root,0x29ffd7,5.2)
    }else{
      const crown=[],tips=[]
      const n=boss?12+s.region*4:8
      for(let i=0;i<n;i++){
        const a=i*tau/n
        const r=boss?2.12+.71*(i%2):2
        crown.push(new T.BoxGeometry(.46,.72,.67).translate(0,1.45,0).rotateZ(a))
        tips.push(new T.ConeGeometry(.21,r-1.48,6).translate(0,(r+1.48)/2,0).rotateZ(a))
      }
      batch(spin,metal,crown);batch(spin,black,tips)
      ring(1.41,.16,black);ring(1.2,.052,danger,.4)
      add(root,new T.SphereGeometry(1.21,28,16),black)
      core=add(root,new T.SphereGeometry(.88,20,12),danger,0,0,.94)
      core.scale.y=.74
      const iris=glow(0xffb24c)
      const striae=[]
      for(let i=0;i<44;i++){
        const a=tau*i/44, r=.51+.08*Math.sin(i*141)
        striae.push(spike([Math.cos(a)*r,Math.sin(a)*r*.78,1.63],[Math.cos(a)*.26,Math.sin(a)*.25,1.83],.015))
      }
      batch(root,iris,striae)
      add(root,new T.SphereGeometry(.066,9,8),white,.13,.19,1.88)
      add(root,new T.SphereGeometry(.4,14,10),black,0,0,1.716).scale.set(.43,1.29,.41)
      shine(root,0xff2446,4.7).position.z=1.64
      if(boss){
        root.scale.setScalar(3.26)
        const fins=[],jewels=[]
        for(const d of [-1,1]){
          for(let j=0;j<5;j++){
            const a=d*(1.92+j*.28),y=.73-j*.4
            const rise=[1.6-j*.78,1.97-j*.15,3.45-j*.36][s.region]
            const width=[2.8,2.58,1.23][s.region]
            fins.push(spike([a,y,0],[a+d*width,y+rise,-.89],.44,.05))
            jewels.push(spike([a,y,.42],[a+d*width*.74,y+rise*.78,-.24],.074,.03))
          }
        }
        batch(root,metal,fins);batch(root,danger,jewels)
        ring(2.21,.036,danger)
        ring(2.36,.043,metal)
      }
    }
    if(boss){
      const emblem=glow([0xffc052,0xbfa1ff,0xff611d][s.region])
      const crown=[]
      for(let i=0;i<9;i++){
        const a=(i-4)*.23
        const h=[.79,1.45,1.1][s.region]*(i%2?.6:1)
        crown.push(new T.OctahedronGeometry(.23).scale(.72,h*3.4,1).translate(0,2.74,0).rotateZ(a))
      }
      batch(root,emblem,crown)
    }
    const marker=group(root)
    for(let j=0;j<4;j++){
      const bracket=add(marker,new T.TorusGeometry(boss?1.89:2.82,.055,5,12,.66),white,0,0,.17)
      bracket.rotation.z=j*Math.PI/2+.455
    }
    return {e,root,spin,core,marker,baby}
  })
  const allies=Array.from({length:6},()=>{
    const child=hatchling(scene,metal,young)
    shine(child.body,0x40d9ed,1.4)
    return child
  })
  // Hatchlings the rival has carried off trail behind it in its own colours.
  const captives=Array.from({length:6},()=>{
    const child=hatchling(scene,black,foe)
    shine(child.body,s.rival.wing,1.2)
    return child
  })
  const bolts=Array.from({length:18},()=>{
    const g=group(scene)
    const orb=add(g,new T.IcosahedronGeometry(.28,1),tint)
    shine(g,s.weapon.color,2.1)
    add(g,new T.CylinderGeometry(.035,.13,2.1,6).rotateX(-Math.PI/2),white,0,0,1)
    return {g,orb}
  })
  const warnings=Array.from({length:3},()=>{
    const g=group(scene)
    const mat=new T.MeshBasicMaterial({color:0xff1835,transparent:true,depthWrite:false,side:T.DoubleSide})
    add(g,new T.PlaneGeometry(2,52).rotateX(-Math.PI/2),mat,0,.085,-16)
    for(const d of [-1,1])add(g,new T.BoxGeometry(.027,.11,52),danger,d,.14,-16)
    const falling=add(g,new T.OctahedronGeometry(.58),danger)
    shine(falling,0xff244b,5)
    return {g,mat,falling}
  })
  const pulse=add(scene,new T.TorusGeometry(1,.035,6,48),power)
  const shield=add(scene,new T.SphereGeometry(2.1,18,12),new T.MeshBasicMaterial({color:s.dragon.wing,transparent:true,opacity:.13,depthWrite:false,wireframe:true}))
  const particles=new T.BufferGeometry(),arr=new Float32Array(1100*3),items=[]
  particles.setAttribute('position',new T.BufferAttribute(arr,3))
  const fx=new T.Points(particles,new T.PointsMaterial({map:tex,color:s.dragon.color,size:.54,transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
  scene.add(fx);fx.frustumCulled=false
  function burst(x,y,z,count,r){
    const rand=()=>Math.random()-.5
    for(let i=0;i<count&&items.length<1100;i++)items.push({x:x+offset(-z),y,z,dx:rand()*r,dy:rand()*r,dz:rand()*r,t:Math.random()*.65+.18})
  }
  return {burst,draw(s,dt){
    const t=s.time,center=offset(s.distance),yaw=-Math.atan(heading(s.region,s.distance))
    for(const {e,root,spin,core,baby,marker} of objects){
      const d=e.at-s.distance
      root.visible=d<145&&d>0&&e.hp>0
      if(!root.visible)continue
      root.position.set(offset(e.at)+e.x,e.y+Math.sin(t*2.7+e.at)*.21,-e.at)
      spin.rotation.z=t*(baby?.16:.52)
      if(baby){
        spin.rotation.z=0;spin.rotation.y=t*.55
        baby.flap(t)
      }
      marker.visible=d<74&&(e.kind!=='boss'||!!s.phase)&&inReach(s,e)
      core.material=e.flash>0?white:baby||s.freeze?silk:danger
    }
    allies.forEach(({body,flap},i)=>{
      body.visible=i<s.rescued
      const j=Math.floor(i/2)
      const sign=i%2?1:-1
      body.position.set(offset(s.distance+3.4+j*2.6)+s.x*.59+sign*(5.2+j*1.95),s.y+1.8+Math.sin(3*t+i)*.38,-s.distance-3.4-j*2.6)
      body.rotation.y=yaw-s.vx*.02
      body.scale.setScalar(.91);flap(t+i)
    })
    const r=s.rival
    captives.forEach(({body,flap},i)=>{
      body.visible=r.arrived&&!r.beaten&&i<r.stolen
      if(!body.visible)return
      const sign=i%2?1:-1,back=2.6+Math.floor(i/2)*2.2
      body.position.set(offset(r.d-back)+r.x+sign*(2.6+i*.6),r.y+1.2+Math.sin(3*t+i)*.3,-r.d+back)
      body.rotation.y=yaw;body.scale.setScalar(.8);flap(t+i*1.3)
    })
    bolts.forEach(({g,orb},i)=>{
      const p=s.shots[i];g.visible=!!p
      if(!p)return
      g.position.set(offset(p.at)+p.x,p.y,-p.at)
      const theirs=p.by==='rival'||p.by==='ally'
      orb.material=theirs?foe:p.side?silk:tint
      g.scale.setScalar(theirs?.75:p.side?.57:s.relic===2?2:s.relic===1?1.2:.91)
      g.lookAt(2*g.position.x-offset(p.e.at)-p.e.x,2*p.y-p.e.y,p.e.at-2*p.at)
    })
    warnings.forEach(({g,mat,falling},i)=>{
      const c=s.curses[i];g.visible=!!c
      if(!c)return
      g.position.set(center+c.x,0,-s.distance);g.rotation.y=yaw
      g.scale.x=c.width;mat.opacity=.24+.19*Math.sin(17*t)
      falling.position.set(0,s.y+.4,-36*c.left/c.total)
      falling.scale.x=1/c.width
    })
    pulse.visible=s.pulse>0
    pulse.position.set(center+s.x,s.y,-s.distance-2-(.85-s.pulse)*28)
    pulse.scale.setScalar(1+(.85-s.pulse)*16)
    shield.visible=s.shield>0
    shield.position.set(center+s.x,s.y,-s.distance)
    if(s.y<2.1)burst(s.x,.62,-s.distance+1,4,6)
    for(let i=items.length-1;i>=0;i--){
      const p=items[i]
      if((p.t-=dt)<0){items.splice(i,1);continue}
      p.x+=p.dx*dt;p.y+=p.dy*dt;p.z+=p.dz*dt
    }
    items.forEach((p,i)=>particles.attributes.position.setXYZ(i,p.x,p.y,p.z))
    particles.setDrawRange(0,items.length);particles.attributes.position.needsUpdate=true
  }}
}

