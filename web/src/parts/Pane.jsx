// A pane of glass that holds water up to --level. The words are written twice, dark for the air and white for the water,
// and each is cut off at the waterline. So they can be read at every height. Screen readers hear them once.
export function Pane({ write, action }) {
  return (
    <section className="pane" data-glass="main">
      <i className="simple air" /><i className="simple wet" />
      <div className="tone air">{write(false)}</div>
      <div className="tone wet" aria-hidden="true" inert>{write(true)}</div>
      {action && <div className="action" data-sup>{action}</div>}
    </section>
  )
}
