import type { Spritr } from '../src'

export async function compare(screen: Awaited<ReturnType<typeof Spritr.create>>, canvas: HTMLCanvasElement) {
  const bg = await screen.loadImage(import.meta.env.BASE_URL + 'bay.png')
  const boats = await screen.loadSpriteSheet(import.meta.env.BASE_URL + 'boats.png',{frameWidth:24,frameHeight:24})
  const font = await screen.loadBitmapFont(import.meta.env.BASE_URL + 'font.json')
  const scene = screen.createScene()
  const world = scene.addLayer()
  world.addImage(bg,{x:0,y:0})
  const boat = world.addSprite(boats,{x:80.2,y:117,opacity:.5,flipX:true})
  boat.addAnimation('sail',{frames:[0,1],fps:4,loop:true})
  boat.play('sail')
  scene.addLayer({space:'screen'}).addText(font,'BAY',{x:80,y:120,opacity:.7})
  scene.camera.x = 2.6
  const read = document.createElement('canvas').getContext('2d')!
  read.canvas.width = canvas.width
  read.canvas.height = canvas.height
  function snapshot() {
    read.drawImage(canvas,0,0)
    return read.getImageData(0,0,canvas.width,canvas.height).data
  }
  for (const pixelRounding of ['nearest','floor'] as const) for (const quantizeBlending of [false,true]) {
    Object.assign(screen.settings,{pixelRounding,quantizeBlending})
    for (const frame of [1,0]) {
      scene.update(.25)
      screen.drawFrame(d=>{
        d.image(bg,-2.6,0)
        d.sprite(boats,frame,77.6,117,{opacity:.5,flipX:true})
        d.text(font,'BAY',80,120,{opacity:.7})
      })
      const expected = snapshot()
      if (!expected[0] && !expected[4*(canvas.width*Math.floor(canvas.height/2)+Math.floor(canvas.width/2))])
        throw Error('Blank frame')
      for (let i=0;i<2;i++) {
        scene.draw()
        if (snapshot().some((v,j)=>v!==expected[j])) throw Error('A/B mismatch '+pixelRounding+' '+quantizeBlending)
      }
    }
  }
  scene.dispose()
  bg.dispose(); boats.dispose(); font.dispose()
}
