// Original, synthesized score. Each realm has its own tonic, chord movement,
// melody and wind filter. The guardian adds a faster bass pulse and drums.
const themes=[
  {root:146.83,chords:[0,5,9,7],line:[12,16,19,21,19,16,14,9],wind:650},
  {root:130.81,chords:[0,-4,3,-2],line:[19,22,15,14,12,7,10,14],wind:1200},
  {root:110,chords:[0,1,-2,-5],line:[12,7,13,15,7,12,10,7],wind:290}
]

export function soundtrack(ctx,region){
  const theme=themes[region],bus=ctx.createGain()
  bus.gain.value=0
  bus.connect(ctx.destination)
  const wind=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),air=ctx.createGain()
  wind.buffer=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate)
  const samples=wind.buffer.getChannelData(0)
  for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
  wind.loop=true
  filter.type='bandpass'
  filter.Q.value=region===1?2.8:.68
  filter.frequency.value=theme.wind
  air.gain.value=.09
  wind.connect(filter).connect(air).connect(bus)
  // A second band follows the surface beneath the dragon. Foam, high
  // crystalline overtones and low volcanic rumble sit below the wind.
  const surface=ctx.createBiquadFilter(),wash=ctx.createGain()
  surface.type=region===2?'lowpass':'bandpass'
  surface.frequency.value=[2550,1950,102][region]
  surface.Q.value=[.58,12,1.3][region]
  wash.gain.value=0
  wind.connect(surface).connect(wash).connect(bus)
  wind.start()

  let step=0,next=0,playing=false
  function voice(hz,time,length,level,type='sine',attack=.025,end=hz){
    const source=ctx.createOscillator(),env=ctx.createGain()
    source.type=type
    source.frequency.setValueAtTime(hz,time)
    source.frequency.exponentialRampToValueAtTime(end,time+length)
    env.gain.setValueAtTime(0,time)
    env.gain.linearRampToValueAtTime(level,time+attack)
    env.gain.exponentialRampToValueAtTime(.0001,time+length)
    source.connect(env).connect(bus)
    source.start(time)
    source.stop(time+length)
  }
  return {
    play(on){
      if(on===playing)return
      playing=on
      bus.gain.setTargetAtTime(on?.78:0,ctx.currentTime,on?.23:.027)
      if(on)next=Math.max(next,ctx.currentTime)
    },
    update(s){
      if(!playing)return
      const now=ctx.currentTime,battle=!!s.phase
      const beat=battle?.255:.43-region*.025
      const urgency=battle?1-s.boss.hp/s.boss.max:0
      filter.frequency.setTargetAtTime(theme.wind*(1+.13*Math.sin(now*.75)+s.fold),now,.2)
      air.gain.setTargetAtTime(.09+.14*s.fold+.035*urgency,now,.15)
      const swell=.68+.32*Math.sin(now*1.7+s.distance*.09)
      wash.gain.setTargetAtTime((region===2?.32:.058)*swell*(.38+s.fold),now,.16)
      // Schedule on the audio clock. Never replay missed beats after a stall.
      next=Math.max(next,now)
      while(next<now+.32){
        const bar=Math.floor(step/8),i=step%8
        const root=theme.root*2**(theme.chords[bar%4]/12)
        if(!i){
          voice(root/2,next,beat*10,.084,'triangle',.18)
          voice(root*1.5,next,beat*9,.036,'sine',.32)
          if(region===1)voice(root*6,next+.16,2.5,.015)
          if(region===2)voice(82,next,1.7,.051,'sine',.22,33)
        }
        if(i%2===0||battle||i===7){
          const pitch=theme.line[(i+bar*3)%8]
          voice(root*2**(pitch/12),next,beat*3,.034,region===2?'triangle':'sine')
        }
        if(battle&&i%2===0){
          voice(108,next,.24,.085+urgency*.06,'sine',.009,38)
          voice(root/2,next,beat*1.75,.063,'triangle')
        }
        step++
        next+=beat
      }
    },
    dispose(){wind.stop();bus.disconnect()}
  }
}
