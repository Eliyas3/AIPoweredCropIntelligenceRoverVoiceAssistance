// Every word that a person reads on the page. One file, so that Hindi and Punjabi can follow.
// Sentences that the server sends are shown as they come and are not in here.

const many = (n, one, more) => `${n}\u00a0${n === 1 ? one : more}` // the number and its word stay on one line

export const words = {
  name: 'Crop Intelligence Rover',
  menu: { label: 'Pages', leaf: 'Leaf', field: 'Field', crops: 'Crops', how: 'How it works', howShort: 'Help' },
  start: { title: 'Show me the leaf', say: 'Take a photo. You will read what is wrong and what to do.', go: 'Take a photo' },
  soon: { title: 'This page is not ready yet', say: 'We are still building it.', go: 'Back to the start' },
  lost: { title: 'There is no page here', say: 'The address may have a mistake.', go: 'Back to the start' },

  camera: {
    title: { asking: 'May we use your camera?', live: 'Fill the picture with one leaf', still: 'Can you see the leaf clearly?' },
    say: {
      asking: 'Your browser asks you now. Press “Allow”.',
      live: 'Hold still, in daylight, about 15 cm from the leaf.',
      still: 'Nothing is sent before you press “Check this leaf”.',
    },
    // The server sends a copy with at most 480 pixels to Groq when its owner has set that up. The page cannot see whether this is so.
    where: 'When you use a photo, our server gets it. It may also send a small copy to Groq, an outside AI service, to see if it shows a leaf.',
    closed: { title: 'Show me the leaf', say: 'Go close, so that one leaf fills the picture.' },
    refused: { title: 'Your camera is switched off for this page', say: 'Allow the camera in the settings of your browser, or use a photo that you have.' },
    missing: { title: 'We found no camera here', say: 'Use a photo that you have, or try a sample leaf.' },
    busy: { title: 'Your camera does not start', say: 'Maybe another app is using it. You can also use a photo that you have.' },
    take: 'Take the photo',
    check: 'Check this leaf',
    retake: 'Take it again',
    phone: 'Take a photo',
    file: 'Choose a photo',
    sample: 'Sample leaves',
    retry: 'Try the camera again',
  },
  samples: { leaf: (crop) => `${crop} leaf`, title: 'Choose a leaf', say: 'These six leaves are samples. They are not from your field.', none: { title: 'The sample leaves are not there', say: 'The server did not send them. You can still take a photo.', go: 'Take a photo' } },

  wait: { opening: 'Opening the photo', checking: 'Is this a clear photo of a leaf?', looking: 'Looking at your leaf', lookingSample: 'Looking at the sample leaf', long: 'This takes longer than usual. We are still waiting for the server.', stop: 'Stop' },

  // The photo was not accepted. on: the person may go on with it
  refused: {
    screenshot: { title: 'This looks like a picture of a screen', say: 'Take a photo of the real leaf.', on: true },
    notPlant: { title: 'We cannot find a leaf in this photo', say: 'Go closer, so that one leaf fills the picture.', on: true },
    blurry: { title: 'This photo is not clear enough', say: 'Hold the phone still, about 15 cm from the leaf.', on: true },
    dark: { title: 'This photo is too dark', say: 'Take it in daylight, but not in bright sun.', on: true },
    glare: { title: 'This photo is too bright', say: 'Stand so that your shadow falls on the leaf.', on: true },
    unsure: { title: 'We cannot tell if this is a leaf', say: 'Go closer, so that one leaf fills the picture.', on: true },
    unchecked: { title: 'We could not check this photo', say: 'The check did not answer. You can go on if you see one clear leaf.', on: true },
    file: { title: 'We cannot open this file', say: 'Choose a photo, or take a new one.' },
    small: { title: 'This photo is too small', say: 'There is too little to see in it. Take a new one.' },
    large: { title: 'This photo is too large', say: 'Take a new one, or choose a smaller one.' },
    onSay: 'If you use this photo, the answer may be wrong.',
    onGo: 'Use it anyway',
    new: 'Take a new photo',
  },
  problem: {
    offline: { title: 'We cannot reach the server', say: 'Your photo is still here. Check the internet connection of your phone, then try again.' },
    slow: { title: 'The server did not answer', say: 'Your photo is still here. Try again in a moment.' },
    notReady: { title: 'The server is not ready yet', say: 'It cannot look at leaves at the moment. Your photo is still here. Try again in a minute.' },
    server: { title: 'Something went wrong on the server', say: 'Your photo is still here. Try again.' },
    go: 'Try again',
  },
  gone: { title: 'There is no photo here any more', say: 'Photos are not kept when the page is closed.', go: 'Take a photo' },

  answer: {
    healthy: 'It looks healthy',
    unsure: 'We are not sure',
    plant: (crop, sample) => `${sample ? 'This sample' : 'Your'} ${crop ? `${crop} leaf` : 'leaf'}`,
    ill: (plant, pest) => (pest ? `${plant} has a pest.` : `${plant} is ill.`),
    fine: (plant) => `${plant} shows no illness that we know.`,
    sure: (n) => (n < 65 ? `We are only ${n}% sure.` : `We are ${n}% sure.`),
    damage(n) {
      if (n === null) return 'We could not measure the damage.'
      if (n === 0) return 'We measured no damaged part.'
      if (n < 1) return 'Less than 1% of it is damaged.'
      return `About ${Math.round(n)}% of it is damaged.`
    },
    maybe(names) {
      if (!names.length) return 'We could not find a name for what we see.'
      return `It could be ${names.length > 1 ? `${names.slice(0, -1).join(', ')} or ${names.at(-1)}` : names[0]}.`
    },
    forced: 'This photo did not pass our check, so this answer may be wrong.',
    sample: 'This is a sample leaf, not one of yours.',
    todo: 'What to do now',
    wait: 'Do not treat it yet. Hold the phone still, about 15 cm from the leaf, and take a new photo.',
    next: 'Check another leaf',
    retake: 'Take a new photo',
    closer: 'Look closer',
  },

  closer: {
    title: 'A closer look',
    view: 'Show',
    views: { photo: 'Whole photo', damage: 'Damage', spots: 'Spots', look: 'Where we looked' },
    say: {
      photo: 'This is the photo that the server got.',
      spots: (n) => (n === 0 ? 'We found no single spots.' : `We found ${many(n, 'spot', 'spots')}. The rest of the photo is dark.`),
      damage: (n) => (n === null ? 'We could not measure the damage.' : 'The damaged part is bright. The rest of the photo is dark.'),
      look: 'The brighter a place is, the more it counted for the answer.',
      asking: 'Asking the server. This takes a few seconds.',
      problem: 'The server did not send this picture.',
      none: 'The server has no such picture for this leaf.',
    },
    alt: { photo: 'The photo of the leaf', damage: 'The leaf. Only the damaged part is bright', spots: 'The leaf. Only the spots are bright', look: 'The leaf. Bright where the model looked' },
    retry: 'Ask again',
    advice: 'What the server advises',
    parts: { now: 'Now', look: 'Look for', treatment: 'Treatment', later: 'For later', doubt: 'How sure this is' },
    careful: 'Follow the label of every product, and ask your local agriculture officer first.',
    others: 'What else it could be',
    guesses: 'What it could be',
    steps: 'How we got this answer',
    back: 'Back to the answer',
  },

  steps: {
    title: 'How we got this answer',
    words: 'Words',
    kinds: { simple: 'Simple', technical: 'Technical' },
    asking: { title: 'Asking the server for the steps', say: 'This takes a few seconds.' },
    problem: { title: 'The server did not send the steps', say: 'The answer about your leaf is still right here.', go: 'Ask again' },
    plain: ['The photo was looked at', 'It was made the right size', 'It was turned into numbers', 'Edges, spots and patterns were found', 'Some places counted more', 'The leaf was compared with the ones we know', 'Single spots were marked', 'The damaged part was measured', 'Everything was put together'],
    accuracy: (n) => `This model named ${n}% of clean test photos correctly. Photos from a field are harder.`,
    numbers: 'The numbers',
    rows: { model: 'Model', input: 'Photo size for the model', device: 'Computer', sure: 'How sure', margin: 'Ahead of the second name', entropy: 'Uncertainty (entropy)', quality: 'Photo quality, 0 to 1', blur: 'Sharpness', brightness: 'Brightness, 0 to 255' },
    times: { name: 'Time to name it', spots: 'Time to find spots', damage: 'Time to measure damage', steps: 'Time for these steps', all: 'Time for everything' },
    ms: (n) => `${Math.round(n)}\u00a0ms`,
    boxes: 'The places that were marked, in pixels of the photo',
    columns: { what: 'What', left: 'Left', top: 'Top', wide: 'Width', high: 'Height', sure: 'Sure' },
    leaf: 'Leaf', spot: 'Spot',
  },

  field: {
    title: {
      flood: 'Water is standing in your field',
      wet: 'Your field has too much water',
      dry: 'Your field needs water',
      wait: 'Your field has enough water for now',
      fine: 'Your field is fine for now',
      unknown: 'Here is what the rover measured',
    },
    todo: {
      flood: 'Let it run off. Do not water today.',
      wet: 'Do not water today.',
      dryNow: 'Water it now.',
      dry: 'Water it today.',
      wait: 'Wait with watering.',
      fine: 'You do not need to do anything. Look again later.',
      unknown: 'There is no watering advice for this reading.',
    },
    old: 'This is an old reading. The field may be different now.',
    none: { title: 'The rover has not measured yet', say: 'Switch on the rover next to your plants. The first reading appears here by itself.' },
    offline: { title: 'We cannot reach the rover’s server', say: 'Check the internet connection of your phone. This page tries again by itself.' },
    asking: { title: 'Asking the rover' },
    go: 'Check a leaf',
  },

  reading: {
    water: 'Standing water',
    soil: 'Water in the soil',
    air: 'Air',
    airRain: 'Air, with rain',
    damp: 'Damp in the air',
    missing: 'Not measured',
    noWater: 'None measured', // the server sends 0 for no water and for no sensor, and this is true for both
  },

  // How old a reading is. Below 35 seconds it counts as now.
  age(seconds) {
    if (seconds < 2) return 'Your field, just\u00a0now'
    if (seconds < 60) return `Your field, ${many(seconds, 'second', 'seconds')} ago`
    const minutes = Math.floor(seconds / 60), hours = Math.floor(minutes / 60), days = Math.floor(hours / 24)
    if (minutes < 60) return `Your field, ${many(minutes, 'minute', 'minutes')} ago`
    if (hours < 24) return `Your field, ${many(hours, 'hour', 'hours')} ago`
    if (days > 30) return 'Your field, more than 30\u00a0days ago'
    return `Your field, ${many(days, 'day', 'days')} ago`
  },
}
