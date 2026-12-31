// Asks again and again, but never while the page is hidden, and never twice at the same time.
export function poll({ ask, every, onAnswer, onProblem = () => {}, page = document }) {
  let timer, running, ended = false
  const plan = () => { clearTimeout(timer); if (!ended && !page.hidden) timer = setTimeout(turn, every) }
  async function turn() {
    if (running || ended || page.hidden) return
    const mine = running = new AbortController()
    try {
      const answer = await ask(mine.signal)
      if (!mine.signal.aborted) onAnswer(answer)
    } catch (problem) {
      if (!mine.signal.aborted) onProblem(problem)
    } finally {
      if (running === mine) { running = undefined; plan() }
    }
  }
  const look = () => {
    if (page.hidden) { clearTimeout(timer); running?.abort(); running = undefined } else turn()
  }
  page.addEventListener('visibilitychange', look)
  turn()
  return {
    now: turn,
    end() { ended = true; clearTimeout(timer); running?.abort(); page.removeEventListener('visibilitychange', look) },
  }
}
