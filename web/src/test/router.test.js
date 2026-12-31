import { describe, expect, it } from 'vitest'
import { PAGES, readAddress, to } from '../router.js'
import { wantsSimple, watchSpeed } from '../glass/version.js'

describe('addresses', () => {
  it.each([['', 'start'], ['#', 'start'], ['#/', 'start'], ['#/leaf', 'leaf'], ['#/how/models', 'how'], ['#/nothing', 'lost'], ['#/__proto__', 'lost']])('%s opens %s', (hash, page) => expect(readAddress(hash).page).toBe(page))
  it('keeps what comes after the page', () => expect(readAddress('#/how/models').rest).toEqual(['models']))
  it('every page can be reached by its own link', () => PAGES.forEach((page) => expect(readAddress(to(page)).page).toBe(page)))
})

describe('which glass', () => {
  const media = (...yes) => (question) => ({ matches: yes.some((one) => question.includes(one)) })
  it('is full unless the person asks for less', () => {
    expect(wantsSimple({ media: media(), link: undefined })).toBe(false)
    expect(wantsSimple({ media: media('transparency'), link: undefined })).toBe(true)
    expect(wantsSimple({ media: media('contrast'), link: undefined })).toBe(true)
    expect(wantsSimple({ media: media(), link: { saveData: true } })).toBe(true)
  })
  const run = (watch, ms, count, start = 1) => { const said = []; for (let i = 0; i < count; i++) { const one = watch.frame(start + i * ms); if (one) said.push(one) } return said }
  it('stays full on a phone that keeps up', () => expect(run(watchSpeed(), 17, 200)).toEqual([]))
  it('first draws smaller, then goes simple', () => expect(run(watchSpeed(), 60, 26).slice(0, 2)).toEqual(['smaller', 'simple']))
  it('does not count one hiccup, a pause or a hidden tab', () => {
    const watch = watchSpeed({ frames: 4 }); let now = 1; const said = []
    for (const ms of [0, 16, 300, 16, 16, 5000, 16, 16, 90, 16]) said.push(watch.frame(now += ms))
    expect(said.filter(Boolean)).toEqual([])
  })
})
