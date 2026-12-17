// A 320×180 test card. The one-pixel frame and stars expose clipping and blur.
export function sunset() {
  const data = new Uint8Array(320 * 180 * 4)
  function rect(x: number, y: number, w: number, h: number, rgb: number) {
    for (let j = y; j < y + h; j++) {
      for (let i = x; i < x + w; i++) {
        const offset = 4 * (320 * j + i)
        data[offset] = rgb >> 16
        data[offset + 1] = rgb >> 8
        data[offset + 2] = rgb
        data[offset + 3] = 255
      }
    }
  }
  const ink = 0x211d40, light = 0xffefb0, coral = 0xfc795e
  const sky = [0x383260, 0x57427c, 0x80518a, 0xb65e87, 0xe4757d, 0xff976f, 0xffbb75]
  sky.forEach((color, i) => rect(0, i * 16, 320, 16, color))
  for (let i = 1; i < 46; i++) rect(i * 71 % 318, i * i % 47 + 3, 1, 1, light)
  for (let y = -31; y < 26; y++) {
    const r = Math.floor(Math.sqrt(31 ** 2 - y ** 2))
    if (y < 4 || y % 6 !== 0) rect(109 - r, 86 + y, 2 * r + 1, 1, light)
  }
  rect(0, 112, 320, 68, 0x433969)
  for (let y = 112; y < 180; y++) {
    if (y % 4 !== 0) rect(80 + (y * 37 % 27), y, 22 + y * 17 % 30, 1, y < 132 ? 0xffbf77 : coral)
    for (let k = 0; k < 5; k++) rect((y * y * 13 + k * 79) % 300, y, 3 + y % 17, 1, 0x875282)
  }
  // Lantern, balcony and striped tower.
  rect(238, 23, 2, 10, ink)
  for (let i = 0; i < 10; i++) rect(237 - i, 30 + i, 4 + 2 * i, 1, ink)
  rect(230, 40, 18, 11, ink)
  rect(232, 40, 10, 9, light)
  rect(243, 40, 3, 9, 0xffb15d)
  rect(224, 51, 30, 4, ink)
  for (let i = 0; i < 70; i++) {
    const r = 9 + Math.floor(i / 10)
    const red = i % 28 >= 14
    rect(239 - r, 55 + i, r * 2, 1, red ? coral : light)
    rect(242, 55 + i, r - 3, 1, red ? 0xa84261 : 0xb78592)
    if (i % 28 < 7) rect(235, 55 + i, 3, 1, ink)
  }
  for (let x = 0; x < 320; x++) {
    const y = Math.floor(115 + Math.abs(x - 246) * .42 + 3 * Math.sin(x / 6) + 2 * Math.cos(x / 3))
    rect(x, y, 1, 180 - y, ink)
  }
  rect(0, 0, 320, 1, light)
  rect(0, 179, 320, 1, light)
  rect(0, 0, 1, 180, light)
  rect(319, 0, 1, 180, light)
  return data
}
