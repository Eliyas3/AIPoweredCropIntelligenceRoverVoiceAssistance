import { useEffect, useRef, useState } from 'react'
import { askMore } from '../leaf/check.js'
import { Button } from '../parts/Button.jsx'
import { Choice } from '../parts/Inputs.jsx'
import { Notice } from '../parts/Notice.jsx'
import { to } from '../router.js'
import { words } from '../words.js'

const { steps: say, closer } = words

function Facts({ answer }) {
  const { technical: facts } = answer, places = [...answer.leaves.map((box) => [say.leaf, box]), ...(answer.spots ?? []).map((box) => [say.spot, box])]
  const rows = Object.entries({ ...facts, sure: answer.sure === null ? null : `${answer.sure}%` }).filter(([key, value]) => say.rows[key] && value !== null && value !== undefined)
  return (
    <section className="facts">
      <h2>{say.numbers}</h2>
      {facts.accuracy !== null && <p>{say.accuracy(Math.floor(facts.accuracy * 100))}</p>}
      <table><tbody>
        {rows.map(([key, value]) => <tr key={key}><th scope="row">{say.rows[key]}</th><td>{value}</td></tr>)}
        {facts.times.map(([key, value]) => <tr key={key}><th scope="row">{say.times[key]}</th><td>{say.ms(value)}</td></tr>)}
      </tbody></table>
      {places.length > 0 && (
        <div className="scroll" tabIndex={0} role="region" aria-label={say.boxes}>
          <h2>{say.boxes}</h2>
          <table>
            <thead><tr>{Object.values(say.columns).map((name) => <th key={name} scope="col">{name}</th>)}</tr></thead>
            <tbody>{places.map(([name, box], i) => <tr key={i}><th scope="row">{name}</th><td>{Math.round(box.x)}</td><td>{Math.round(box.y)}</td><td>{Math.round(box.w)}</td><td>{Math.round(box.h)}</td><td>{box.sure === null ? '' : `${Math.floor(box.sure * 100)}%`}</td></tr>)}</tbody>
          </table>
        </div>
      )}
    </section>
  )
}

// #/leaf/steps: for people who want to know how it decides
export function StepsView({ answer, more }) {
  const [kind, setKind] = useState('simple')
  const before = useRef(answer.steps)
  useEffect(() => { if (!answer.steps && more !== 'problem') askMore() }, [])
  // The note that was shown while we asked is gone now. Who works with the keyboard goes on from the headline.
  useEffect(() => {
    if (answer.steps && !before.current && document.activeElement === document.body) document.querySelector('[data-lead]')?.focus({ preventScroll: true })
    before.current = answer.steps
  }, [answer.steps])
  const back = <Button kind="plain" href={to('leaf/closer')}>{closer.title}</Button>
  if (!answer.steps) {
    const told = more === 'problem' ? say.problem : say.asking
    return <div className="leaf"><Notice {...told} action={<div className="actions">{more === 'problem' && <Button onClick={askMore}>{told.go}</Button>}{back}</div>} /></div>
  }
  return (
    <div className="leaf steps long-page" data-kind={kind}>
      <h1 className="title" data-lead tabIndex={-1}>{say.title}</h1>
      <div className="aside" data-sup><Choice label={say.words} options={Object.entries(say.kinds)} value={kind} onChange={setKind} /></div>
      <ol data-sup>
        {answer.steps.map((one, i) => (
          <li key={i}>
            <div><h2>{kind === 'simple' ? say.plain[one.number - 1] ?? one.title : one.title}</h2><p>{one[kind] ?? one.simple ?? one.technical}</p></div>
            {one.picture && <img src={one.picture} alt="" />}
          </li>
        ))}
      </ol>
      {kind === 'technical' && <Facts answer={answer} />}
      <div className="actions">{back}</div>
    </div>
  )
}
