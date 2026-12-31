import { ageOf, isLive } from '../api/readings.js'
import { overall, useSystem } from '../api/useSystem.js'
import { Button } from '../parts/Button.jsx'
import rover from '../scenes/rover.webp'
import roverSmall from '../scenes/rover-small.webp'
import { to } from '../router.js'
import { words } from '../words.js'

const { how: say, field } = words

// state: asking, none, offline (the server is away, so nobody knows if the rover is silent), live, old
const sensorsOf = (state, reading, now) => (state === 'ok' ? (isLive(reading.at, now) ? 'live' : 'old') : state)

function serverNow({ server, models }) {
  if (!server) return say.server.gone
  if (!models) return say.server.unknown
  const { leaf, crops } = models
  return say.server[leaf === false && crops === false ? 'none' : leaf === false ? 'leaf' : crops === false ? 'crops' : leaf === null ? 'unknown' : 'ready']
}

function camerasNow({ rpi, esp32 }) {
  if (!rpi && !esp32) return say.cameras.unknown
  if (rpi?.state === 'offline' && esp32?.state === 'offline') return say.cameras.both
  const told = Object.entries({ rpi, esp32 }).filter(([, one]) => one).map(([kind, one]) => `${say.cameras[kind]} ${say.cameras.states[one.state]}`).join(', ')
  return `${told[0].toUpperCase()}${told.slice(1)}.`
}

const Part = ({ title, say: lines, small }) => <section className={small ? 'small' : undefined}><h2>{title}</h2>{lines.map((line) => <p key={line}>{line}</p>)}</section>

// The soil from full to dry, cut at the limits of the server's rules. Each band is as high as its part of 100 per cent.
function Soil({ now }) {
  const bands = say.soil.map(([from, advice], i) => [say.soil[i - 1]?.[0] ?? 100, from, advice])
  const here = now === null ? -1 : bands.findIndex(([, from], i) => (i === 0 ? now > from : now >= from)) // the server only waits above 80
  return (
    <ol className="soil" style={{ gridTemplateRows: bands.map(([top, from]) => `${top - from}fr`).join(' ') }}>
      {bands.map(([top, from, advice], i) => <li key={from}><b>{say.water.from(from, top)}</b><span>{advice}</span>{i === here && <strong>{say.water.now(now)}</strong>}</li>)}
    </ol>
  )
}

export function HowView({ state, reading, now, system }) {
  const sensors = sensorsOf(state, reading, now), live = sensors === 'live', { way } = say
  const span = reading && ageOf(reading.at, now)
  const measured = sensors === 'asking' ? say.asking : live ? say.measured.live(words.ago(span)) : sensors === 'old' ? say.measured.old(words.span(span)) : say.measured[sensors]
  const parts = [[way.measure, measured], [way.look, system ? camerasNow(system.cameras) : say.asking], [way.think, system ? serverNow(system) : say.asking]]
  return (
    <div className="deeper">
      <section className="pane now" data-glass="main">
        <i className="simple air" />
        <div className="told">
          <h1 className="title" data-lead tabIndex={-1}>{say.title}</h1>
          <p className="lead" role="status" data-sup>{say.all[overall(system, sensors)]}</p>
        </div>
        <ul data-sup>
          {parts.map(([what, how]) => <li key={what}><b>{what}</b> <span>{how}</span></li>)}
          <li><b>{way.read}</b></li>
        </ul>
      </section>
      <div className="land how" data-sup>
        <section className="meet">
          <figure><picture><source media="(max-width: 43.75em)" srcSet={roverSmall} /><img src={rover} alt={say.rover.alt} width="1200" height="900" loading="lazy" /></picture><figcaption>{say.rover.by}</figcaption></figure>
          <div>
            <h2>{say.rover.title}</h2>
            <p>{say.rover.say}</p>
            <p>{say.rover.sensors}</p>
            <dl>{say.rover.sees.map(([colour, what]) => <div key={colour}><dt>{colour}</dt><dd>{what}</dd></div>)}</dl>
          </div>
        </section>
        <Part {...say.leaf} />
        <Part {...say.crops} />
        <details className="numbers">
          <summary><span className="button plain"><span className="more">{say.numbers}</span><span className="less">{say.less}</span></span></summary>
          <table role="table" aria-label={say.tested}>
            <thead role="rowgroup"><tr role="row">{say.heads.map((name) => <th key={name} scope="col" role="columnheader">{name}</th>)}</tr></thead>
            <tbody role="rowgroup">{say.results.map(([task, model, result, on]) => <tr key={task} role="row"><th scope="row" role="rowheader"><b>{task}</b> {model}</th><td role="cell">{result}</td><td role="cell">{on}</td></tr>)}</tbody>
          </table>
          <p>{say.terms}</p>
        </details>
        <Part {...say.water} />
        <Soil now={live && reading.soil !== null ? Math.round(reading.soil) : null} />
        <Part small {...say.photo} />
        <Part small {...say.limits} />
        <Part small {...say.made} />
        <div className="actions">
          <Button kind="dark" camera href={to('leaf')}>{field.go}</Button>
          <Button kind="plain" href={to('field')}>{say.field}</Button>
        </div>
      </div>
    </div>
  )
}

// #/how: how it works, and what is working now
export const How = (field) => <HowView {...field} system={useSystem()} />
