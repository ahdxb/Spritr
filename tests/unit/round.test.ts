import { expect, test } from 'vitest'
import { round } from '../../demo/round'

test.each([false,true])('round ends and freezes, mines %s',mine=>{
  const game = round()
  for(let i=0;i<(mine?3:12);i++) {
    game.drops.push({x:128,y:110,mine})
    game.step(.01,0)
  }
  expect(game.ended).toBe(true)
  expect(game.stars).toBe(mine?0:12)
  expect(game.lives).toBe(mine?0:3)
  game.step(.05,1)
  expect(game.x).toBe(128)
})
