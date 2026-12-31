import { afterEach, describe, expect, it, vi } from 'vitest'
import { askCrops, isClear, partOf, readCrops, readNumber } from '../api/crops.js'

const sent = (...list) => list.map(([crop, confidence]) => ({ crop, confidence, rank: 1, suitability_level: 'Optimal' }))

describe('the crops that the server names', () => {
  it('keeps the name and how sure the model is, the surest first', () => {
    expect(readCrops(sent(['Rice', 21.4], ['Muskmelon', 66.7]))).toEqual([{ name: 'Muskmelon', sure: 67 }, { name: 'Rice', sure: 21 }])
  })
  it('leaves out what does not fit at all', () => expect(readCrops(sent(['Rice', 100], ['Maize', 0.4], ['Jute', 0]))).toEqual([{ name: 'Rice', sure: 100 }]))
  it('writes names the way people do, and an unknown one as it comes', () => {
    expect(readCrops(sent(['Kidneybeans', 30], ['Pigeonpeas', 20], ['Dragonfruit', 10])).map((one) => one.name)).toEqual(['Kidney beans', 'Pigeon peas', 'Dragonfruit'])
  })
  it.each([[undefined], [null], ['Rice'], [[{ crop: '', confidence: 90 }]], [[{ crop: 'Rice', confidence: null }]]])('gives nothing for %j', (broken) => expect(readCrops(broken)).toEqual([]))
})

describe('clear or close together', () => {
  const list = (...numbers) => numbers.map((sure) => ({ name: 'x', sure }))
  it.each([[[67, 20, 8], true], [[100], true], [[50, 40, 5], true], [[52, 45, 2], false], [[38, 12, 9], false], [[49], false]])('%j is clear: %s', (numbers, clear) => expect(isClear(list(...numbers))).toBe(clear))
  it('makes a surer name larger, and names that are close nearly the same', () => {
    const [a, b, c] = [67, 20, 8].map((sure) => partOf(sure, 67))
    expect(a).toBe(1)
    expect(a).toBeGreaterThan(2 * b * 0.9)
    expect(b).toBeGreaterThan(c)
    expect(partOf(35, 38) / partOf(38, 38)).toBeGreaterThan(0.9)
    expect(partOf(38, 38)).toBeLessThan(a) // 38% does not look like 67%
  })
})

describe('a number that somebody writes', () => {
  it.each([['35', 35], [' 35.5 ', 35.5], ['35,5', 35.5], ['-10', -10], ['−4', -4], ['60', 60]])('reads %j', (text, value) => expect(readNumber(text, -10, 60)).toEqual({ value }))
  it.each([['', 'empty'], ['  ', 'empty'], ['61', 'range'], ['-11', 'range'], ['3 5', 'range'], ['warm', 'range'], ['1e1', 'range'], ['35.', 'range']])('refuses %j', (text, fault) => expect(readNumber(text, -10, 60)).toEqual({ fault }))
})

describe('asking for other numbers', () => {
  afterEach(() => vi.unstubAllGlobals())
  const answers = (body) => { const seen = vi.fn(async () => new Response(JSON.stringify(body))); vi.stubGlobal('fetch', seen); return seen }
  const bodyOf = (seen) => JSON.parse(seen.mock.calls[0][1].body)
  it('sends the tried numbers and the measured soil, once', async () => {
    const seen = answers({ top3: sent(['Rice', 80]) })
    expect(await askCrops({ temperature: 30, humidity: 80, rain: true, soil: 28 })).toEqual([{ name: 'Rice', sure: 80 }])
    expect(seen).toHaveBeenCalledTimes(1)
    expect(seen.mock.calls[0][0]).toBe('/predict')
    expect(bodyOf(seen)).toEqual({ temperature: 30, humidity: 80, soil_moisture: 28, rain: 1 })
  })
  it('sends a middle value for the soil when nobody measured it', async () => {
    const seen = answers({ top3: sent(['Rice', 80]) })
    await askCrops({ temperature: 30, humidity: 80, rain: false, soil: null })
    expect(bodyOf(seen)).toMatchObject({ soil_moisture: 50, rain: 0 })
  })
  it('does not take an answer without crops for an answer', async () => {
    answers({ status: 'success' })
    await expect(askCrops({ temperature: 30, humidity: 80, rain: true, soil: 28 })).rejects.toMatchObject({ kind: 'broken' })
  })
})
