// Every word that a person reads on the page. One file, so that Hindi and Punjabi can follow.
// Sentences that the server sends are shown as they come and are not in here.

const many = (n, one, more) => `${n}\u00a0${n === 1 ? one : more}` // the number and its word stay on one line

export const words = {
  name: 'Crop Intelligence Rover',
  menu: { label: 'Pages', leaf: 'Leaf', field: 'Field', crops: 'Crops', how: 'How it works', howShort: 'Help' },
  start: { title: 'Show me the leaf', say: 'Take a photo. You will read what is wrong and what to do.', go: 'Take a photo' },
  soon: { title: 'This page is not ready yet', say: 'We are still building it.', go: 'Back to the start' },
  lost: { title: 'There is no page here', say: 'The address may have a mistake.', go: 'Back to the start' },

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
