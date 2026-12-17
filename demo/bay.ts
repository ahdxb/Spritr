import type { Spritr } from '../src'

export async function loadBay(screen: Awaited<ReturnType<typeof Spritr.create>>) {
  const bay = await screen.loadImage(import.meta.env.BASE_URL + 'bay.png')
  const boats = await screen.loadSpriteSheet(import.meta.env.BASE_URL + 'boats.png', { frameWidth: 24, frameHeight: 24 })
  const font = await screen.loadBitmapFont(import.meta.env.BASE_URL + 'font.json')
  return () => screen.drawFrame(draw => {
    draw.image(bay, 0, 0)
    draw.sprite(boats, 0, 44, 123)
    draw.sprite(boats, 1, 143, 110, { flipX: true })
    draw.text(font, 'SUNSET BAY', 10, 10)
  })
}
