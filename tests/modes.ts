import { Spritr } from '../src'

export async function checkModes() {
  const source = document.createElement('canvas')
  source.width = 3
  source.height = 1
  const ctx = source.getContext('2d')!
  const target = document.createElement('canvas')
  target.style.cssText = 'position:fixed;top:0;left:0;width:30px;height:10px'
  document.body.append(target)
  try {
    for (const colorDepth of [1,2,4,8,16] as const) {
      for (const custom of [false,true]) {
        const palette = custom ? Array.from({length: 2 ** colorDepth}, (_,i) => 0x812345-i) : 'default'
        const expected = palette === 'default'
          ? colorDepth === 4 ? [0x211d40,0xffefb0] : [0,0xffffff]
          : [palette[0],palette.at(-1)!]
        ctx.clearRect(0,0,3,1)
        expected.forEach((rgb,i) => {
          ctx.fillStyle = '#' + rgb.toString(16).padStart(6,'0')
          ctx.fillRect(i*2,0,1,1)
        })
        const screen = await Spritr.create(target, {virtualWidth:3,virtualHeight:1,colorDepth,palette})
        try {
          const image = await screen.loadImage(source.toDataURL())
          screen.drawFrame(d => d.image(image,0,0,{flipX:true}))
          const { x,y,scale } = screen.viewport
          const read = document.createElement('canvas').getContext('2d')!
          read.canvas.width = target.width
          read.canvas.height = target.height
          read.drawImage(target,0,0)
          for (const [i,rgb] of [expected[1],expected[0],expected[0]].entries()) {
            const [r,g,b] = read.getImageData(x+i*scale,y,1,1).data
            if ((r<<16|g<<8|b) !== rgb) throw Error(`Mismatch depth ${colorDepth} custom ${custom} pixel ${i} expected ${rgb.toString(16)} got ${[r,g,b]} scale ${scale}`)
          }
          image.dispose()
        } finally { screen.dispose() }
      }
    }
  } finally { target.remove() }
}
