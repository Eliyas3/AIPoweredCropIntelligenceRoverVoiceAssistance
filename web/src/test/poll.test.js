import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { poll } from '../api/poll.js'

let page
beforeEach(() => { vi.useFakeTimers(); page = Object.assign(new EventTarget(), { hidden: false }) })
afterEach(() => vi.useRealTimers())
const hide = (hidden) => { page.hidden = hidden; page.dispatchEvent(new Event('visibilitychange')) }
const pass = (ms) => vi.advanceTimersByTimeAsync(ms)

it('asks at once and then again', async () => {
  const ask = vi.fn(async () => 1), onAnswer = vi.fn(), one = poll({ ask, every: 1000, onAnswer, page })
  await pass(0); expect(onAnswer).toHaveBeenCalledTimes(1)
  await pass(2000); expect(ask).toHaveBeenCalledTimes(3)
  one.end(); await pass(5000); expect(ask).toHaveBeenCalledTimes(3)
})
it('is quiet while the page is hidden, and asks at once when it is back', async () => {
  const ask = vi.fn(async () => 1); poll({ ask, every: 1000, onAnswer() {}, page })
  await pass(0); hide(true); await pass(60000); expect(ask).toHaveBeenCalledTimes(1)
  hide(false); await pass(0); expect(ask).toHaveBeenCalledTimes(2)
})
it('never asks twice at the same time', async () => {
  let done; const ask = vi.fn(() => new Promise((ok) => { done = ok })), one = poll({ ask, every: 1000, onAnswer() {}, page })
  one.now(); await pass(5000); expect(ask).toHaveBeenCalledTimes(1)
  done(); await pass(1000); expect(ask).toHaveBeenCalledTimes(2)
})
it('goes on after a problem', async () => {
  const ask = vi.fn().mockRejectedValueOnce(new Error('no')).mockResolvedValue(2), onAnswer = vi.fn(), onProblem = vi.fn()
  poll({ ask, every: 1000, onAnswer, onProblem, page })
  await pass(1000); expect(onProblem).toHaveBeenCalledOnce(); expect(onAnswer).toHaveBeenCalledWith(2)
})
it('ignores an answer that comes after the end', async () => {
  let done; const onAnswer = vi.fn(), one = poll({ ask: () => new Promise((ok) => { done = ok }), every: 1000, onAnswer, page })
  one.end(); done(1); await pass(0); expect(onAnswer).not.toHaveBeenCalled()
})
it('asks again when it was hidden in the middle of a question', async () => {
  const ask = vi.fn(() => new Promise(() => {})); poll({ ask, every: 1000, onAnswer() {}, page })
  hide(true); hide(false); await pass(0); expect(ask).toHaveBeenCalledTimes(2)
})
