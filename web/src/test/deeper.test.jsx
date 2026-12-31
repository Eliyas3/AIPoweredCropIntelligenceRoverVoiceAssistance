import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { FieldCloser, meaningsOf } from '../pages/FieldCloser.jsx'
import { RoverView } from '../pages/Rover.jsx'
import { changeOf, scaleOf } from '../parts/Past.jsx'
import { words } from '../words.js'

const NOW = 1_800_000_000_000
const reading = (more) => ({ at: NOW - 8000, soil: 88, temperature: 24, humidity: 93, rain: true, water: { percent: 78, mm: 35 }, place: { lat: 31.25, lon: 75.7 }, ...more })
const advice = { say: 'flood', now: false, why: ['flood', 78], heat: 'fine', feels: 24, soil: 'enough' }
const alerts = [{ name: 'Late Blight', latin: null, sign: 'Dark patches.', helps: 'Take them off.', treatment: 'Mancozeb 75% WP: 2.5 g/L water', why: 'rain' }]
const past = (list) => ({ at: NOW - 8000, list })
const read = (page) => renderToStaticMarkup(page).replace(/<[^>]+>/g, ' ').replace(/&lt;/g, '<').replace(/\s+/g, ' ')
const page = (more) => read(<FieldCloser reading={reading()} advice={advice} alerts={alerts} past={past([])} now={NOW} {...more} />)

describe('the field, one step deeper', () => {
  it('says what to do, why, and what each number means', () => {
    const text = page()
    expect(text).toMatch(/Do not water today\. Water stands at 78%/)
    expect(text).toContain('Very damp, and fungus likes that')
    expect(text).toContain('31.2500, 75.7000')
  })
  it('never says that weather is an illness, and puts the warning next to a medicine', () => {
    const text = page()
    expect(text).toContain(words.deeper.only)
    expect(text).toMatch(/Mancozeb.*Follow the label of every product, and ask your local agriculture officer first/)
    expect(page({ alerts: [] })).toContain(words.deeper.calm)
  })
  it('an old reading gives no advice, no meaning and no weather', () => {
    const text = page({ reading: reading({ at: NOW - 140000 }) })
    expect(text).toContain('2 minutes ago'); expect(text).toContain(words.field.old); expect(text).toContain(words.deeper.tooOld)
    expect(text).not.toMatch(/Do not water|Late Blight|fungus likes|Enough water/)
    expect(text).toMatch(/Water in the soil, 88%/)
  })
  it('not measured is never 0, and no position is never a place in the sea', () => {
    const text = page({ reading: reading({ soil: null, humidity: null, rain: null, water: null, place: null }), advice: null })
    expect(text).toContain('Water in the soil was not measured'); expect(text).toContain('Rain was not measured'); expect(text).toContain('The rover does not know where it is'); expect(text).toContain('No standing water was measured')
    expect(text).not.toMatch(/\b0(\.0+)?\b|NaN|null|undefined/)
  })
  it('does not speak about the past before it is here', () => { expect(page({ past: null })).toContain(words.deeper.past.asking); expect(page()).toContain(words.deeper.past.none) })
  it('says what it feels like only when that is something else', () => {
    const air = (feels) => meaningsOf(reading(), { ...advice, feels }, true).find((one) => one.key === 'air').more
    expect(air(31)).toContain('31'); expect(air(25)).toBeFalsy()
  })
})

describe('the past in the glass', () => {
  const points = (...values) => values.map((value, i) => ({ at: i * 60000, value }))
  it('says how it changed', () => {
    expect(changeOf(points(80, 70, 60), '%', 'Soil', true)).toBe('Soil: 60% now. It was 80% 2\u00a0minutes ago.')
    expect(changeOf(points(60, 61, 61), '%', 'Soil', true)).toMatch(/hardly changed/)
    expect(changeOf(points(60, 61, 61), '%', 'Soil', false)).not.toContain('now')
    expect(changeOf(points(60), '%', 'Soil', true)).toBe(words.deeper.past.few)
    expect(changeOf([], '%', 'Soil', true)).toBe(words.deeper.past.none)
  })
  it('half full is always half', () => { expect(scaleOf(points(3, 4, 5), '%')).toEqual([0, 100]); expect(scaleOf(points(20, 30), '°C')).toEqual([0, 50]); expect(scaleOf(points(-7, 52), '°C')).toEqual([-10, 60]) })
})

describe('the rover’s camera', () => {
  const view = (more) => renderToStaticMarkup(<RoverView state="online" cameras={null} picture={{ at: NOW }} old={0} {...more} />)
  it.each(['asking', 'server', 'offline', 'connecting', 'reconnecting', 'camera_error'])('%s: has words, no photo button, and a way on', (state) => {
    const html = view({ state, picture: null })
    expect(html).toContain(words.rover.title[state]); expect(html).toMatch(/<button[^>]* disabled/); expect(html).toContain(words.rover.phone)
  })
  it('an old picture is not called live', () => {
    expect(view()).toContain(words.rover.title.online)
    expect(view({ old: 40 })).toContain('This picture is 40\u00a0seconds old')
    expect(view({ old: 40 })).not.toContain(words.rover.title.online)
    expect(view({ picture: null })).toContain(words.rover.title.waiting)
  })
  it.each(['gone', 'slow', 'failed'])('photo failed: %s', (taking) => { expect(view({ taking })).toContain(words.rover.title.failed); expect(view({ taking })).toContain(words.rover.say[taking]) })
  it('says where the photo goes, and that it takes one', () => { expect(view()).toContain('Groq'); expect(view({ taking: 'busy' })).toContain(words.rover.taking) })
  it('lets the person choose only when both cameras are there', () => {
    const both = (esp32) => view({ kind: 'rpi', cameras: { rpi: { state: 'online' }, esp32: { state: esp32 } } })
    expect(both('online')).toContain('Small camera'); expect(both('offline')).not.toContain('Small camera')
  })
})
