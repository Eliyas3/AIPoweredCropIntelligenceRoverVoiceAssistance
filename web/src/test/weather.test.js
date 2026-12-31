import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { lastRun, readAdvice, seriesOf } from '../api/readings.js'
import { readAlerts } from '../api/weather.js'

const observation = (rationale, more = {}) => ({ device_id: 'ESP32-WROOM-32', environmental_risk: { flood_risk_level: 'NORMAL', heat_risk_level: 'NORMAL', water_stress_level: 'OPTIMAL', heat_stress_index: 31.4 }, irrigation_advisory: { recommendation: 'MONITOR', urgency: 'LOW', rationale }, ...more })

describe('the reason for the watering advice', () => {
  it.each([
    ['Water level probe detects standing water at 78.0% depth. Irrigation must be prohibited and drainage furrows cleared to avoid root rot.', ['flood', 78]],
    ['Water level probe detects standing water at 0.0% depth. Irrigation must be prohibited and drainage furrows cleared to avoid root rot.', ['full', 0]],
    ['Active rainfall detected by raindrop module. Suspend all automated irrigation cycles.', ['rain', null]],
    ['Critical root-zone water deficit detected (Soil Moisture: 12.4%). Deliver deep-root soaking immediately to avert permanent wilting.', ['deep', 12.4]],
    ['Soil moisture is depleted (28.0%) below the 30% safety margin. Standard irrigation cycle recommended during morning or evening.', ['dry', 28]],
    ['Soil moisture at 41.0% is adequate but approaching lower boundary. Monitor soil trend over next 6-12 hours.', ['soon', 41]],
    ['Soil is near maximum saturation at 91.0%. Hold irrigation until natural percolation and transpiration deplete moisture.', ['hold', 91]],
    ['Soil moisture (52.0%) is in the optimal agronomic envelope (45-80%). No irrigation intervention needed.', ['good', 52]],
  ])('%s', (sent, why) => expect(readAdvice(observation(sent)).why).toEqual(why))
  it('shows a sentence that it does not know as it comes', () => expect(readAdvice(observation('Something new.')).why).toEqual(['sent', 'Something new.']))
  it('knows every sentence that the server can send', () => {
    const file = fileURLToPath(new URL('../../../backend/app/services/environmental_risk_service.py', import.meta.url))
    const said = readFileSync(file, 'utf8').split('def generate_irrigation_advisory')[1].match(/rationale=/g)
    expect(said).toHaveLength(7)
  })
  it('uses the measured number, also when the sentence has another one', () => {
    const both = readAdvice(observation('Water level probe detects standing water at 10.0% depth.', { sensor_telemetry: { water_level_pct: 78, soil_moisture_pct: 88 } }))
    expect(both.why).toEqual(['flood', 78])
  })
  it('does not speak of standing water when only the soil is full', () => {
    const wet = (water_level_pct) => observation('', { environmental_risk: { flood_risk_level: 'WARNING' }, irrigation_advisory: { recommendation: 'EXCESSIVE_WATER_RISK' }, sensor_telemetry: { water_level_pct } })
    expect(readAdvice(wet(0)).say).toBe('wet')
    expect(readAdvice(wet(50)).say).toBe('flood')
  })
})

describe('the past', () => {
  const at = (minutes, more) => ({ at: minutes * 60000, soil: 50, temperature: 20, humidity: 60, water: null, ...more })
  it('takes only the readings that belong together', () => expect(lastRun([at(0), at(1), at(20), at(21), at(22)]).map((one) => one.at / 60000)).toEqual([20, 21, 22]))
  it('is empty without readings', () => expect(lastRun([])).toEqual([]))
  it('leaves out what nobody measured', () => expect(seriesOf([at(0, { soil: null }), at(1), at(2, { soil: 48 })], 'soil')).toEqual([{ at: 60000, value: 50 }, { at: 120000, value: 48 }]))
  it('has no water when none was measured, and a zero between two measurements', () => {
    expect(seriesOf([at(0), at(1)], 'water')).toEqual([])
    expect(seriesOf([at(0, { water: { percent: 20, mm: 9 } }), at(1)], 'water').map((one) => one.value)).toEqual([20, 0])
  })
})

describe('weather that helps an illness', () => {
  const server = readFileSync(fileURLToPath(new URL('../../../backend/app/services/crop_service.py', import.meta.url)), 'utf8')
  const rules = [...server.matchAll(/"name": "([^"]+)",\s+"type"[^]*?"severity": "([^"]+)",\s+"trigger": "([^"]+)",[^]*?"symptoms": "([^"]+)",\s+"pesticide": "([^"]+)",\s+"technique": "([^"]+)"/g)]
    .map(([, name, severity, trigger, symptoms, pesticide, technique]) => ({ name, severity, trigger, symptoms, pesticide, technique }))
  it('has plain words for every rule of the server', () => {
    expect(rules).toHaveLength(12)
    for (const [i, one] of readAlerts(rules).entries()) { expect(one.sign, one.name).not.toBe(rules.find((rule) => rule.pesticide === one.treatment).symptoms); expect(one.why, `${i}`).not.toMatch(/[<>≥]|Humidity|Detected|Moisture/) }
  })
  it('puts the most serious first and keeps the treatment as the server sent it', () => {
    const [first] = readAlerts([rules[1], rules[0]])
    expect(first).toMatchObject({ name: 'Late Blight', latin: 'Phytophthora infestans', treatment: rules[0].pesticide, why: 'damp in the air above 85% and air from 10°C to 25°C' })
  })
  it('shows words that it does not know as they come, and survives nothing', () => {
    expect(readAlerts([{ name: 'New Rot', severity: 'ODD', symptoms: 'Rot.', technique: 'Act.' }])).toEqual([{ name: 'New Rot', latin: null, sign: 'Rot.', helps: 'Act.', treatment: null, why: null }])
    expect(readAlerts(undefined)).toEqual([])
  })
})
