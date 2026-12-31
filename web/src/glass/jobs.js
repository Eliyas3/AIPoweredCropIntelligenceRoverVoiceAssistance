import fieldTall from '../scenes/field-tall.webp'
import fieldTallAir from '../scenes/field-tall-air.webp'
import fieldWide from '../scenes/field-wide.webp'
import fieldWideAir from '../scenes/field-wide-air.webp'
import peek from '../scenes/peek.webp'
import soilTall from '../scenes/soil-tall.webp'
import soilWide from '../scenes/soil-wide.webp'
import startTall from '../scenes/start-tall.webp'
import startTallAir from '../scenes/start-tall-air.webp'
import startWide from '../scenes/start-wide.webp'
import startWideAir from '../scenes/start-wide-air.webp'

// The landscapes are computer-made. They are never shown as a photo of the person's own field.
// The scene 'leaf' is not in here: ground.js paints it from the person's own photo.
// air: what the wind does there. The small pictures say how far each place may move: red for plants, green for water, blue for clouds.
// Soil has none, because soil does not move. There the wind only carries the mist and the shadows of the clouds.
// horizon: 0 to 1 from the top. shade: how much a gust or a cloud changes the light. mist: how thick it is.
export const SCENES = {
  start: { wide: startWide, tall: startTall, at: [0.5, 0], air: { wide: startWideAir, tall: startTallAir, horizon: { wide: 0.54, tall: 0.506 }, shade: 0.2, mist: 0 } },
  field: { wide: fieldWide, tall: fieldTall, at: [0.5, 0.5], air: { wide: fieldWideAir, tall: fieldTallAir, horizon: { wide: 0.302, tall: 0.287 }, shade: 0.12, mist: 0 } },
  soil: { wide: soilWide, tall: soilTall, at: [0.5, 0.5], air: { horizon: { wide: 0.384, tall: 0.318 }, shade: 0.42, mist: 0.6 } },
}
// The leaf that the camera page shows before the camera is on.
export const PEEK = peek

// What the one glass can be. tint: red, green, blue, strength.
export const JOBS = {
  window: { bevel: 30, bend: 64, frost: 4, zoom: 1, drop: 0, fog: 0, tint: [1, 1, 1, 0.62] }, // the same glass as the menu, with a thicker rim
  drop: { bevel: 40, bend: 0, frost: 0, zoom: 1.9, drop: 1, fog: 0, tint: [1, 1, 1, 0] },
  cloudy: { bevel: 40, bend: 0, frost: 11, zoom: 1.35, drop: 1, fog: 1, tint: [0.74, 0.82, 0.83, 0.36] },
  water: { bevel: 46, bend: 90, frost: 2.2, zoom: 1, drop: 0, fog: 0, tint: [0.02, 0.19, 0.24, 0.82] },
  // A dry pane. A little whiter than the air above the water, because the soil behind it is dark.
  pane: { bevel: 46, bend: 90, frost: 2.2, zoom: 1, drop: 0, fog: 0, tint: [1, 1, 1, 0.72] },
  // The whole page is milky: what stands on it was only tried and does not belong to the field behind it.
  veil: { bevel: 1, bend: 0, frost: 14, zoom: 1, drop: 0, fog: 0, tint: [0.955, 0.967, 0.98, 0.9] },
}
// These jobs show another picture than the one behind them, or another part of it.
export const LOOKS_INSIDE = ['drop', 'cloudy']
export const MENU = { night: [1, 1, 1, 0.62], milk: [0.02, 0.12, 0.08, 0.72] }
export const ACTION = [0.03, 0.27, 0.13, 0.72]
