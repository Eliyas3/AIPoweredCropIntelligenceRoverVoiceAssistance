import { firstStep } from './advice.js'

// Turns what the server sends about a leaf into what may be said.
// Below 50% there is no diagnosis: such an answer has no name, no damage and no treatment in it, so no page can show them by mistake.

const number = (value) => (typeof value === 'number' && Number.isFinite(value) ? value : null)
const text = (value) => (typeof value === 'string' && value.trim() ? value.trim() : null)
const picture = (value) => (typeof value === 'string' && /^data:image\/(png|jpeg|webp);base64,/.test(value) ? value : null)
const SURE = 50

// Never more sure than measured: 49.9 does not become 50, and 99.9 does not become 100.
const percent = (value) => (value === null ? null : Math.min(100, Math.max(0, Math.floor(value))))

// Why a photo was not accepted.
export function whyNot(sent) {
  const status = sent?.validation_status, reason = text(sent?.validation_reason) ?? ''
  if (status === 'INVALID_SCREENSHOT_OR_DOCUMENT') return 'screenshot'
  if (sent?.image_quality === 'Unreadable File') return 'file'
  if (status === 'INVALID_NON_PLANT_IMAGE') return 'notPlant'
  if (status === 'LOW_QUALITY_IMAGE') return /dark/i.test(reason) && !/blur/i.test(reason) ? 'dark' : /glare/i.test(reason) ? 'glare' : 'blurry'
  return 'unsure'
}

// POST /validate/vision. A refused photo also comes with status 200.
export const readCheck = (sent) => (sent?.is_inference_allowed === true && sent.status !== 'rejected' ? { ok: true } : { ok: false, why: whyNot(sent) })

const boxesOf = (list) => (Array.isArray(list) ? list : []).flatMap((one) => {
  const box = one?.bbox_xyxy
  if (!Array.isArray(box) || box.length !== 4 || !box.every(Number.isFinite) || box[2] <= box[0] || box[3] <= box[1]) return []
  return [{ x: box[0], y: box[1], w: box[2] - box[0], h: box[3] - box[1], sure: number(one.confidence), label: text(one.label) }]
})

// "Corn - Common Rust" or "Corn Common Rust": the plant is only said when it is another one.
function other(one, crop) {
  const said = text(one?.label)
  if (!said) return null
  const [first, ...rest] = said.includes(' - ') ? said.split(' - ') : [said.split(' ')[0], said.split(' ').slice(1).join(' ')]
  const name = rest.join(' - ').trim() || first, same = first.toLowerCase() === crop?.toLowerCase()
  return { name: same || !rest.length || name.toLowerCase().includes(first.toLowerCase()) ? name : `${name} (${first})`, sure: percent(number(one.confidence_pct)) }
}

// POST /predict/vision
export function readAnswer(sent, { forced = false } = {}) {
  if (sent?.status === 'rejected') return { kind: 'refused', why: whyNot(sent.image_validation ?? sent) }
  const said = sent?.diagnosis
  if (sent?.status !== 'success' || !said) return null

  const crop = text(said.crop)?.toLowerCase() ?? null, name = text(said.disease_common_name), sure = percent(number(said.confidence_pct))
  const others = (Array.isArray(said.top3_predictions) ? said.top3_predictions : []).map((one) => other(one, crop)).filter(Boolean)
  const advice = sent.advisory ?? {}, look = text(sent.what_to_check) ?? text(said.what_to_check)
  const shared = {
    crop, sure, others, forced,
    leaves: boxesOf(sent.spatial_telemetry?.specimen_detections),
    heat: picture(sent.cam_heatmap_b64),
    steps: readSteps(sent.explainability),
    technical: readTechnical(sent),
  }
  if (sure === null || sure < SURE || said.is_low_confidence !== false || !name || typeof said.is_infected !== 'boolean') return { kind: 'unsure', ...shared }

  const now = text(advice.immediate) ?? text(advice.immediate_action), step = firstStep({ name, crop: crop ?? '', sent: now, look })
  const words = {
    ...shared,
    todo: step.say,
    advice: {
      now: step.fits ? now : null,
      look,
      treatment: text(advice.treatment) ?? text(advice.treatment_protocol),
      later: step.fits ? text(advice.cultural) ?? text(advice.cultural_practices) : null,
      doubt: text(advice.uncertainty_guidance),
    },
  }
  if (!said.is_infected) return { kind: 'healthy', ...words }
  const spots = boxesOf(sent.spatial_telemetry?.lesion_detections)
  return {
    kind: 'ill',
    name,
    pest: said.condition_type === 'pest',
    damage: number(said.foliar_damage_pct), // null means that nobody measured it
    spots,
    count: number(said.lesion_foci_count) ?? spots.length,
    mask: picture(sent.mask_raw_b64),
    ...words,
  }
}

function readSteps(sent) {
  const steps = (Array.isArray(sent?.stages) ? sent.stages : []).map((one) => ({
    number: number(one.stage_number), title: text(one.title), simple: text(one.simple_explanation), technical: text(one.technical_explanation), picture: picture(one.image_b64),
  })).filter((one) => one.simple || one.technical)
  return steps.length ? steps : null
}

function readTechnical(sent) {
  const model = sent.model_metadata ?? {}, time = sent.performance_benchmark ?? {}, photo = sent.image_quality ?? {}, doubt = sent.uncertainty ?? {}
  return {
    model: text(model.model_name), input: text(model.input_resolution), device: text(time.compute_device) ?? text(model.device),
    accuracy: number(model.test_top1_accuracy),
    times: [['name', time.tier1_mobilenetv2_ms], ['spots', time.tier2_yolov8n_ms], ['damage', time.tier3_mobile_unet_ms], ['steps', time.explainability_ms], ['all', time.total_pipeline_ms]]
      .map(([key, value]) => [key, number(value)]).filter(([, value]) => value),
    quality: number(photo.quality_score), qualityWords: text(photo.summary_text), blur: number(photo.blur_score), brightness: number(photo.brightness_mean),
    margin: number(doubt.prediction_margin), entropy: number(doubt.entropy_nats),
  }
}

// Which part of the photo the drop of water lies on, 0 to 1. The clearest spot first, then the leaf, then the middle.
export function spotToShow(answer, { width, height }) {
  const size = (box) => box.w * box.h, best = (list) => [...list].sort((a, b) => (b.sure ?? 0) * Math.sqrt(size(b)) - (a.sure ?? 0) * Math.sqrt(size(a)))[0]
  const box = (answer?.kind === 'ill' && best(answer.spots)) || best(answer?.leaves ?? [])
  if (!box) return [0.5, 0.5]
  const inside = (value) => Math.min(1, Math.max(0, value))
  return [inside((box.x + box.w / 2) / width), inside((box.y + box.h / 2) / height)]
}
