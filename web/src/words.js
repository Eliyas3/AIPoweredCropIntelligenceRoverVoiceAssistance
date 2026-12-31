// Every word that a person reads on the page. One file, so that Hindi and Punjabi can follow.
// Sentences that the server sends are shown as they come and are not in here.

const many = (n, one, more) => `${n}\u00a0${n === 1 ? one : more}` // the number and its word stay on one line

export const words = {
  name: 'Crop Intelligence Rover',
  menu: { label: 'Pages', leaf: 'Leaf', field: 'Field', crops: 'Crops', how: 'How it works', howShort: 'Help' },
  start: { title: 'Show me the leaf', say: 'Take a photo. You will read what is wrong and what to do.', go: 'Take a photo' },
  lost: { title: 'There is no page here', say: 'The address may have a mistake.', go: 'Back to the start' },

  camera: {
    title: { asking: 'May we use your camera?', live: 'Fill the picture with one leaf', still: 'Can you see the leaf clearly?' },
    say: {
      asking: 'Your browser asks you now. Press “Allow”.',
      live: 'Hold still, in daylight, about 15\u00a0cm from the leaf.',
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
    rover: 'Rover camera',
    retry: 'Try the camera again',
  },
  // The cameras of the rover
  rover: {
    title: {
      asking: 'Looking for the rover’s camera', server: 'We cannot reach the server', offline: 'The rover’s camera is not connected', connecting: 'The rover’s camera is connecting',
      reconnecting: 'The rover’s camera lost its connection', camera_error: 'The rover’s camera has a fault', waiting: 'The camera is there, but sends no picture yet', online: 'This is what the rover sees',
      old: (seconds) => `This picture is ${words.span(seconds)} old`,
      failed: 'The rover could not take the photo',
    },
    say: {
      asking: 'This takes a few seconds.', server: 'Check your internet connection. This page tries again by itself.', offline: 'Switch on the rover and its camera. This page finds it by itself.', connecting: 'This takes a few seconds.',
      reconnecting: 'It tries again by itself.', camera_error: 'The rover is there, but its camera gives no picture. Check that the cable of the camera sits tightly.', waiting: 'You can take a photo anyway.', online: 'Bring it close, so that one leaf fills the picture.',
      old: 'The pictures come slowly. A photo shows what is there now.',
      gone: 'The camera is not there any more. Look at the rover, then try again.', slow: 'The camera did not answer in time. Try again.', failed: 'Something went wrong. Try again.',
    },
    where: 'The photo goes to our server. It may also send a small copy to Groq, an outside AI service, to see if it shows a leaf.',
    picture: 'The rover on a table',
    which: 'Camera', kinds: { rpi: 'Main camera', esp32: 'Small camera' },
    take: 'Check this leaf', taking: 'Taking a photo', phone: 'Use my phone',
    refused: 'Take it again, or use the camera of your phone.',
    wait: 'Do not treat it yet. Take a new photo with your phone, about 15\u00a0cm from the leaf.',
  },
  samples: { leaf: (crop, n = 1) => (n > 1 ? `Another ${crop.toLowerCase()} leaf` : `${crop} leaf`), title: 'Choose a leaf', say: 'These leaves are samples. They are not from your field.', none: { title: 'The sample leaves are not there', say: 'The server did not send them. You can still take a photo.', go: 'Take a photo' } },

  wait: { opening: 'Opening the photo', checking: 'Is this a clear photo of a leaf?', looking: 'Looking at your leaf', lookingSample: 'Looking at the sample leaf', long: 'This takes longer than usual. We are still waiting for the server.', stop: 'Stop' },

  // The photo was not accepted. on: the person may go on with it
  refused: {
    screenshot: { title: 'This looks like a picture of a screen', say: 'Take a photo of the real leaf.', on: true },
    notPlant: { title: 'We cannot find a leaf in this photo', say: 'Go closer, so that one leaf fills the picture.', on: true },
    blurry: { title: 'This photo is not clear enough', say: 'Hold the phone still, about 15\u00a0cm from the leaf.', on: true },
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
    offline: { title: 'We cannot reach the server', say: 'Your photo is still here. Check your internet connection, then try again.' },
    slow: { title: 'The server did not answer', say: 'Your photo is still here. Try again in a moment.' },
    notReady: { title: 'The server is not ready yet', say: 'It cannot look at leaves at the moment. Your photo is still here. Try again in a moment.' },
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
    wait: 'Do not treat it yet. Hold the phone still, about 15\u00a0cm from the leaf, and take a new photo.',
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
    problem: { title: 'The server did not send the steps', say: 'The answer about your leaf is not lost.', go: 'Ask again' },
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
      rain: 'It is raining on your field',
      fine: 'Your field is fine for now',
      unknown: 'Here is what the rover measured',
    },
    todo: {
      flood: 'Let it run off. Do not water today.',
      wet: 'Do not water today.',
      dryNow: 'Water it now.',
      dry: 'Water it today.',
      wait: 'Wait with watering.',
      rain: 'Wait with watering.',
      fine: 'You do not need to do anything. Look again later.',
      unknown: 'There is no watering advice for this reading.',
    },
    old: 'This is an old reading. The field may be different now.',
    none: { title: 'The rover has not measured yet', say: 'Switch on the rover next to your plants. The first reading appears here by itself.' },
    offline: { title: 'We cannot reach the rover’s server', say: 'Check your internet connection. This page tries again by itself.' },
    asking: { title: 'Asking the rover' },
    go: 'Check a leaf',
    closer: 'Look closer',
    back: 'Back to the field',
  },

  // One step deeper: why, what each number means, the weather, and the past
  deeper: {
    title: 'What the rover measured',
    why: {
      flood: (n) => `Water stands at ${n}% of what the rover can measure. Clear the ditches, so that the roots do not rot.`,
      full: () => 'The soil is full of water and it rains. Clear the ditches, so that no water stays at the roots.',
      rain: () => 'It is raining, so the field gets water by itself.',
      deep: (n) => `The soil has only ${n}% water. Give plenty, so that it reaches the deep roots.`,
      dry: (n) => `The soil has only ${n}% water. At least 30% would be safe. Water in the morning or in the evening.`,
      soon: (n) => `The soil has ${n}% water. That is enough, but not by much. Look again in 6 to 12 hours.`,
      hold: (n) => `The soil is almost full, with ${n}% water. Wait until some of it is gone.`,
      good: (n) => `The soil has ${n}% water. Between 45 and 80% is good.`,
      sent: (sentence) => sentence,
    },
    means: 'What the numbers mean',
    then: 'The numbers from that time',
    soil: { enough: 'Enough water for the roots', little: 'A little dry for the roots', dry: 'Dry for the roots', veryDry: 'Very dry for the roots' },
    air: { fine: 'No heat problem for the plants', warm: 'Warm, so the plants need more water', hot: 'Too hot, leaves may wilt', danger: 'Dangerous heat for the plants' },
    feels: (n) => `Because it is damp, it feels like ${n}\u00a0°C.`,
    damp: { high: 'Very damp, and fungus likes that', middle: 'Neither very damp nor very dry', low: 'Dry air, and some mites like that' },
    water: { much: 'A lot of water stands in the field', some: 'Water stands in the field', little: 'Only a little water stands in the field', none: 'No standing water was measured' },
    noWater: 'This can also mean that there is no sensor.',
    rain: { yes: 'It rains on the rover', no: 'It does not rain on the rover', missing: 'Rain was not measured' },
    place: { known: 'The rover knows where it is', missing: 'The rover does not know where it is' },
    noPlace: 'It needs the open sky above it.',
    position: 'Position', wet: 'Rain',
    missing: (name) => `${name} was not measured`,

    show: 'Show the past of', short: { water: 'Water', soil: 'Soil', temperature: 'Air', humidity: 'Damp' },
    past: {
      same: (name, now, ago) => `${name}: ${now} now. In the last ${ago} it hardly changed.`,
      other: (name, now, then, ago) => `${name}: ${now} now. It was ${then} ${ago} ago.`,
      sameOld: (name, now, ago) => `${name}: ${now} was the last value. In the ${ago} before that it hardly changed.`,
      otherOld: (name, now, then, ago) => `${name}: ${now} was the last value. It was ${then} ${ago} earlier.`,
      asking: 'Waiting for the older numbers from the server.',
      few: 'The rover has not measured often enough yet to show how this changes.',
      none: 'This was not measured.',
      now: 'Now',
      picture: (name) => `${name} over time`,
      top: (value) => `Top: ${value}`,
    },
    all: 'All numbers as a table', time: 'Time',

    weather: 'What this weather can bring',
    only: 'This is only about the weather. It does not mean that your plants are ill.',
    calm: 'The weather fits none of the problems that we know.',
    tooOld: 'The reading is too old to say something about the weather now.',
    todo: 'What to do', less: 'Show less',
    helps: 'What helps', treatment: 'Treatment, in the words of the server',
    because: (weather) => `We say this because of the weather: ${weather}.`,
    latin: (name) => `Experts call it ${name}.`,
  },

  // Which crop suits the weather
  crops: {
    title: {
      clear: 'This crop fits your weather best',
      close: 'No crop is clearly the best',
      wasClear: 'This crop fitted best. It may be different now.',
      wasClose: 'No crop was clearly best. It may be different now.',
    },
    sure: (n) => `${n}% sure`,
    values: ({ temperature, humidity, rain }) => [`${Math.round(temperature)}\u00a0°C`, humidity !== null && `${Math.round(humidity)}% damp`, rain !== null && (rain ? 'rain' : 'no rain')].filter(Boolean).join(', '),
    only: 'Only the air, the damp and the rain of one moment count here. Not your soil, the season or the price.',
    go: 'Try other numbers', own: 'Try your own numbers',
    none: { title: 'The rover has not measured yet', say: 'Switch on the rover next to your plants. The crops appear here by themselves.' },
    offline: { title: 'We cannot reach the rover’s server', say: 'Check your internet connection. This page tries again by itself.' },
    asking: { title: 'Asking the rover' },
    nothing: { title: 'The server named no crop for this reading', say: 'This page asks again with the next reading.' },
    anyway: 'You can also write down numbers yourself.',
    counts: {
      title: 'What counts here',
      list: [
        ['The weather of one moment', 'Only the air, the damp and the rain that the rover measured. But a crop grows for months.'],
        ['Not the water in the soil', 'The rover measures it, but it does not change these crops.'],
        ['Rain is assumed', 'The rover only feels wet or dry. The server then counts 120 mm of rain for wet, and 20 mm for dry.'],
      ],
    },
    before: {
      title: 'Before you sow',
      list: [
        ['Ask somebody who knows your land', 'Talk to your local agriculture officer before you buy seed.'],
        ['There are more crops than these', 'The model knows 22 crops. It cannot name any other.'],
        ['It was not tested on a real field', 'In the team’s own test it named 410 of 440 examples correctly. We have no number for real fields.'],
      ],
    },
    // Numbers that somebody only tries. Every sentence says "if".
    try: {
      title: 'What if the weather were different?',
      say: 'Write down your own numbers. They have nothing to do with your field.',
      degrees: (n) => `${Math.round(n)}\u00a0°C`,
      has: (value, ago) => `Your field: ${value}${ago ? `, ${ago}` : ''}`,
      rain: 'Rain', rains: { yes: 'It rains', no: 'It is dry' },
      rainThere: (yes) => (yes ? 'rain' : 'no rain'),
      fault: (kind, min, max) => `${kind === 'empty' ? 'Write a number' : 'It must be'} from ${min} to ${max}.`.replace('-', '−'),
      choose: 'Choose one of the two.',
      go: 'Show the crops', asking: 'Asking the server',
      // Without a measured soil the server still insists on a value. Then the note says which one goes along.
      voice: (soil) => (soil ? 'The rover’s voice assistant will use these numbers too, until the rover measures again.' : 'The rover’s voice assistant will use these numbers too, and 50% for the soil. Nobody measured that.'),
      back: 'Back to your field',
      result: 'The answer for your numbers',
      answer: ({ temperature, humidity, rain }, clear) => `If it has ${temperature}\u00a0°C, ${humidity}% damp in the air and ${rain ? 'rain' : 'no rain'}, ${clear ? 'this crop would fit best' : 'no crop would clearly be the best'}`.replace('has -', 'has −'),
      problem: {
        offline: { title: 'We cannot reach the server', say: 'Your numbers are still here. Check your internet connection, then ask again.' },
        slow: { title: 'The server did not answer', say: 'Your numbers are still here. Ask again in a moment.' },
        server: { title: 'Something went wrong on the server', say: 'Your numbers are still here. Ask again.' },
      },
    },
  },

  // How the rover, the models and the rules work, and what is working now
  how: {
    title: 'How it works',
    // The first sentence: is all of it working now, and if not, what to do
    all: {
      asking: 'We are looking if everything is working.',
      well: 'Everything is working right now.',
      partly: 'Not every part answered. We ask again in a moment.',
      server: 'We cannot reach the server. Check your internet connection.',
      leaf: 'The server cannot look at leaves now. Try again later.',
      crops: 'The server cannot suggest crops now. The rest is working.',
      none: 'The rover has not measured yet. Look if it is switched on.',
      old: 'The rover is silent. Look if it is switched on.',
      fault: 'The rover’s camera has a fault. Use your phone.',
      joining: 'The rover’s camera is not ready yet. Use your phone.',
      cameras: 'The rover’s cameras are off. Use your phone.',
    },
    // Each part of the way, and how it is now
    way: { measure: 'The rover measures your field.', look: 'Two cameras look at the leaves.', think: 'The server works it out.', read: 'You read here what to do.' },
    asking: 'We are asking.',
    measured: { live: (ago) => `Last time: ${ago}.`, old: (span) => `It has been silent for ${span}.`, none: 'It has not measured yet.', offline: 'We cannot ask it now.' },
    cameras: { rpi: 'The main camera', esp32: 'the small camera', states: { online: 'is on', offline: 'is off', connecting: 'is connecting', reconnecting: 'lost its connection', camera_error: 'has a fault' }, both: 'Both are off.', unknown: 'We cannot ask them now.' },
    server: { ready: 'It is there, and its models are ready.', leaf: 'It is there, but not ready for leaves.', crops: 'It is there, but not ready for crops.', none: 'It is there, but its models are not ready.', unknown: 'It is there. We do not know if its models are ready.', gone: 'We cannot reach it.' },

    rover: {
      title: 'This is the rover',
      say: 'A person drives it, with the rover’s own page on its own Wi-Fi: agrirover.local. This website cannot move it.',
      sensors: 'Its sensors in this picture:',
      sees: [['Blue', 'air and damp'], ['Red', 'standing water'], ['Black', 'water in the soil'], ['Green', 'rain']],
      alt: 'The rover on a table: a white plate on yellow wheels, an arm, many cables, and small sensors at its front edge',
      by: 'Photo: Team Innovex',
    },
    leaf: { title: 'From a photo to a name', say: ['First we check if the photo shows a leaf. Then a model compares it with what it learned: 26 illnesses and pests and 12 healthy leaves, from 14 crops.', 'When it is less than 50% sure, we give no name.'] },
    crops: { title: 'From weather to a crop', say: ['A model learned from 2,200 examples which of 22 crops fits the air, the damp and the rain. Water in the soil does not count.', 'The rover only feels if it rains. We count 120\u00a0mm for rain and 20\u00a0mm for none.'] },
    water: { title: 'When to water', say: ['The server follows fixed rules, no model. The water in the soil counts most.', 'When it rains, you wait. When much water stands in the field, you let it run off first.'], now: (n) => `Your field now: ${n}%`, from: (low, high) => `${low} to ${high}%` },
    // From how much water in the soil, in per cent, and what the server then advises
    soil: [[80, 'Wait with watering'], [45, 'Good'], [30, 'Enough for now'], [18, 'Water it today'], [0, 'Water it now, plenty']],
    photo: { title: 'What happens to a photo', say: ['Our server looks at it and does not save it. It may send a small copy to Groq, an outside AI service, to see if it shows a leaf.', 'There is no account, no cookie and no tracking.'] },
    limits: { title: 'What it cannot do', say: ['It knows only those 14 crops. Photos from a field are harder than the clean ones that it was tested with.', 'It keeps the last 50 readings, until the server starts again.'] },

    numbers: 'Show the test results', less: 'Hide the test results', tested: 'Test results',
    heads: ['Task', 'Result', 'Measured on'],
    results: [
      ['Name the illness', 'EfficientNetV2-S', '95.13% correct', 'Test photos, mostly clean ones as in a laboratory'],
      ['Name the illness in a field', 'EfficientNetV2-S', 'Not measured', 'No photos from a field were tested with this model'],
      ['The same with an earlier, related model', 'EfficientNet-B2', '75.5%, then 51.34%', 'First photos from a laboratory, then photos from fields'],
      ['Find the leaf', 'YOLO26s', 'mAP@50: 0.667', 'Test photos that it had not seen before'],
      ['Draw around the damage', 'YOLO26s-Seg', 'Dice: 0.669', 'Test photos that it had not seen before'],
      ['Suggest a crop', 'Random Forest', '93.18% correct', '440 of the 2,200 examples, kept back for the test'],
    ],
    terms: 'mAP@50 is 1 when every leaf is found, in about the right place. Dice is 1 when the outline fits exactly.',

    made: { title: 'Who made it', say: ['Mohammad Eliyas Khan and Team Innovex built the rover and the server for the Smart India Hackathon 2026, problem SIH26180.', 'The landscapes on this website are computer-made. They do not show a real field.'] },
    field: 'See the field',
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
  age: (seconds) => `Your field, ${words.ago(seconds)}`,
  ago: (seconds) => (seconds < 2 ? 'just\u00a0now' : `${words.span(seconds)} ago`),
  span(seconds) {
    if (seconds < 60) return many(seconds, 'second', 'seconds')
    const minutes = Math.floor(seconds / 60), hours = Math.floor(minutes / 60), days = Math.floor(hours / 24)
    if (minutes < 60) return many(minutes, 'minute', 'minutes')
    if (hours < 24) return many(hours, 'hour', 'hours')
    return days > 30 ? 'more than 30\u00a0days' : many(days, 'day', 'days')
  },
}
