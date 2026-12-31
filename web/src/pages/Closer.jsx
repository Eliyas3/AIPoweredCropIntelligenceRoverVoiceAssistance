import { useEffect, useRef, useState } from 'react'
import { askMore } from '../leaf/check.js'
import { lightUp } from '../leaf/light.js'
import { Button } from '../parts/Button.jsx'
import { Choice } from '../parts/Inputs.jsx'
import { to } from '../router.js'
import { words } from '../words.js'

const { closer: say, answer: names } = words

// Which ways to look at the photo make sense for this answer. When nobody is sure, damage and spots would look like a finding.
const viewsOf = ({ kind }) => (kind === 'ill' ? ['photo', 'damage', 'spots', 'look'] : ['photo', 'look'])

function sentence(view, answer, more) {
  if (view === 'photo') return say.say.photo
  if (view === 'damage') return say.say.damage(answer.mask ? answer.damage : null)
  if (view === 'spots') return say.say.spots(answer.spots.length)
  if (answer.heat) return say.say.look
  if (answer.steps) return say.say.none
  return more === 'problem' ? say.say.problem : say.say.asking
}
const canShow = (view, answer) => ({ photo: true, damage: Boolean(answer.mask), spots: answer.spots?.length > 0, look: Boolean(answer.heat) })[view]

// #/leaf/closer: why, what the server advises, and what else it could be
export function CloserView({ photo, answer, more }) {
  const views = viewsOf(answer), [view, setView] = useState('photo'), canvas = useRef(null), shown = canShow(view, answer) ? view : 'photo'
  useEffect(() => {
    let wanted = true
    lightUp(canvas.current, photo, shown, answer, () => wanted).catch(() => {})
    return () => { wanted = false }
  }, [photo, answer, shown])

  const choose = (next) => { setView(next); if (next === 'look') askMore() }
  const advice = Object.entries(say.parts).map(([key, name]) => [key, name, answer.advice?.[key]]).filter(([, , text]) => text)
  const others = answer.others.slice(answer.kind === 'unsure' ? 0 : 1)
  return (
    <div className="leaf closer long-page">
      <div>
        <h1 className="title" data-lead tabIndex={-1}>{say.title}</h1>
        <p className="lead" data-sup>{answer.kind === 'unsure' ? names.unsure : answer.kind === 'healthy' ? names.healthy : answer.name}</p>
      </div>
      <figure data-sup>
        <canvas ref={canvas} role="img" aria-label={say.alt[shown]} width={photo.width} height={photo.height} />
        <Choice label={say.view} options={views.map((one) => [one, say.views[one]])} value={view} onChange={choose} />
        <figcaption role="status">{sentence(view, answer, more)}</figcaption>
        {view === 'look' && more === 'problem' && <Button kind="plain" onClick={askMore}>{say.retry}</Button>}
      </figure>
      <div data-sup>
        {advice.length > 0 && (
          <section className="advice">
            <h2>{say.advice}</h2>
            <dl>{advice.map(([key, name, text]) => <div key={key}><dt>{name}</dt><dd>{text}</dd></div>)}</dl>
            {answer.advice.treatment && answer.kind === 'ill' && <p className="careful">{say.careful}</p>}
          </section>
        )}
        {others.length > 0 && (
          <section className="others">
            <h2>{answer.kind === 'unsure' ? say.guesses : say.others}</h2>
            <ul>{others.map((one) => <li key={one.name}>{one.name}<b>{one.sure < 1 ? '< 1' : one.sure}%</b></li>)}</ul>
          </section>
        )}
        <div className="actions">
          <Button kind="solid" href={to('leaf/steps')}>{say.steps}</Button>
          <Button kind="plain" href={to('leaf/answer')}>{say.back}</Button>
        </div>
      </div>
    </div>
  )
}
