import { describe, expect, it } from 'vitest'
import { best, photoOf, readCamera } from '../leaf/rover.js'

const pi = (status, more) => ({ active_device: { status, authenticated: true, is_online: status === 'online', stream_active: true, ...more } })
describe('the cameras of the rover', () => {
  it.each(['connecting', 'reconnecting', 'camera_error', 'online'])('Raspberry Pi: %s', (status) => expect(readCamera('rpi', pi(status)).state).toBe(status))
  it('is only there when it is known and online', () => {
    expect(readCamera('rpi', pi('online', { authenticated: false })).state).toBe('connecting')
    expect(readCamera('rpi', pi('online', { is_online: false })).state).toBe('offline')
    expect(readCamera('rpi', pi('something new')).state).toBe('offline')
  })
  it('without a device there is no camera', () => {
    for (const kind of ['rpi', 'esp32']) for (const sent of [null, {}, { active_device: null }]) expect(readCamera(kind, sent).state).toBe('offline')
    expect(readCamera('esp32', { active_device: { is_online: true, stream_active: true } }).state).toBe('online')
  })
  it('chooses the one that works, and the better one when both do', () => {
    const on = { state: 'online' }, off = { state: 'offline' }, fault = { state: 'camera_error' }
    expect(best({ rpi: off, esp32: on })).toBe('esp32')
    expect(best({ rpi: on, esp32: on })).toBe('rpi')
    expect(best({ rpi: fault, esp32: on })).toBe('esp32')
    expect(best({ rpi: off, esp32: off })).toBe('rpi')
  })
  it('keeps every byte of the photo, because the server compares it', async () => {
    const bytes = Uint8Array.from({ length: 256 }, (_, i) => i)
    const { blob, more } = photoOf('rpi', { capture_id: 'c1', image_base64: `data:image/jpeg;base64,${Buffer.from(bytes).toString('base64')}` })
    expect(new Uint8Array(await blob.arrayBuffer())).toEqual(bytes)
    expect(more).toMatchObject({ source: 'rpi_cam', capture: { rpi_capture_id: 'c1' } })
    expect(photoOf('esp32', { capture_id: 'c2', image_base64: 'data:image/jpeg;base64,AAAA' }).more).toMatchObject({ source: 'esp32_cam', capture: { esp32_capture_id: 'c2' } })
  })
  it('takes no answer without a photo', () => { for (const sent of [null, {}, { capture_id: 'x' }, { image_base64: 'data:image/jpeg;base64,AAAA' }]) expect(() => photoOf('rpi', sent)).toThrow() })
})
