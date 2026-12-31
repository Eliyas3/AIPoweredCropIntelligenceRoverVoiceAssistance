// Shows on the photo itself what the server means: only that part stays bright. No legend and no colours to learn.

export const DARK = 0.2 // how much light is left everywhere else
const SIDE = 256

// The heat picture runs from blue over green and yellow to red. This finds the way back from a colour to a number, 0 to 1.
const wave = (value, middle) => Math.min(1, Math.max(0, 1.5 - Math.abs(4 * value - middle)))
const SCALE = Array.from({ length: 65 }, (_, i) => { const v = i / 64; return [255 * wave(v, 3), 255 * wave(v, 2), 255 * wave(v, 1), v] })
export function warmth(red, green, blue) {
  let nearest = Infinity, found = 0
  for (const [r, g, b, value] of SCALE) {
    const away = (r - red) ** 2 + (g - green) ** 2 + (b - blue) ** 2
    if (away < nearest) { nearest = away; found = value }
  }
  return found
}

// In the server's mask the ill part is orange, the healthy part green, everything else black.
export const isIll = (red, green, blue) => red > 150 && red > green * 1.4 && red > blue * 1.4

async function pixels(address) {
  const picture = new Image()
  picture.src = address
  await picture.decode()
  const paper = Object.assign(document.createElement('canvas'), { width: SIDE, height: SIDE }), pen = paper.getContext('2d', { willReadFrequently: true })
  pen.drawImage(picture, 0, 0, SIDE, SIDE)
  return [paper, pen, pen.getImageData(0, 0, SIDE, SIDE)]
}

async function shade(address, light) {
  const [paper, pen, data] = await pixels(address)
  for (let i = 0; i < data.data.length; i += 4) {
    const part = light(data.data[i], data.data[i + 1], data.data[i + 2])
    data.data[i] = data.data[i + 1] = data.data[i + 2] = 0
    data.data[i + 3] = 255 * (1 - DARK) * (1 - part)
  }
  pen.putImageData(data, 0, 0)
  return paper
}

// view: photo, damage, spots, look
export async function lightUp(canvas, photo, view, answer, isWanted = () => true) {
  const shadow = view === 'damage' && answer.mask ? await shade(answer.mask, (r, g, b) => (isIll(r, g, b) ? 1 : 0))
    : view === 'look' && answer.heat ? await shade(answer.heat, (r, g, b) => Math.min(1, warmth(r, g, b) ** 1.5 * 1.2)) : null
  if (!isWanted()) return
  const part = 1200 / Math.max(photo.width, photo.height), pen = canvas.getContext('2d')
  canvas.width = Math.round(photo.width * part)
  canvas.height = Math.round(photo.height * part)
  pen.imageSmoothingQuality = 'high'
  pen.drawImage(photo.picture, 0, 0, canvas.width, canvas.height)
  if (shadow) pen.drawImage(shadow, 0, 0, canvas.width, canvas.height)
  if (view !== 'spots') return
  pen.fillStyle = `rgb(0 0 0 / ${1 - DARK})`
  pen.fillRect(0, 0, canvas.width, canvas.height)
  for (const box of answer.spots ?? []) {
    pen.drawImage(photo.picture, box.x, box.y, box.w, box.h, box.x * part, box.y * part, box.w * part, box.h * part)
  }
}
