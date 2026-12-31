import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { FieldView, waterOf } from '../pages/Field.jsx'

const NOW = 1_800_000_000_000
const reading = (more) => ({ at: NOW - 8000, soil: 88, temperature: 24, humidity: 93, rain: true, water: { percent: 78, mm: 35 }, ...more })
const show = (props) => renderToStaticMarkup(<FieldView state="ok" now={NOW} {...props} />)
// What a person reads once: the second copy for the water is left out, as a screen reader does.
const read = (html) => html.replace(/<div class="tone wet"[^]*?<\/dl><\/div>|<div class="tone wet"[^]*?<\/div>(?=<div class="action")/, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')

describe('the field in words', () => {
  it('says what stands there and what to do', () => {
    const text = read(show({ reading: reading(), advice: { say: 'flood' } }))
    expect(text).toContain('Water is standing in your field')
    expect(text).toContain('Do not water today.')
    expect(text).toMatch(/35 mm.*88 %.*24 °C.*Air, with rain/)
  })
  it('gives no advice for an old reading', () => {
    const text = read(show({ reading: reading({ at: NOW - 3 * 86400000 }), advice: { say: 'dry', now: true } }))
    expect(text).toContain('This is an old reading')
    expect(text).toContain('3 days ago')
    expect(text).not.toContain('Water it now')
  })
  it('says when nobody measured something, and never writes a zero for it', () => {
    const text = read(show({ reading: { at: NOW, soil: null, temperature: null, humidity: null, rain: false, water: null }, advice: null }))
    expect(text.match(/Not measured/g)).toHaveLength(3)
    expect(text).toContain('None measured')
    expect(text).not.toMatch(/\b0\b/)
  })
  it.each([['none', 'The rover has not measured yet'], ['offline', 'We cannot reach the rover’s server'], ['asking', 'Asking the rover']])('without a reading: %s', (state, title) => {
    expect(read(show({ state, reading: null }))).toContain(title)
  })
  it('has one headline, and the copy cannot be reached', () => {
    const html = show({ reading: reading(), advice: { say: 'flood' } })
    expect(html.match(/<h1/g)).toHaveLength(1)
    expect(html).toMatch(/class="tone wet" aria-hidden="true" inert/)
  })
  it('fills the pane as high as measured, and leaves it empty without a measurement', () => {
    expect(waterOf(reading())).toBe(78)
    expect(waterOf(reading({ water: null }))).toBe(0)
    expect(waterOf(null)).toBe(0)
  })
})
