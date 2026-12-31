import { globSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { AnswerView } from '../pages/Answer.jsx'
import { CloserView } from '../pages/Closer.jsx'
import { FieldView } from '../pages/Field.jsx'
import { FieldCloser } from '../pages/FieldCloser.jsx'
import { TakePhotoView } from '../pages/Leaf.jsx'
import { RoverView } from '../pages/Rover.jsx'
import { Start } from '../pages/Start.jsx'
import { StepsView } from '../pages/Steps.jsx'
import { words } from '../words.js'

// What a person needs who hears the page or works with the keyboard only.
const NOW = 1_800_000_000_000
const photo = { key: 'a', width: 256, height: 256, sample: null }
const answer = { kind: 'ill', name: 'Common Rust', crop: 'corn', sure: 91, damage: 30, count: 1, spots: [], leaves: [], others: [{ name: 'Common Rust', sure: 91 }, { name: 'Gray Leaf Spot', sure: 4 }], todo: 'Look.', advice: { now: 'Now.', treatment: 'Copper.' }, steps: [{ number: 1, title: 'Photo', simple: 'Seen.', technical: 'x', picture: 'data:image/png;base64,a' }], technical: { accuracy: 0.9513, times: [] }, forced: false }
const reading = { at: NOW - 8000, soil: 88, temperature: 24, humidity: 93, rain: true, water: { percent: 78, mm: 35 }, place: null }
const alert = { name: 'Late Blight', latin: null, sign: 'Dark patches.', helps: 'Take them off.', treatment: 'Mancozeb', why: 'rain' }
const PAGES = {
  start: <Start />,
  camera: <TakePhotoView state="live" />,
  'camera refused': <TakePhotoView state="refused" phone />,
  answer: <AnswerView stage="answer" photo={photo} answer={answer} />,
  'not sure': <AnswerView stage="answer" photo={photo} answer={{ ...answer, kind: 'unsure' }} />,
  'no photo any more': <AnswerView stage="none" />,
  closer: <CloserView photo={photo} answer={answer} />,
  steps: <StepsView answer={answer} />,
  rover: <RoverView state="online" picture={{}} old={0} />,
  'rover away': <RoverView state="offline" />,
  field: <FieldView state="ok" reading={reading} advice={{ say: 'flood' }} now={NOW} />,
  'field, deeper': <FieldCloser reading={reading} advice={{ say: 'flood', why: null }} alerts={[alert]} past={{ list: [reading] }} now={NOW} />,
}

describe('every page', () => {
  it.each(Object.entries(PAGES))('%s: one headline, no level left out, a name for every control and picture', (name, page) => {
    const html = renderToStaticMarkup(page).replace(/<div class="tone wet"[^]*?inert[^]*$/, '') // the copy below the water is not read
    const levels = [...html.matchAll(/<h([1-6])/g)].map(([, level]) => Number(level))
    expect(levels.filter((level) => level === 1)).toHaveLength(1)
    levels.reduce((before, level) => { expect(level).toBeLessThanOrEqual(before + 1); return level }, 0)
    for (const [, inside] of html.matchAll(/<(?:a|button)\b[^>]*>([^]*?)<\/(?:a|button)>/g)) expect(inside.replace(/<[^>]+>/g, '').trim()).not.toBe('')
    for (const [picture] of html.matchAll(/<img\b[^>]*>/g)) expect(picture).toMatch(/ alt="/)
  })
})

it('without its camera the page shows the rover, and the phone is the way on', () => {
  const away = renderToStaticMarkup(PAGES['rover away']), there = renderToStaticMarkup(PAGES.rover)
  expect(away).toContain(`alt="${words.rover.picture}"`); expect(away).toMatch(/class="button solid instead"/)
  expect(there).not.toContain('<img'); expect(there).not.toContain('instead')
})

// A page may give the chosen one of a few its own colours. Then it must also say how it looks with the focus, or nobody sees where the keyboard is.
it('the chosen one always shows the focus', () => {
  const styles = fileURLToPath(new URL('../styles/', import.meta.url))
  const css = globSync('*.css', { cwd: styles }).map((file) => readFileSync(styles + file, 'utf8')).join('\n').replace(/\/\*[^]*?\*\//g, '').split('@media (forced-colors')[0]
  const places = [...css.matchAll(/([.\w-]+) \.choice input:checked \+ span/g)].map(([, place]) => place)
  expect(places.length).toBeGreaterThan(1)
  for (const place of places) expect(css, place).toContain(`${place} .choice input:focus-visible + span`)
})
