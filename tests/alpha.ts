import { Spritr } from '../src'

// 1×1 RGBA PNGs from pngjs, encoded directly to avoid canvas premultiplication.
const png = 'data:image/png;base64,'
const ink128 = png+'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4AWNQlHVoAAAB4AD/vksNAQAAAABJRU5ErkJggg=='
const ink64 = png+'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4AWNQlHVwAAABoAC/7DwT+AAAAABJRU5ErkJggg=='
const invalid = png+'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4AWNQknVwAAABpADAWJWuAwAAAABJRU5ErkJggg=='
const cream = png+'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4AWP4/37DfwAJLQOedRtTegAAAABJRU5ErkJggg=='

export async function checkAlpha(canvas: HTMLCanvasElement) {
  const screen = await Spritr.create(canvas,{virtualWidth:2,virtualHeight:1,colorDepth:4,palette:'default'})
  try {
    const bg = await screen.loadImage(cream)
    const half = await screen.loadImage(ink128)
    const quarter = await screen.loadImage(ink64)
    const rejected = await screen.loadImage(invalid).then(()=>false,e=>String(e).includes('outside palette'))
    if (!rejected) throw Error('Expected rejection of #221d40 at alpha 64')
    screen.drawFrame(d=>{
      d.image(bg,0,0)
      d.image(bg,1,0)
      d.image(half,0,0)
      d.image(quarter,1,0)
    })
    const read = document.createElement('canvas').getContext('2d')!
    read.canvas.width = canvas.width
    read.canvas.height = canvas.height
    read.drawImage(canvas,0,0)
    const {x,y,scale} = screen.viewport
    for (const [i,a] of [128,64].entries()) {
      const actual = read.getImageData(x+i*scale,y,1,1).data
      const expected = [33,29,64].map((c,k)=>Math.round((c*a+[255,239,176][k]*(255-a))/255))
      if (expected.some((v,k)=>v!==actual[k])) throw Error('PNG alpha '+a+' got '+actual+' expected '+expected)
    }
  } finally { screen.dispose() }
}
