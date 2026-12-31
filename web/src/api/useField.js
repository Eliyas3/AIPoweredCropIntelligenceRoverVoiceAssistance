import { useEffect, useState } from 'react'
import { poll } from './poll.js'
import { readAdvice, readReading } from './readings.js'
import { ask } from './request.js'

let last = { state: 'asking', reading: null, advice: null } // kept when the person goes to another page and comes back

// state: asking, none (the rover has not measured yet), offline (the server is away), ok
// active: only the page that shows it asks for it
export function useField(active) {
  const [field, setField] = useState(last)
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    if (!active) return
    const show = (next) => { last = next; setNow(Date.now()); setField(next) }
    const one = poll({
      every: 10000,
      async ask(signal) {
        const reading = readReading(await ask('/latest', { signal }))
        if (!reading) return { state: 'none', reading: null, advice: null }
        if (reading.at === last.reading?.at && last.advice) return { state: 'ok', reading, advice: last.advice }
        const advice = await ask('/api/v1/iot/observation/latest', { signal }).then(readAdvice, (problem) => { if (problem.kind === 'stopped') throw problem; return null })
        return { state: 'ok', reading, advice }
      },
      onAnswer: show,
      onProblem: () => show({ ...last, state: 'offline' }),
    })
    const clock = setInterval(() => { if (!document.hidden) setNow(Date.now()) }, 1000)
    return () => { one.end(); clearInterval(clock) }
  }, [active])
  return { ...field, now }
}
