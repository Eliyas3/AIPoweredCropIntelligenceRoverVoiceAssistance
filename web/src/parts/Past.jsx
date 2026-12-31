import { useState } from 'react'
import { words } from '../words.js'

const { past: say } = words.deeper

// How high the glass is: per cent always 0 to 100, so half full means half. The air from 0 to 50 °C, further when it has to be.
export function scaleOf(points, unit) {
  if (unit === '%') return [0, 100]
  const values = points.map((one) => one.value)
  return [Math.min(0, Math.floor(Math.min(...values) / 10) * 10), Math.max(50, Math.ceil(Math.max(...values) / 10) * 10)]
}

const write = (value, unit) => `${Math.round(value)}${unit === '%' ? '%' : `\u00a0${unit}`}`

export function changeOf(points, unit, name, live) {
  if (!points.length) return say.none
  if (points.length < 3) return say.few
  const [first, last] = [points[0], points.at(-1)], [then, now] = [first, last].map((one) => write(one.value, unit))
  const ago = words.span(Math.round((last.at - first.at) / 1000)), same = Math.abs(last.value - first.value) < 2
  return live ? (same ? say.same(name, now, ago) : say.other(name, now, then, ago)) : same ? say.sameOld(name, now, ago) : say.otherOld(name, now, then, ago)
}

// The surface of the water in the glass is the past: earlier on the left, the newest value on the right.
export function Past({ points, unit, name, live, now }) {
  const [at, setAt] = useState(null)
  if (points.length < 3) return <div className="surface" data-sup><div className="field-of-view" /><div className="bed" /></div> // an empty glass, as high as a full one
  const [low, high] = scaleOf(points, unit), from = points[0].at, long = points.at(-1).at - from
  const x = (one) => ((one.at - from) / long) * 100, y = (one) => 100 - ((one.value - low) / (high - low)) * 100
  const line = points.map((one) => `${x(one).toFixed(2)} ${y(one).toFixed(2)}`).join('L'), seen = at !== null && points[Math.min(at, points.length - 1)]
  const ago = (one) => words.ago(Math.max(0, Math.floor((now - one.at) / 1000)))
  const look = (event) => {
    const { left, width } = event.currentTarget.getBoundingClientRect(), wanted = from + ((event.clientX - left) / width) * long
    setAt(points.reduce((best, one, i) => (Math.abs(one.at - wanted) < Math.abs(points[best].at - wanted) ? i : best), 0))
  }
  return (
    <div className="surface" data-sup>
      <div className="field-of-view" role="img" aria-label={`${say.picture(name)}. ${changeOf(points, unit, name, live)}`} onPointerMove={look} onPointerDown={look} onPointerLeave={() => setAt(null)}>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none"><path className="body" d={`M0 100L${line}L100 100Z`} /><path className="skin" d={`M${line}`} /></svg>
        {seen && <i className="look" style={{ left: `${x(seen)}%` }} />}
        {seen && <p className="read" data-right={x(seen) > 50 ? '' : undefined} style={{ '--x': `${x(seen)}%` }}><b>{write(seen.value, unit)}</b> {ago(seen)}</p>}
      </div>
      <div className="bed"><span>{ago(points[0])}</span><span>{say.top(write(high, unit))}</span><span>{live ? say.now : ago(points.at(-1))}</span></div>
    </div>
  )
}
