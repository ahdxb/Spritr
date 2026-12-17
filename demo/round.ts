export function round() {
  let x = 128, stars = 0, lives = 3, next = 0, wave = 0
  const drops: {x:number; y:number; mine:boolean}[] = []
  return {
    drops,
    get x() { return x },
    get stars() { return stars },
    get lives() { return lives },
    get ended() { return stars === 12 || lives === 0 },
    step(dt:number, direction:number) {
      if (this.ended) return
      x = Math.max(16, Math.min(240,x + direction*dt*128))
      next -= dt
      if (next <= 0) {
        const mine = wave % 3 === 2
        drops.push({x:wave ? 18+Math.floor(Math.random()*220) : 128,y:-8,mine})
        next += .95-stars*.025
        wave++
      }
      for (const drop of drops) {
        drop.y += dt*(47+stars*1.7)
        if (drop.y >= 105 && drop.y <= 124 && Math.abs(drop.x-x)<17) {
          if (drop.mine) lives--
          else stars++
          drop.y = 160
          if (this.ended) break
        }
      }
      for (let i=drops.length-1;i>=0;i--) if (drops[i].y>151) drops.splice(i,1)
    },
  }
}
