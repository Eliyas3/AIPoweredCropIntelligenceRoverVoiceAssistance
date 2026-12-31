import { useEffect, useRef, useState } from 'react'
import { ask } from '../api/request.js'
import { isPhone, pick, useCamera } from '../leaf/camera.js'
import { start } from '../leaf/check.js'
import { asItIs } from '../leaf/photo.js'
import { Button } from '../parts/Button.jsx'
import { Notice } from '../parts/Notice.jsx'
import { go, to } from '../router.js'
import { words } from '../words.js'

const { camera: say, samples: table } = words
const toAnswer = () => go('leaf/answer')

// #/leaf: the live picture in the place where the photo stays afterwards
export function TakePhoto() {
  const camera = useCamera(), { state } = camera, before = useRef(state)
  // The button that was pressed is gone in the next state. Who works with the keyboard goes on from the headline.
  useEffect(() => {
    if (before.current !== state && before.current !== 'asking' && document.activeElement === document.body) document.querySelector('[data-lead]')?.focus({ preventScroll: true })
    before.current = state
  }, [state])
  return <TakePhotoView state={state} video={camera.video} frame={camera.frame} phone={isPhone()} onTake={camera.take} onRetake={camera.retake} onRetry={camera.open} onCheck={() => camera.use().then(toAnswer)} />
}

export function TakePhotoView({ state, video, frame, phone, onTake, onRetake, onRetry, onCheck }) {
  const told = say[state] ?? { title: say.title[state], say: say.say[state] }, open = state === 'live' || state === 'still', shut = !open && state !== 'asking'
  const file = () => pick({ then: toAnswer })
  return (
    <div className="leaf with-photo">
      <div className="head" role="status">
        <h1 className="title" data-lead tabIndex={-1}>{told.title}</h1>
        {told.say && <p className="lead" data-sup>{told.say}</p>}
        <p className="aside" data-sup>{say.where}</p>
      </div>
      <div className="photo" data-photo>
        <video ref={video} data-seen={state === 'live' ? '' : undefined} playsInline muted aria-hidden="true" />
        <canvas ref={frame} className="frame" data-seen={state === 'still' ? '' : undefined} aria-hidden="true" />
      </div>
      <div className="actions" data-sup>
        {(state === 'live' || state === 'asking') && <Button camera disabled={state === 'asking'} onClick={onTake}>{say.take}</Button>}
        {state === 'still' && <><Button onClick={onCheck}>{say.check}</Button><Button kind="plain" onClick={onRetake}>{say.retake}</Button></>}
        {shut && phone && <Button camera onClick={() => pick({ camera: true, then: toAnswer })}>{say.phone}</Button>}
        {state !== 'still' && <Button kind={shut && !phone ? 'solid' : 'plain'} onClick={file}>{say.file}</Button>}
        {state !== 'still' && <Button kind="plain" href={to('leaf/samples')}>{say.sample}</Button>}
        {state !== 'still' && <Button kind="plain" href={to('leaf/rover')}>{say.rover}</Button>}
        {(state === 'refused' || state === 'busy') && <Button kind="plain" onClick={onRetry}>{say.retry}</Button>}
      </div>
    </div>
  )
}

// #/leaf/samples
export function Samples() {
  const [list, setList] = useState(null)
  useEffect(() => {
    const stop = new AbortController()
    ask('/samples/samples.json', { signal: stop.signal }).then((sent) => setList(Array.isArray(sent) ? sent : []), (problem) => { if (problem.kind !== 'stopped') setList([]) })
    return () => stop.abort()
  }, [])
  const choose = (one) => {
    start(async (signal) => asItIs(await (await ask(one.url, { signal, as: 'response' })).blob(), { name: one.file_name, sample: one.crop }))
    toAnswer()
  }
  if (list?.length === 0) return <div className="leaf"><Notice {...table.none} action={<div className="actions"><Button camera href={to('leaf')}>{table.none.go}</Button></div>} /></div>
  return (
    <div className="leaf table long-page">
      <h1 className="title" data-lead tabIndex={-1}>{table.title}</h1>
      <p className="lead" data-sup>{table.say}</p>
      <ul data-sup>
        {(list ?? Array.from({ length: 6 }, (_, id) => ({ id }))).map((one, i, all) => (
          <li key={one.id}>
            <button type="button" disabled={!one.url} onClick={() => choose(one)}><img src={one.url} alt="" width="384" height="256" /><span>{one.crop ? table.leaf(one.crop, all.slice(0, i).filter(({ crop }) => crop === one.crop).length + 1) : '\u00a0'}</span></button>
          </li>
        ))}
      </ul>
    </div>
  )
}
