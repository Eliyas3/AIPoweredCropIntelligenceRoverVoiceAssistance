import { describe, expect, it, vi } from 'vitest'
import { watchSpeed } from '../glass/version.js'
import { createWind } from '../glass/wind.js'

// A screen that the test moves on by hand: 60 pictures in a second.
function world(more = {}) {
  let now = 0, waiting = null
  const draw = vi.fn(), cost = vi.fn(() => 2), scene = { blows: {} }
  const wind = createWind({ blows: () => scene.blows, busy: () => false, less: () => false, quick: () => true, draw, cost, watch: watchSpeed({ limit: 50, frames: 8 }), ask: (run) => { waiting = run; return 1 }, forget: () => { waiting = null }, clock: () => now, ...more })
  const run = (seconds, step = 1000 / 60) => { for (const end = now + seconds * 1000; now < end;) { now += step; const turn = waiting; waiting = null; turn?.(now) } }
  return { wind, draw, cost, scene, run, sleeps: () => waiting === null }
}

describe('the wind', () => {
  it('draws at most about 30 pictures in a second', () => {
    const { wind, draw, run } = world()
    wind.wake(); run(10)
    expect(draw.mock.calls.length).toBeGreaterThan(270)
    expect(draw.mock.calls.length).toBeLessThan(310)
    expect(wind.time).toBeGreaterThan(7)
  })
  it('is no faster on a quick screen', () => {
    const { wind, draw, run } = world()
    wind.wake(); run(10, 1000 / 144)
    expect(draw.mock.calls.length).toBeLessThan(310)
  })
  it.each([
    ['less motion is wanted', { less: () => true }],
    ['the device is slow', { quick: () => false }],
    ['one picture costs the graphics chip too much', { cost: () => 20 }],
    ['the page has no landscape', { blows: () => undefined }],
  ])('never moves anything when %s', (_, given) => {
    const { wind, draw, run, sleeps } = world(given)
    wind.wake(); run(3)
    wind.touch(); run(3)
    expect(draw).not.toHaveBeenCalled()
    expect(wind.time).toBe(0)
    expect(sleeps()).toBe(true)
  })
  it('gives a device that was busy for a moment a second try', () => {
    const quick = vi.fn().mockReturnValueOnce(false).mockReturnValue(true), { wind, draw, run } = world({ quick })
    wind.wake(); run(3)
    expect(draw).toHaveBeenCalled()
  })
  it('stops for good when the device cannot keep up', () => {
    const { wind, draw, run, sleeps } = world()
    wind.wake(); run(5, 120)
    expect(sleeps()).toBe(true)
    const drawn = draw.mock.calls.length
    wind.touch(); run(5)
    expect(draw.mock.calls.length).toBe(drawn)
  })
  it('calms down when nobody touches anything, and comes back', () => {
    const { wind, draw, run, sleeps } = world()
    wind.wake(); run(100)
    expect(sleeps()).toBe(true)
    const time = wind.time, drawn = draw.mock.calls.length
    run(5)
    expect(draw.mock.calls.length).toBe(drawn)
    wind.touch(); run(1)
    expect(draw.mock.calls.length).toBeGreaterThan(drawn)
    expect(wind.time - time).toBeLessThan(1) // it goes on where it was, so nothing jumps
  })
  it('lets the glass draw while the page changes, and tries each landscape once', () => {
    let busy = false
    const { wind, draw, cost, scene, run } = world({ busy: () => busy })
    wind.wake(); run(1)
    busy = true
    const drawn = draw.mock.calls.length, time = wind.time
    scene.blows = {}; run(1)
    expect(draw.mock.calls.length).toBe(drawn)
    expect(wind.time).toBeGreaterThan(time)
    busy = false; run(1)
    expect(draw.mock.calls.length).toBeGreaterThan(drawn)
    expect(cost).toHaveBeenCalledTimes(2)
  })
  it('sleeps on a page without a landscape', () => {
    const { wind, scene, run, sleeps } = world()
    wind.wake(); run(1)
    scene.blows = undefined; run(1)
    expect(sleeps()).toBe(true)
    scene.blows = {}; wind.wake()
    expect(sleeps()).toBe(false)
  })
})
