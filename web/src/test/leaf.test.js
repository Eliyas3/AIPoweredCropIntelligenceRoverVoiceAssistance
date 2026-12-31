import { describe, expect, it } from 'vitest'
import { lay } from '../glass/ground.js'
import { firstStep } from '../leaf/advice.js'
import { readAnswer, readCheck, spotToShow, whyNot } from '../leaf/answer.js'
import { whyClosed } from '../leaf/camera.js'
import { isIll, warmth } from '../leaf/light.js'
import { smaller } from '../leaf/photo.js'

// In the shape of the server's answers, with made-up values.
const RUST = 'Examine leaf undersides for powdery orange-brown pustules and monitor adjacent plants.'
const BLIGHT = 'Scout and remove lower infected foliage exhibiting concentric rings before pathogen transmission occurs.'
const sent = (diagnosis = {}, more = {}) => ({
  status: 'success',
  what_to_check: 'Inspect nearby leaves and stems on the corn plant for similar symptoms. Check whether the pattern appears concentrated on older lower foliage or newer growth.',
  diagnosis: { disease_common_name: 'Common Rust', crop: 'Corn', condition_type: 'fungal', confidence_pct: 91.4, is_low_confidence: false, is_infected: true, foliar_damage_pct: 30.6, lesion_foci_count: 9, top3_predictions: [{ label: 'Corn - Common Rust', confidence_pct: 91.4 }, { label: 'Corn - Gray Leaf Spot', confidence_pct: 4.2 }], ...diagnosis },
  spatial_telemetry: { specimen_detections: [{ bbox_xyxy: [0, 0, 200, 200], confidence: 0.9 }], lesion_detections: [{ bbox_xyxy: [100, 20, 140, 60], confidence: 0.8 }] },
  advisory: { immediate: `Stage 3 Severe Tissue Necrosis (30.6% tissue necrosis). Active intervention and row containment required. ${RUST}`, treatment: 'Refer to IPM protocols.', cultural: 'Manage volunteer plants.' },
  mask_raw_b64: 'data:image/png;base64,AAAA',
  ...more,
})

describe('below 50% there is no diagnosis', () => {
  it.each([[49.99, false], [38.7, true], [0, false], [null, false], [undefined, false], ['91', false], [NaN, false], [80, true], [80, undefined]])('%s%%, server says low: %s', (confidence_pct, is_low_confidence) => {
    const answer = readAnswer(sent({ confidence_pct, is_low_confidence }))
    expect(answer.kind).toBe('unsure')
    for (const key of ['name', 'damage', 'spots', 'count', 'mask', 'todo', 'advice']) expect(answer).not.toHaveProperty(key)
  })
  it('also for a leaf that is probably healthy', () => expect(readAnswer(sent({ is_infected: false, confidence_pct: 42 })).kind).toBe('unsure'))
  it('50% is an answer', () => expect(readAnswer(sent({ confidence_pct: 50 }))).toMatchObject({ kind: 'ill', sure: 50 }))
  it('never says more than measured', () => {
    expect(readAnswer(sent({ confidence_pct: 99.97 })).sure).toBe(99)
    expect(readAnswer(sent({ confidence_pct: 49.9 })).sure).toBe(49)
  })
})

describe('the answer', () => {
  it('not measured stays not measured, and zero stays zero', () => {
    expect(readAnswer(sent({ foliar_damage_pct: null })).damage).toBe(null)
    expect(readAnswer(sent({ foliar_damage_pct: undefined })).damage).toBe(null)
    expect(readAnswer(sent({ foliar_damage_pct: 0 })).damage).toBe(0)
  })
  it('a healthy leaf has no damage, spots or name of an illness in it', () => {
    const answer = readAnswer(sent({ is_infected: false, disease_common_name: 'Healthy Corn Leaf' }))
    expect(answer.kind).toBe('healthy')
    for (const key of ['name', 'damage', 'spots', 'mask']) expect(answer).not.toHaveProperty(key)
  })
  it('without a word about ill or healthy nobody is sure', () => expect(readAnswer(sent({ is_infected: null })).kind).toBe('unsure'))
  it('a refused photo has no diagnosis', () => expect(readAnswer({ status: 'rejected', validation_status: 'INVALID_NON_PLANT_IMAGE', diagnosis: sent().diagnosis })).toEqual({ kind: 'refused', why: 'notPlant' }))
  it('gives nothing for an answer that it cannot read', () => { for (const one of [null, {}, { status: 'success' }, 'text']) expect(readAnswer(one)).toBe(null) })
  it('takes no picture from another place', () => expect(readAnswer(sent({}, { mask_raw_b64: 'https://example.com/a.png', cam_heatmap_b64: 'javascript:alert(1)' }))).toMatchObject({ mask: null, heat: null }))
  it('leaves out boxes that cannot be right', () => {
    const lesion_detections = [{ bbox_xyxy: [10, 10, 5, 20] }, { bbox_xyxy: [1, 2, 3] }, { bbox_xyxy: [1, 2, 'x', 4] }, null, { bbox_xyxy: [0, 0, 5, 5], confidence: 0.5 }]
    expect(readAnswer(sent({}, { spatial_telemetry: { lesion_detections } })).spots).toHaveLength(1)
  })
  it.each([['Corn - Gray Leaf Spot', 'Gray Leaf Spot'], ['Corn Gray Leaf Spot', 'Gray Leaf Spot'], ['Tomato - Late Blight', 'Late Blight (Tomato)'], ['Tomato - Healthy Tomato Leaf', 'Healthy Tomato Leaf']])('%s becomes %s', (label, name) => {
    expect(readAnswer(sent({ top3_predictions: [{ label, confidence_pct: 4 }] })).others[0].name).toBe(name)
  })
  it('remembers that the photo did not pass', () => expect(readAnswer(sent(), { forced: true }).forced).toBe(true))
})

describe('what to do', () => {
  it('says it plainly', () => expect(readAnswer(sent()).todo).toBe('Act now, so that it does not spread to other rows. Look under the leaves for orange-brown dust. Watch the plants next to it too.'))
  it('keeps the words of the server one step deeper', () => expect(readAnswer(sent()).advice.now).toContain(RUST))
  it('leaves out the advice for early blight when the illness is another one', () => {
    for (const name of ['Two-Spotted Spider Mite', 'Leaf Mold', 'Northern Leaf Blight', 'Citrus Greening (HLB)']) {
      const answer = readAnswer(sent({ disease_common_name: name }, { advisory: { immediate: `Stage 1. Targeted localized treatment recommended. ${BLIGHT}`, cultural: 'Apply soil mulch.' } }))
      expect(answer.todo).toBe('Only the ill parts need treatment. Look at the leaves and stems nearby for the same marks.')
      expect(answer.advice).toMatchObject({ now: null, later: null })
    }
    expect(readAnswer(sent({ disease_common_name: 'Early Blight' }, { advisory: { immediate: BLIGHT } })).todo).toContain('spots with rings')
  })
  it('advice about vines is only for grapes', () => {
    const vines = 'Excise mummified fruit clusters and cankered vines promptly.'
    expect(firstStep({ name: 'Black Rot', crop: 'grape', sent: vines, look: 'x' }).fits).toBe(true)
    expect(firstStep({ name: 'Black Rot', crop: 'apple', sent: vines, look: 'Look.' })).toEqual({ fits: false, say: 'Look.' })
  })
  it('shows a new sentence of the server as it comes, and nothing when there is none', () => {
    expect(firstStep({ name: 'X', crop: '', sent: 'Something new.' }).say).toBe('Something new.')
    expect(firstStep({ name: 'X', crop: '' }).say).toBe('')
  })
  it('says nothing about chemicals by itself', () => {
    const plain = readAnswer(sent({}, { advisory: {} }))
    expect(plain.advice.treatment).toBe(null)
    expect(plain.todo).not.toMatch(/spray|fungicide|copper|chemical/i)
  })
})

describe('the check of the photo', () => {
  it.each([
    [{ status: 'valid', is_inference_allowed: true }, { ok: true }],
    [{ status: 'rejected', is_inference_allowed: true, validation_status: 'LOW_QUALITY_IMAGE' }, { ok: false, why: 'blurry' }],
    [{}, { ok: false, why: 'unsure' }],
  ])('%o', (one, result) => expect(readCheck(one)).toEqual(result))
  it.each([
    ['INVALID_SCREENSHOT_OR_DOCUMENT', '', 'screenshot'], ['INVALID_NON_PLANT_IMAGE', '', 'notPlant'], ['VALIDATION_UNCERTAIN', '', 'unsure'],
    ['LOW_QUALITY_IMAGE', 'The photograph is too dark to resolve foliar pathology.', 'dark'], ['LOW_QUALITY_IMAGE', 'The photograph is washed out by glare.', 'glare'], ['LOW_QUALITY_IMAGE', 'Please upload a focused photograph.', 'blurry'],
  ])('%s %s', (validation_status, validation_reason, why) => expect(whyNot({ validation_status, validation_reason })).toBe(why))
})

describe('the photo', () => {
  it('is made smaller, never larger', () => {
    expect(smaller(4000, 3000)).toEqual({ width: 2048, height: 1536 })
    expect(smaller(3000, 12000)).toEqual({ width: 512, height: 2048 })
    expect(smaller(256, 256)).toEqual({ width: 256, height: 256 })
  })
  it('knows why the camera is closed', () => expect(['NotAllowedError', 'NotFoundError', 'NotReadableError', undefined].map((name) => whyClosed({ name }))).toEqual(['refused', 'missing', 'busy', 'busy']))
})

describe('the drop', () => {
  const photo = { width: 256, height: 256 }
  it('lies on the clearest spot of an ill leaf, and else on the leaf', () => {
    expect(spotToShow(readAnswer(sent()), photo)).toEqual([120 / 256, 40 / 256])
    expect(spotToShow(readAnswer(sent({ confidence_pct: 30 })), photo)).toEqual([100 / 256, 100 / 256])
    expect(spotToShow(null, photo)).toEqual([0.5, 0.5])
  })
  it.each([[[0, 0]], [[1, 1]], [[0.5, 0.5]], [[0.79, 0.17]]])('stays inside the free place, and shows only photo: %o', (focus) => {
    for (const [size, hole] of [[{ width: 256, height: 256 }, { x: 0, y: 200, w: 390, h: 300 }], [{ width: 2048, height: 512 }, { x: 576, y: 0, w: 864, h: 900 }], [{ width: 300, height: 2048 }, { x: 0, y: 200, w: 320, h: 224 }]]) {
      const { x, y, w, h, drop, look } = lay({ photo: size, hole, focus, size: 200, reach: 105 })
      expect(x).toBeLessThanOrEqual(hole.x); expect(y).toBeLessThanOrEqual(hole.y)
      expect(x + w).toBeGreaterThanOrEqual(hole.x + hole.w - 0.01); expect(y + h).toBeGreaterThanOrEqual(hole.y + hole.h - 0.01)
      expect(drop[0]).toBeGreaterThanOrEqual(hole.x + 100); expect(drop[0]).toBeLessThanOrEqual(hole.x + hole.w - 100)
      expect(drop[1]).toBeGreaterThanOrEqual(hole.y + 100); expect(drop[1]).toBeLessThanOrEqual(hole.y + hole.h - 100)
      expect(drop[1] + look[1]).toBeGreaterThanOrEqual(hole.y + 52); expect(drop[0] + look[0]).toBeLessThanOrEqual(hole.x + hole.w - 52)
    }
  })
})

describe('light on the photo', () => {
  it('finds the way back from a colour to a number', () => {
    expect(warmth(0, 0, 128)).toBeLessThan(0.05)
    expect(warmth(128, 255, 128)).toBeCloseTo(0.5, 1)
    expect(warmth(128, 0, 0)).toBeGreaterThan(0.95)
  })
  it('knows the ill part of the mask, also after JPEG', () => {
    expect([[231, 111, 81], [222, 118, 90]].every((one) => isIll(...one))).toBe(true)
    expect([[46, 125, 80], [0, 0, 0], [82, 183, 136]].some((one) => isIll(...one))).toBe(false)
  })
})
