import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ask, newestOnly, Problem } from '../api/request.js'

const reply = (body, status = 200) => new Response(typeof body === 'string' ? body : JSON.stringify(body), { status })
// a server that never answers, but listens when it is told to stop
const silent = () => vi.fn((_, { signal }) => new Promise((_, no) => { if (signal.aborted) no(new DOMException('', 'AbortError')); signal.addEventListener('abort', () => no(new DOMException('', 'AbortError'))) }))

beforeEach(() => vi.useFakeTimers())
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals() })

describe('ask', () => {
  it('gives back what the server said', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => reply({ ok: 1 })))
    expect(await ask('/health')).toEqual({ ok: 1 })
    expect(vi.getTimerCount()).toBe(0)
  })
  it('sends values as JSON and photos as a form', async () => {
    const fetch = vi.fn(async () => reply({})); vi.stubGlobal('fetch', fetch)
    await ask('/predict', { body: { rain: 0 } })
    expect(fetch.mock.calls[0][1]).toMatchObject({ method: 'POST', body: '{"rain":0}' })
    const form = new FormData(); await ask('/predict/vision', { body: form })
    expect(fetch.mock.calls[1][1].body).toBe(form)
    expect(fetch.mock.calls[1][1].headers).toBeUndefined()
  })
  it('stops waiting after the time limit', async () => {
    vi.stubGlobal('fetch', silent())
    const waiting = expect(ask('/latest', { wait: 9000 })).rejects.toMatchObject({ kind: 'slow' })
    await vi.advanceTimersByTimeAsync(9000); await waiting
  })
  it('can be stopped, also before it starts', async () => {
    vi.stubGlobal('fetch', silent())
    const stop = new AbortController(), waiting = expect(ask('/latest', { signal: stop.signal })).rejects.toMatchObject({ kind: 'stopped' })
    stop.abort(); await waiting
    await expect(ask('/latest', { signal: stop.signal })).rejects.toMatchObject({ kind: 'stopped' })
  })
  it('keeps the words of the server when it refuses', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => reply({ message: 'Models not loaded', recovery_hint: 'Try later' }, 503)))
    await expect(ask('/predict/vision')).rejects.toMatchObject({ kind: 'server', status: 503, message: 'Models not loaded', hint: 'Try later' })
  })
  it('never shows an object as words', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => reply({ detail: [{ loc: ['body'] }] }, 422)))
    await expect(ask('/predict')).rejects.toMatchObject({ status: 422, message: 'server' })
  })
  it('knows no connection from a broken answer', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('Failed to fetch') }))
    await expect(ask('/health')).rejects.toMatchObject({ kind: 'offline' })
    vi.stubGlobal('fetch', vi.fn(async () => reply('<html>')))
    await expect(ask('/health')).rejects.toMatchObject({ kind: 'broken' })
  })
})

it('a new question stops the one before', async () => {
  vi.stubGlobal('fetch', silent())
  const check = newestOnly((signal) => ask('/predict/vision', { signal }))
  const first = expect(check()).rejects.toBeInstanceOf(Problem)
  const second = expect(check()).rejects.toMatchObject({ kind: 'stopped' })
  await first; check.stop(); await second
})
