// Every question to the server goes through here: with a time limit, and it can be stopped.

// kind: 'offline' no connection, 'slow' no answer in time, 'stopped' cancelled by us, 'server' the server refused, 'broken' not readable
export class Problem extends Error {
  constructor(kind, { status = 0, message = '', hint = '' } = {}) {
    super(message || kind)
    this.kind = kind
    this.status = status
    this.hint = hint
  }
}

export async function ask(path, { body, signal, wait = 8000, as = 'json' } = {}) {
  const stop = new AbortController()
  let late = false
  const timer = setTimeout(() => { late = true; stop.abort() }, wait)
  const cancel = () => stop.abort()
  if (signal?.aborted) cancel()
  signal?.addEventListener('abort', cancel)
  const options = { signal: stop.signal }
  if (body !== undefined) {
    options.method = 'POST'
    options.body = body instanceof FormData ? body : JSON.stringify(body)
    if (!(body instanceof FormData)) options.headers = { 'Content-Type': 'application/json' }
  }
  try {
    const answer = await fetch(path, options)
    if (!answer.ok) {
      const said = await answer.json().catch(() => ({}))
      throw new Problem('server', { status: answer.status, message: text(said.message) || text(said.detail), hint: text(said.recovery_hint) })
    }
    if (as === 'response') return answer
    return await answer.json()
  } catch (error) {
    if (error instanceof Problem) throw error
    if (stop.signal.aborted) throw new Problem(late ? 'slow' : 'stopped')
    throw new Problem(error instanceof SyntaxError ? 'broken' : 'offline')
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', cancel)
  }
}

const text = (value) => (typeof value === 'string' ? value : '')

// For questions where only the newest counts: a new one stops the one before.
export function newestOnly(run) {
  let current
  return Object.assign((...args) => {
    current?.abort()
    current = new AbortController()
    return run(current.signal, ...args)
  }, { stop: () => current?.abort() })
}
