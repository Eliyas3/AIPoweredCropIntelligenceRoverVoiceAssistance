import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { AnswerView } from '../pages/Answer.jsx'
import { CloserView } from '../pages/Closer.jsx'
import { TakePhotoView } from '../pages/Leaf.jsx'
import { StepsView } from '../pages/Steps.jsx'
import { words } from '../words.js'

const photo = { key: 'a', width: 256, height: 256, sample: null }
const technical = { accuracy: 0.9513, times: [] }
const ill = { kind: 'ill', name: 'Common Rust', crop: 'corn', sure: 91, damage: 30.6, spots: [], leaves: [], count: 0, others: [{ name: 'Common Rust', sure: 91 }, { name: 'Gray Leaf Spot', sure: 4 }], todo: 'Look under the leaves.', advice: { now: 'Now.', treatment: 'Copper product.' }, technical, forced: false }
const unsure = { kind: 'unsure', crop: 'tomato', sure: 38, others: [{ name: 'Early Blight', sure: 38 }, { name: 'Target Spot', sure: 12 }], leaves: [], technical, forced: false }
const healthy = { kind: 'healthy', crop: 'potato', sure: 96, others: [], leaves: [], todo: 'Do not spray.', advice: { now: 'x' }, technical, forced: false }
const read = (page) => renderToStaticMarkup(page).replace(/<[^>]+>/g, ' ').replace(/&lt;/g, '<').replace(/\s+/g, ' ')
const answer = (one, more) => read(<AnswerView stage="answer" photo={{ ...photo, ...more }} answer={one} />)

describe('the answer in words', () => {
  it('names the illness, how sure, how much, what to do', () => expect(answer(ill)).toMatch(/^ Common Rust Your corn leaf is ill\. We are 91% sure\. About 31% of it is damaged\. What to do now Look under the leaves\./))
  it('not sure: this comes first, the names look like guesses, and there is no treatment', () => {
    const text = answer(unsure)
    expect(text).toMatch(/^ We are not sure It could be Early Blight or Target Spot\. .*Do not treat it yet\./)
    expect(text).not.toMatch(/38|ill\.|damaged/)
  })
  it('healthy and ill are clear without colour', () => { expect(answer(healthy)).toMatch(/^ It looks healthy .*no illness/); expect(answer(ill)).toContain('is ill') })
  it('not measured is not zero', () => { expect(answer({ ...ill, damage: null })).toContain('We could not measure the damage.'); expect(answer({ ...ill, damage: null })).not.toMatch(/\b0%/) })
  it.each([[0, 'no damaged part'], [0.4, 'Less than 1%'], [100, 'About 100%']])('damage %s', (damage, text) => expect(answer({ ...ill, damage })).toContain(text))
  it('tells a sample from a leaf of the person', () => { for (const one of [ill, unsure, healthy]) { expect(answer(one, { sample: 'Corn' })).toMatch(/sample/); expect(answer(one)).not.toMatch(/sample/) } })
  it('says that the photo did not pass', () => { for (const one of [ill, unsure, healthy]) expect(answer({ ...one, forced: true })).toContain(words.answer.forced) })
  it('says when it is only a little sure', () => expect(answer({ ...ill, sure: 57 })).toContain('only 57% sure'))
  it('shows the words of the server as words', () => expect(renderToStaticMarkup(<AnswerView stage="answer" photo={photo} answer={{ ...ill, todo: '<img src=x onerror=alert(1)>' }} />)).not.toContain('<img src=x'))
})

describe('every state has words and a way on', () => {
  const refusals = Object.entries(words.refused).filter(([, one]) => one.title).map(([why]) => why)
  it.each(refusals)('refused: %s', (why) => {
    const html = renderToStaticMarkup(<AnswerView stage="refused" why={why} photo={words.refused[why].on ? photo : null} />)
    expect(html).toContain(words.refused.new)
    expect(html.includes(words.refused.onGo)).toBe(Boolean(words.refused[why].on))
  })
  it.each(['offline', 'slow', 'notReady', 'server'])('problem: %s', (why) => expect(read(<AnswerView stage="problem" why={why} photo={photo} />)).toContain(words.problem.go))
  it.each(['opening', 'checking', 'looking'])('%s can be stopped and shows no progress that nobody measured', (stage) => {
    const text = read(<AnswerView stage={stage} photo={photo} />)
    expect(text).toContain(words.wait.stop); expect(text).not.toMatch(/%|\d/)
  })
  it.each(['asking', 'live', 'still', 'closed', 'refused', 'missing', 'busy'])('camera %s: says where the photo goes', (state) => {
    const text = read(<TakePhotoView state={state} phone />)
    expect(text).toContain(words.camera.where); expect(text).not.toContain('undefined')
    if (state !== 'still') expect(text).toContain(words.camera.file)
  })
  it('after closing the page there is no photo any more', () => expect(read(<AnswerView stage="none" />)).toContain(words.gone.go))
})

describe('a closer look', () => {
  it('next to a treatment stands the warning', () => expect(read(<CloserView photo={photo} answer={ill} />)).toContain(words.closer.careful))
  it('has no heading for other names when there are none', () => expect(read(<CloserView photo={photo} answer={{ ...ill, others: ill.others.slice(0, 1) }} />)).not.toContain(words.closer.others))
  it('not sure: no damage, spots or advice', () => {
    const text = read(<CloserView photo={photo} answer={unsure} />)
    expect(text).not.toMatch(/Damage|Spots|advises/); expect(text).toContain('Early Blight 38%')
  })
  it('says with every accuracy what it was measured on', () => {
    expect(words.steps.accuracy(95)).toMatch(/95% of clean test photos.*field are harder/)
    expect(read(<StepsView answer={{ ...ill, steps: [{ number: 1, simple: 'a', technical: 'b' }] }} />)).toContain('The photo was looked at')
  })
})
