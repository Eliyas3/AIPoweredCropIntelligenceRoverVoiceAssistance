import { useEffect, useRef, useState } from 'react'
import { askCrops, isClear, readNumber } from '../api/crops.js'
import { ageOf, isLive } from '../api/readings.js'
import { Button } from '../parts/Button.jsx'
import { Choice, NumberField } from '../parts/Inputs.jsx'
import { to } from '../router.js'
import { words } from '../words.js'
import { Names } from './Crops.jsx'

const say = words.crops.try
const AIR = [-10, 60], DAMP = [0, 100] // what the server accepts

// The answer carries the tried numbers itself, so it stays true when somebody changes the fields afterwards.
export function TryView({ result }) {
  const { problem, values, crops } = result
  if (problem) return <><h2 className="title" tabIndex={-1}>{say.problem[problem].title}</h2><p>{say.problem[problem].say}</p></>
  return (
    <>
      <h2 className="title" tabIndex={-1}>{say.answer(values, isClear(crops))}</h2>
      <Names crops={crops} />
      <p>{words.crops.only}</p>
    </>
  )
}

// #/crops/try: the same question with numbers that somebody only tries. The milky page says: this is not your field.
export function CropsTry({ state, reading, now }) {
  const [air, setAir] = useState(''), [damp, setDamp] = useState(''), [rain, setRain] = useState(null)
  const [faults, setFaults] = useState({}), [busy, setBusy] = useState(false), [result, setResult] = useState(null)
  const form = useRef(null), answer = useRef(null), running = useRef(null)
  useEffect(() => () => running.current?.abort(), [])

  // Who asked wants to read the answer: the page brings it into view, and screen readers read it out.
  useEffect(() => {
    if (!result) return
    const title = answer.current.querySelector('h2')
    title.focus({ preventScroll: true })
    if (answer.current.getBoundingClientRect().bottom > innerHeight) title.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }, [result])

  async function send(event) {
    event.preventDefault()
    if (busy) return
    const one = readNumber(air, ...AIR), two = readNumber(damp, ...DAMP), wrong = { air: one.fault, damp: two.fault, rain: rain === null ? 'empty' : undefined }
    setFaults(wrong)
    const first = Object.keys(wrong).findIndex((key) => wrong[key])
    if (first >= 0) return form.current.querySelectorAll('[data-first] input, input[data-min]')[first]?.focus()
    const values = { temperature: one.value, humidity: two.value, rain: rain === 'yes' }, mine = running.current = new AbortController()
    setBusy(true)
    try {
      setResult({ values, crops: await askCrops({ ...values, soil: reading?.soil ?? null }, mine.signal) })
    } catch (problem) {
      if (mine.signal.aborted) return
      setResult({ problem: say.problem[problem.kind] ? problem.kind : 'server' })
    }
    setBusy(false)
  }

  // What the field has, below the field for the number. Without a reading its line stays free, so that nothing jumps when the answer comes.
  const ago = reading && !isLive(reading.at, now) && words.ago(ageOf(reading.at, now))
  const there = (key, write) => (reading && reading[key] !== null ? say.has(write(reading[key]), ago) : '\u00a0')
  const change = (key, set) => (value) => { set(value); setFaults((all) => ({ ...all, [key]: undefined })) }
  return (
    <div className="trying">
      <div className="veil" data-glass="main"><i className="simple" /></div>
      <div className="head">
        <h1 className="title" data-lead tabIndex={-1}>{say.title}</h1>
        <p className="lead" data-sup>{say.say}</p>
      </div>
      <form ref={form} noValidate onSubmit={send} data-sup>
        <NumberField label={words.reading.air} unit="°C" value={air} onChange={change('air', setAir)} min={AIR[0]} max={AIR[1]} fault={faults.air && say.fault(faults.air, ...AIR)} help={there('temperature', say.degrees)} />
        <NumberField label={words.reading.damp} unit="%" value={damp} onChange={change('damp', setDamp)} min={DAMP[0]} max={DAMP[1]} fault={faults.damp && say.fault(faults.damp, ...DAMP)} help={there('humidity', (n) => `${Math.round(n)}%`)} />
        <div className="field" data-first>
          <Choice label={say.rain} options={Object.entries(say.rains)} value={rain} onChange={change('rain', setRain)} />
          {faults.rain ? <p className="fault" role="alert">{say.choose}</p> : <p>{there('rain', say.rainThere)}</p>}
        </div>
        <div className="send">
          <p>{say.voice(state === 'asking' || (reading?.soil ?? null) !== null)}</p>
          <Button kind="dark" type="submit" busy={busy && say.asking}>{say.go}</Button>
          <Button kind="plain" href={to('crops')}>{say.back}</Button>
        </div>
      </form>
      {result && <section className="result" ref={answer} aria-label={say.result}><TryView result={result} /></section>}
    </div>
  )
}
