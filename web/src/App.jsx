import { lazy, Suspense, useEffect, useRef } from 'react'
import { useField } from './api/useField.js'
import { Stage } from './glass/Stage.jsx'
import { FieldView, waterOf } from './pages/Field.jsx'
import { Start } from './pages/Start.jsx'
import { Button } from './parts/Button.jsx'
import { Menu } from './parts/Menu.jsx'
import { Notice } from './parts/Notice.jsx'
import { to, useAddress } from './router.js'
import { words } from './words.js'

// Every shared part in every state. Only while developing, never in the build.
const Parts = import.meta.env.DEV ? lazy(() => import('./pages/Parts.jsx')) : null

const START = { scene: 'start', job: 'window', ink: 'night' }
const PLACES = {
  start: { id: 'start', ...START },
  field: { id: 'field', scene: 'field', job: 'water', ink: 'night' },
}

export function App() {
  const { page } = useAddress(), field = useField(page === 'field'), before = useRef(page)

  useEffect(() => {
    const title = words.menu[page]
    document.title = title ? `${title}, ${words.name}` : words.name
    if (before.current === page) return
    before.current = page
    document.querySelector('[data-lead]')?.focus({ preventScroll: true }) // so that screen readers read the new page
  }, [page])

  if (Parts && page === 'parts') return <Suspense><Parts /></Suspense>

  const notice = words[page === 'lost' ? 'lost' : 'soon']
  return (
    <Stage place={PLACES[page] ?? { id: page, ...START }} level={page === 'field' ? waterOf(field.reading) : 0}>
      <Menu page={page} />
      <main key={page}>
        {page === 'start' && <Start />}
        {page === 'field' && <FieldView {...field} />}
        {!PLACES[page] && <Notice {...notice} action={<Button kind="dark" href={to('start')}>{notice.go}</Button>} />}
      </main>
    </Stage>
  )
}
