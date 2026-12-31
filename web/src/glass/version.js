// Full: the graphics chip bends the picture behind the glass. Simple: plain tinted shapes, the same words in the same places.

export function wantsSimple({ media = matchMedia, link = navigator.connection } = {}) {
  return media('(prefers-reduced-transparency: reduce)').matches || media('(prefers-contrast: more)').matches || media('(forced-colors: active)').matches || Boolean(link?.saveData)
}

// The browser guesses how fast the connection is. No guess: it is good enough.
export const isSlow = (link = navigator.connection) => (link?.effectiveType ?? '4g') !== '4g'

// How long this device needs for a small sum. A slow phone needs its strength for the photo.
export function isQuick(clock = performance) {
  const from = clock.now()
  let sum = 0
  for (let i = 0; i < 4e5; i++) sum += Math.sqrt(i % 97)
  return sum > 0 && clock.now() - from < 5
}

// Watches the real time of each picture while something moves.
// Says 'smaller' when the phone cannot keep up, and 'simple' when smaller pictures do not help either.
export function watchSpeed({ limit = 34, frames = 12 } = {}) {
  let last = 0, times = [], step = 0
  return {
    rest() { last = 0 },
    frame(now) {
      const time = last ? now - last : 0
      last = now
      if (!time || time > 1000) return null // the tab was away
      times.push(time)
      if (times.length < frames) return null
      const middle = times.sort((a, b) => a - b)[frames >> 1]
      times = []
      if (middle <= limit) return null
      return ++step === 1 ? 'smaller' : 'simple'
    },
  }
}
