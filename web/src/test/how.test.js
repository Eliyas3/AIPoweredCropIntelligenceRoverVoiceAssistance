import { describe, expect, it } from 'vitest'
import { overall, readModels } from '../api/useSystem.js'

const model = (name, status) => ({ name, status })
const cameras = (rpi, esp32) => ({ rpi: rpi && { state: rpi }, esp32: esp32 && { state: esp32 } })
const system = (more) => ({ server: true, models: { leaf: true, crops: true }, cameras: cameras('online', 'offline'), ...more })

describe('are the models ready', () => {
  it('knows the one for leaves and the one for crops by their names', () => {
    expect(readModels({ models: [model('EfficientNetV2-S Server-Grade Classifier', 'ready'), model('MobileNetV2 Edge Classifier', 'missing'), model('Random Forest Agro-Climatic Recommender', 'missing')] })).toEqual({ leaf: true, crops: false })
  })
  it.each(['missing', 'loading', 'uninitialized', 'invalid_checksum', 'error: no space', undefined])('%s is not ready', (status) => {
    expect(readModels({ models: [model('EfficientNetV2-S', status)] }).leaf).toBe(false)
  })
  it('a model that is not in the list is not known, and an answer without a list says nothing', () => {
    expect(readModels({ models: [model('EfficientNetV2-S', 'ready')] })).toEqual({ leaf: true, crops: null })
    expect(readModels({ models: 'none' })).toBe(null)
    expect(readModels(null)).toBe(null)
  })
})

describe('the one sentence about everything', () => {
  it('all is well only when all is well', () => expect(overall(system(), 'live')).toBe('well'))
  it('says nothing before the server answered', () => { expect(overall(null, 'live')).toBe('asking'); expect(overall(system(), 'asking')).toBe('asking') })
  it('names what keeps a person from using it first', () => {
    expect(overall({ server: false, models: null, cameras: cameras() }, 'old')).toBe('server')
    expect(overall(system({ models: { leaf: false, crops: true } }), 'none')).toBe('leaf')
    expect(overall(system({ models: { leaf: true, crops: false } }), 'none')).toBe('crops')
    expect(overall(system(), 'none')).toBe('none')
    expect(overall(system(), 'old')).toBe('old')
    expect(overall(system({ cameras: cameras('camera_error', 'offline') }), 'live')).toBe('fault')
    expect(overall(system({ cameras: cameras('offline', 'offline') }), 'live')).toBe('cameras')
    expect(overall(system({ cameras: cameras('connecting', 'offline') }), 'live')).toBe('joining')
  })
  it('one camera is enough, whatever the other one does', () => {
    expect(overall(system({ cameras: cameras('camera_error', 'online') }), 'live')).toBe('well')
  })
  it('does not call everything well when a part did not answer', () => {
    expect(overall(system({ models: null }), 'live')).toBe('partly')
    expect(overall(system({ cameras: cameras(null, null) }), 'live')).toBe('partly')
    expect(overall(system(), 'offline')).toBe('partly')
  })
})
