import { useEffect, useState } from 'react'
import { again, goOn, stop } from '../leaf/check.js'
import { isRover } from '../leaf/rover.js'
import { Button } from '../parts/Button.jsx'
import { to } from '../router.js'
import { words } from '../words.js'

const { answer: say, wait, refused, problem, gone, rover } = words

// Nobody knows how long the server needs. After a while the page says so, and nothing else.
function useLong(running) {
  const [long, setLong] = useState(false)
  useEffect(() => {
    if (!running) return undefined
    const timer = setTimeout(() => setLong(true), 8000)
    return () => clearTimeout(timer)
  }, [running])
  return running && long
}

// The parts of a name stay whole: "Two-Spotted" does not break at its hyphen.
// An m or a w is almost as wide as two other letters.
const longest = (title) => Math.max(...title.split(' ').map((one) => one.length + 0.7 * (one.match(/[mw]/gi)?.length ?? 0)))
const whole = (title) => title.split(' ').flatMap((one, at) => [at > 0 && ' ', <span className="whole" key={at}>{one}</span>])

const Page = ({ photo, title, letters, lead, asides = [], later, todo, drop, children }) => (
  <div className={photo ? 'leaf with-photo' : 'leaf'}>
    <div className="head" style={letters && { '--letters': letters }}>
      <h1 className={letters ? 'title answer-name' : 'title'} data-lead tabIndex={-1}>{letters ? whole(title) : title}</h1>
      {lead && <p className="lead" data-sup>{lead}</p>}
      {asides.filter(Boolean).map((one) => <p className="aside" key={one} data-sup>{one}</p>)}
      {later && <p className="aside" data-sup data-later={later.show ? undefined : ''}>{later.say}</p>}
    </div>
    {photo && (
      <div className="photo" data-photo>
        {drop && <div className="drop" data-glass="main" data-cloudy={drop === 'cloudy' ? '' : undefined}><canvas className="simple lens" aria-hidden="true" /><i className="simple" /></div>}
      </div>
    )}
    <div className="foot">
      {todo && <div className="todo" data-sup><h2>{say.todo}</h2><p>{todo}</p></div>}
      <div className="actions" data-sup>{children}</div>
    </div>
  </div>
)

const parts = (...sentences) => sentences.filter(Boolean).map((one) => <span key={one}>{one} </span>)

// #/leaf/answer: from "Looking at your leaf" to what to do
export function AnswerView({ stage, photo, answer, why }) {
  const running = ['opening', 'checking', 'looking'].includes(stage), long = useLong(running), sample = Boolean(photo?.sample)
  const byRover = isRover(photo), camera = to(byRover ? 'leaf/rover' : 'leaf')

  if (running) return (
    <Page photo={photo} title={stage === 'looking' && sample ? wait.lookingSample : wait[stage]} later={{ say: wait.long, show: long }}>
      <Button kind="plain" onClick={() => { stop(); location.hash = camera }}>{wait.stop}</Button>
    </Page>
  )
  if (stage === 'refused') {
    const told = refused[why]
    return (
      <Page photo={photo} title={told.title} lead={byRover && told.on && why !== 'unchecked' ? rover.refused : told.say} asides={[photo && told.on && refused.onSay]}>
        <Button camera href={camera}>{refused.new}</Button>
        {photo && told.on && <Button kind="plain" onClick={goOn}>{refused.onGo}</Button>}
      </Page>
    )
  }
  if (stage === 'problem') return (
    <Page photo={photo} title={problem[why].title} lead={photo ? problem[why].say : null}>
      {photo && <Button onClick={again}>{problem.go}</Button>}
      <Button kind="plain" href={camera}>{refused.new}</Button>
    </Page>
  )
  if (stage !== 'answer') return <Page title={gone.title} lead={gone.say}><Button camera href={to('leaf')}>{gone.go}</Button></Page>

  const plant = say.plant(answer.crop, sample), notes = [answer.forced && say.forced]
  const closer = <Button kind="plain" className="button plain closer-go" href={to('leaf/closer')}>{say.closer}</Button>
  if (answer.kind === 'unsure') return (
    <Page photo={photo} drop="cloudy" title={say.unsure} letters={longest(say.unsure)} lead={say.maybe(answer.others.map((one) => one.name))} asides={[...notes, sample && say.sample]} todo={byRover ? rover.wait : say.wait}>
      <Button kind="glassy" camera href={to('leaf')}>{say.retake}</Button>{closer}
    </Page>
  )
  const healthy = answer.kind === 'healthy', title = healthy ? say.healthy : answer.name
  return (
    <Page photo={photo} drop="clear" title={title} letters={longest(title)} asides={notes} todo={answer.todo}
      lead={healthy ? parts(say.fine(plant), say.sure(answer.sure)) : parts(say.ill(plant, answer.pest), say.sure(answer.sure), say.damage(answer.damage))}>
      <Button kind="glassy" camera href={camera}>{say.next}</Button>{closer}
    </Page>
  )
}
