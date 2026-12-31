import { Button } from '../parts/Button.jsx'
import { to } from '../router.js'
import { words } from '../words.js'

const { start } = words

export const Start = () => (
  <div className="start">
    <div>
      <h1 data-lead tabIndex={-1}>{start.title}</h1>
      <p className="lead" data-sup>{start.say}</p>
    </div>
    <Button kind="window" data-sup camera href={to('leaf')}>{start.go}</Button>
  </div>
)
