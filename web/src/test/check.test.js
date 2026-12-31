import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { again, askMore, current, goOn, start, stop } from '../leaf/check.js'

const photo = (more) => ({ key: 'a', url: 'blob:a', blob: new Blob(['x'.repeat(4000)]), name: 'leaf.jpg', source: 'browser_upload', width: 100, height: 100, ...more })
const GOOD = { status: 'valid', is_inference_allowed: true }, BAD = { status: 'rejected', is_inference_allowed: false, validation_status: 'INVALID_NON_PLANT_IMAGE' }
const RESULT = { status: 'success', diagnosis: { disease_common_name: 'Rust', crop: 'Corn', confidence_pct: 90, is_low_confidence: false, is_infected: true }, advisory: {} }

// A small server. What it says can be changed in each test.
let server, asked
beforeEach(() => {
  asked = []
  server = { check: () => GOOD, look: () => RESULT }
  vi.stubGlobal('URL', Object.assign(URL, { revokeObjectURL: vi.fn() }))
  vi.stubGlobal('fetch', vi.fn(async (path, { body, signal }) => {
    asked.push({ path, ...Object.fromEntries(body) })
    const said = await (path.startsWith('/validate') ? server.check : server.look)(body, signal)
    if (said instanceof Response) return said
    return new Response(JSON.stringify({ request_id: body.get('request_id'), ...said }))
  }))
})
afterEach(() => { stop(); vi.useRealTimers(); vi.unstubAllGlobals() })
const paths = () => asked.map((one) => one.path)

describe('one check', () => {
  it('checks the photo first, then asks for the answer', async () => {
    await start(async () => photo())
    expect(current()).toMatchObject({ stage: 'answer', answer: { kind: 'ill', forced: false } })
    expect(paths()).toEqual(['/validate/vision', '/predict/vision'])
    expect(asked[1]).toMatchObject({ force_inference: 'false', include_explainability: 'false', source: 'browser_upload' })
  })
  it('asks for no diagnosis when the photo is refused, until the person wants it', async () => {
    server.check = () => BAD
    await start(async () => photo())
    expect(current()).toMatchObject({ stage: 'refused', why: 'notPlant' })
    expect(paths()).toEqual(['/validate/vision'])
    await goOn()
    expect(asked[1].force_inference).toBe('true')
    expect(current().answer.forced).toBe(true)
  })
  it('lets the person choose when the check fails, without calling the photo bad', async () => {
    server.check = () => new Response('{}', { status: 500 })
    await start(async () => photo())
    expect(current()).toMatchObject({ stage: 'refused', why: 'unchecked' })
    await goOn()
    expect(asked[1].force_inference).toBe('false')
    expect(current().answer.forced).toBe(false)
  })
  it('does not wait for ever for the check', async () => {
    vi.useFakeTimers()
    server.check = (_, signal) => new Promise((_, no) => signal.addEventListener('abort', () => no(new DOMException('', 'AbortError'))))
    const running = start(async () => photo())
    await vi.advanceTimersByTimeAsync(9200); await running
    expect(current()).toMatchObject({ stage: 'refused', why: 'unchecked' })
  })
  it.each([[503, 'notReady'], [500, 'server'], [400, 'server']])('says what is wrong when the server answers %i, and keeps the photo', async (status, why) => {
    server.look = () => new Response('{}', { status })
    await start(async () => photo())
    expect(current()).toMatchObject({ stage: 'problem', why, photo: { key: 'a' }, answer: null })
    server.look = () => RESULT
    await again()
    expect(current().stage).toBe('answer')
    expect(paths()).toEqual(['/validate/vision', '/predict/vision', '/predict/vision']) // the photo is not checked twice
  })
  it('keeps the photo when the internet is lost halfway', async () => {
    server.look = () => { throw new TypeError('Failed to fetch') }
    await start(async () => photo())
    expect(current()).toMatchObject({ stage: 'problem', why: 'offline', photo: { key: 'a' } })
  })
  it('does not take the answer to another question', async () => {
    server.look = () => ({ ...RESULT, request_id: 'another' })
    await start(async () => photo())
    expect(current()).toMatchObject({ stage: 'problem', why: 'server', answer: null })
  })
  it('a new photo stops the one before, and a late answer does not come back', async () => {
    let late
    server.look = () => new Promise((done) => { late = () => done({ ...RESULT, diagnosis: { ...RESULT.diagnosis, disease_common_name: 'Old' } }) })
    const first = start(async () => photo())
    await vi.waitFor(() => expect(late).toBeTypeOf('function'))
    server.look = () => RESULT
    await start(async () => photo({ key: 'b' })); late(); await first
    expect(current()).toMatchObject({ stage: 'answer', answer: { name: 'Rust' }, photo: { key: 'b' } })
  })
  it('stop: nothing is left', async () => {
    server.look = () => new Promise(() => {})
    start(async () => photo())
    await vi.waitFor(() => expect(current().stage).toBe('looking'))
    stop()
    expect(current()).toMatchObject({ stage: 'none', photo: null })
  })
  it('says why a file cannot be used', async () => {
    await start(async () => { throw Object.assign(new Error(), { why: 'small' }) })
    expect(current()).toMatchObject({ stage: 'refused', why: 'small', photo: null })
    expect(asked).toEqual([])
  })
  it('sends the number of a camera picture along', async () => {
    await start(async () => photo({ source: 'rpi_cam', capture: { rpi_capture_id: '7' } }))
    expect(asked[0]).toMatchObject({ source: 'rpi_cam', rpi_capture_id: '7' })
  })
})

describe('the nine steps', () => {
  const STEPS = { explainability: { stages: [{ stage_number: 1, simple_explanation: 'a' }] } }
  it('are asked for only when someone opens them, and do not change the answer', async () => {
    await start(async () => photo())
    server.look = () => ({ ...RESULT, ...STEPS, diagnosis: { ...RESULT.diagnosis, disease_common_name: 'Another' } })
    await askMore()
    expect(asked.at(-1).include_explainability).toBe('true')
    expect(current()).toMatchObject({ more: 'ready', answer: { name: 'Rust', steps: [{ simple: 'a' }] } })
    const before = asked.length
    await askMore()
    expect(asked).toHaveLength(before)
  })
  it('the answer stays when they do not come', async () => {
    await start(async () => photo())
    server.look = () => new Response('{}', { status: 500 })
    await askMore()
    expect(current()).toMatchObject({ stage: 'answer', more: 'problem', answer: { name: 'Rust' } })
  })
})
