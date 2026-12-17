import { displayPanel } from './display-panel'
import { Spritr, type Sprite } from '../src'
import { palette } from './moon-palette'
import { round } from './round'

const canvas = document.querySelector('canvas')!
const message = document.querySelector('p')!
const score = document.querySelector('output')!
const hearts = document.querySelector('strong')!
const button = (id:string) => document.querySelector<HTMLButtonElement>('#'+id)!
const play = button('play')

async function start() {
  const screen = await Spritr.create(canvas,{virtualWidth:256,virtualHeight:144,colorDepth:4,palette})
  const scene = screen.createScene()
  const sky = scene.addLayer()
  const water = scene.addLayer({space:'screen'})
  const actors = scene.addLayer({space:'screen'})
  const image = (name:string) => screen.loadImage(import.meta.env.BASE_URL + name+'.png')
  const [bg,glow,mist,ripples,ticks,sheet] = await Promise.all([
    image('lagoon'),image('glow'),image('mist'),image('ripples'),image('ticks'),
    screen.loadSpriteSheet(import.meta.env.BASE_URL + 'actors.png',{frameWidth:32,frameHeight:24}),
  ]).catch(error=>{screen.dispose(); throw error})
  sky.addImage(bg,{x:0,y:0})
  const halo = sky.addImage(glow,{x:117,y:6,opacity:.31})
  const clouds = [0,1,2].map(i=>sky.addImage(mist,{x:0,y:33+i*16,opacity:.24}))
  const waves = [0,1].map(()=>water.addImage(ripples,{x:0,y:106,opacity:.55}))
  for (const x of [6,154]) water.addImage(ticks,{x:x+.75,y:98})
  for (const asset of [bg,glow,mist,ripples,ticks]) asset.dispose()
  const boat = actors.addSprite(sheet,{x:112,y:104})
  boat.addAnimation('bob',{frames:[0,1],fps:3,loop:true})
  boat.play('bob')
  const sparkle = Array.from({length:12},(_,i)=>sky.addSprite(sheet,{
    frame:5,x: (i*67)%256-16,y:i*31%70-10,
  }))
  const sprites = new Map<ReturnType<typeof round>['drops'][number],Sprite>()
  let game = round(), time = 0, running = false, started = false
  const held = new Map<string,number>()
  function status() {
    score.value = '★ '+game.stars+' / 12'
    hearts.textContent = '♥'.repeat(game.lives)
    play.textContent = game.ended?'Replay':running?'Pause':started?'Resume':'Start'
    message.classList.toggle('paused', !running && started && !game.ended)
    message.hidden = running || !started
    message.textContent = game.ended ? game.lives?'12 stars! You win':'Out of lives' : 'Paused'
  }
  function toggle() {
    if (game.ended) game = round()
    started = true
    running = !running
    status()
  }
  play.onclick = toggle
  for (const [id,dir] of [['left',-1],['right',1]] as const) {
    const el = button(id)
    el.onpointerdown = e => {
      el.setPointerCapture(e.pointerId)
      held.set(String(e.pointerId),dir)
      if (!started) toggle()
    }
    el.onlostpointercapture = el.onpointercancel = el.onpointerup = e => held.delete(String(e.pointerId))
  }
  window.onkeydown = e=>{
    if (e.target instanceof Element && e.target.closest('aside')) {
      if (e.target.matches('input, select') || e.code === 'Space') return
    }
    if (e.altKey || e.ctrlKey || e.metaKey) return
    if (e.code==='Space') {
      e.preventDefault()
      if (!e.repeat) toggle()
    }
    const dir = ['KeyA','ArrowLeft'].includes(e.code)?-1:['KeyD','ArrowRight'].includes(e.code)?1:0
    if (dir) {
      e.preventDefault()
      held.set(e.code,dir)
      if (!started) toggle()
    }
  }
  window.onkeyup = e=>held.delete(e.code)
  window.onblur = ()=>{ held.clear(); if (running) toggle() }
  document.onvisibilitychange = ()=>{ if (document.hidden && running) toggle() }
  const {settings} = screen
  function control(id:string,change:()=>boolean,on:string,off:string) {
    const el = button(id)
    el.onclick = ()=>{
      const enabled = change()
      el.setAttribute('aria-pressed',String(enabled))
      el.querySelector('b')!.textContent = enabled?on:off
    }
  }
  control('snap',()=> (settings.pixelRounding = settings.pixelRounding==='floor'?'nearest':'floor')==='floor','Floor','Nearest')
  control('mix',()=> settings.quantizeBlending = !settings.quantizeBlending,'Palette','Free RGB')
  const showScale = displayPanel(screen.setDisplay)
  let last = performance.now()
  function frame(now:number) {
    const dt = Math.min(.05,Math.max(0,(now-last)/1000))
    last = now
    showScale(screen.viewport.scale)
    if (!screen.viewport.scale) {
      if (running) toggle()
      message.classList.remove('paused')
      message.hidden = false
      message.textContent = 'Resize to fit 256 × 144 pixels'
    } else {
      if (running) {
        game.step(dt,[...held.values()].at(-1) ?? 0)
        if (game.ended) running = false
      }
      if (running || !started) {
        time += dt
        scene.update(dt)
      }
      if (score.value !== '★ '+game.stars+' / 12' || hearts.textContent!.length!==game.lives ||
          message.textContent?.startsWith('Resize')) status()
      halo.opacity = .29+.05*Math.sin(time*2)
      clouds.forEach((c,i)=>c.x=(time*(6+i*2)+i*143+90)%374-118)
      waves.forEach((w,i)=>w.x=time*11%256-i*256)
      sparkle.forEach((s,i)=>s.opacity=.5+.5*Math.cos(time*3+i*4))
      boat.x = game.x-16
      boat.y = 104+Math.sin(time*4)
      for (const [drop,node] of sprites) if (!game.drops.includes(drop)) {
        node.remove()
        sprites.delete(drop)
      }
      for (const drop of game.drops) {
        let node = sprites.get(drop)
        if (!node) {
          node = actors.addSprite(sheet,{x:drop.x-16,y:0,frame:4})
          if (!drop.mine) {
            node.addAnimation('shine',{frames:[2,3],fps:5,loop:true})
            node.play('shine')
          }
          sprites.set(drop,node)
        }
        node.y = drop.y-12
      }
      scene.draw()
    }
    requestAnimationFrame(frame)
  }
  status()
  play.disabled = false
  requestAnimationFrame(frame)
}
start().catch(error=>{message.hidden=false;message.textContent=error.message})
