import { useState } from 'react'
import { ageOf, isLive, lastRun, seriesOf } from '../api/readings.js'
import { Button } from '../parts/Button.jsx'
import { Choice } from '../parts/Inputs.jsx'
import { changeOf, Past } from '../parts/Past.jsx'
import { to } from '../router.js'
import { words } from '../words.js'

const { deeper: say, reading: names, field } = words
const KINDS = { water: [names.water, '%'], soil: [names.soil, '%'], temperature: [names.air, '°C'], humidity: [names.damp, '%'] }

// Every reading: first what it means, then the number. An old one says only what it was.
export function meaningsOf(reading, advice, live) {
  const { water, soil, temperature, humidity, rain, place } = reading, much = water?.percent
  const row = (key, missing, means, value, more) => ({ key, means: missing ? say.missing(names[key]) : live ? means : null, value: missing ? null : value, more: live ? more : null })
  return [
    { ...row('water', false, water ? say.water[much >= 45 ? 'much' : much >= 25 ? 'some' : 'little'] : say.water.none, water && `${names.water}, ${water.mm === null ? `${Math.round(much)}%` : `${Math.round(water.mm)}\u00a0mm`}`, !water && say.noWater) },
    row('soil', soil === null, say.soil[advice?.soil], `${names.soil}, ${Math.round(soil)}%`),
    row('air', temperature === null, say.air[advice?.heat], `${names.air}, ${Math.round(temperature)}\u00a0°C`, humidity !== null && advice?.feels - temperature >= 2 && say.feels(Math.round(advice.feels))),
    row('damp', humidity === null, say.damp[humidity >= 80 ? 'high' : humidity < 40 ? 'low' : 'middle'], `${names.damp}, ${Math.round(humidity)}%`),
    { key: 'rain', means: rain === null ? say.rain.missing : live ? say.rain[rain ? 'yes' : 'no'] : null, value: rain === null || live ? null : `${say.wet}: ${rain ? 'yes' : 'no'}` },
    { key: 'place', means: say.place[place ? 'known' : 'missing'], value: place ? `${say.position} ${place.lat.toFixed(4)}, ${place.lon.toFixed(4)}` : say.noPlace },
  ]
}

function Alert({ name, latin, sign, helps, treatment, why }) {
  return (
    <details>
      <summary><h3>{name}</h3>{sign && <p>{sign}</p>}<span className="button plain"><span className="more">{say.todo}</span><span className="less">{say.less}</span></span></summary>
      {helps && <><h4>{say.helps}</h4><p>{helps}</p></>}
      {treatment && <><h4>{say.treatment}</h4><p>{treatment}</p><p className="careful">{words.closer.careful}</p></>}
      {why && <p>{say.because(why)}</p>}
      {latin && <p>{say.latin(latin)}</p>}
    </details>
  )
}

// #/field/closer: why, what each number means, the weather, and how it changed
export function FieldCloser({ reading, advice, alerts, past, now }) {
  const live = isLive(reading.at, now), run = lastRun(past?.list ?? [])
  const [kind, setKind] = useState(reading.water ? 'water' : 'soil'), [name, unit] = KINDS[kind], points = seriesOf(run, kind)
  const todo = !live ? field.old : [field.todo[advice?.now ? 'dryNow' : advice?.say ?? 'unknown'], advice?.why && say.why[advice.why[0]](typeof advice.why[1] === 'number' ? Math.round(advice.why[1]) : advice.why[1])].filter(Boolean).join(' ')
  return (
    <div className="deeper">
      <section className="pane past" data-glass="main">
        <i className="simple air" />
        <div className="told">
          <p className="age" data-sup>{words.age(ageOf(reading.at, now))}</p>
          <h1 className="title" data-lead tabIndex={-1}>{say.title}</h1>
          <p className="lead" data-sup>{todo}</p>
        </div>
        <div className="shown" data-sup>
          <Choice label={say.show} options={Object.entries(say.short)} value={kind} onChange={setKind} />
          <p>{past ? changeOf(points, unit, name, live) : say.past.asking}</p>
        </div>
        <Past points={points} unit={unit} name={name} live={live} now={now} />
      </section>
      <div className="land" data-sup>
        <section className="means">
          <h2>{live ? say.means : say.then}</h2>
          <ul>{meaningsOf(reading, advice, live).map(({ key, means, value, more }) => <li key={key}>{means && <b>{means}</b>}{value && <span>{value}</span>}{more && <span>{more}</span>}</li>)}</ul>
        </section>
        <section className="weather">
          <h2>{say.weather}</h2>
          <p>{!live ? say.tooOld : alerts.length ? say.only : say.calm}</p>
          {live && alerts.map((one) => <Alert key={one.name} {...one} />)}
        </section>
        {points.length > 0 && (
          <details className="numbers">
            <summary><span className="button plain">{say.all}</span></summary>
            <div className="scroll" tabIndex={0} role="region" aria-label={say.all}><table>
              <thead><tr><th scope="col">{say.time}</th>{Object.values(KINDS).map(([title, sign]) => <th key={title} scope="col">{title}, {sign}</th>)}</tr></thead>
              <tbody>{run.toReversed().map((one) => <tr key={one.at}><th scope="row">{new Date(one.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</th><td>{one.water ? Math.round(one.water.percent) : names.noWater}</td>{['soil', 'temperature', 'humidity'].map((key) => <td key={key}>{one[key] === null ? names.missing : Math.round(one[key])}</td>)}</tr>)}</tbody>
            </table></div>
          </details>
        )}
        <div className="actions">
          <Button kind="dark" camera href={to('leaf')}>{field.go}</Button>
          <Button kind="plain" href={to('field')}>{field.back}</Button>
        </div>
      </div>
    </div>
  )
}
