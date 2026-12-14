import {reach,finishLine,routeEnemies,routeGates,obstacles,clears} from './route.js'
export const dragons=[
  {name:'Vesper',title:'Warden of dusk',skill:'Moonveil',effect:'Freeze all hostile magic for 6 seconds.',color:'#b19aff',body:0x4058b9,wing:0x9456ff,scale:0x233270,horn:0xe4e6ff,eye:0x86e8ff,hp:5,turn:19},
  {name:'Pyre',title:'Heart of the caldera',skill:'Solar flare',effect:'Blast every visible enemy and prison.',color:'#ff8851',body:0xe6431e,wing:0xff521b,scale:0x931d14,horn:0x48242a,eye:0xffae37,hp:6,turn:15},
  {name:'Soryn',title:'Keeper of the tide',skill:'Jade bloom',effect:'Restore two hearts and gain a short shield.',color:'#5ff1cc',body:0x13bd9c,wing:0x2ad9bd,scale:0x075a54,horn:0xffdf86,eye:0xffd74c,hp:5,turn:17}
]
export const relics=[
  {name:'Starfire',text:'Rapid bolts · precise aim',range:5.8,damage:1,interval:.21,color:0xffba46},
  {name:'Arc bloom',text:'Forks to nearby targets',range:8.5,damage:1.65,interval:.5,color:0x6be8ff},
  {name:'Void orb',text:'Heavy impact · slow cast',range:6.5,damage:4.5,interval:.89,color:0xe3a1ff}
]
export const realms=[
  {name:'Sunken Crown',boss:'The Sun Idol',difficulty:'Gentle',hazard:'Golden arches restore health. Outfly the idol’s curse.',fog:0xffe4bc,speed:17,life:50,period:3.8},
  {name:'Moonfall',boss:'The Veiled Eye',difficulty:'Tricky',hazard:'The moon shifts your route. Follow the drifting arches.',fog:0x524e91,speed:19,life:66,period:3.15},
  {name:'Cinder Rift',boss:'The Furnace King',difficulty:'Fierce',hazard:'Leave the burning river when your magic fills.',fog:0x9c4639,speed:21,life:80,period:2.8}
]
export const clamp=(n,a,b)=>Math.max(a,Math.min(n,b))
export const goal=finishLine
export function newFlight(hero=0,region=0,relic=0){
  const realm=realms[region],dragon=dragons[hero]
  const foes=routeEnemies(region)
  const boss={x:0,y:8,at:goal+34,hp:realm.life+28,max:realm.life+28,kind:'boss',flash:0}
  foes.push(boss)
  return {hero,region,relic,realm,dragon,weapon:relics[relic],enemies:foes,boss,
    gates:routeGates(region),obstacles:obstacles(region),cleared:0,section:0,checkpoint:null,elapsed:0,
    x:0,y:8,vx:0,vy:0,fold:0,heat:.3,speed:realm.speed,distance:0,
    time:0,hp:dragon.hp,points:0,rescued:0,lit:0,done:false,win:false,
    events:[],shots:[],curses:[],cool:0,pulse:0,shield:0,freeze:0,attack:1.9,
    overheat:0,phase:0,age:0,companion:0,skillLatch:false,bond:null}
}
function emit(s,type,extra={}){
  s.events.push({type,...extra})
}
export function chooseBond(s,bond){
  if(s.bond||s.rescued<3||s.done||!['haste','ward'].includes(bond))return false
  s.bond=bond
  if(bond==='ward'){s.shield=6;s.hp=s.dragon.hp}
  return true
}
function hurt(s){
  if(s.shield>0)return
  s.hp--
  s.shield=s.bond==='ward'?3.75:1.35
  emit(s,'hurt')
  if(s.hp<=0){s.done=true;emit(s,'end')}
}
function damage(s,e,power){
  if(e.hp<=0||e.gone||s.done)return
  e.hp=Math.max(0,e.hp-power)
  e.flash=.12
  emit(s,'impact',{e})
  if(e.hp>0)return
  if(e.kind==='prison'){
    s.rescued++;s.points+=250
    emit(s,'saved',{e})
  }else if(e.kind==='boss'){
    s.win=s.done=true
    s.points+=1000+100*s.hp
    emit(s,'end',{e})
  }else{
    s.points+=100;emit(s,'burst',{e})
  }
}
function shoot(s,e,damage,side=0){
  const origin={x:s.x+side,y:s.y+.5,at:s.distance+2}
  s.shots.push({origin,...origin,e,side,damage,age:0,span:clamp((e.at-s.distance)/160,.065,.42)})
}
function cast(s,targets){
  if(s.heat<1 || s.done)return
  s.heat=0;s.pulse=.85;s.overheat=0
  if(s.hero===0){s.freeze=6;s.curses=[]}
  if(s.hero===1){
    for(const e of targets)damage(s,e,e===s.boss?13:7)
    s.curses=[]
  }
  if(s.hero===2){s.hp=Math.min(s.hp+2,s.dragon.hp);s.shield=Math.max(s.shield,4)}
  emit(s,'power')
}
// A spell cannot pass through a closed sluice. Keep the next target in
// focus for navigation, but only show the brackets with a clear path.
export function lineOfSight(s,e){
  for(const o of s.obstacles){
    if(o.passed||o.at<=s.distance||o.at>=e.at)continue
    const u=(o.at-s.distance)/(e.at-s.distance)
    if(!clears(o,s.x+(e.x-s.x)*u,s.y+(e.y-s.y)*u))return false
  }
  return true
}
export function focus(s){
  return s.enemies.filter(e=>!e.gone&&e.hp>0&&(e.kind!=='boss'||s.phase)&&e.at-s.distance>1&&e.at-s.distance<74)
}
export function inReach(s,e){
  return Math.abs(s.x-e.x)<s.weapon.range && Math.abs(s.y-e.y)<4.45 && lineOfSight(s,e)
}
export function advance(s,input,dt){
  if(s.done)return
  const {realm,dragon,weapon}=s
  const diving=!!input.dive
  s.time+=dt
  s.elapsed+=dt
  for(const k of ['cool','companion','shield','freeze','pulse'])s[k]=Math.max(0,s[k]-dt)
  s.fold+=((diving?1:0)-s.fold)*(1-Math.exp(-dt*7))
  s.vx+=((input.turn||0)*dragon.turn-s.vx)*(1-Math.exp(-dt*9))
  s.x=clamp(s.x+s.vx*dt,-10,10)
  s.vy+=(((diving?1.18:8)-s.y)*19-s.vy*7.6)*dt
  s.y+=s.vy*dt
  const low=s.y<2
  if(low){
    s.heat=Math.min(1,s.heat+dt*.51)
    if(s.region===2 && s.heat===1)s.overheat+=dt
    if(s.overheat>1.25){hurt(s);s.overheat=0}
  }else s.overheat=0
  if(s.done)return
  if(!s.phase){
    s.speed=realm.speed-1+Math.min(2,s.section)+3*s.fold
    s.distance=Math.min(goal,s.distance+s.speed*dt)
    for(const o of s.obstacles){
      if(o.passed||o.at>s.distance)continue
      o.passed=true
      if(clears(o,s.x,s.y)){
        s.cleared++;s.points+=75
        emit(s,'clear')
      }else{
        hurt(s)
        emit(s,'crash',{name:o.name})
        if(s.done)return
      }
    }
    if(s.distance>=(s.section+1)*reach){
      s.section++
      if(s.distance===goal){
        s.phase=1;s.speed=0;emit(s,'guardian')
      }else emit(s,'chapter')
      s.curses.length=0
      s.hp=Math.min(dragon.hp,s.hp+1)
      s.checkpoint={section:s.section,rescued:s.rescued,points:s.points,lit:s.lit,
        bond:s.bond,cleared:s.cleared,elapsed:s.elapsed}
    }
  }else{
    if(s.freeze===0){
      s.age+=dt
      const b=s.boss
      const t=s.age
      b.x=7*Math.sin(t*(.66+.09*s.region))
      b.y=(Math.floor(t/5)%2)?2.9:8.4
      s.attack-=dt
      if(s.attack<=0){
        s.attack=realm.period*(b.hp<b.max*.5?.83:1)
        s.curses.push({x:s.x,left:1.75,total:1.75,width:3.6+.4*s.region,at:b.at})
        if(s.region===2)s.curses.push({x:s.x>0?-7:7,left:1.75,total:1.75,width:2.9,at:b.at})
      }
    }
  }
  for(const g of s.gates){
    if(g.passed)continue
    if(s.region===1)g.x=g.home+2.5*Math.sin(s.time*1.5)
    if(s.distance>=g.at){
      g.passed=true
      if(Math.abs(g.x-s.x)<5 && s.y>4.4){
        s.lit++;g.lit=true;s.points+=150;s.hp=Math.min(s.hp+1,dragon.hp)
        s.heat=Math.min(1,s.heat+.4)
        emit(s,'ring')
      }
    }
  }
  for(const e of s.enemies){
    if(e.gone||e.hp<=0)continue
    e.flash=Math.max(0,e.flash-dt)
    const d=e.at-s.distance
    if(d<0){
      e.gone=true
      if(e.kind==='prison')emit(s,'miss')
    }else if(e.kind==='eye' && !s.freeze){
      e.x=e.home+Math.sin(s.time*1.7+e.at)*1.8
      if(d<48&&!e.cast){
        e.cast=true
        s.curses.push({x:s.x,left:1.65,total:1.65,width:3,at:e.at,owner:e})
      }
    }
  }
  const targets=focus(s)
  const visible=targets.filter(e=>lineOfSight(s,e))
  const locked=visible.filter(e=>inReach(s,e))
  if(input.skill && !s.skillLatch)cast(s,visible)
  s.skillLatch=input.skill
  if(input.fire && !s.cool && locked.length){
    shoot(s,locked[0],weapon.damage)
    if(s.relic===1)for(const e of visible)if(e!==locked[0])shoot(s,e,weapon.damage)
    s.cool=weapon.interval*(s.bond==='haste'?.62:1)
    emit(s,'fire')
  }
  if(s.rescued && !s.companion && visible.length){
    s.companion=1.45
    const count=Math.min(3,s.rescued)
    for(let i=0;i<count;i++)shoot(s,visible[0],.35*s.rescued/count,i%2?-3.4:3.4)
  }
  for(const p of s.shots){
    p.age+=dt
    const t=Math.min(p.age/p.span,1)
    for(const k of ['x','y','at'])p[k]=p.origin[k]+(p.e[k]-p.origin[k])*t
    p.y+=Math.sin(t*Math.PI)*.8
    if(t>=1)damage(s,p.e,p.damage)
  }
  s.shots=s.shots.filter(p=>p.age<p.span && !p.e.gone && p.e.hp>0)
  if(s.done)return
  for(const c of s.curses){
    if(c.owner?.hp===0){c.left=0;continue}
    if(!s.freeze)c.left-=dt
    if(c.left<=0&&Math.abs(c.x-s.x)<c.width)hurt(s)
  }
  s.curses=s.curses.filter(c=>c.left>0)
}

// A retry rebuilds the encounter state. Only earned rewards cross the boundary.
export function retryFlight(s){
  const fresh=newFlight(s.hero,s.region,s.relic)
  const cp=s.checkpoint
  if(!cp)return fresh
  Object.assign(fresh,cp)
  fresh.checkpoint=cp
  fresh.distance=cp.section*reach
  fresh.phase=Number(fresh.distance===goal)
  if(fresh.phase)fresh.speed=0
  for(const e of fresh.enemies)if(e.at<fresh.distance)e.gone=true
  for(const item of [...fresh.gates,...fresh.obstacles])item.passed=item.at<fresh.distance
  return fresh
}

