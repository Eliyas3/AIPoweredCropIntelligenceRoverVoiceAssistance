import { useEffect, useRef, useState } from 'react'
import { isSlow } from './version.js'

// The slow morning light above the horizon of the start page. The picture is there first and stays below it.
// It is only for devices that have enough left over: it is loaded long after the page can be used, and never for people who want less.
const QUIET = 1500, GONE = 200 // milliseconds: before it is loaded, and until it has gone out

// How long this device needs for a small sum. A slow phone needs its strength for the photo.
function isQuick(clock = performance) {
  const from = clock.now()
  let sum = 0
  for (let i = 0; i < 4e5; i++) sum += Math.sqrt(i % 97)
  return sum > 0 && clock.now() - from < 5
}
export function mayShine({ media = matchMedia, link = navigator.connection, quick = isQuick } = {}) {
  if (media('(prefers-reduced-motion: reduce)').matches || link?.saveData || isSlow(link)) return false
  return quick()
}

export function Morning({ on }) {
  const [Light, setLight] = useState(null), [seen, setSeen] = useState(false), wanted = useRef(on)
  wanted.current = on
  useEffect(() => {
    if (!on) {
      setSeen(false)
      const timer = setTimeout(() => setLight(null), GONE)
      return () => clearTimeout(timer)
    }
    let idle
    const whenIdle = window.requestIdleCallback ?? ((run) => setTimeout(run, 1)), timer = setTimeout(() => {
      idle = whenIdle(() => { if (mayShine()) import('./Light.jsx').then((file) => { if (wanted.current) setLight(() => file.default) }, () => {}) })
    }, QUIET)
    return () => { clearTimeout(timer); window.cancelIdleCallback?.(idle) }
  }, [on])
  if (!Light) return null
  return <div className="morning" data-seen={on && seen ? '' : undefined} aria-hidden="true"><div><div><Light onFirst={() => setSeen(true)} /></div></div></div>
}
