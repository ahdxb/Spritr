import { sunset } from '../demo/sunset'

// Independent reference for the two known frames and fixed title.
export function reference(boats: Uint8Array, font: Uint8Array) {
  const result = sunset()
  function stamp(data: Uint8Array, stride: number, start: number, step: number,
                 w: number, h: number, x: number, y: number) {
    for (let j=0; j<h; j++) for (let i=0; i<w; i++) {
      const offset = 4*(j*stride+start+i*step)
      if (data[offset+3]) result.set(data.subarray(offset,offset+4),4*((y+j)*320+x+i))
    }
  }
  stamp(boats,48,0,1,24,24,44,123)
  stamp(boats,48,47,-1,24,24,143,110)
  ;[0,1,2,0,3,4,5,6,7,8].forEach((glyph,i) => stamp(font,90,glyph*10,1,10,12,10+i*10,10))
  return result
}
