import { useSyncExternalStore } from 'react'
import { ask, newestOnly } from '../api/request.js'
import { readAnswer, readCheck } from './answer.js'
import { forget } from './photo.js'

// The one check that is going on. It lives outside the pages, so that the answer is still there after "Back".
// stage: none, opening, checking, looking, refused (why), problem (why), answer
const EMPTY = { stage: 'none', photo: null, answer: null, why: null, more: 'none' }
let state = EMPTY, passed = false, forced = false
const listeners = new Set()
const show = (next) => { state = { ...state, ...next }; listeners.forEach((tell) => tell()) }
export const current = () => state
export const useCheck = () => useSyncExternalStore((tell) => { listeners.add(tell); return () => listeners.delete(tell) }, current)

const CHECK = 9000, LOOK = 45000
// Weak internet needs longer to send a large photo. 40 KB each second is a poor connection.
const sending = (photo) => Math.min(15000, photo.blob.size / 40)
const newId = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`

function form(photo, id, more = {}) {
  const body = new FormData()
  body.append('file', photo.blob, photo.name)
  for (const [name, value] of Object.entries({ request_id: id, source: photo.source, ...photo.capture, ...more })) body.append(name, value)
  return body
}
const whyBroken = (problem) => (problem.kind === 'server' && problem.status === 503 ? 'notReady' : ['offline', 'slow'].includes(problem.kind) ? problem.kind : 'server')

// One request at a time: a new one stops the one before.
const turn = newestOnly((signal, work) => work(signal))

async function check(signal) {
  show({ stage: 'checking', why: null })
  const { photo } = state
  let said
  try {
    said = readCheck(await ask('/validate/vision', { body: form(photo, newId()), signal, wait: CHECK + sending(photo) }))
  } catch (problem) {
    if (signal.aborted) return
    if (problem.kind === 'offline') return show({ stage: 'problem', why: 'offline' })
    return show({ stage: 'refused', why: 'unchecked' }) // the check itself failed: the person decides
  }
  if (signal.aborted) return
  if (!said.ok) return show({ stage: 'refused', why: said.why })
  passed = true
  return look(signal)
}

const question = (photo, id, steps) => form(photo, id, { model_tier: 'server', include_explainability: String(steps), force_inference: String(forced) })

async function look(signal) {
  show({ stage: 'looking', why: null })
  const { photo } = state, id = newId()
  try {
    const sent = await ask('/predict/vision', { body: question(photo, id, false), signal, wait: LOOK + sending(photo) })
    if (signal.aborted) return
    const answer = sent?.request_id === id ? readAnswer(sent, { forced }) : null
    if (!answer) show({ stage: 'problem', why: 'server' })
    else if (answer.kind === 'refused') show({ stage: 'refused', why: answer.why })
    else show({ stage: 'answer', answer })
  } catch (problem) {
    if (!signal.aborted) show({ stage: 'problem', why: whyBroken(problem) })
  }
}

// make: gives back the photo, see photo.js
export const start = (make) => turn(async (signal) => {
  forget(state.photo)
  passed = forced = false
  state = EMPTY
  show({ stage: 'opening' })
  let photo
  try { photo = await make(signal) } catch (problem) {
    if (!signal.aborted) show(problem.why ? { stage: 'refused', why: problem.why } : { stage: 'problem', why: whyBroken(problem) })
    return
  }
  if (signal.aborted) return forget(photo)
  show({ photo })
  return check(signal)
})

// The person wants an answer although the photo did not pass, or although nobody could check it.
export const goOn = () => turn((signal) => { forced = state.why !== 'unchecked'; return look(signal) })
export const again = () => turn((signal) => (passed || forced ? look(signal) : check(signal)))

// The nine steps and what the model looked at take longer, so they are asked for when someone opens them.
export const askMore = () => {
  if (state.stage !== 'answer' || state.answer.steps || state.more === 'asking') return undefined
  return turn(async (signal) => {
    show({ more: 'asking' })
    const { photo, answer } = state, id = newId()
    try {
      const sent = await ask('/predict/vision', { body: question(photo, id, true), signal, wait: LOOK + sending(photo) })
      if (signal.aborted) return
      const next = sent?.request_id === id ? readAnswer(sent, { forced }) : null
      // The answer that the person has read stays. Only what was missing is added.
      show(next?.steps ? { more: 'ready', answer: { ...answer, heat: next.heat, steps: next.steps, technical: next.technical } } : { more: 'problem' })
    } catch { if (!signal.aborted) show({ more: 'problem' }) }
  })
}

// Stops what is running. Without an answer the photo goes too.
export function stop() {
  turn.stop()
  if (state.stage === 'answer') return state.more === 'asking' ? show({ more: 'none' }) : undefined
  forget(state.photo)
  state = EMPTY
  return show({})
}
