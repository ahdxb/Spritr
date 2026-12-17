// Run with node demo/assets.mjs from the project root.
import { writeFileSync } from 'node:fs'
import { PNG } from 'pngjs'
import { sunset } from './sunset.ts'

function save(name, width, height, data) {
  writeFileSync('public/' + name + '.png', PNG.sync.write({ width, height, data: Buffer.from(data) }))
}
save('bay', 320, 180, sunset())
function atlas(name, frames, width, height) {
  const data = new Uint8Array(width * frames.length * height * 4)
  function rect(x,y,w,h,rgb) {
    for (let j=y; j<y+h; j++) for (let i=x; i<x+w; i++)
      data.set([rgb>>16,rgb>>8,rgb,255], 4*(j*width*frames.length+i))
  }
  frames.forEach((frame,i) => frame((x,y,w,h,color) => rect(i*width+x,y,w,h,color)))
  save(name,width*frames.length,height,data)
}
const cream = 0xffefb0, ink = 0x211d40, red = 0xfc795e
atlas('boats', [cream,red].map(sail => rect => {
  rect(13,1,1,19,ink)
  rect(14,1,5,2,red)
  for (let i=0; i<14; i++) {
    const w = 1+Math.floor(i*.76)
    rect(13-w,4+i,w,1,sail)
    rect(15,4+i,1+Math.floor(i*.45),1,cream)
  }
  rect(1,19,22,1,cream)
  for (let i=0; i<3; i++) rect(2+i,20+i,20-i*2,1,ink)
  rect(6,23,13,1,red)
}),24,24)
const letters = {
  S:'111/100/111/001/111', U:'101/101/101/101/111', N:'1001/1101/1011/1001/1001',
  E:'111/100/110/100/111', T:'111/010/010/010/010', ' ':'000',
  B:'110/101/110/101/110', A:'010/101/111/101/101', Y:'101/101/010/010/010',
}
atlas('font',Object.values(letters).map(rows => rect => {
  for (const offset of [1,0]) rows.split('/').forEach((row,y) => [...row].forEach((bit,x) => {
    if (bit==='1') rect(x*2,y*2+offset,2,2,offset ? ink : cream)
  }))
}),10,12)
writeFileSync('public/font.json',JSON.stringify({
  image:'font.png', frameWidth:10, frameHeight:12, characters:Object.keys(letters).join(''),
},null,2)+'\n')
