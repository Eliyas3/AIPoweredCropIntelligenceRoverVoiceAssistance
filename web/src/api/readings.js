// Turns what the server sends into what is really known. A number that nobody measured never gets through.

const number = (value) => (typeof value === 'number' && Number.isFinite(value) ? value : null)
const madeUp = (id) => typeof id === 'string' && (id === 'crop-rover-dashboard-node' || /^(obs-init-|dashboard-live-)/.test(id))

// GET /latest. null means: no real reading yet.
export function readReading(sent) {
  if (!sent || sent.is_simulated || sent.status === 'no_data' || madeUp(sent.device_id) || madeUp(sent.observation_id)) return null
  const at = Date.parse(sent.timestamp), temperature = number(sent.temperature)
  if (Number.isNaN(at) || temperature === null) return null
  const percent = number(sent.water_level), mm = number(sent.water_level_mm)
  const lat = number(sent.latitude), lon = number(sent.longitude)
  return {
    at,
    temperature,
    humidity: number(sent.humidity),
    soil: number(sent.soil_moisture),
    rain: sent.rain === 1 || sent.rain === true ? true : sent.rain === 0 || sent.rain === false ? false : null,
    // A missing sensor also arrives as 0, so 0 is not a measurement that we can promise.
    water: percent ? { percent: Math.min(100, Math.max(0, percent)), mm } : null,
    // No position arrives as 0, 0.
    place: lat && lon ? { lat, lon } : null,
  }
}

const STANDING = 25 // per cent. Below that the server itself speaks of no significant standing water
const HEAT = { NORMAL: 'fine', MODERATE: 'warm', HIGH: 'hot', SEVERE: 'danger' }
const SOIL = { OPTIMAL: 'enough', MILD_STRESS: 'little', MODERATE_DROUGHT: 'dry', SEVERE_DROUGHT: 'veryDry' }
// The server gives its reason in the words of experts. words.js has the same in plain words. An unknown sentence is shown as it comes.
const WHY = [
  [/^Water level probe detects standing water at ([\d.]+)%/, 'flood'],
  [/^Active rainfall/, 'rain'],
  [/^Critical root-zone water deficit .*?([\d.]+)%/, 'deep'],
  [/^Soil moisture is depleted \(([\d.]+)%/, 'dry'],
  [/^Soil moisture at ([\d.]+)% is adequate/, 'soon'],
  [/^Soil is near maximum saturation at ([\d.]+)%/, 'hold'],
  [/^Soil moisture \(([\d.]+)%\) is in the optimal/, 'good'],
]
// standing, soil: the measured values. Without them the numbers in the sentence count.
function readWhy(sent, standing, soil) {
  if (typeof sent !== 'string' || !sent.trim()) return null
  for (const [sentence, key] of WHY) {
    const [found, amount] = sent.match(sentence) ?? []
    if (!found) continue
    if (key === 'rain') return [key, null]
    const value = (key === 'flood' ? standing : soil) ?? Number(amount)
    return [key === 'flood' && value < STANDING ? 'full' : key, value]
  }
  return ['sent', sent.trim()]
}

// GET /api/v1/iot/observation/latest. Without the rover the server sends an invented one.
export function readAdvice(sent) {
  if (!sent || sent.is_simulated || madeUp(sent.device_id) || madeUp(sent.observation_id)) return null
  const flood = sent.environmental_risk?.flood_risk_level, water = sent.irrigation_advisory?.recommendation, urgency = sent.irrigation_advisory?.urgency
  // The server also warns when the soil is full and it rains. Then nothing stands in the field yet.
  const standing = number(sent.sensor_telemetry?.water_level_pct)
  const why = readWhy(sent.irrigation_advisory?.rationale, standing, number(sent.sensor_telemetry?.soil_moisture_pct))
  let say = 'unknown'
  if (flood === 'WARNING' || flood === 'CRITICAL_WATERLOGGING') say = standing !== null && standing < STANDING ? 'wet' : 'flood'
  else if (water === 'EXCESSIVE_WATER_RISK') say = 'wet'
  else if (water === 'IRRIGATE_NOW') say = 'dry'
  else if (water === 'DELAY_IRRIGATION') say = why?.[0] === 'rain' ? 'rain' : 'wait' // it says wait for a full soil, but also for a dry one while it rains
  else if (water === 'MONITOR') say = 'fine'
  return {
    say,
    now: say === 'dry' && urgency === 'IMMEDIATE',
    why,
    heat: HEAT[sent.environmental_risk?.heat_risk_level] ?? null,
    feels: number(sent.environmental_risk?.heat_stress_index),
    soil: SOIL[sent.environmental_risk?.water_stress_level] ?? null,
  }
}

// GET /history also holds values that someone only tried on the crop page. Oldest first.
export const readHistory = (sent) => (sent?.readings ?? []).filter((one) => one.source === 'esp32_gateway').map(readReading).filter(Boolean).sort((a, b) => a.at - b.at)

// The newest readings without a longer break. What was before the break says nothing about how it changes now.
const BREAK = 5 * 60000
export function lastRun(list) {
  let from = list.length - 1
  while (from > 0 && list[from].at - list[from - 1].at <= BREAK) from--
  return list.slice(Math.max(0, from))
}
// One measurement over time. Water also arrives as 0 when there is no sensor, so a 0 only counts when water was measured at all.
export function seriesOf(list, key) {
  if (key === 'water') return list.some((one) => one.water) ? list.map((one) => ({ at: one.at, value: one.water?.percent ?? 0 })) : []
  return list.filter((one) => one[key] !== null).map((one) => ({ at: one.at, value: one[key] }))
}

const LIVE = 35
export const ageOf = (at, now) => Math.max(0, Math.floor((now - at) / 1000))
export const isLive = (at, now) => ageOf(at, now) <= LIVE
