import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Crops } from '../pages/Crops.jsx'
import { CropsTry, TryView } from '../pages/CropsTry.jsx'
import { words } from '../words.js'

const NOW = Date.UTC(2026, 11, 31, 6)
const reading = { at: NOW - 8000, temperature: 29.3, humidity: 62, soil: 52, rain: false, water: null, place: null }
const clear = [{ name: 'Muskmelon', sure: 67 }, { name: 'Rice', sure: 20 }, { name: 'Jute', sure: 8 }], close = [{ name: 'Rice', sure: 38 }, { name: 'Jute', sure: 35 }]
const text = (page) => renderToStaticMarkup(page).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
const { crops: say } = words

describe('three crops for what the rover measured', () => {
  it('says how old the numbers are and which ones', () => {
    const page = text(<Crops state="ok" reading={reading} crops={clear} now={NOW} />)
    for (const part of ['8 seconds ago', '29 °C', '62% damp', 'no rain', say.title.clear, 'Muskmelon', '67% sure', say.only]) expect(page).toContain(part)
  })
  it('does not name a best one when they are close together', () => {
    const page = text(<Crops state="ok" reading={reading} crops={close} now={NOW} />)
    expect(page).toContain(say.title.close)
    expect(page).not.toContain(say.title.clear)
  })
  it('speaks of an old reading in the past', () => {
    const page = text(<Crops state="ok" reading={{ ...reading, at: NOW - 3 * 3600000 }} crops={clear} now={NOW} />)
    expect(page).toContain('3 hours ago')
    expect(page).toContain(say.title.wasClear)
    expect(page).not.toContain(say.title.clear)
  })
  it('says that the soil does not count and that the rain is assumed', () => {
    const page = text(<Crops state="ok" reading={reading} crops={clear} now={NOW} />)
    for (const part of ['does not change', '120 mm', '20 mm', 'agriculture officer']) expect(page).toContain(part)
  })
  it.each([['none'], ['offline'], ['asking']])('is no dead end when the state is %s', (state) => {
    const page = renderToStaticMarkup(<Crops state={state} reading={null} crops={[]} now={NOW} />)
    expect(page).toContain('#/crops/try')
    expect(page).not.toContain('% sure')
    // Without a reading there are no numbers yet that others could stand next to.
    expect(page).toContain(state === 'asking' ? say.go : say.own)
  })
  it('says so when the server names no crop for this reading', () => expect(text(<Crops state="ok" reading={reading} crops={[]} now={NOW} />)).toContain(say.nothing.title))
})

describe('numbers that somebody only tries', () => {
  afterEach(() => vi.unstubAllGlobals())
  it('asks nothing by itself', () => {
    const seen = vi.fn()
    vi.stubGlobal('fetch', seen)
    const page = text(<CropsTry state="ok" reading={reading} now={NOW} />)
    expect(seen).not.toHaveBeenCalled()
    expect(page).toContain(say.try.say)
    expect(page).not.toContain('% sure')
  })
  it('starts empty, and tells what the field has now', () => {
    const page = renderToStaticMarkup(<CropsTry state="ok" reading={reading} now={NOW} />)
    expect(page.match(/value=""/g)).toHaveLength(2)
    expect(page).not.toContain('checked')
    expect(page).toContain('Your field: 29\u00a0°C<')
    expect(page).toContain('Your field: no rain<')
  })
  it('does not say "now" about an old reading, and nothing about the field without one', () => {
    expect(text(<CropsTry state="ok" reading={{ ...reading, at: NOW - 3 * 3600000 }} now={NOW} />)).toContain('Your field: 62%, 3 hours ago')
    expect(text(<CropsTry state="none" reading={null} now={NOW} />)).not.toContain('Your field:')
  })
  it('says which soil value goes along when nobody measured it', () => {
    expect(text(<CropsTry state="ok" reading={reading} now={NOW} />)).not.toContain('50%')
    for (const state of ['none', 'offline']) expect(text(<CropsTry state={state} reading={null} now={NOW} />)).toContain('and 50% for the soil. Nobody measured that.')
  })
  it('carries the tried numbers in the answer itself', () => {
    const page = text(<TryView result={{ values: { temperature: 35.5, humidity: 60, rain: true }, crops: clear }} />)
    expect(page).toContain('If it has 35.5 °C, 60% damp in the air and rain,')
    expect(page).toContain('Muskmelon')
    expect(page).not.toMatch(/Your field|ago|measured now/)
  })
  it.each(['offline', 'slow', 'server'])('keeps the numbers when it fails: %s', (kind) => expect(text(<TryView result={{ problem: kind }} />)).toContain(say.try.problem[kind].title))
})
