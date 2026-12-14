import {patinas,pillar} from './landscape.js'
import {river,swing,clears} from './route.js'
import {pi} from './masonry.js'

function canopy(p,c,region,deck){
  p('block',c.shadow,0,deck,0,36,.74,3.6)
  p('metal',c.trim,0,deck+.45,0,36,.2,3.8)
  for(const side of [-1,1]){
    pillar(p,c,side*14.8,0,-.5,deck+.5,2.5)
    p('relief',c.stone,side*14.8,deck+2,0,4,4,4)
    p(region?'peak':'dome',c.trim,side*14.8,deck+4,0,5,region===1?7:3.5,5)
    p('point',c.light,side*14.8,deck+(region===1?11:8),0,.48,2.52,.48)
    for(let k=1;k<7;k++)p('block',c.stone,side*(14.8-k*.47),deck-2.68+.33*k,0,1.09,.65,3)
  }
  for(let i=-5;i<=5;i++){
    const x=i*2.37
    p('block',c.light,x,deck+1.16,0,.62,1.28,1.56)
    p('block',c.stone,x,deck+1.94,0,2.41,.32,1.73)
    p('pearl',c.lit,x,deck+2.36,0,.26,.57,.26)
  }
}
function gate(p,c,region){
  for(const side of [-1,1]){
    const x=side*6.9
    pillar(p,c,x,0,-.5,8.05,1.54)
    p('relief',c.light,x,1.55,0,2.7,2.35,2.55)
    p('pennant',c.flag,x+side*1.62,5.18,0,1.28,4.41,1)
    p('metal',c.trim,x+side,7.36,0,3,.17,.23)
    p(region?'peak':'dome',c.trim,x,7.62,0,2.4,region?5:2.1,2.4)
  }
  for(let i=0;i<29;i++){
    const a=(i+.5)*pi/29
    const h=i===14?2.22:1.57
    p('relief',i%2?c.light:c.stone,6.85*Math.cos(a),7.55+6.85*Math.sin(a),0,h,.76,1.84,a)
    p('metal',c.trim,5.94*Math.cos(a),7.55+5.94*Math.sin(a),0,.29,.68,2,a)
  }
  p('wire',0xffcf57,0,7.2,1,10.6,10.6,10.6)
  p('rim',c.trim,0,7.2,.54,11.1,11.1,9)
  p('shard',0xffdd77,0,13.4,1.42,1.91,3.46,1.17)
  p('pearl',0xffea84,0,13.4,2,.8,.8,.32)
}
const warning=0xff4b28,guide=0x59fff1
function chevrons(p,x,y,angle){
  for(const side of [-1,1]){
    const ax=.56*side
    p('strip',guide,x+ax*Math.cos(angle),y+ax*Math.sin(angle),0,1.44,.19,.12,angle-side*.63)
  }
}
// Recessed bosses and lit spokes tie the lifts to each realm's skyline.
function seal(p,c,region,x,y,z,size){
  p('rim',c.trim,x,y,z,size,size,size*1.45)
  p('wire',c.lit,x,y,z+.1,size*.91,size*.91,size)
  const n=[12,8,10][region]
  for(let i=0;i<n;i++){
    const a=i*2*pi/n,rad=size*.32
    p('metal',i%2?c.light:c.trim,x+Math.cos(a)*rad,y+Math.sin(a)*rad,z,size*.23,size*.051,.31,a)
  }
  if(region===1){
    p('rim',c.light,x,y,z+.16,size*.64,size*.31,size*.37,.56)
    p('rim',c.light,x,y,z+.16,size*.64,size*.31,size*.37,-.56)
  }
  p('pearl',c.lit,x,y,z+.18,size*.21,size*.21,.57)
}
function drum(p,c,region){
  p('pipe',c.shadow,0,-3.45,0,.36,7.1,.36)
  for(let i=0;i<8;i++)p('pipe',c.trim,0,-i*.86,0,.66,.23,.66)
  if(!region){
    p('bell',c.trim,0,-13.5,0,9.6,8,9.6)
    for(const [y,w] of [[-13.18,9.98],[-12.6,9.36],[-11.1,6.9],[-8.9,6.54],[-7.58,6.26]]){
      p('pipe',c.shadow,0,y,0,w,.34,w)
      p('bead',warning,0,y+.18,0,w+.05,.11,w+.05)
    }
    p('pearl',warning,0,-13.6,0,1.42,1.6,1.42)
  }else{
    p('rim',c.trim,0,-10,0,8.57,8.57,11)
    p('wire',warning,0,-10,.28,8.04,8.04,8)
    for(let k=0;k<16;k++){
      const a=k*pi/8
      p('metal',c.trim,3.9*Math.cos(a),-10+3.9*Math.sin(a),0,1.52,.58,.88,a)
      if(k%2===0)p('block',c.stone,2*Math.cos(a),-10+2*Math.sin(a),0,3.4,.46,.85,a)
    }
    p('shard',c.trim,0,-10,0,5.5,7,3.8)
    p('pearl',warning,0,-10,1.4,2.19,2.19,1.2)
    p('rim',c.shadow,0,-10,1.4,2.61,2.61,5)
  }
}

export function trials(scene,s,make){
  const {region}=s,c=patinas[region]
  const gates=s.gates.map(g=>make(scene,p=>gate(p,c,region)))
  const challenges=s.obstacles.map(o=>{
    const k=o.kind,over=k==='D',under=k==='U',pendulum=k==='P'
    const sign=k==='L'?1:-1
    const bridge=make(scene,p=>{
      if(!under)canopy(p,c,region,over?9.3:16.5)
      else for(const v of [-1,1])pillar(p,c,14.8*v,0,0,9,2.3)
      if(!over&&!under&&!pendulum){
        for(let j=-1;j<=1;j++)p('pipe',c.shadow,sign*(8.25+j*5),13.7,0,.18,5.7,.18)
      }
    })
    bridge.position.set(river(region,o.at),0,-o.at)
    const hazard=make(bridge,p=>{
      if(pendulum){drum(p,c,region);return}
      if(over||under){
        const y=over?7:2.1
        p('block',c.shadow,0,y,0,28,4.58,2.4)
        for(let i=-6;i<=6;i++){
          p('relief',c.stone,2.12*i,y,1.11,2.02,3.88,.51)
          if(i%2===0)p('metal',c.trim,2.12*i,y,1.58,.22,4.1,.21)
        }
        for(const k of [-1,0,1])seal(p,c,region,k*7.6,y,1.87,3.13)
        p('metal',c.trim,0,over?4.87:4.29,0,28,.56,3.04)
        p('strip',warning,0,over?4.66:4.53,1.58,28,.19,.12)
        for(let i=-6;i<=6;i++){
          const x=i*2.1
          p('metal',c.trim,x,over?4.66:4.51,1.42,.85,.85,.34,pi/4)
          p('strip',warning,x,over?4.66:4.51,1.68,.42,.42,.17,pi/4)
        }
      }else{
        p('block',c.shadow,sign*6.7,6.21,0,15.78,13.16,2.3)
        for(let i=0;i<6;i++){
          const x=sign*(.29+2.55*i)
          p('relief',c.stone,x,6.28,1.15,2.36,12,.38)
          p('metal',c.trim,x-sign*1.27,6.21,1.32,.26,13,.35)
        }
        for(const y of [1,11.65,12.4])p('metal',c.trim,sign*6.7,y,1.35,15.8,.38,.5)
        p('strip',warning,-sign*1.24,6.25,1.57,.22,13.17,.27)
        seal(p,c,region,sign*6.56,6.21,1.86,7.27)
        for(const k of [-1,1]){
          p('pennant',c.flag,sign*6.56+k*5.5,7,1.94,1.55,8.15,1)
          p('metal',c.trim,sign*6.56+k*5.5,11.1,1.93,2.09,.22,.38)
        }
      }
    })
    const path=make(bridge,p=>{
      const dirs=pendulum?[-1,1]:[over||under?0:-sign]
      for(const side of dirs)for(let i=0;i<3;i++){
        const x=side*7.5,y=over?2.1:under?8.35:8.25
        const z=3+i*3
        p('pearl',guide,x,y,z,.31,.31,.31)
        if(i===0)chevrons((type,col,a,b,_,w,h,d,roll)=>p(type,col,a,b,z,w,h,d,roll),
          x,y+(over?1:-1),over?pi:under?0:-side*pi/2)
      }
    })
    return {o,bridge,hazard,path}
  })
  return function update(s){
    for(let i=0;i<gates.length;i++){
      const g=s.gates[i],d=g.at-s.distance
      gates[i].position.set(river(region,g.at)+g.x,0,-g.at)
      gates[i].visible=d>-18&&d<186
      gates[i].scale.x=1+Math.max(0,-d)*.16
    }
    for(const {o,bridge,hazard,path} of challenges){
      const d=o.at-s.distance
      bridge.visible=d>-22&&d<182
      if(!bridge.visible)continue
      const retract=Math.max(0,-d)*1.4
      if(o.kind==='P'){
        hazard.position.y=16.18+retract
        hazard.rotation.z=swing(d)
      }else{
        const phase=Math.max(0,Math.min(1,(d-41)/49))
        hazard.position.y=phase*phase*(3-2*phase)*(o.kind==='U'?-4:o.kind==='D'?1.6:9)+(o.kind==='U'?-retract:retract)
      }
      path.visible=d<72&&d>4
      path.scale.y=clears(o,s.x,s.y)?1:.94
    }
  }
}
