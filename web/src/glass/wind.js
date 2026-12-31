import { isQuick } from './version.js'

// One wind for all landscapes. This file is only its clock: when it blows, how often it is drawn, and when it stops. How it looks is in shader.js.
// It is an extra. Without it the landscape is the still picture that it always was, just as sharp.
const EVERY = 30 // milliseconds: about 30 pictures in a second
const COST = 9 // milliseconds that the graphics chip may need for one picture. More than that is too heavy for something that only looks nice
const CALM = 90000, SLOWS = 2500 // milliseconds: nobody touched anything for so long, so it calms down and saves the battery

// blows: is there a landscape with wind. busy: something else moves and draws already. cost: how many milliseconds the graphics chip needs for one picture.
export function createWind({ blows, busy, draw, cost, watch, less, quick = isQuick, ask = requestAnimationFrame, forget = cancelAnimationFrame, clock = () => performance.now() }) {
  const wind = { time: 0 } // seconds
  let next = 0, last = 0, pace = 0, touched = clock(), tried, off = false
  function stop() { forget(next); next = 0; last = 0; pace = 0; watch.rest() }
  function turn(now) {
    const scene = blows()
    if (!scene || less()) return stop()
    next = ask(turn)
    if (last && now - last < EVERY) return
    const step = last ? Math.min(now - last, 60) : 0
    last = now
    if (busy()) { wind.time += step / 1000 * pace; return watch.rest() }
    // Each landscape is tried once, before anybody sees it move.
    if (tried !== scene) {
      tried = scene
      if (cost() > COST) { off = true; return stop() }
      return watch.rest()
    }
    const calm = now - touched > CALM
    pace = Math.min(1, Math.max(0, pace + (calm ? -step : step) / SLOWS))
    if (calm && !pace) return stop()
    wind.time += step / 1000 * pace
    draw()
    // A device that gets hot becomes slower later.
    if (watch.frame(now) === 'simple') { off = true; stop() }
  }
  wind.wake = () => {
    if (off || next || !blows() || less()) return
    if (tried === undefined && !quick() && !quick()) { off = true; return } // twice, because a quick device can be busy for a moment
    next = ask(turn)
  }
  wind.touch = () => { touched = clock(); wind.wake() }
  wind.end = () => { off = true; stop() }
  return wind
}
