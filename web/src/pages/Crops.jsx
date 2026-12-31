import { isClear, partOf } from '../api/crops.js'
import { ageOf, isLive } from '../api/readings.js'
import { Button } from '../parts/Button.jsx'
import { to } from '../router.js'
import { words } from '../words.js'

const { crops: say } = words

// The names stand on the ground. The surer the model is, the larger the name.
// --part: how large, --longest and --all: how many letters have to fit, so that all of them shrink together.
export function Names({ crops }) {
  const names = crops.map((one) => ({ ...one, part: partOf(one.sure, crops[0].sure), letters: Math.min(one.name.length, 16) }))
  const sizes = { '--longest': Math.max(...names.map((one) => one.letters * one.part)), '--all': names.reduce((sum, one) => sum + one.letters * one.part, 0), '--gaps': names.length - 1 }
  return (
    <ul className="names" style={sizes}>
      {names.map((one) => <li key={one.name} style={{ '--part': one.part }}><b>{one.name}</b><span>{say.sure(one.sure)}</span></li>)}
    </ul>
  )
}

// #/crops: three crops for what the rover measured. They come with the reading, so nothing has to be asked for them.
export function Crops({ state, reading, crops, now }) {
  const live = reading && isLive(reading.at, now), found = Boolean(reading) && crops.length > 0, clear = found && isClear(crops), asking = state === 'asking'
  const told = !reading ? say[state] : !crops.length ? say.nothing : { title: say.title[live ? (clear ? 'clear' : 'close') : clear ? 'wasClear' : 'wasClose'] }
  return (
    <div className="deeper">
      <section className="pane sown" data-glass="main">
        <i className="simple air" />
        <div className="above">
          {asking && <p className="top age">{'\u00a0'}</p>}
          {reading && <div className="top" data-sup><p className="age">{words.age(ageOf(reading.at, now))}</p><p>{say.values(reading)}</p></div>}
          <h1 className="title" data-lead tabIndex={-1}>{told.title}</h1>
          {told.say && <p className="lead" data-sup>{told.say}</p>}
        </div>
        {(found || asking) && <div className="standing" data-sup>{found && <Names crops={crops} />}</div>}
        <div className="earth" data-sup>
          <p>{found || asking ? say.only : say.anyway}</p>
          <Button href={to('crops/try')}>{reading || asking ? say.go : say.own}</Button>
        </div>
      </section>
      <div className="land" data-sup>
        {[say.counts, say.before].map(({ title, list }) => (
          <section key={title} className="means"><h2>{title}</h2><ul>{list.map(([what, why]) => <li key={what}><b>{what}</b><span>{why}</span></li>)}</ul></section>
        ))}
      </div>
    </div>
  )
}
