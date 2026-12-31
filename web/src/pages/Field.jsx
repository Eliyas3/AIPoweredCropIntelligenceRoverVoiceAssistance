import { ageOf, isLive } from '../api/readings.js'
import { Button } from '../parts/Button.jsx'
import { Pane } from '../parts/Pane.jsx'
import { to } from '../router.js'
import { words } from '../words.js'

const { field, reading: names } = words
const Value = ({ value, unit }) => (value === null ? <dd className="missing">{names.missing}</dd> : <dd>{Math.round(value)}<small>{unit}</small></dd>)
const Depth = ({ water }) => <b>{Math.round(water.mm ?? water.percent)}<small>{water.mm === null ? '%' : 'mm'}</small></b>

export const waterOf = (reading) => reading?.water?.percent ?? 0

export function FieldView({ state, reading, advice, now }) {
  const live = reading && isLive(reading.at, now), say = live && advice ? advice.say : 'unknown'
  const title = reading ? field.title[say] : field[state].title // without a reading the glass stays empty
  const todo = !reading ? field[state].say : live ? field.todo[advice?.now ? 'dryNow' : say] : field.old

  // copy: the same words once more, for the part below the water. Only the first ones move and are read out.
  const write = (copy) => {
    const moves = copy ? undefined : ''
    return [
      reading && (
        <div key="top" className="top" data-sup={moves}>
          <p className="age">{words.age(ageOf(reading.at, now))}</p>
          <p className="deep">{names.water} {reading.water ? <Depth water={reading.water} /> : <span>{names.noWater}</span>}</p>
        </div>
      ),
      copy ? <p key="title" className="title">{title}</p> : <h1 key="title" className="title" data-lead tabIndex={-1}>{title}</h1>,
      todo && <p key="todo" className="lead" data-sup={moves}>{todo}</p>,
      reading && (
        <dl key="values" data-sup={moves}>
          <div><Value value={reading.soil} unit="%" /><dt>{names.soil}</dt></div>
          <div><Value value={reading.temperature} unit="°C" /><dt>{reading.rain ? names.airRain : names.air}</dt></div>
          <div><Value value={reading.humidity} unit="%" /><dt>{names.damp}</dt></div>
        </dl>
      ),
    ]
  }
  const wet = waterOf(reading) >= 25
  return (
    <Pane write={write} action={<>
      <Button camera href={to('leaf')} kind={wet ? 'solid' : 'dark'}>{field.go}</Button>
      {reading && <Button kind="plain" href={to('field/closer')} className={`button plain ${wet ? 'on-water' : 'on-air'}`}>{field.closer}</Button>}
    </>} />
  )
}
