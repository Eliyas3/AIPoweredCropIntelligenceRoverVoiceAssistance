// For every moment without the thing itself: nothing yet, a fault, still waiting. It always says what comes next.
export function Notice({ title, say, action, heading: Heading = 'h1' }) {
  return (
    <div className="notice">
      <Heading className="title" data-lead tabIndex={-1}>{title}</Heading>
      {say && <p className="lead" data-sup>{say}</p>}
      {action && <div data-sup>{action}</div>}
    </div>
  )
}
