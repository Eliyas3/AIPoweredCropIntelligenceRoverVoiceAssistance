// disease_alerts in GET /latest: weather that helps an illness. It does not say that a plant is ill.
// The server writes for experts. These are the same sentences in plain words, nothing added. An unknown one is shown as it comes.
// The names of medicines and how much of them are always the server's own words.

const PLAIN = {
  'Brown-black lesions on leaves with white fungal mold at edges. Affected tissue collapses rapidly.': 'Brown to black patches on the leaves, with white mould at the edges. These parts fall apart quickly.',
  'Remove infected plant tissue immediately. Avoid overhead irrigation. Increase row spacing for air circulation.': 'Take off ill parts at once. Do not water from above. Leave more room between the rows.',
  'White powdery talcum-like coating on upper leaf surfaces. Leaves curl upward and yellow.': 'White powder on top of the leaves. They curl up and turn yellow.',
  'Improve canopy ventilation. Avoid excessive nitrogenous fertilizers. Prune shaded inner leaves.': 'Let more air through the plants. Do not give too much nitrogen. Cut off the shaded leaves inside.',
  'Soft gray fuzzy mold on flowers, fruits, and foliage. Rapid watery decay of delicate tissues.': 'Soft grey fuzz on flowers, fruit and leaves. Soft parts turn watery and rot quickly.',
  'Reduce greenhouse/field humidity immediately. Prune dense foliage to allow morning drying.': 'Make the air around the plants drier at once. Thin out dense leaves, so that they dry in the morning.',
  'High boundary layer moisture induces foliar water-congestion and accelerates fungal spore germination.': 'The leaves stay wet, and fungus starts to grow faster on them.',
  'Enhance plant spacing and canopy aeration; avoid overhead sprinkler wetting.': 'Leave more room and air between the plants. Do not water from above.',
  'Dark sunken circular necrotic lesions on fruits and stems with salmon-pink spore droplets.': 'Dark, round, sunken spots on fruit and stems, with small pink drops.',
  'Transition to drip irrigation from overhead sprinklers. Disinfect harvesting tools.': 'Water at the ground, drop by drop, not from above. Disinfect your harvest tools.',
  'Angular yellow patches bounded by leaf veins on upper surface, gray-violet down beneath.': 'Yellow patches with corners on top of the leaf, grey-violet fuzz below it.',
  'Avoid late-evening irrigation. Ensure rapid drainage from furrows.': 'Do not water late in the evening. Let the water run out of the furrows quickly.',
  'Water-soaked translucent lesions that rapidly turn brown with bacterial exudate droplets.': 'Wet, glassy spots that soon turn brown, with small drops on them.',
  'Do not prune or cultivate when canopy is wet. Burn severely infected crop debris.': 'Do not cut or work between wet plants. Burn badly ill plant remains.',
  'Severe wilting despite wet soil. Waterlogged, brown, necrotic root cortex.': 'The plant hangs although the soil is wet. Its roots are brown and full of water.',
  'Construct raised planting beds. Cut drainage trenches to shed surface standing water.': 'Plant on raised beds. Dig ditches, so that standing water runs off.',
  'Fine silk webbing on leaf undersides, bronzed speckled foliage, premature defoliation.': 'Fine webs under the leaves, bronze dots on them, and leaves that fall too early.',
  'Introduce predatory mites (Phytoseiulus persimilis). Light misting to elevate boundary humidity.': 'Bring in mites that eat them (Phytoseiulus persimilis). Spray a little water to make the air damper.',
  'Colonies clustered on apical shoots, honeydew deposits leading to black sooty mold.': 'Many small insects together on the young tips, sticky drops, and black mould on them.',
  'Preserve ladybird beetle and hoverfly populations. Avoid excessive soluble nitrogen.': 'Protect ladybirds and hoverflies. Do not give too much nitrogen.',
  'Blossom abortion, fruit sunburn, leaf marginal scorch, pollen sterility.': 'Flowers fall or give no fruit, fruit gets sunburn, and the edges of the leaves dry out.',
  'Deploy 35% to 50% agricultural shade netting. Irrigate pre-dawn to maintain transpiration cooling.': 'Put up a net that gives 35 to 50% shade. Water before sunrise, so that the plants can cool themselves.',
  'Foliage epinasty and inward rolling, reduced cell turgor, leaf edge crisping.': 'The leaves hang and roll inwards, and their edges get dry.',
  'Apply organic straw/hay mulch 8 cm deep. Implement deficit drip scheduling at root zone.': 'Cover the soil with 8 cm of straw or hay. Give small amounts of water, drop by drop, at the roots.',
}
const NAMES = { 'High Foliar Humidity / Spore Germination': 'Fungus on wet leaves', 'Thermal Heat Stress': 'Heat', 'Soil Moisture Drought Deficit': 'Drought' }
const ORDER = ['CRITICAL', 'HIGH', 'MODERATE', 'WATCH']

const text = (value) => (typeof value === 'string' && value.trim() ? value.trim() : null)
const plain = (value) => (text(value) ? PLAIN[text(value)] ?? text(value) : null)

// "Humidity > 85% and Temperature 10°C to 25°C": which weather that is.
const inWords = (trigger) => trigger.replace('No Rain Detected', 'no rain').replace('Rain Detected', 'rain').replace('Humidity', 'damp in the air').replace('Soil Moisture', 'water in the soil')
  .replace('Temperature', 'air').replaceAll('> ', 'above ').replaceAll('< ', 'below ').replaceAll('≥ ', 'from ').replace(/(air|soil) (?=\d)/g, '$1 from ')

export const readAlerts = (list) => (Array.isArray(list) ? list : []).filter((one) => text(one?.name))
  .sort((a, b) => (ORDER.indexOf(a.severity) + 1 || 9) - (ORDER.indexOf(b.severity) + 1 || 9))
  .map((one) => {
    const [, name, latin = null] = text(one.name).match(/^(.*?)(?:\s*\(([^)]+)\))?$/)
    return { name: NAMES[name] ?? name, latin, sign: plain(one.symptoms), helps: plain(one.technique), treatment: text(one.pesticide), why: text(one.trigger) && inWords(text(one.trigger)) }
  })
