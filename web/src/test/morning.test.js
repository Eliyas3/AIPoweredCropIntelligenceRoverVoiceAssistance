import { describe, expect, it } from 'vitest'
import { mayShine } from '../glass/Morning.jsx'
import { isSlow } from '../glass/version.js'

const media = (wish) => () => ({ matches: wish }), quick = () => true

describe('the morning light', () => {
  it('shines on a quick device with a good connection', () => expect(mayShine({ media: media(false), link: { effectiveType: '4g' }, quick })).toBe(true))
  it('shines when the browser does not say how fast the connection is', () => expect(mayShine({ media: media(false), link: undefined, quick })).toBe(true))
  it.each([
    ['less motion is wanted', { media: media(true), link: undefined, quick }],
    ['data should be saved', { media: media(false), link: { saveData: true }, quick }],
    ['the connection is slow', { media: media(false), link: { effectiveType: '3g' }, quick }],
    ['the device is slow', { media: media(false), link: undefined, quick: () => false }],
  ])('is not loaded when %s', (_, given) => expect(mayShine(given)).toBe(false))
  it('does not measure the device when somebody wants less anyway', () => {
    mayShine({ media: media(true), link: undefined, quick: () => { throw new Error('measured') } })
  })
})

describe('the connection', () => {
  it.each([['4g', false], [undefined, false], ['3g', true], ['2g', true], ['slow-2g', true]])('%s', (effectiveType, slow) => expect(isSlow({ effectiveType })).toBe(slow))
})
