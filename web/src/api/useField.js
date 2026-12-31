import { useEffect, useState } from 'react'
import { poll } from './poll.js'
import { readCrops } from './crops.js'
import { readAdvice, readHistory, readReading } from './readings.js'
import { ask } from './request.js'
import { readAlerts } from './weather.js'

let last = { state: 'asking', reading: null, advice: null, alerts: [], crops: [], past: null } // kept when the person goes to another page and comes back

// state: asking, none (the rover has not measured yet), offline (the server is away), ok
// active: only the page that shows it asks for it. deeper: the past too
export function useField(active, deeper) {
  const [field, setField] = useState(last)
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    if (!active) return
    const show = (next) => { last = next; setNow(Date.now()); setField(next) }
    const one = poll({
      every: 10000,
      async ask(signal) {
        const sent = await ask('/latest', { signal }), reading = readReading(sent)
        if (!reading) return { state: 'none', reading: null, advice: null, alerts: [], crops: [], past: null }
        // What is missing is left out. Only the reading itself must be there.
        const also = (path, read) => ask(path, { signal }).then(read, (problem) => { if (problem.kind === 'stopped') throw problem; return null })
        const known = reading.at === last.reading?.at && last.advice, [advice, past] = await Promise.all([
          known || also('/api/v1/iot/observation/latest', readAdvice),
          !deeper || last.past?.at === reading.at ? last.past : also('/history?limit=50', (list) => ({ at: reading.at, list: readHistory(list) })),
        ])
        return { state: 'ok', reading, advice, alerts: readAlerts(sent.disease_alerts), crops: readCrops(sent.top3), past: past ?? last.past }
      },
      onAnswer: show,
      onProblem: () => show({ ...last, state: 'offline' }),
    })
    const clock = setInterval(() => { if (!document.hidden) setNow(Date.now()) }, 1000)
    return () => { one.end(); clearInterval(clock) }
  }, [active, deeper])
  return { ...field, now }
}
