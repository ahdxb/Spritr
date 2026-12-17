// Original indexed artwork. Run from the project root with Node 26.
import { PNG } from 'pngjs'
import { writeFileSync } from 'node:fs'
import { palette } from './moon-palette.ts'

let seed = 41
const rand = n => Math.floor((seed = seed * 16807 % 2147483647) / 2147483647 * n)
function art(name,w,h,paint) {
  const png = new PNG({width:w,height:h})
  function box(x,y,a,b,c) {
    for(let v=y;v<y+b;v++) for(let u=x;u<x+a;u++) {
      if(u<0||u>=w||v<0||v>=h) continue
      const rgb=palette[c]
      png.data.set([rgb>>16,rgb>>8,rgb,255],4*(v*w+u))
    }
  }
  function oval(x,y,a,b,c) {
    for(let i=-b;i<=b;i++) {
      const r=Math.round(a*Math.sqrt(1-i*i/(b*b)))
      box(x-r,y+i,2*r+1,1,c)
    }
  }
  paint(box,oval)
  writeFileSync('public/'+name+'.png',PNG.sync.write(png))
}
art('lagoon',256,144,(box,oval)=>{
  ;[0,1,2,3,4].forEach((c,i)=>box(0,i*18,256,19,c))
  for(let i=0;i<110;i++) box(rand(256),rand(66),1,1,rand(2)?4:8)
  for(let i=0;i<16;i++) box(rand(256),42+rand(37),12+rand(43),1+rand(3),rand(2)?4:3)
  oval(159,48,31,31,3)
  oval(159,48,26,26,4)
  oval(159,48,21,21,8)
  oval(159,47,20,20,9)
  for(const [x,y,r] of [[148,41,3],[153,38,1],[168,56,4],[162,60,2]]) oval(x,y,r,r,8)
  for(let i=0;i<3;i++) {
    for(let x=0;x<256;x++) {
      const y=Math.floor(76+i*11+9*Math.sin(x*.055+i)+5*Math.cos(x*.13)+rand(3))
      box(x,y,1,112-y,[2,1,0][i])
      if(rand(6)===0) {
        const h=4+rand(7+i*6)
        for(let j=0;j<h;j++){
          const r=Math.floor(j*.2)
          box(x-r,y-h+j,2*r+1,1,[2,1,0][i])
        }
      }
    }
  }
  box(0,103,256,41,1)
  box(0,103,256,2,5)
  box(0,128,256,16,0)
  for(let i=0;i<340;i++) box(rand(256),105+rand(39),1+rand(10),1,[1,2,5,0][rand(4)])
  for(let y=103;y<144;y++) {
    const r=rand(18)+6
    box(159-r+rand(9),y,r*2,1,[4,5,7,8][rand(4)])
  }
  for(let i=0;i<66;i++) {
    const x=rand(256)
    if(x<31||x>225) box(x,127+rand(16),2,22,0)
  }
})
art('glow',84,84,(_,oval)=>oval(42,42,41,41,7))
art('mist',118,9,(box,oval)=>{
  for(let i=0;i<24;i++) oval(12+rand(94),5,5+rand(13),rand(4)+1,8)
  box(0,6,118,1,8)
})
art('actors',32*6,24,(box,oval)=>{
  for(let i=0;i<2;i++){
    const x=32*i
    for(const dx of [10,17]){
      box(x+dx,1+i,4,10,9)
      box(x+dx+1,3+i,2,6,13)
    }
    oval(x+16,11+i,8,6,9)
    box(x+13,10+i,1,2,0);box(x+20,10+i,1,2,0)
    box(x+16,12+i,2,1,14);box(x+10,12+i,2,1,13)
    box(x+2,16,28,2,11)
    for(let j=0;j<5;j++) box(x+3+j,18+j,26-2*j,1,j===4?0:12)
    box(x+9,19,14,1,10)
    box(x+4,11,1,5,0);box(x+3,10,3,4,10)
    box(x+4,10,1,3,9)
    box(x+2+i*3,23,22,1,7)
  }
  for(const x of [80,112]) {
    oval(x,12,x===80?6:4,6,11)
    oval(x,12,x===80?5:3,5,10)
    box(x-1,6,3,13,9);box(x-5,11,11,3,9)
    box(x,4,1,17,9)
  }
  const x=144
  for(let i=-7;i<=7;i++) {
    box(x+i,12+i,2,1,14);box(x+i,12-i,2,1,14)
  }
  oval(x,12,7,7,14);oval(x,12,5,5,15)
  box(x-3,10,2,3,9);box(x+2,10,2,3,9)
  box(173,12,7,1,9);box(176,9,1,7,9)
})
art('ripples',256,34,box=>{
  for(let i=0;i<54;i++) box(rand(256),rand(34),rand(8)+2,1,7)
})
art('ticks',96,5,box=>{
  for(let x=0;x<96;x+=4) box(x,0,1,5,7)
})
