// The page about a leaf: dark green, and in its free place the person's own photo. The photo sinks into the dark towards the words,
// so no word ever stands on a photo, whatever the photo shows.

const clamp = (value, low, high) => (low > high ? (low + high) / 2 : Math.min(high, Math.max(low, value)))

// Where the photo lies, and where the drop.
// photo: size    hole: the free place    safe: the part of it where nothing is in the way    focus: the part of the photo that matters, 0 to 1    size: of the drop
// reach: how much of the photo the drop shows. It stays inside the photo, so that the edge is not seen in the drop.
export function lay({ photo, hole, safe = hole, focus = [0.5, 0.5], size = 0, reach = 0 }) {
  const fit = Math.max(hole.w / photo.width, hole.h / photo.height), w = photo.width * fit, h = photo.height * fit
  const x = clamp(safe.x + safe.w / 2 - w * focus[0], hole.x + hole.w - w, hole.x)
  const y = clamp(safe.y + safe.h / 2 - h * focus[1], hole.y + hole.h - h, hole.y)
  const r = size / 2, half = reach / 2
  const seen = [clamp(x + w * focus[0], safe.x + half, safe.x + safe.w - half), clamp(y + h * focus[1], safe.y + half, safe.y + safe.h - half)]
  const drop = [clamp(seen[0], safe.x + r, safe.x + safe.w - r), clamp(seen[1], safe.y + r, safe.y + safe.h - r)]
  return { x, y, w, h, drop, look: [seen[0] - drop[0], seen[1] - drop[1]] }
}

// fade: how many pixels each side takes to sink into the dark: [top, right, bottom, left]
export function paintGround(canvas, { width, height, dpr, colour, photo, place, hole, fade }) {
  canvas.width = Math.max(1, Math.round(width * dpr))
  canvas.height = Math.max(1, Math.round(height * dpr))
  const pen = canvas.getContext('2d')
  if (photo) {
    pen.setTransform(dpr, 0, 0, dpr, 0, 0)
    pen.save()
    pen.beginPath()
    pen.rect(hole.x, hole.y, hole.w, hole.h)
    pen.clip()
    pen.imageSmoothingQuality = 'high'
    pen.drawImage(photo, place.x, place.y, place.w, place.h)
    pen.globalCompositeOperation = 'destination-in'
    const [top, right, bottom, left] = fade, { x, y, w, h } = hole
    for (const [size, from, to] of [[top, [0, y], [0, y + top]], [bottom, [0, y + h], [0, y + h - bottom]], [left, [x, 0], [x + left, 0]], [right, [x + w, 0], [x + w - right, 0]]]) {
      if (!size) continue
      const light = pen.createLinearGradient(...from, ...to)
      for (let i = 0; i <= 8; i++) { const t = i / 8; light.addColorStop(t, `rgb(0 0 0 / ${t * t * (3 - 2 * t)})`) }
      pen.fillStyle = light
      pen.fillRect(x, y, w, h)
    }
    pen.restore()
    pen.globalCompositeOperation = 'destination-over'
  }
  pen.fillStyle = colour
  pen.setTransform(1, 0, 0, 1, 0, 0)
  pen.fillRect(0, 0, canvas.width, canvas.height)
}

// The simple drop: the same part of the photo, larger. Cloudy: so few points that nothing can be seen clearly.
export function paintLens(canvas, ground, { dpr, drop, look, size, zoom, cloudy }) {
  const part = size / zoom, from = [(drop[0] + look[0] - part / 2) * dpr, (drop[1] + look[1] - part / 2) * dpr, part * dpr, part * dpr]
  canvas.width = canvas.height = cloudy ? 7 : Math.round(size * dpr)
  const pen = canvas.getContext('2d')
  pen.imageSmoothingQuality = 'high'
  pen.drawImage(ground, ...from, 0, 0, canvas.width, canvas.height)
}
