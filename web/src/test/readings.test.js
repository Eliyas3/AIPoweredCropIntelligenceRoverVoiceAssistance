import { describe, expect, it } from 'vitest'
import { ageOf, isLive, readAdvice, readHistory, readReading } from '../api/readings.js'
import { words } from '../words.js'

const sent = { timestamp: '2026-12-31T06:00:00+00:00', source: 'esp32_gateway', temperature: 24.1, humidity: 93, soil_moisture: 88, rain: 1, water_level: 78, water_level_mm: 35.1, latitude: 31.25, longitude: 75.7, satellites: 8 }

describe('a reading', () => {
  it('keeps what was measured', () => {
    expect(readReading(sent)).toEqual({ at: Date.parse(sent.timestamp), temperature: 24.1, humidity: 93, soil: 88, rain: true, water: { percent: 78, mm: 35.1 }, place: { lat: 31.25, lon: 75.7 } })
  })
  it.each([
    ['nothing yet', { status: 'no_data', is_simulated: true, temperature: null }],
    ['made up', { ...sent, is_simulated: true }],
    ['from the dashboard', { ...sent, device_id: 'crop-rover-dashboard-node' }],
    ['a first example', { ...sent, observation_id: 'obs-init-sample' }],
    ['tried on the page', { ...sent, observation_id: 'dashboard-live-7' }],
    ['no temperature', { ...sent, temperature: null }],
    ['no time', { ...sent, timestamp: undefined }],
    ['no answer', undefined],
  ])('is not real: %s', (_, one) => expect(readReading(one)).toBeNull())

  it('never turns "not measured" into 0', () => {
    const one = readReading({ ...sent, humidity: null, soil_moisture: undefined, rain: null, water_level: 0, water_level_mm: 0, latitude: 0, longitude: 0 })
    expect(one).toMatchObject({ humidity: null, soil: null, rain: null, water: null, place: null })
  })
  it('keeps a real 0 of the soil, and frost', () => expect(readReading({ ...sent, soil_moisture: 0, temperature: 0 })).toMatchObject({ soil: 0, temperature: 0 }))
  it('keeps the water inside the pane', () => expect(readReading({ ...sent, water_level: 140 }).water.percent).toBe(100))
})

describe('advice', () => {
  const advice = (flood, recommendation, urgency = 'LOW') => readAdvice({ observation_id: 'esp32-1', environmental_risk: { flood_risk_level: flood }, irrigation_advisory: { recommendation, urgency } })
  it.each([
    ['WARNING', 'EXCESSIVE_WATER_RISK', 'flood'], ['CRITICAL_WATERLOGGING', 'MONITOR', 'flood'], ['WATCH', 'EXCESSIVE_WATER_RISK', 'wet'],
    ['NORMAL', 'IRRIGATE_NOW', 'dry'], ['NORMAL', 'DELAY_IRRIGATION', 'wait'], ['NORMAL', 'MONITOR', 'fine'], ['NORMAL', 'INSUFFICIENT_DATA', 'unknown'], ['WATERLOGGED', 'IRRIGATE_LIGHT', 'unknown'],
  ])('%s and %s: %s', (flood, water, say) => {
    expect(advice(flood, water).say).toBe(say)
    expect(words.field.title[say]).toBeTruthy(); expect(words.field.todo[say]).toBeTruthy()
  })
  it('knows when it is urgent', () => { expect(advice('NORMAL', 'IRRIGATE_NOW', 'IMMEDIATE').now).toBe(true); expect(advice('NORMAL', 'IRRIGATE_NOW', 'HIGH').now).toBe(false) })
  it('rain is no reason to say that the soil has enough water', () => {
    const wait = (rationale) => readAdvice({ irrigation_advisory: { recommendation: 'DELAY_IRRIGATION', rationale } }).say
    expect(wait('Active rainfall detected by raindrop module. Suspend all automated irrigation cycles.')).toBe('rain')
    expect(wait('Soil is near maximum saturation at 91.0%.')).toBe('wait')
    expect(words.field.title.rain).toBeTruthy(); expect(words.field.todo.rain).toBeTruthy()
  })
  it('drops the invented one', () => expect(readAdvice({ observation_id: 'obs-init-sample', environmental_risk: { flood_risk_level: 'WARNING' } })).toBeNull())
  it('survives an empty answer', () => expect(readAdvice({}).say).toBe('unknown'))
})

it('history leaves out what was only tried, oldest first', () => {
  const list = readHistory({ readings: [{ ...sent, timestamp: '2026-12-31T06:00:24Z' }, { ...sent, source: 'dashboard' }, { ...sent, timestamp: '2026-12-31T06:00:12Z' }] })
  expect(list.map((one) => new Date(one.at).getUTCSeconds())).toEqual([12, 24])
  expect(readHistory(null)).toEqual([])
})

describe('age', () => {
  it('is live for 35 seconds', () => { expect(isLive(0, 35999)).toBe(true); expect(isLive(0, 36000)).toBe(false) })
  it('is never negative when a clock is wrong', () => expect(ageOf(5000, 0)).toBe(0))
  it.each([[0, 'just now'], [2, '2 seconds ago'], [59, '59 seconds ago'], [60, '1 minute ago'], [3599, '59 minutes ago'], [3600, '1 hour ago'], [86400, '1 day ago'], [259200, '3 days ago'], [30 * 86400, '30 days ago'], [400 * 86400, 'more than 30 days ago']])('%i seconds: %s', (s, say) => expect(words.age(s)).toBe(`Your field, ${say.replace(/(\d|just) /, '$1\u00a0')}`)) // a number never stands alone at the end of a line
})
