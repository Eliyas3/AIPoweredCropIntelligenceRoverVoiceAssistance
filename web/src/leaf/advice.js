// The server writes for experts. These are the same sentences in plain words, nothing added.
// The words of the server themselves stand one step deeper, on the page "A closer look".
// A sentence that is not in here is shown as it comes.

const HOW_BAD = [
  [/Targeted localized treatment recommended\./, 'Only the ill parts need treatment.'],
  [/Active canopy intervention required\./, 'The plant needs help now.'],
  [/Active intervention and row containment required\./, 'Act now, so that it does not spread to other rows.'],
  [/Prompt scouting and management advised\./, 'Look at your plants soon.'],
]

// fits: the server sends the advice for early blight for every illness that it has no advice for. That would be wrong help.
const FIRST_STEP = [
  ['Isolate affected plants immediately. Prune and safely bag diseased foliage during dry weather to prevent spore spread.', 'Keep ill plants away from the others. On a dry day, cut off the ill leaves and put them in a closed bag.', /late blight/i],
  ['Scout and remove lower infected foliage exhibiting concentric rings before pathogen transmission occurs.', 'Look at the lower leaves. Take off those that have spots with rings.', /early blight/i],
  ['Prune severely colonized leaves to improve inner-canopy sunlight penetration.', 'Cut off the leaves that are covered the most, so that more sun gets in.', /mildew/i],
  ['Inspect young leaves and fruit clusters for olive-green velvety lesions.', 'Look at the young leaves and the fruit for spots that are olive-green and soft like velvet.', /scab/i],
  ['Excise mummified fruit clusters and cankered vines promptly.', 'Soon cut off dried-up bunches, and vines with dead, sunken patches.', /black rot/i, /grape/i],
  ['Examine leaf undersides for powdery orange-brown pustules and monitor adjacent plants.', 'Look under the leaves for orange-brown dust. Watch the plants next to it too.', /rust/i],
  ['Avoid working in the field while foliage is wet to prevent mechanical spreading of bacterial ooze.', 'Do not work in the field while the leaves are wet. That spreads the illness.', /bacterial/i],
  ['Rogue and safely remove stunted or mottled plants; viral infections cannot be cured with chemical sprays.', 'Take out plants that stay small or have patchy leaves. Spraying does not cure a virus.', /virus|curl|mosaic/i],
  // For a healthy leaf the server also says: "No chemical intervention needed."
  ['Maintain routine field scouting schedule and monitor general canopy vigor.', 'Do not spray. Keep looking at your plants as usual.', /healthy/i],
]
const LOOK_AROUND = [
  [/^Inspect nearby leaves and stems on the .+ plant for similar symptoms\. .+$/, 'Look at the leaves and stems nearby for the same marks.'],
]

// What to do now, for the first look. sent: the advice and what_to_check of the server.
export function firstStep({ name, crop, sent, look }) {
  const text = sent ?? '', known = FIRST_STEP.find(([words]) => text.endsWith(words))
  const [, plain, illness, plants] = known ?? []
  const fits = !known || (illness.test(name) && (!plants || plants.test(crop)))
  const bad = HOW_BAD.find(([words]) => words.test(text))?.[1]
  if (known && fits) return { fits, say: [bad, plain].filter(Boolean).join(' ') }
  const around = LOOK_AROUND.find(([words]) => words.test(look ?? ''))?.[1] ?? look
  if (known) return { fits, say: [bad, around].filter(Boolean).join(' ') }
  return { fits, say: text || around || '' }
}
