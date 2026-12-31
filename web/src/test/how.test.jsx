import { readFileSync } from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { readAdvice } from '../api/readings.js'
import { HowView } from '../pages/How.jsx'
import { words } from '../words.js'

const NOW = 1_800_000_000_000
const reading = (age, more) => ({ at: NOW - age * 1000, soil: 52, temperature: 29, humidity: 62, rain: false, water: null, place: null, ...more })
const system = (more) => ({ server: true, models: { leaf: true, crops: true }, cameras: { rpi: { state: 'online' }, esp32: { state: 'offline' } }, ...more })
const html = (more) => renderToStaticMarkup(<HowView state="ok" reading={reading(8)} now={NOW} system={system()} {...more} />)
const read = (more) => html(more).replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, '’').replace(/\s+/g, ' ')

describe('how it works', () => {
  it('says how old the last reading is, and calls an old one silence', () => {
    expect(read()).toMatch(/8.seconds ago/)
    const old = read({ reading: reading(3 * 3600) })
    expect(old).toMatch(/silent for 3.hours/)
    expect(old).toContain(words.how.all.old)
  })
  it('names each camera with its state', () => {
    expect(read()).toMatch(/main camera is on.*small camera is off/i)
    expect(read({ system: system({ cameras: { rpi: { state: 'camera_error' }, esp32: { state: 'offline' } } }) })).toMatch(/main camera has a fault/i)
  })
  it('without the server it promises nothing about the other parts', () => {
    const text = read({ state: 'offline', reading: null, system: { server: false, models: null, cameras: { rpi: null, esp32: null } } })
    expect(text).toContain(words.how.all.server)
    expect(text).not.toMatch(/camera is (on|off)/)
  })
  it('does not call the rover silent when only the server is away', () => {
    const text = read({ state: 'offline', reading: reading(300) })
    expect(text).not.toMatch(/silent/)
    expect(text).toContain(words.how.measured.offline)
  })
  it('marks the measured water in the soil only while it is live', () => {
    expect(read()).toContain('Good Your field now: 52%')
    expect(read({ reading: reading(120) })).not.toContain('Your field now')
    expect(read({ reading: reading(8, { soil: null }) })).not.toContain('Your field now')
  })
  it.each([[100, 'Wait with watering'], [81, 'Wait with watering'], [80, 'Good'], [45, 'Good'], [44, 'Enough for now'], [30, 'Enough for now'], [29, 'Water it today'], [18, 'Water it today'], [17, 'Water it now, plenty'], [0, 'Water it now, plenty']])('%i per cent belongs to: %s', (soil, advice) => {
    expect(read({ reading: reading(8, { soil }) })).toContain(`% ${advice} Your field now: ${soil}%`)
  })
  it('keeps the limits of the server', () => {
    const code = readFileSync(new URL('../../../backend/app/services/environmental_risk_service.py', import.meta.url), 'utf8').split('def generate_irrigation_advisory')[1]
    const limits = [...code.matchAll(/if soil [<>] ([\d.]+):/g)].map(([, limit]) => Number(limit))
    expect(limits).toEqual([18, 30, 45, 80])
    expect(words.how.soil.map(([from]) => from)).toEqual([80, 45, 30, 18, 0])
  })
  // The server's rule for each band goes through the same code as on the field page. So both pages always give the same advice.
  it.each([90, 60, 35, 25, 10])('%i per cent: the band says the same as the field page', (soil) => {
    const code = readFileSync(new URL('../../../backend/app/services/environmental_risk_service.py', import.meta.url), 'utf8').split('def generate_irrigation_advisory')[1]
    const rules = [...code.matchAll(/# \d\. .*\r?\n(?:\s+if soil ([<>]) ([\d.]+):)?[^]*?recommendation="(\w+)"[^]*?urgency="(\w+)"/g)].slice(2) // the first two are about standing water and rain
    const [, , , recommendation, urgency] = rules.find(([, sign, limit]) => !sign || (sign === '<' ? soil < Number(limit) : soil > Number(limit)))
    const advice = readAdvice({ observation_id: 'esp32-1', environmental_risk: { flood_risk_level: 'NORMAL' }, irrigation_advisory: { recommendation, urgency } })
    const [, band] = words.how.soil.find(([from]) => soil >= from), todo = words.field.todo[advice.now ? 'dryNow' : advice.say].replace('.', '')
    if (advice.say === 'fine') expect(band).not.toMatch(/water|wait/i)
    else expect(band.startsWith(todo), `${band} / ${todo}`).toBe(true)
  })
  it('says what each result was measured on, and that field photos were not measured', () => {
    const text = read()
    expect(text).toMatch(/95\.13%.*clean/)
    expect(text).toContain('Not measured')
    expect(text).toMatch(/75\.5%.*51\.34%/)
    expect(text).toMatch(/93\.18%.*440 of the 2,200/)
    expect(text).not.toMatch(/99\.\d/)
  })
  it('names who made it, and that the landscapes are not real', () => {
    const text = read()
    expect(text).toMatch(/Mohammad Eliyas Khan and Team Innovex/)
    expect(text).toMatch(/landscapes .* computer-made/)
    expect(html()).toMatch(/<img[^>]*loading="lazy"[^>]*width="\d+" height="\d+"|<img[^>]*width="\d+" height="\d+"[^>]*loading="lazy"/)
  })
})
