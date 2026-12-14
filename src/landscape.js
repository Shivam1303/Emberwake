import * as T from 'three'
import {cliffTexture} from './art.js'
import {pi,tau,seeded} from './masonry.js'
import {finishLine,reach,river} from './route.js'

export const patinas=[
  {stone:0xe0ae76,light:0xffdd9a,shadow:0x69443a,trim:0xc58939,flag:0xc53419,lit:0xffb235},
  {stone:0x67729f,light:0xd3d4ff,shadow:0x272549,trim:0xbb99ce,flag:0x4844c9,lit:0x92eaff},
  {stone:0x68545a,light:0xc38762,shadow:0x302934,trim:0xb46333,flag:0x8a2118,lit:0xff691d}
]
export function pillar(p,c,x,z,base,h,w=1){
  p('pillar',c.stone,x,base+h*.5,z,w,h,w)
  for(const [a,b,r,col] of [[0,.4,1.68,c.shadow],[.42,.24,1.48,c.light],[.7,.16,1.26,c.trim],[h-.83,.16,1.22,c.trim],[h-.61,.26,1.46,c.light],[h-.31,.31,1.72,c.shadow]])
    p('block',col,x,base+a+b*.5,z,w*r,b,w*r)
}
function roof(p,c,x,y,z,w,night){
  p('block',c.shadow,x,y,z,w,.37,w)
  p('metal',c.trim,x,y+.27,z,w+.54,.19,w+.54)
  p('block',c.light,x,y+.52,z,w+.25,.24,w+.25)
  p('pillar',c.stone,x,y+.94,z,w*.82,.72,w*.82)
  p(night?'peak':'dome',night?c.shadow:c.trim,x,y+1.21,z,w*.86,w*(night?1.42:.54),w*.86)
  p('point',c.light,x,y+w*(night?1.42:.54)+1.5,z,.42,2.1,.42)
}
function pavilion(p,c,x,z,h,w,night){
  if(!night)p('block',c.shadow,x,(h-1)*.5,z,w,h+1,w)
  p('relief',c.stone,x,h-(night?.54:1.6),z,w+.22,night?1.02:2.7,w+.22)
  p('block',c.light,x,h,z,w+1,.35,w+1)
  const rise=w*.72
  for(const dx of [-.39,.39])for(const dz of [-.39,.39])pillar(p,c,x+w*dx,z+w*dz,h,rise,w*.072)
  roof(p,c,x,h+rise,z,w,night)
  p('pearl',c.lit,x,h+rise*.61,z,.44,.93,.44)
}
function palm(p,x,y,z,h,rand){
  const lean=rand()*.26-.13
  p('pillar',0x62452d,x,y+h/2,z,.29,h,.29,lean)
  const top=x-Math.sin(lean)*h*.5
  for(let i=0;i<13;i++){
    const a=i*2.4,scale=2.6+rand()*1.65
    p('leaf',[0x486829,0x5e883c,0x98a93a,0x2b6339][i%4],top,y+h,z,scale,scale*.83,scale,0,a,(i-7)*.082)
  }
}
function arcade(p,c,x,z,base,side,night){
  const face=x-side*.25
  // The recessed bays use individual arch stones and a projecting keystone.
  p('block',c.shadow,x+side*2.2,base+3.1,z,3.2,6.2,22)
  for(let j=-2;j<=2;j++){
    const mid=z+4.2*j
    p('block',night?0x121127:0x41252a,x+side*.44,base+2.3,mid,.5,4.6,3.42)
    p('strip',c.lit,x+side*.14,base+2.2,mid,.12,1.79,.19)
    for(let k=0;k<11;k++){
      const angle=(k+.5)*pi/11
      p('block',k===5?c.light:c.stone,face,base+3.22+Math.sin(angle)*1.97,mid+Math.cos(angle)*1.97,
        k===5?1.24:.91,.76,.62,0,0,angle-pi/2)
    }
    pillar(p,c,face,mid-2.1,base,3.27,.62)
  }
  pillar(p,c,face,z+10.5,base,3.27,.62)
  p('block',c.stone,x,base+5.93,z,2.3,.94,22)
  p('block',c.shadow,x,base+6.38,z,2.68,.21,22.2)
  p('block',c.light,x,base+6.65,z,3.05,.31,22.5)
  for(let k=-5;k<=5;k++)p('block',c.stone,x,base+7.32,z+k*2,1,.99,.89)
}
function astrolabe(p,c,r){
  for(const angle of [0,1.18,-1.18]){
    p('rim',c.trim,0,0,0,r,r,r,angle,angle*.7,.38)
    p('wire',c.lit,0,0,0,r*.92,r*.92,r*.92,angle,angle*.7,.38)
  }
  for(let k=0;k<12;k++){
    const a=k*pi/6
    p('metal',c.light,Math.cos(a)*r*.55,Math.sin(a)*r*.55,0,r*.13,.21,.22,a)
  }
  p('pearl',0xc5faff,0,0,0,r*.19,r*.19,r*.19)
  p('shard',c.light,0,0,0,r*.12,r*.53,r*.12)
}
function wheel(p,c,size){
  p('rim',c.shadow,0,0,0,size,size,size*2)
  p('wire',c.lit,0,0,.45,size*.94,size*.94,size)
  p('pipe',c.trim,0,0,0,2.2,3,2.2,0,0,pi/2)
  for(let i=0;i<20;i++){
    const a=i*pi/10
    if(i%2===0)p('metal',c.trim,Math.cos(a)*size*.26,Math.sin(a)*size*.26,0,size*.48,.46,.8,a)
    p('block',c.stone,Math.cos(a)*size*.526,Math.sin(a)*size*.526,0,1.24,1.12,1.68,a)
  }
}

// A single continuous cliff per bank. The ledges use the same samples at
// section boundaries, with darker overhangs and narrow wet strata at the foot.
function cliff(group,region,side,d0,material){
  // Ridge height is sampled at global distances so adjacent meshes meet.
  const rows=[[-4,0],[1,.1],[1.4,.09],[4,.19],[4.6,.18],[7,.4],[7.8,.39],[10,.58],[11,.61],[14,.72],[17,.96],[22,1]]
  const positions=[],colors=[],indices=[]
  const tint=new T.Color([0x896349,0x4c5888,0x483841][region])
  for(let i=0;i<=42;i++){
    const d=d0+i*70/42
    const valley=side*1.37+.044*d
    const h=17+9*Math.sin(.021*d+side)+6*Math.cos(.075*d)+2.9*Math.sin(d*.44)
    for(const [j,[offset,r]] of rows.entries()){
      const rough=Math.sin(1.77*d+offset*.21)+.5*Math.cos(2.83*d+offset*.41)
      const width=27+3*Math.sin(valley)+.79*offset+rough*1.3+Math.sin(j*3+d*.17)*1.1
      const y=offset*.24+(h+4)*r+rough*.52
      positions.push(river(region,d)+side*width,y,-d)
      let col=tint.clone().multiplyScalar((.57+r*.41+rough*.082)*(j%2===0?.64:1.12))
      if(region===0&&r>.5)col.lerp(new T.Color(0x465631),r*.76)
      colors.push(...col.toArray())
      const k=positions.length/3-1
      if(i&&j)indices.push(k-13,k-12,k,k-13,k,k-1)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setIndex(indices);g.computeVertexNormals()
  group.add(new T.Mesh(g,material))
}

function cliffMaterial(){
  const m=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true,map:cliffTexture()})
  m.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 cliffPos;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n cliffPos=position;')
    shader.fragmentShader='varying vec3 cliffPos;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 q=cliffPos;
      float f=q.y+.9*sin(q.z*.21)+.61*cos(q.x*.45)+.13*sin(q.z*1.62);
      float cracks=.67+.32*smoothstep(.0,.17,fract(f*.61));
      vec2 rockUV=vec2(q.z+.34*q.x,f);
      float bed=texture2D(map,rockUV*vec2(.052,.14)).g;
      float grain=texture2D(map,rockUV*.31).g;
      diffuseColor.rgb*=cracks*(.36+1.24*bed+.65*grain);
    `)
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>','')
  }
  return m
}

// Independent seeds keep the existing landmarks fixed as scenery changes.
function shoreline(p,region,x,z,side,h,rand){
  if(region===1){
    const ridge=x+side*(23+rand()*23)
    for(let k=-2;k<=2;k++){
      const rise=(4+rand()*15)*(1-.26*Math.abs(k))
      p('rock',0x383460,ridge,0,z+k*5,16,rise*2,13,.18*k,rand()*pi)
      p('crystal',0x8766d9,ridge,0,z+k*5,5,rise*1.6,5,.17*k,rand()*pi)
    }
    return
  }
  const hot=region===2
  for(let k=0;k<4;k++){
    const mid=z+rand()*19-9
    const size=1+rand()*(hot?4:1.8)
    for(let j=0;j<7;j++){
      const r=size*(1-j*.12)
      const a=x-side*((hot?3:3.4)+rand()*1.7)
      p('rock',hot?(j%2?0x362936:0x514148):(j%2?0x756045:0x868057),
        a,0,mid+(rand()-.5)*5,r,r*(hot?1.46:.84),r*1.35,rand(),rand()*pi)
    }
    if(!hot)for(let t=0;t<10;t++){
      const r=1+rand()*1.6
      p('leaf',[0x36592c,0x718c35,0x98aa47][t%3],x-side*2.97,h+.19,mid,
        r,r,r,0,t*2.4,-.65+rand()*.86)
    }
  }
}

export function landscape(parent,region,make,fall){
  const c=patinas[region],rows=[]
  const night=region===1,lava=region===2
  const rock=night?null:cliffMaterial()
  for(let i=-1;i<=Math.ceil((finishLine+196)/70);i++){
    const d0=i*70,part=Math.max(0,Math.min(2,Math.floor(d0/reach)))
    const g=new T.Group(),motors=[],rand=seeded(8841+(i+1)*657+region*331)
    parent.add(g)
    // Place each architectural ensemble against its own point on the bend.
    make(g,p=>{
      for(const side of [-1,1]){
        if(!night)cliff(g,region,side,d0,rock)
        for(let j=0;j<3;j++){
          const d=d0+10+j*23+side*3,z=-d
          const n=i*3+j+(side>0?2:0),h=3+rand()*6
          const x=river(region,d)+side*(20+rand()*3)
          const detail=seeded(51938+(i+1)*971+side*311+j*57)
          shoreline(p,region,x,z,side,h,detail)
          if(region===0){
            const stepped=(n+part)%3===0
            p('block',c.shadow,x+side*3,h*.49-1,z,10,h+1,24)
            // Basal ledges, damp masonry and creepers soften the canal edge.
            for(let m=0;m<8;m++){
              const zz=z+m*2.86-10
              const v=.22+rand()*.57
              p('block',0x63503c,x-side*2.81,v*.35,zz,1.25,v,2.78)
              if(m%3!==0)continue
              for(let k=0;k<5;k++){
                const len=(.5+rand()*2.7)*(k===2?1.3:.82)
                p('leaf',k%2?0x698932:0x395a2c,x-side*3.16,h+.06,zz+.24*k,2,1.6,len,0,-side*.64,1.42)
              }
            }
            for(let k=0;k<4;k++)p(k===2?'relief':'block',k===1?c.light:c.stone,
              x-side*1.9,h*(k+.5)/4,z,1.45,h*.242,23.3)
            p('block',c.light,x,h,z,6.4,.39,24)
            if(stepped)for(let k=0;k<10;k++)p('block',k%2?c.stone:c.light,x+side*(k*.48-5),k*.375-.03,z,1.12,.41,21)
            if(n%3!==1)arcade(p,c,x-side*1.08,z,h,side,false)
            if(n%3===1||part===2){
              pavilion(p,c,x+side*3,z,h+1.3+(n%3===1?0:6),7+rand()*5,false)
            }
            for(let k=0;k<3;k++){
              palm(p,x-side*(n%3===1?1.6:2.86),h,z+(k-1)*7+(rand()-.5)*4,3+rand()*6,rand)
            }
            if(n%3===2||part===1&&j===0)fall(g,x-side*2.85,h,z,side,3.7)
            if(n%2===0)p('pennant',c.flag,x-side*3,h+4.3,z,2.34,6,1,0,-side*1.13)
          }else if(night){
            const high=(n+part)%3===0||part===1,base=high?8+rand()*5:0
            const platform=high?5:3
            if(high||n%3!==0){
              p('peak',c.stone,x,base+platform,z,14,high?6:12,14,pi)
              p('pipe',c.trim,x,base+platform,z,14.65,.37,14.65)
              p('bead',c.lit,x,base+platform-.45,z,13.9,.11,13.9)
              for(let k=0;k<14;k++){
                const a=k*tau/14,dx=Math.cos(a),dz=Math.sin(a),r=1.4+detail()*2.4
                p('rock',0x504580,x+dx*5.5,base+platform-1.3,z+dz*5.5,r,r*1.54,r,.3,detail()*pi)
                if(k%3===0)for(let t=-1;t<=1;t++){
                  p('crystal',t?0x8654c7:0xbb98ff,x+dx*5.9,base+platform,z+dz*5.9+t*.64,
                    1.42,2+detail()*3+(t?0:2),1.42,t*.36,detail()*pi)
                }
              }
              if(n%4!==0)pavilion(p,c,x,z,base+platform+1.1,6+rand()*3,true)
              if(high&&n%2===0)fall(g,x-side*6.8,base+platform,z,side,1.4)
              for(let k=-1;k<=1;k+=2){
                const y=base+platform
                p('peak',c.stone,x-side*3,y,z+k*4,2.4,6,2.4)
                p('shard',c.lit,x-side*3,y+6,z+k*4,.45,1.86,.45)
              }
            }
            if((n+part)%4===0){
              const b=make(g,emit=>astrolabe(emit,c,9+part*2))
              b.position.set(x-side*3.2,high?10:14,z)
              motors.push({b,side,orb:true})
            }
            if(part===1&&n%2===0)arcade(p,c,x+side*4,z,3.3,side,true)
          }else{
            for(let k=0;k<10;k++){
              const r=rand(),v=3+8*rand()+part*2.4
              const a=x+side*(r*6-2),b=z+11-k*2.3
              p('basalt',r>.5?c.shadow:c.stone,a,v*.48-.37,b,4.1,v,4.1,.03*side)
              if(k%4===1)p('bead',c.lit,a,v*.78,b,4.18,.16,4.18)
            }
            if((n+part)%3===0){
              const y=10+h
              p('pillar',c.shadow,x,y*.49,z,10,y,10)
              for(let k=0;k<8;k++)p(k%3?'pipe':'bead',k%3?c.trim:c.lit,x,y-k*1.7,z,10.4,k%3?.44:.17,10.4)
              for(let k=-2;k<=2;k++)p('pipe',c.stone,x+side*k*1.23,y,z,1,4+rand()*9,1)
              fall(g,x-side*5.06,y-2,z,side,2.3)
            }
            if(n%3===1){
              const b=make(g,emit=>wheel(emit,c,14+part))
              b.position.set(x-side*3,8,z)
              motors.push({b,side,orb:false})
              p('pipe',c.shadow,x,8,z,2,10,2,pi/2)
            }
          }
        }
      }
    })
    rows.push({d0,g,motors})
  }
  return (distance,time)=>{
    for(const {d0,g,motors} of rows){
      g.visible=d0-distance<202&&d0-distance>-104
      if(!g.visible)continue
      for(const {b,side,orb} of motors){
        b.rotation.order='YXZ'
        b.rotation.y=orb?time*.16:-side*1.12
        b.rotation.z=time*side*(orb?.21:.42)
      }
    }
  }
}
// Landmarks are fixed in world space. The first two mark the save points.
// The last one sits beyond the final combat area, framing the guardian.
export function landmarks(parent,region,make){
  const c=patinas[region]
  const entries=[reach,2*reach,finishLine+89].map((at,index)=>{
    const hall=new T.Group()
    parent.add(hall)
    hall.position.set(river(region,at),0,-at)
    const deep=index===1?3:1
    const boss=index===2
    make(hall,p=>{
      for(let i=0;i<deep;i++){
        const z=i*11-11*(deep-1)*.5
        for(let side of [-1,1]){
          const x=side*14
          if(region===2){
            for(let k=0;k<3;k++){
              p('basalt',c.shadow,x+k*side*1.75,10,z,3.56,23+k*4,4)
              p('strip',c.lit,x+k*side*1.75,9,z+1.81,.2,17+k*3,.22)
              for(let j=0;j<6;j++)p('pipe',c.trim,x+k*side*1.75,3.38*j,z,3.75,.35,3.75)
            }
          }else{
            for(const dx of [0,2.6])pillar(p,c,x+side*dx,z,-1,18,1.9)
            for(const h of [2,15.7,18])p('relief',c.stone,x+side*1.32,h,z,5.31,2.2,3.57)
            p('pennant',c.flag,x-side*.4,11.67,z+1.91,2.51,8.8,1)
            p('metal',c.trim,x-side*.4,16.15,z+1.93,3.43,.24,.47)
          }
        }
        if(region===1)continue
        if(region===2){
          for(let k=0;k<13;k++)p('metal',c.trim,(k-6)*2.1,17,z,.47,5.34,1,k%2?.44:-.44)
          for(let y of [14.76,19.42]){
            p('block',c.shadow,0,y,z,31.42,.8,2.1)
            p('strip',c.lit,0,y,z+1.14,31.26,.17,.18)
          }
        }else{
          for(let k=0;k<33;k++){
            const a=pi*(k+.5)/33
            const y=10.7+Math.sin(a)*9
            p('relief',k%2?c.light:c.stone,Math.cos(a)*13.22,y,z,1.7,1.34,3.15,a)
            p('metal',c.trim,Math.cos(a)*12.32,y-.41,z,1,1.24,3.46,a)
          }
          p('block',c.light,0,20.44,z,31,.65,4)
          for(let k=-6;k<=6;k++){
            p('pillar',c.stone,k*2.5,22.3,z,.68,3.6,.68)
            p('pearl',c.lit,k*2.5,23.47,z+.49,.32,.65,.32)
          }
          p('block',c.shadow,0,24,z,32,.46,4.24)
        }
      }
      if(!region)roof(p,c,0,24.41,0,boss?19:11,false)
      if(region===1){
        for(let j=0;j<3;j++){
          const w=33+j*4
          p('rim',c.trim,0,10,0,w,w,w*.32,0,j===0?0:(j===1?.49:-.49))
          p('wire',c.lit,0,10,.2,w-1,w-1,w,0,j===0?0:(j===1?.49:-.49))
        }
        for(let j=0;j<=12;j++){
          const a=j*pi/12
          p('shard',c.light,18*Math.cos(a),10+18*Math.sin(a),1,2,j===6?7:3,2,a-pi/2)
        }
      }
      for(const side of [-1,1]){
        if(region!==2)roof(p,c,side*15.3,19.2,0,7.61,region===1)
        if(region===2)p('pipe',c.shadow,side*16.4,22.3,0,5.72,15.42,5.72)
      }
    })
    const gears=[]
    if(region!==0)for(const side of [-1,1]){
      const b=make(hall,p=>region===2?wheel(p,c,10):astrolabe(p,c,6))
      b.position.set(side*15.1,15.4,deep*5)
      gears.push(b)
    }
    return {hall,at,gears}
  })
  return (d,t)=>{
    for(const {hall,at,gears} of entries){
      hall.visible=at-d>-44&&at-d<199
      if(hall.visible)gears.forEach((b,i)=>b.rotation.z=t*(i?1:-1)*.55)
    }
  }
}
