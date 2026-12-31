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

// GET /api/v1/iot/observation/latest. Without the rover the server sends an invented one.
export function readAdvice(sent) {
  if (!sent || sent.is_simulated || madeUp(sent.device_id) || madeUp(sent.observation_id)) return null
  const flood = sent.environmental_risk?.flood_risk_level, water = sent.irrigation_advisory?.recommendation, urgency = sent.irrigation_advisory?.urgency
  let say = 'unknown'
  if (flood === 'WARNING' || flood === 'CRITICAL_WATERLOGGING') say = 'flood'
  else if (water === 'EXCESSIVE_WATER_RISK') say = 'wet'
  else if (water === 'IRRIGATE_NOW') say = 'dry'
  else if (water === 'DELAY_IRRIGATION') say = 'wait'
  else if (water === 'MONITOR') say = 'fine'
  return { say, now: say === 'dry' && (urgency === 'IMMEDIATE' || urgency === 'HIGH') }
}

// GET /history also holds values that someone only tried on the crop page. Oldest first.
export const readHistory = (sent) => (sent?.readings ?? []).filter((one) => one.source === 'esp32_gateway').map(readReading).filter(Boolean).sort((a, b) => a.at - b.at)

const LIVE = 35
export const ageOf = (at, now) => Math.max(0, Math.floor((now - at) / 1000))
export const isLive = (at, now) => ageOf(at, now) <= LIVE
