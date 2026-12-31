import { useEffect, useState } from 'react'
import { readCamera } from '../leaf/rover.js'
import { poll } from './poll.js'
import { ask } from './request.js'

// GET /models/status. Only "ready" is ready: the server also says missing, uninitialized, invalid_checksum or "error: ...".
// The two that a person needs: the one that names illnesses and the one that suggests crops. null: not in the list.
export function readModels(sent) {
  if (!Array.isArray(sent?.models)) return null
  const ready = (name) => { const one = sent.models.find((model) => name.test(model?.name ?? '')); return one ? one.status === 'ready' : null }
  return { leaf: ready(/EfficientNet/i), crops: ready(/Random Forest/i) }
}

// What to say first. sensors: asking, none, offline, live, old
export function overall(system, sensors) {
  if (!system) return 'asking'
  const { server, models, cameras } = system, seen = Object.values(cameras).map((one) => one?.state)
  if (!server) return 'server'
  if (sensors === 'asking') return 'asking'
  if (models?.leaf === false) return 'leaf'
  if (models?.crops === false) return 'crops'
  if (sensors === 'none' || sensors === 'old') return sensors
  if (!models || sensors === 'offline' || seen.every((state) => !state)) return 'partly'
  if (seen.includes('online')) return 'well'
  if (seen.includes('camera_error')) return 'fault'
  return seen.some((state) => state === 'connecting' || state === 'reconnecting') ? 'joining' : 'cameras'
}

let last = null // kept when the person goes to another page and comes back

// Every 15 seconds, only while the page is open and seen. Each part may fail without the others.
export function useSystem() {
  const [system, setSystem] = useState(last)
  useEffect(() => {
    const one = poll({
      every: 15000,
      async ask(signal) {
        const part = (path, read) => ask(path, { signal }).then(read, (problem) => { if (problem.kind === 'stopped') throw problem; return null })
        const [health, models, rpi, esp32] = await Promise.all([
          part('/health', () => true), part('/models/status', readModels),
          part('/api/v1/rpi/status', (sent) => readCamera('rpi', sent)), part('/api/v1/esp32/status', (sent) => readCamera('esp32', sent)),
        ])
        return { server: Boolean(health ?? models ?? rpi ?? esp32), models, cameras: { rpi, esp32 } }
      },
      onAnswer: (next) => { last = next; setSystem(next) },
    })
    return one.end
  }, [])
  return system
}
