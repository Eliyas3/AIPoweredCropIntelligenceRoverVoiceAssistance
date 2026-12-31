// Which crop suits the weather: what the server says, and asking it for numbers that somebody only tries.
import { ask, Problem } from './request.js'

// The server writes these as one word. A name that is not in here is shown as it comes.
const NAMES = { Kidneybeans: 'Kidney beans', Mothbeans: 'Moth beans', Mungbean: 'Mung beans', Pigeonpeas: 'Pigeon peas', Blackgram: 'Black gram' }

// The surest first. What does not fit at all (0%) is left out.
export const readCrops = (list) => (Array.isArray(list) ? list : [])
  .filter((one) => typeof one?.crop === 'string' && one.crop.trim() && Number.isFinite(one.confidence))
  .map((one) => ({ name: NAMES[one.crop.trim()] ?? one.crop.trim(), sure: Math.round(one.confidence) }))
  .filter((one) => one.sure > 0)
  .sort((a, b) => b.sure - a.sure)

// One crop is clearly the best when the model is at least half sure, and well ahead of the next one.
export const isClear = ([first, second]) => first.sure >= 50 && first.sure - (second?.sure ?? 0) >= 10

// How large a name is, as a part of the largest: the surer, the larger. Below 60% even the first one is not as large as it could be.
export const partOf = (sure, most) => 0.3 + 0.7 * (sure / Math.max(60, most))

// What somebody wrote into a field. A comma counts as a point.
export function readNumber(text, min, max) {
  const written = text.trim().replace('−', '-').replace(',', '.')
  if (!written) return { fault: 'empty' }
  const value = /^-?\d+(\.\d+)?$/.test(written) ? Number(written) : NaN
  return value >= min && value <= max ? { value } : { fault: 'range' }
}

// POST /predict. The server keeps every question in its history, and the voice assistant of the rover then uses these numbers.
// So this is only called when a person presses the button.
// soil: the server insists on it, although it does not change the crops. When nobody measured it, 50 goes along, which sets off none of its soil rules.
export async function askCrops({ temperature, humidity, rain, soil }, signal) {
  const crops = readCrops((await ask('/predict', { signal, wait: 12000, body: { temperature, humidity, soil_moisture: soil ?? 50, rain: rain ? 1 : 0 } })).top3)
  if (!crops.length) throw new Problem('broken')
  return crops
}
