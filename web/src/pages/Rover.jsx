import { useState } from 'react'
import { start } from '../leaf/check.js'
import { asItIs } from '../leaf/photo.js'
import { useRover } from '../leaf/rover.js'
import rover from '../scenes/rover.webp'
import { Button } from '../parts/Button.jsx'
import { Choice } from '../parts/Inputs.jsx'
import { go, to } from '../router.js'
import { words } from '../words.js'

const { rover: say, camera } = words
const OLD = 5 // seconds. An older picture is not called live

// #/leaf/rover: what the rover sees, in the place where the photo stays afterwards
export function RoverCamera() {
  const rover = useRover(), [taking, setTaking] = useState(null) // null, busy, or why it failed
  async function take() {
    setTaking('busy')
    try {
      const { blob, more } = await rover.take()
      if (location.hash !== to('leaf/rover')) return // the person went away while the rover took it
      start(() => asItIs(blob, more))
      go('leaf/answer')
    } catch (problem) { setTaking(problem.status === 503 ? 'gone' : problem.status === 504 || problem.kind === 'slow' ? 'slow' : 'failed') }
  }
  return <RoverView {...rover} taking={taking} onTake={take} />
}

export function RoverView({ state, cameras, kind, picture, old, frame, taking, choose, onTake }) {
  const busy = taking === 'busy', failed = taking && !busy, there = state === 'online'
  const shown = failed && there ? 'failed' : !there ? state : !picture ? 'waiting' : old > OLD ? 'old' : 'online'
  // Without a picture of its own the page shows the rover itself, so that the person knows what to look for.
  const missing = !there && state !== 'asking'
  const both = cameras && Object.values(cameras).every((one) => one.state !== 'offline')
  return (
    <div className="leaf with-photo steady">
      {/* Read out when it changes. That is why an old picture counts in steps of ten seconds. */}
      <div className="head" role="status">
        <h1 className="title" data-lead tabIndex={-1}>{shown === 'old' ? say.title.old(old < 10 ? old : old - (old % 10)) : say.title[shown]}</h1>
        <p className="lead" data-sup>{say.say[shown === 'failed' ? taking : shown]}</p>
        <p className="aside" data-sup>{say.where}</p>
      </div>
      <div className="photo" data-photo>
        <canvas ref={frame} className="frame" data-seen={there && picture ? '' : undefined} aria-hidden="true" />
        {missing && <img className="frame" src={rover} alt={say.picture} data-seen="" />}
      </div>
      <div className="foot">
        {both && <div className="which" data-sup><Choice label={say.which} options={Object.entries(say.kinds)} value={kind} onChange={choose} /></div>}
        <div className="actions" data-sup>
          <Button camera disabled={!there} busy={busy && say.taking} onClick={onTake}>{say.take}</Button>
          <Button kind={missing ? 'solid' : 'plain'} className={`button ${missing ? 'solid instead' : 'plain'}`} href={to('leaf')}>{say.phone}</Button>
          <Button kind="plain" href={to('leaf/samples')}>{camera.sample}</Button>
        </div>
      </div>
    </div>
  )
}
