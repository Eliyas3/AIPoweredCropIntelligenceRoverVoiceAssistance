import { lazy, Suspense, useEffect, useMemo, useRef } from 'react'
import { useField } from './api/useField.js'
import { Stage } from './glass/Stage.jsx'
import { spotToShow } from './leaf/answer.js'
import { stop, useCheck } from './leaf/check.js'
import { AnswerView } from './pages/Answer.jsx'
import { CloserView } from './pages/Closer.jsx'
import { Crops } from './pages/Crops.jsx'
import { CropsTry } from './pages/CropsTry.jsx'
import { FieldView, waterOf } from './pages/Field.jsx'
import { FieldCloser } from './pages/FieldCloser.jsx'
import { How } from './pages/How.jsx'
import { Samples, TakePhoto } from './pages/Leaf.jsx'
import { Start } from './pages/Start.jsx'
import { RoverCamera } from './pages/Rover.jsx'
import { StepsView } from './pages/Steps.jsx'
import { Button } from './parts/Button.jsx'
import { Menu } from './parts/Menu.jsx'
import { Notice } from './parts/Notice.jsx'
import { to, useAddress } from './router.js'
import { words } from './words.js'

// Every shared part in every state. Only while developing, never in the build.
const Parts = import.meta.env.DEV ? lazy(() => import('./pages/Parts.jsx')) : null

const START = { scene: 'start', job: 'window', ink: 'night' }, LEAF = { scene: 'leaf', ink: 'milk' }
const PLACES = {
  start: { id: 'start', ...START },
  field: { id: 'field', scene: 'field', job: 'water', ink: 'night' },
  closer: { id: 'field/closer', scene: 'field', job: 'water', ink: 'night' },
  crops: { id: 'crops', scene: 'soil', job: 'pane', ink: 'night' },
  try: { id: 'crops/try', scene: 'soil', job: 'veil', ink: 'night' },
  how: { id: 'how', scene: 'soil', job: 'water', ink: 'night' },
}

// Which place of the glass belongs to a page about a leaf.
function leafPlace(step, { stage, photo, answer }) {
  if (step === 'answer') {
    const job = stage !== 'answer' ? undefined : answer.kind === 'unsure' ? 'cloudy' : 'drop'
    return { id: `leaf/answer/${stage}`, ...LEAF, job, photo: photo && { ...photo, focus: spotToShow(answer, photo) } }
  }
  return { id: `leaf/${step}`, ...LEAF, photo: step === 'take' ? undefined : null }
}

export function App() {
  const { page, rest } = useAddress(), closer = page === 'field' && rest[0] === 'closer', tried = page === 'crops' && rest[0] === 'try', field = useField(['field', 'crops', 'how'].includes(page), closer), check = useCheck()
  // Without an answer there is nothing to look at more closely.
  const wanted = rest[0] ?? 'take', step = page !== 'leaf' ? null : ['closer', 'steps'].includes(wanted) && check.stage !== 'answer' ? 'answer' : wanted
  const { stage, photo, answer } = check, deep = closer && Boolean(field.reading)
  const place = useMemo(() => (step ? leafPlace(step, { stage, photo, answer }) : PLACES[deep ? 'closer' : tried ? 'try' : page] ?? { id: page, ...START }), [page, deep, tried, step, stage, photo, answer])
  const before = useRef(place.id)

  useEffect(() => {
    // One step deeper the page is called what its headline says. The headline of the rover's camera changes by itself.
    const deeper = rest.length > 0 && step !== 'rover' && document.querySelector('[data-lead]')?.textContent, title = deeper || (step === 'rover' ? words.camera.rover : words.menu[page])
    document.querySelector('meta[name=theme-color]').content = getComputedStyle(document.documentElement).getPropertyValue(place.scene === 'leaf' ? '--leaf' : '--sky')
    document.title = title ? `${title}, ${words.name}` : words.name
    if (before.current === place.id) return
    before.current = place.id
    document.querySelector('[data-lead]')?.focus({ preventScroll: true }) // so that screen readers read the new page
  }, [page, place.id, place.scene, answer?.steps])

  // Who goes away does not wait for the answer any more.
  useEffect(() => { if (step !== 'answer' && check.stage !== 'answer' && check.stage !== 'none') stop() }, [step])

  if (Parts && page === 'parts') return <Suspense><Parts /></Suspense>

  return (
    <Stage place={place} level={page === 'field' && !deep ? waterOf(field.reading) : 0}>
      <Menu page={page} />
      <main key={place.id}>
        {page === 'start' && <Start />}
        {page === 'field' && (deep ? <FieldCloser {...field} /> : <FieldView {...field} />)}
        {page === 'crops' && (tried ? <CropsTry {...field} /> : <Crops {...field} />)}
        {page === 'how' && <How {...field} />}
        {step === 'take' && <TakePhoto />}
        {step === 'rover' && <RoverCamera />}
        {step === 'samples' && <Samples />}
        {step === 'answer' && <AnswerView {...check} />}
        {step === 'closer' && <CloserView {...check} />}
        {step === 'steps' && <StepsView {...check} />}
        {page === 'lost' && <Notice {...words.lost} action={<Button kind="dark" href={to('start')}>{words.lost.go}</Button>} />}
      </main>
    </Stage>
  )
}
