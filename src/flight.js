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
// One rival per realm. It races you to the prisons, shoves, curses, and changes
// sides at the guardian depending on whether you broke it on the river.
export const rivals=[
  {name:'Ochre',title:'the Scavenger',form:1,color:'#e3a33a',body:0x7a5a22,wing:0xd0901c,scale:0x33230c,horn:0x1b1410,eye:0xff4a2a,hp:36,turn:16,fire:.62},
  {name:'Morrow',title:'the Hollow Wing',form:0,color:'#9c8cff',body:0x24223a,wing:0x5c4fa8,scale:0x100e1c,horn:0xd8d4ff,eye:0xff3b6b,hp:44,turn:18,fire:.55},
  {name:'Kharn',title:'the Ash Tyrant',form:2,color:'#ff6a3a',body:0x2b211f,wing:0xd23a10,scale:0x120c0c,horn:0xffc36b,eye:0xffe25a,hp:52,turn:17,fire:.48}
]
function newRival(region){
  const r=rivals[region]
  return {...r,kind:'rival',max:r.hp,x:4,y:8,vx:0,vy:0,d:-60,at:-60,flash:0,
    stun:0,cool:0,curse:4,windup:0,armed:false,lunge:0,ramCool:6,shoved:0,contact:0,
    mood:0,moodTime:9,stolen:0,returned:0,empower:0,beaten:false,arrived:false}
}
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
    overheat:0,phase:0,age:0,companion:0,skillLatch:false,bond:null,
    rival:newRival(region),draft:false}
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
function damage(s,e,power,by='hero'){
  if(e.hp<=0||e.gone||s.done)return
  // Rival scales shrug off bolts until a shove or crash leaves it exposed.
  if(e.kind==='rival')power*=e.stun?2.5:.35
  e.hp=Math.max(0,e.hp-power)
  e.flash=.12
  emit(s,'impact',{e})
  if(e.hp>0)return
  if(e.kind==='rival'){
    yieldRival(s)
  }else if(e.kind==='prison'&&by==='rival'){
    e.stolen=true;s.rival.stolen++
    emit(s,'stolen',{e})
  }else if(e.kind==='prison'){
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
function shoot(s,e,damage,side=0,from=null,by='hero'){
  const origin=from?{x:from.x,y:from.y+.4,at:from.d+2}:{x:s.x+side,y:s.y+.5,at:s.distance+2}
  s.shots.push({origin,...origin,e,side,damage,by,age:0,span:clamp((e.at-origin.at)/160,.065,.42)})
}
// Breaking the rival returns every hatchling it stole and turns it into an ally.
function yieldRival(s){
  const r=s.rival
  if(r.beaten)return
  r.beaten=true;r.hp=0;r.windup=r.lunge=0;r.armed=false
  r.returned=r.stolen;s.rescued+=r.stolen;r.stolen=0
  s.points+=400
  if(r.empower){
    s.boss.max-=r.empower;s.boss.hp=Math.max(1,s.boss.hp-r.empower);r.empower=0
  }
  emit(s,'rivalYield',{e:r,returned:r.returned})
}
function rivalEnterArena(s){
  const r=s.rival
  r.d=r.at=r.beaten?s.distance-3:goal+18
  r.windup=r.lunge=0;r.armed=false
  if(r.beaten){emit(s,'rivalAlly');return}
  r.empower=8*r.stolen
  s.boss.hp+=r.empower;s.boss.max+=r.empower
  emit(s,'rivalSides',{stolen:r.stolen})
}
// Rival flight uses the same response curves as the player's dragon.
function glide(r,tx,ty,turn,dt){
  if(r.stun)r.vx*=Math.exp(-dt*3.5)
  else r.vx+=(clamp((tx-r.x)*.8,-1,1)*turn-r.vx)*(1-Math.exp(-dt*9))
  r.x=r.x+r.vx*dt
  if(Math.abs(r.x)>10){r.x=Math.sign(r.x)*10;r.vx=0}
  r.vy+=((ty-r.y)*19-r.vy*7.6)*dt
  r.y+=r.vy*dt
}
export function rivalTarget(s){
  const r=s.rival,gap=r.d-s.distance
  return !r.beaten&&r.hp>0&&gap>-3&&gap<60&&Math.abs(r.x-s.x)<s.weapon.range&&Math.abs(r.y-s.y)<4.45&&lineOfSight(s,r)
}
function rivalStep(s,dt){
  const r=s.rival
  for(const k of ['stun','cool','windup','lunge','shoved','contact','flash','ramCool'])r[k]=Math.max(0,r[k]-dt)
  if(r.armed&&!r.windup){r.armed=false;r.lunge=.55;r.ramCool=10-1.5*s.region}
  if(s.phase)return rivalArena(s,dt)
  const prev=r.d
  let gap=r.d-s.distance
  if(!r.beaten){
    r.moodTime-=dt
    if(r.moodTime<=0){r.mood=1-r.mood;r.moodTime=r.mood?7+s.region:6.5}
  }
  const lead=r.beaten?-5:r.mood?34:1
  // A stunned rival tumbles along beside you instead of falling out of reach.
  const pace=r.stun?s.speed-1:s.speed+clamp((lead-gap)*.8,-7,7)
  r.d=Math.min(goal+(r.beaten?0:12),r.d+Math.max(0,pace)*dt)
  r.at=r.d
  gap=r.d-s.distance
  if(!r.arrived&&gap>-22){r.arrived=true;emit(s,'rivalArrive',{e:r})}
  let tx=s.x+(s.x>0?-4.5:4.5),ty=r.beaten?s.y+1:8,turn=r.turn
  const prize=!r.beaten&&s.enemies.find(e=>e.kind==='prison'&&!e.gone&&e.hp>0&&e.at-r.d>-1&&e.at-r.d<60)
  if(prize){tx=prize.x;ty=prize.y}
  else if(r.contact)tx=s.x+(Math.sign(r.x-s.x)||1)*6
  else if(!r.beaten&&!r.windup&&!r.lunge&&!r.stun&&gap>12&&rivalTarget(s)){
    // Slip out of the firing line on the roomier side and stay there.
    let side=Math.sign(r.x-s.x)||1
    if(Math.abs(s.x+side*(s.weapon.range+1.5))>9.5)side=-side
    tx=s.x+side*(s.weapon.range+1.5)
  }
  // Rams are telegraphed: the rival matches your height, glows, then lunges.
  if(!r.beaten&&!prize&&!r.windup&&!r.lunge&&!r.ramCool&&Math.abs(gap)<4&&Math.abs(r.y-s.y)<2.2&&
    s.obstacles.some(o=>!o.passed&&o.at-s.distance>30&&o.at-s.distance<50)){
    r.windup=.9;r.armed=true;emit(s,'windup',{e:r})
  }
  // It tracks your height, then commits halfway through the wind-up.
  if(r.windup)ty=r.windup>.45?s.y:r.y
  if(r.lunge){tx=s.x;ty=r.y;turn=34}
  const wall=s.obstacles.find(o=>!o.rival&&o.at-r.d>0&&o.at-r.d<(r.windup||r.lunge?8:30))
  if(wall){
    if(wall.kind==='L')tx=-7
    if(wall.kind==='R')tx=7
    if(wall.kind==='P')tx=r.x<0?-7:7
    if(wall.kind==='D')ty=1.2
    if(wall.kind==='U')ty=8
  }
  glide(r,tx,ty,turn,dt)
  // Reaching an unbroken cage first means the rival carries the hatchling off.
  if(!r.beaten&&!r.stun)for(const e of s.enemies){
    if(e.kind!=='prison'||e.gone||e.hp<=0||e.at>r.d||e.at<prev)continue
    if(Math.abs(e.x-r.x)<3.2&&Math.abs(e.y-r.y)<3){e.hp=0;e.stolen=true;r.stolen++;emit(s,'stolen',{e})}
  }
  for(const o of s.obstacles){
    if(o.rival||o.at>r.d)continue
    o.rival=true
    if(r.beaten||o.at<prev||clears(o,r.x,r.y))continue
    r.hp=Math.max(0,r.hp-5);r.stun=2.5;r.flash=.3
    const credit=r.shoved>0
    if(credit)s.points+=200
    emit(s,'rivalCrash',{e:r,name:o.name,credit})
    if(r.hp<=0)yieldRival(s)
  }
  if(!r.cool&&!r.stun){
    if(r.beaten){
      const t=focus(s).find(e=>lineOfSight(s,e))
      if(t){shoot(s,t,.9,0,r,'ally');r.cool=1.1}
    }else{
      const prey=s.enemies.find(e=>e.kind==='prison'&&!e.gone&&e.hp>0&&e.at-r.d>2&&e.at-r.d<30&&
        Math.abs(e.x-r.x)<4&&Math.abs(e.y-r.y)<4.45)
      if(prey){shoot(s,prey,1,0,r,'rival');r.cool=r.fire;emit(s,'rivalFire')}
    }
  }
  if(!r.beaten&&!s.freeze){
    r.curse-=dt
    if(r.curse<=0&&gap>6&&gap<45){
      r.curse=7-.8*s.region
      s.curses.push({x:s.x,left:1.7,total:1.7,width:2.6,at:r.d,owner:r})
      emit(s,'rivalCurse')
    }
  }
  const dx=r.x-s.x
  if(!r.beaten&&!r.contact&&Math.abs(gap)<2.6&&Math.abs(dx)<2.3&&Math.abs(r.y-s.y)<2){
    const side=Math.sign(dx)||1
    const mine=Math.max(0,s.vx*side),theirs=Math.max(0,-r.vx*side)+(r.lunge?14:0)
    const won=mine>=theirs
    r.vx=side*Math.min(30,8+1.2*mine);s.vx=-side*Math.min(36,8+1.5*theirs)
    r.contact=1
    if(won){r.stun=1.8;r.shoved=1.8}else r.stun=.3
    emit(s,'clash',{e:r,won})
    if(r.lunge&&!won)hurt(s)
    r.lunge=0
  }
  const was=s.draft
  s.draft=!r.beaten&&gap>3&&gap<16&&Math.abs(dx)<2.2&&Math.abs(r.y-s.y)<2.5
  if(s.draft&&!was)emit(s,'draft')
}
function rivalArena(s,dt){
  const r=s.rival,b=s.boss
  if(r.beaten){
    r.d=r.at=s.distance-3
    glide(r,s.x+(s.x>0?-4.5:4.5),s.y+1,r.turn,dt)
    if(!r.cool&&!s.freeze){shoot(s,b,1.1,0,r,'ally');r.cool=1.2}
    return
  }
  r.d=r.at=goal+18
  glide(r,clamp(-b.x*.85,-9,9),b.y<5?8:2.4,r.turn,dt)
  if(!s.freeze){
    r.curse-=dt
    if(r.curse<=0){
      r.curse=s.realm.period*1.7
      s.curses.push({x:clamp(s.x+(s.x>0?-3:3),-9,9),left:1.9,total:1.9,width:2.6,at:r.d,owner:r})
      emit(s,'rivalCurse')
    }
  }
}
function cast(s,targets){
  if(s.heat<1 || s.done)return
  s.heat=0;s.pulse=.85;s.overheat=0
  if(s.hero===0){s.freeze=6;s.curses=[]}
  if(s.hero===1){
    for(const e of targets)damage(s,e,e===s.boss?13:7)
    const r=s.rival,gap=r.d-s.distance
    if(!r.beaten&&gap>-5&&gap<74)damage(s,r,6)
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
  if(s.draft&&!s.phase)s.heat=Math.min(1,s.heat+dt*.2)
  if(low){
    s.heat=Math.min(1,s.heat+dt*.51)
    if(s.region===2 && s.heat===1)s.overheat+=dt
    if(s.overheat>1.25){hurt(s);s.overheat=0}
  }else s.overheat=0
  if(s.done)return
  if(!s.phase){
    s.speed=realm.speed-1+Math.min(2,s.section)+3*s.fold+(s.draft?4:0)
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
      s.curses.length=0
      if(s.distance===goal){
        s.phase=1;s.speed=0;s.draft=false;emit(s,'guardian')
        rivalEnterArena(s)
      }else emit(s,'chapter')
      s.hp=Math.min(dragon.hp,s.hp+1)
      const r=s.rival
      s.checkpoint={section:s.section,rescued:s.rescued,points:s.points,lit:s.lit,
        bond:s.bond,cleared:s.cleared,elapsed:s.elapsed,
        rivalState:{hp:r.hp,stolen:r.stolen,returned:r.returned,beaten:r.beaten}}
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
  rivalStep(s,dt)
  if(s.done)return
  const targets=focus(s)
  const visible=targets.filter(e=>lineOfSight(s,e))
  const locked=visible.filter(e=>inReach(s,e))
  if(input.skill && !s.skillLatch)cast(s,visible)
  s.skillLatch=input.skill
  const duel=!locked.length&&rivalTarget(s)
  if(input.fire && !s.cool && (locked.length||duel)){
    const aim=locked[0]||s.rival
    shoot(s,aim,weapon.damage)
    if(s.relic===1)for(const e of visible)if(e!==aim)shoot(s,e,weapon.damage)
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
    if(t>=1)damage(s,p.e,p.damage,p.by)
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
  const r=fresh.rival
  delete fresh.rivalState
  Object.assign(r,cp.rivalState)
  r.d=r.at=fresh.distance-15;r.arrived=true
  for(const o of fresh.obstacles)o.rival=o.at<r.d
  if(fresh.phase){
    rivalEnterArena(fresh)
    fresh.events.length=0
  }
  return fresh
}

