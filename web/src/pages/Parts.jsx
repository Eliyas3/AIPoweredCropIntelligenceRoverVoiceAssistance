import { useState } from 'react'
import '../styles/dev.css'
import { Button } from '../parts/Button.jsx'
import { Choice, NumberField } from '../parts/Inputs.jsx'
import { Menu } from '../parts/Menu.jsx'
import { Notice } from '../parts/Notice.jsx'
import { AnswerView } from './Answer.jsx'
import { CloserView } from './Closer.jsx'
import { Crops } from './Crops.jsx'
import { TryView } from './CropsTry.jsx'
import { FieldView } from './Field.jsx'
import { FieldCloser } from './FieldCloser.jsx'
import { HowView } from './How.jsx'
import { TakePhotoView } from './Leaf.jsx'
import { RoverView } from './Rover.jsx'
import { Start } from './Start.jsx'
import { StepsView } from './Steps.jsx'

// Only while developing: http://localhost:3000/#/parts
// Everything on this page is made-up sample data. The build does not contain this file.
const NOW = Date.UTC(2026, 11, 31, 6)
const sample = (more) => ({ at: NOW - 8000, soil: 88, temperature: 24, humidity: 93, rain: true, water: { percent: 78, mm: 35 }, ...more })
const FIELDS = [
  ['Water standing', sample(), { say: 'flood' }],
  ['Water through the headline', sample({ water: { percent: 55, mm: 25 } }), { say: 'wet' }],
  ['Water through the numbers', sample({ water: { percent: 18, mm: 8 }, rain: false }), { say: 'fine' }],
  ['Dry, water it now', sample({ soil: 12, rain: false, temperature: 41, water: null }), { say: 'dry', now: true }],
  ['Three days old', sample({ at: NOW - 3 * 86400000, water: { percent: 100, mm: 45 } }), { say: 'flood' }],
  ['The highest numbers', sample({ soil: 100, temperature: -12, humidity: 100, water: { percent: 100, mm: 120 } }), { say: 'flood' }],
  ['Only per cent, a year old', sample({ at: NOW - 400 * 86400000, water: { percent: 34.6, mm: null } }), { say: 'wait' }],
  ['Nothing measured but the time', { at: NOW - 1000, soil: null, temperature: null, humidity: null, rain: false, water: null }, null],
]
// The longest and the shortest that the server can send about a leaf
const photo = { key: 'sample', width: 256, height: 256, sample: 'Pepper' }
const leaf = (more) => ({ kind: 'ill', name: 'Two-Spotted Spider Mite', crop: 'strawberry', pest: true, sure: 57, damage: 0.4, count: 1, spots: [{ x: 3, y: 4, w: 1200, h: 90, sure: 0.5, label: null }], leaves: [], mask: null, heat: null, steps: null,
  others: [['Two-Spotted Spider Mite', 57], ['Haunglongbing (Citrus Greening) (Orange)', 22], ['Leaf Blight (Isariopsis Leaf Spot) (Grape)', 0]].map(([name, sure]) => ({ name, sure })),
  todo: 'The plant needs help now. Look at the leaves and stems nearby for the same marks.',
  advice: { now: 'Active canopy intervention required.', look: 'Inspect nearby leaves.', treatment: 'Chlorothalonil/mancozeb-based-protectant-fungicide, 7-10 day intervals.' },
  technical: { model: 'EfficientNetV2-S Server-Grade', accuracy: 0.9513, blur: 1284.000000001, times: [['name', 0.4], ['all', 12840]] }, forced: true, ...more })
const step = { number: 6, title: 'Classification', simple: 'The leaf was compared.', technical: 'softmax(efficientnet_v2_s.classifier(x))[0:39].topk(3)', picture: null }
const LEAVES = [
  ['camera refused, on a phone', <TakePhotoView state="refused" phone />],
  ['camera asking', <TakePhotoView state="asking" />],
  ['refused, may go on', <AnswerView stage="refused" why="unchecked" photo={photo} />],
  ['no server', <AnswerView stage="problem" why="offline" photo={photo} />],
  ['long name, photo did not pass', <AnswerView stage="answer" photo={photo} answer={leaf()} />],
  ['short, nothing measured', <AnswerView stage="answer" photo={{ ...photo, sample: null }} answer={leaf({ name: 'Rust', crop: null, pest: false, sure: 100, damage: null, forced: false, todo: '' })} />],
  ['not sure, no name', <AnswerView stage="answer" photo={photo} answer={leaf({ kind: 'unsure', others: [] })} />],
  ['a closer look', <CloserView photo={photo} answer={leaf()} />],
  ['a closer look with little', <CloserView photo={photo} answer={leaf({ kind: 'healthy', others: [{ name: 'Healthy', sure: 97 }], advice: {} })} />],
  ['steps', <StepsView answer={leaf({ steps: [step] })} />],
]
// The past and the weather with the hardest numbers
const row = (minutes, more) => ({ at: NOW - 8000 - minutes * 60000, soil: 50, temperature: 24, humidity: 60, rain: false, water: null, place: null, ...more })
const alert = (more) => ({ name: 'Late Blight', latin: 'Phytophthora infestans', sign: 'Brown to black patches on the leaves.', helps: 'Take off ill parts at once.', treatment: 'Mancozeb 75% WP: 2.5 g/L water, or Cymoxanil + Mancozeb (Curzate M8) 2.5 g/L. Spray every 7 days.', why: 'damp in the air above 85%', ...more })
const DEEPER = [
  ['jumps between empty and full', { reading: sample(), advice: { say: 'flood', why: ['flood', 78], heat: 'danger', feels: 61, soil: 'enough' }, alerts: [alert(), alert({ name: 'Haunglongbing (Citrus Greening) with a very long name', latin: null, treatment: null, why: null })], past: { list: [100, 0, 100, 3, 78].map((percent, i) => row(4 - i, { water: { percent, mm: null } })) } }],
  ['frost, an unknown reason', { reading: sample({ temperature: -12, water: null }), advice: { say: 'unknown', why: ['sent', 'A new sentence that nobody has put into plain words yet.'] }, alerts: [], past: { list: [-12, -7, 3].map((temperature, i) => row(2 - i, { temperature })) } }],
  ['two readings', { reading: sample({ soil: null, humidity: null, rain: null, water: null }), advice: null, alerts: [], past: { list: [row(1), row(0)] } }],
  ['three days old', { reading: sample({ at: NOW - 3 * 86400000 }), advice: null, alerts: [alert()], past: null }],
]
const ROVER = [['both cameras, an old picture', { state: 'online', kind: 'rpi', cameras: { rpi: { state: 'online' }, esp32: { state: 'online' } }, picture: {}, old: 4000 }], ['fault', { state: 'camera_error' }], ['taking a photo', { state: 'online', picture: {}, old: 0, taking: 'busy' }]]
// The way from the field to the page, with the longest sentences and with nothing known
const HOW = [
  ['the longest sentences', { state: 'ok', reading: sample({ at: NOW - 400 * 86400000 }), system: { server: true, models: { leaf: false, crops: false }, cameras: { rpi: { state: 'reconnecting' }, esp32: { state: 'offline' } } } }],
  ['no water in the soil', { state: 'ok', reading: sample({ soil: 0 }), system: { server: true, models: { leaf: true, crops: null }, cameras: { rpi: null, esp32: { state: 'online' } } } }],
  ['full, no answer yet', { state: 'ok', reading: sample({ soil: 100 }), system: null }],
]
// The longest names, the closest numbers, and nothing at all
const crop = (...list) => list.map(([name, sure]) => ({ name, sure })), OPTIONS = crop(['Pomegranate', 38], ['Pigeon peas', 37], ['Kidney beans', 25])
const CROPS = [
  ['close together, frost and rain', <Crops state="ok" reading={sample({ temperature: -12, humidity: 100 })} crops={OPTIONS} now={NOW} />],
  ['one crop only', <Crops state="ok" reading={sample({ rain: null, humidity: null })} crops={crop(['Rice', 100])} now={NOW} />],
  ['a name that nobody knows, a year old', <Crops state="ok" reading={sample({ at: NOW - 400 * 86400000 })} crops={crop(['Watermelon with a very long name', 52], ['Black gram', 3], ['Jute', 1])} now={NOW} />],
  ['one large, two tiny', <Crops state="ok" reading={sample()} crops={crop(['Pomegranate', 97], ['Kidney beans', 2], ['Pigeon peas', 1])} now={NOW} />],
  ['not measured yet', <Crops state="none" reading={null} crops={[]} now={NOW} />],
  ['tried numbers', <div className="trying"><section className="result"><TryView result={{ values: { temperature: -10, humidity: 100, rain: false }, crops: OPTIONS }} /></section></div>],
  ['tried, no answer', <div className="trying"><section className="result"><TryView result={{ problem: 'slow' }} /></section></div>],
]
const LONG = 'Check the leaf that stands furthest from the road'

const Part = ({ name, dark, children }) => <section className="part" data-dark={dark}><h2>{name}</h2>{children}</section>
const Scene = ({ level = 0, children }) => <div className="stage part-stage" data-version="simple" style={{ '--level': `${level}%` }}>{children}</div>

export default function Parts() {
  const [number, setNumber] = useState('24'), [one, setOne] = useState('rice')
  const crops = [['rice', 'Rice'], ['wheat', 'Wheat'], ['tomato', 'Tomato'], ['long', LONG]]
  return (
    <main className="parts">
      {['solid', 'dark', 'plain'].map((kind) => (
        <Part key={kind} name={`Button, ${kind}`} dark={kind === 'solid' || undefined}>
          <div className="row">
            <Button kind={kind} camera>Check a leaf</Button>
            <Button kind={kind}>Try again</Button>
            <Button kind={kind} busy="Looking at the leaf">Check a leaf</Button>
            <Button kind={kind} disabled>Check a leaf</Button>
            <Button kind={kind} camera>{LONG}</Button>
          </div>
        </Part>
      ))}
      <Part name="A number">
        <div className="row">
          <NumberField label="Air" unit="°C" value={number} onChange={setNumber} help="Between 0 and 60" />
          <NumberField label="Water in the soil" unit="%" value="" />
          <NumberField label="Air" unit="°C" value="240" fault="Write a number between 0 and 60." />
          <NumberField label="Air" unit="°C" value="24" disabled />
        </div>
      </Part>
      <Part name="One of a few">
        <Choice label="Crop" options={crops} value={one} onChange={setOne} />
        <Choice label="Crop, not now" options={crops.slice(0, 3)} value="rice" disabled />
      </Part>
      <Part name="Notice"><Notice heading="h3" title="The rover has not measured yet" say="Switch on the rover next to your plants. The first reading appears here by itself." action={<Button kind="dark" camera>Check a leaf</Button>} /></Part>
      <Part name="Hindi"><div lang="hi" className="row">
        <Notice heading="h3" title="आपके खेत में पानी खड़ा है" say="पानी निकलने दें। आज सिंचाई न करें।" action={<Button kind="dark" camera>पत्ती की जाँच करें</Button>} />
        <NumberField label="मिट्टी में पानी" unit="%" value="88" fault="0 और 100 के बीच की संख्या लिखें।" />
        <Choice label="फ़सल" options={[['a', 'धान'], ['b', 'गेहूँ'], ['c', 'टमाटर']]} value="a" />
      </div></Part>
      <Part name="Punjabi"><div lang="pa" className="row">
        <Notice heading="h3" title="ਤੁਹਾਡੇ ਖੇਤ ਵਿੱਚ ਪਾਣੀ ਖੜ੍ਹਾ ਹੈ" say="ਪਾਣੀ ਨਿਕਲਣ ਦਿਓ। ਅੱਜ ਸਿੰਚਾਈ ਨਾ ਕਰੋ।" action={<Button kind="dark" camera>ਪੱਤੇ ਦੀ ਜਾਂਚ ਕਰੋ</Button>} />
        <NumberField label="ਮਿੱਟੀ ਵਿੱਚ ਪਾਣੀ" unit="%" value="88" fault="0 ਅਤੇ 100 ਦੇ ਵਿਚਕਾਰ ਦੀ ਗਿਣਤੀ ਲਿਖੋ।" />
        <Choice label="ਫ਼ਸਲ" options={[['a', 'ਝੋਨਾ'], ['b', 'ਕਣਕ'], ['c', 'ਟਮਾਟਰ']]} value="a" />
      </div></Part>
      <Part name="Menu and window, simple glass"><Scene><Menu page="start" /><Start /></Scene></Part>
      {LEAVES.map(([name, page]) => <Part key={name} name={`Leaf: ${name}`}><div className="stage part-stage part-leaf" data-version="simple" data-ink="milk">{page}</div></Part>)}
      {ROVER.map(([name, more]) => <Part key={name} name={`Rover: ${name}`}><div className="stage part-stage part-leaf" data-version="simple" data-ink="milk"><RoverView {...more} /></div></Part>)}
      {DEEPER.map(([name, more]) => <Part key={name} name={`Field, deeper: ${name}`}><Scene><FieldCloser now={NOW} {...more} /></Scene></Part>)}
      {HOW.map(([name, more]) => <Part key={name} name={`How it works: ${name}`}><Scene><HowView now={NOW} {...more} /></Scene></Part>)}
      {CROPS.map(([name, page]) => <Part key={name} name={`Crops: ${name}`}><Scene>{page}</Scene></Part>)}
      {FIELDS.map(([name, reading, advice]) => (
        <Part key={name} name={`Pane: ${name}`}><Scene level={reading.water?.percent}><FieldView state="ok" reading={reading} advice={advice} now={NOW} /></Scene></Part>
      ))}
    </main>
  )
}
