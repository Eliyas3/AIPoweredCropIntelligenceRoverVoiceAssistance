import fieldTall from '../scenes/field-tall.webp'
import fieldWide from '../scenes/field-wide.webp'
import peek from '../scenes/peek.webp'
import startTall from '../scenes/start-tall.webp'
import startWide from '../scenes/start-wide.webp'

// The landscapes are computer-made. They are never shown as a photo of the person's own field.
// The scene 'leaf' is not in here: ground.js paints it from the person's own photo.
export const SCENES = {
  start: { wide: startWide, tall: startTall, at: [0.5, 0] },
  field: { wide: fieldWide, tall: fieldTall, at: [0.5, 0.5] },
}
// What is already seen inside the start button. drop: where the dew drop lies in that picture, 0 to 1.
export const PEEK = { picture: peek, drop: [0.3125, 0.594] }

// What the one glass can be. tint: red, green, blue, strength.
export const JOBS = {
  window: { bevel: 26, bend: 20, frost: 0.5, zoom: 1, drop: 0, fog: 0, tint: [0.02, 0.14, 0.05, 0.34] },
  drop: { bevel: 40, bend: 0, frost: 0, zoom: 1.9, drop: 1, fog: 0, tint: [1, 1, 1, 0] },
  cloudy: { bevel: 40, bend: 0, frost: 11, zoom: 1.35, drop: 1, fog: 1, tint: [0.74, 0.82, 0.83, 0.36] },
  water: { bevel: 46, bend: 90, frost: 2.2, zoom: 1, drop: 0, fog: 0, tint: [0.02, 0.19, 0.24, 0.82] },
}
// These jobs show another picture than the one behind them, or another part of it.
export const LOOKS_INSIDE = ['window', 'drop', 'cloudy']
export const MENU = { night: [1, 1, 1, 0.62], milk: [0.02, 0.12, 0.08, 0.72] }
export const ACTION = [0.03, 0.27, 0.13, 0.72]
