import { useEffect, useRef, useState } from 'react'
import { poll } from '../api/poll.js'
import { ask } from '../api/request.js'

// The two cameras of the rover. rpi: Raspberry Pi, the sharper one. esp32: the small ESP32-CAM.
const KINDS = ['rpi', 'esp32']
const RANK = ['online', 'camera_error', 'reconnecting', 'connecting', 'offline']
export const isRover = (photo) => /^(rpi|esp32)_cam$/.test(photo?.source ?? '')

// GET /api/v1/rpi/status or /esp32/status. state: online, camera_error, reconnecting, connecting, offline
export function readCamera(kind, sent) {
  const one = sent?.active_device
  const on = Boolean(one?.is_online)
  if (kind === 'esp32') return { state: on ? 'online' : 'offline', paused: one?.stream_active === false }
  if (one?.status === 'online') return { state: !on ? 'offline' : one.authenticated ? 'online' : 'connecting', paused: one.stream_active === false }
  return { state: RANK.includes(one?.status) ? one.status : 'offline', paused: false }
}

export const best = (cameras) => KINDS.reduce((a, b) => (RANK.indexOf(cameras[b].state) < RANK.indexOf(cameras[a].state) ? b : a))

// What the camera sent, byte for byte. The server compares the photo with it.
export function photoOf(kind, sent) {
  const id = sent?.capture_id, [, packed] = String(sent?.image_base64 ?? '').match(/^data:image\/jpeg;base64,(.+)$/) ?? []
  if (!id || !packed) throw new Error('no photo')
  const blob = new Blob([Uint8Array.from(atob(packed), (letter) => letter.charCodeAt(0))], { type: 'image/jpeg' })
  return { blob, more: { name: 'rover.jpg', source: `${kind}_cam`, capture: { [`${kind}_capture_id`]: id } } }
}

// state: asking, server (it does not answer), or the state of the camera that is shown
// picture: null, or since when it is known and how old it was then
export function useRover() {
  const frame = useRef(null), [cameras, setCameras] = useState(null), [server, setServer] = useState(true)
  const [chosen, choose] = useState(null), [picture, setPicture] = useState(null), [now, setNow] = useState(Date.now)
  const kind = cameras && (chosen && cameras[chosen].state !== 'offline' ? chosen : best(cameras))
  const state = !server ? 'server' : !cameras ? 'asking' : cameras[kind].state, live = state === 'online'

  useEffect(() => {
    const one = poll({
      every: 3500,
      async ask(signal) {
        const [rpi, esp32] = await Promise.all(KINDS.map(async (one) => readCamera(one, await ask(`/api/v1/${one}/status`, { signal }))))
        return { rpi, esp32 }
      },
      onAnswer: (next) => { setServer(true); setCameras(next) },
      onProblem: () => setServer(false),
    })
    const clock = setInterval(() => { if (!document.hidden) setNow(Date.now()) }, 1000)
    return () => { one.end(); clearInterval(clock) }
  }, [])

  // The live picture, only from a camera that is there, and only while this page is seen.
  useEffect(() => {
    if (!live) return undefined
    if (cameras[kind].paused) ask(`/api/v1/${kind}/stream-control`, { body: { active: true } }).catch(() => {})
    const one = poll({
      every: 350,
      async ask(signal) {
        const sent = await ask(`/api/v1/${kind}/preview`, { signal, as: 'response' })
        if (sent.status === 204) return null
        return { image: await createImageBitmap(await sent.blob()), age: Number(sent.headers.get('X-Frame-Age-Seconds')) || 0 }
      },
      onAnswer(next) {
        if (!next) return
        const { image, age } = next, canvas = frame.current
        if (canvas.width !== image.width || canvas.height !== image.height) Object.assign(canvas, { width: image.width, height: image.height })
        canvas.getContext('2d').drawImage(image, 0, 0)
        image.close()
        setNow(Date.now())
        setPicture({ at: Date.now() - age * 1000 })
      },
    })
    return () => { one.end(); setPicture(null) }
  }, [kind, live])

  return {
    frame, cameras, kind, state, choose, picture,
    old: picture ? Math.max(0, Math.floor((now - picture.at) / 1000)) : 0,
    take: async () => photoOf(kind, await ask(`/api/v1/${kind}/capture`, { body: {}, wait: 20000 })),
  }
}
