// Makes a photo ready for the server: not larger than it accepts, the right way up, and without the place where it was taken.

const LONG = 2048, SMALL = 64, LIGHTEST = 2048, HEAVIEST = 15 * 1024 * 1024
const KINDS = ['image/jpeg', 'image/png', 'image/webp']

// why: file (not a photo that we can read), small, large
export class BadPhoto extends Error { constructor(why) { super(why); this.why = why } }

export function smaller(width, height, long = LONG) {
  const part = Math.min(1, long / Math.max(width, height))
  return { width: Math.round(width * part), height: Math.round(height * part) }
}

async function open(blob) {
  const url = URL.createObjectURL(blob), picture = new Image()
  picture.src = url
  try { await picture.decode() } catch { URL.revokeObjectURL(url); throw new BadPhoto('file') }
  return { url, picture }
}

const save = (canvas, quality) => new Promise((done, fail) => canvas.toBlob((blob) => (blob ? done(blob) : fail(new BadPhoto('file'))), 'image/jpeg', quality))

function finish(blob, { url, picture }, more) {
  const width = picture.naturalWidth, height = picture.naturalHeight
  const problem = Math.min(width, height) < SMALL || blob.size < LIGHTEST ? 'small' : blob.size > HEAVIEST ? 'large' : null
  if (problem) { URL.revokeObjectURL(url); throw new BadPhoto(problem) }
  return { key: url, url, blob, picture, width, height, name: 'leaf.jpg', source: 'browser_upload', sample: null, ...more }
}

// A photo from the phone, or a picture of its camera. It is always saved again, because the file may say where the person was.
export async function fromFile(file, more) {
  const first = await open(file)
  try {
    const canvas = document.createElement('canvas')
    Object.assign(canvas, smaller(first.picture.naturalWidth, first.picture.naturalHeight))
    if (Math.min(canvas.width, canvas.height) < SMALL) throw new BadPhoto('small')
    canvas.getContext('2d').drawImage(first.picture, 0, 0, canvas.width, canvas.height)
    return await fromCanvas(canvas, more)
  } finally { URL.revokeObjectURL(first.url) }
}

export async function fromCanvas(canvas, more) {
  let blob = await save(canvas, 0.9)
  if (blob.size < LIGHTEST) blob = await save(canvas, 1)
  return finish(blob, await open(blob), more)
}

// A photo that has to stay as it is: a sample leaf, or later one from the rover's camera, which the server compares byte by byte.
export async function asItIs(blob, more) {
  if (blob.type && !KINDS.includes(blob.type)) throw new BadPhoto('file')
  return finish(blob, await open(blob), more)
}

export function forget(photo) { if (photo?.url) URL.revokeObjectURL(photo.url) }
