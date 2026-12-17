import type { Spritr } from '../src'
import type { loadStory } from './story-art'

const clamp = (n: number) => Math.max(0, Math.min(1, n))
function progress(t: number, start: number, end: number) {
  return clamp((t-start)/(end-start))
}
function fade(t: number, start: number, end: number) {
  return clamp((t-start)*2) * clamp((end-t)*2)
}

const lines: [number,number,string][] = [
  [0, 4.5, 'THE BEACON WENT DARK.'],
  [4.5, 8.5, 'PAPA WAS STILL AT SEA.'],
  [9, 13, 'I CAUGHT A FALLING STAR.'],
  [15, 19.5, 'I RAN FOR THE BEACON.'],
  [22, 26, 'ON THE BRIDGE THE WIND ROSE.'],
  [27, 30.5, 'MY STAR WENT OUT.'],
  [32, 36, 'THEN THE FIREFLIES CAME.'],
  [38, 42, 'A HUNDRED LITTLE LIGHTS.'],
  [45, 49, 'ENOUGH FOR ONE BIG LIGHT.'],
  [50, 54.5, 'TWO FLASHES. PAPA.'],
  [55, 59.8, 'I BLINKED BACK TWICE.'],
]

// Every position and effect is a function of story time, including after a seek.
export function stage(screen: Awaited<ReturnType<typeof Spritr.create>>, art: Awaited<ReturnType<typeof loadStory>>) {
  const scene = screen.createScene()
  const background = (scrollX: number) => scene.addLayer({ scrollX, lit: false })
  const sky = background(0)
  sky.addImage(art.stars,{ x: 0, y: 0 })
  const glints = Array.from({ length: 22 }, (_,i) =>
    sky.addSprite(art.sparks, { x: (i*71)%256, y: 32+(i*17)%34, frame: i%5 ? 1 : 0 }))
  background(1/3).addImage(art.far, { x: 0, y: 0 })
  background(1/2).addImage(art.near, { x: 0, y: 0 })
  background(.75).addImage(art.wood, { x: 0, y: 0 })
  const water = background(0)
  const ripples = Array.from({ length: 32 }, () => water.addSprite(art.sparks, { x: 0, y: 0, frame: 3 }))
  const world = scene.addLayer()
  world.addImage(art.path,{ x: 0, y: 0 })
  const people = background(1)
  const vessel = people.addImage(art.ship,{ x: 0, y: 77 })
  const keeper = people.addSprite(art.hero,{ x: 0, y: 88 })
  const lamp = people.addSprite(art.sparks,{ x: 0, y: 0, frame: 2 })
  const ray = people.addImage(art.ray,{ x: 1089, y: 34 })
  const glow = people.addImage(art.halo,{ x: 0, y: 0 })
  const star = people.addSprite(art.sparks,{ x: 0, y: 0 })
  const signal = people.addSprite(art.sparks,{ x: 0, y: 0 })
  const reply = people.addImage(art.halo,{ x: 0, y: 0 })
  const air = background(0)
  const smoke = Array.from({ length: 14 }, () => air.addSprite(art.sparks, { x: 0, y: 0, frame: 4 }))
  const tail = Array.from({ length: 12 }, () => air.addSprite(art.sparks, { x: 0, y: 0, frame: 1 }))
  const gust = Array.from({ length: 88 }, () => air.addSprite(art.sparks, { x: 0, y: 0, frame: 1 }))
  const swarm = Array.from({ length: 100 }, () => air.addSprite(art.sparks, { x: 0, y: 0 }))
  const words = scene.addLayer({ space: 'screen' }).addText(art.text, '', { x: 12, y: 15 })
  for(const asset of Object.values(art)) asset.dispose()

  return (t: number) => {
    const camera = 960*progress(t,10,42)
    scene.camera.x = camera
    const x = 54 + 50*progress(t,5,8)
    const walk = (t>5 && t<8) || (t>10 && t<42)
    keeper.x = camera+x-12
    keeper.frame = walk ? 1+Math.floor(t*10)%5 : 0
    lamp.x = camera+x+6
    lamp.y = 101+keeper.frame%2
    const fall = progress(t,5.8,8.6), lift = progress(t,42,45)
    const sx = 180+(114-180)*fall+15*lift
    const sy = 8+97*fall*fall-44*lift
    const flame = clamp((t-8)*2) * (1-progress(t,24,27)+progress(t,32,39)) * (1-lift)
    const flash = (start: number) => fade(t,start,start+1) + fade(t,start+1.35,start+2.35)
    const answer = flash(55.4)
    const beacon = progress(t,44.5,45.2) * (1-fade(t,55,58.2)+answer)
    const flicker = .94+.06*Math.sin(17*t)
    lamp.opacity = .22 + .78*flame
    glow.x = camera+sx-32
    glow.y = sy-32
    glow.opacity = t<5.8 ? 0 : t<8.6 ? fall : t<42 ? flame*flicker : t<45 ? 1 : .5+.5*beacon
    star.x = camera+sx-3
    star.y = sy-3
    star.opacity = t<5.8 ? 0 : t<9 ? 1 : t<42 ? 0 : t<45 ? 1 : beacon
    ray.opacity = beacon
    vessel.x = 1218-112*progress(t,46,59)
    vessel.y = 77+Math.round(Math.sin(t*3))
    signal.x = vessel.x+2
    signal.y = vessel.y+20
    signal.opacity = flash(50.5)
    reply.x = signal.x-29
    reply.y = signal.y-29
    reply.opacity = signal.opacity
    scene.setLighting({ ambient: .54, mode: 'continuous', lights: [
      { x: camera+x+10, y: 105, radius: 55, strength: flame*flicker*.8 },
      { x: 1089, y: 61, radius: 88, strength: beacon*.86 },
      { x: 22, y: 93, radius: 52, strength: .55 },
    ] })
    glints.forEach((s,i) => { s.opacity = .36+.34*Math.sin(t*2+i*47) })
    ripples.forEach((s,i) => {
      s.x = (i*39+Math.sin(t*1.6+i)*3+256)%256
      s.y = 104+(i*13)%36
      s.opacity = .43+.38*Math.sin(3*t+i)
    })
    smoke.forEach((s,i) => {
      const life = (t*.35+i/14)%1
      s.x = 7-camera+life*18+Math.sin(life*8)*3
      s.y = 57-life*30
      s.opacity = (1-life)*.7
    })
    tail.forEach((s,i) => {
      const f = progress(t-.024*(i+1),5.8,8.6)
      s.x = 177-66*f
      s.y = 5+97*f*f
      s.opacity = fade(t,5.8,8.95)*(1-i/12)
    })
    gust.forEach((s,i) => {
      s.x = 256-((t*(85+i%7*12)+i*53)%264)
      s.y = (i*37+t*(9+i%5))%145
      s.frame = i%4 ? 1 : 3
      s.opacity = fade(t,20,32)*(.18+.15*(i%4))
    })
    swarm.forEach((s,i) => {
      const phase = i*2.4
      const gather = progress(t,30+i*.055,34+i*.055)
      const rise = progress(t,42+i*.012,44.9+i*.012)
      const radius = (1-gather)*(70+i%90)+gather*(7+i%23)*(1-rise)
      const angle = phase+t*(.7+i%5*.1)
      s.x = 111+15*rise+Math.cos(angle)*radius
      s.y = 100-44*rise+Math.sin(angle)*radius*.72
      s.opacity = fade(t,30+i*.055,45.5+i*.008)*(.62+.37*Math.sin(t*5+phase))
      s.frame = i%15 ? 1 : 0
    })
    const line = lines.find(([start,end]) => t>=start && t<end)
    words.text = line?.[2] ?? ''
    words.opacity = line ? fade(t,line[0],line[1]) : 0
    scene.draw()
  }
}
