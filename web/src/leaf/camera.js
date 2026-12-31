import { useEffect, useRef, useState } from 'react'
import { fromCanvas, fromFile, smaller } from './photo.js'
import { start } from './check.js'

// A page may only open the camera itself when it came over https (or from this computer).
export const canOpen = () => Boolean(globalThis.isSecureContext && navigator.mediaDevices?.getUserMedia)

export const isPhone = () => matchMedia('(pointer: coarse)').matches

export function whyClosed(problem) {
  if (['NotAllowedError', 'SecurityError'].includes(problem?.name)) return 'refused'
  if (['NotFoundError', 'OverconstrainedError', 'DevicesNotFoundError'].includes(problem?.name)) return 'missing'
  return 'busy' // another program uses it, or it does not start
}

// The phone's own camera or its pictures. Has to be called from a press.
let input
export function pick({ camera = false, then }) {
  input = Object.assign(document.createElement('input'), { type: 'file', accept: 'image/*' })
  if (camera) input.setAttribute('capture', 'environment')
  input.onchange = () => {
    const [file] = input.files
    if (!file) return
    start(() => fromFile(file, { source: camera ? 'browser_camera' : 'browser_upload' }))
    then?.()
  }
  input.click()
}

// state: asking, live, still (a picture was taken, nothing is sent yet), refused, missing, busy, closed (no https)
export function useCamera() {
  const video = useRef(null), frame = useRef(null), stream = useRef(null), taken = useRef(false)
  const [state, setState] = useState(() => (canOpen() ? 'asking' : 'closed')), [turn, setTurn] = useState(0)

  useEffect(() => {
    if (!canOpen()) return
    let gone = false
    const end = () => { stream.current?.getTracks().forEach((track) => track.stop()); stream.current = null }
    async function open() {
      if (stream.current || taken.current || document.hidden) return
      try {
        const next = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1440 } } })
        if (gone || document.hidden) return next.getTracks().forEach((track) => track.stop())
        stream.current = next
        next.getVideoTracks()[0].addEventListener('ended', () => { if (stream.current === next) { end(); setState('busy') } })
        video.current.srcObject = next
        await video.current.play()
        if (!gone && stream.current === next) setState('live')
      } catch (problem) {
        if (gone || problem?.name === 'AbortError') return
        end()
        setState(whyClosed(problem))
      }
    }
    // Nobody films while the page is not seen.
    const look = () => { if (document.hidden) end(); else open() }
    document.addEventListener('visibilitychange', look)
    open()
    return () => { gone = true; document.removeEventListener('visibilitychange', look); end() }
  }, [turn])

  return {
    video, frame, state,
    take() {
      const { videoWidth, videoHeight } = video.current
      if (!videoWidth) return
      const canvas = Object.assign(frame.current, smaller(videoWidth, videoHeight))
      canvas.getContext('2d').drawImage(video.current, 0, 0, canvas.width, canvas.height)
      taken.current = true
      video.current.pause()
      setState('still')
    },
    async retake() {
      taken.current = false
      if (!stream.current) return setTurn((n) => n + 1)
      setState('live')
      await video.current.play().catch(() => {})
    },
    // The photo is ready before the page changes, so the picture does not disappear for a moment.
    async use() { const photo = await fromCanvas(frame.current, { source: 'browser_camera' }).catch((problem) => problem); start(async () => { if (photo instanceof Error) throw photo; return photo }) },
    open() { setState('asking'); setTurn((n) => n + 1) },
  }
}
