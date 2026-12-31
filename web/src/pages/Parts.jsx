import { useState } from 'react'
import '../styles/dev.css'
import { Button } from '../parts/Button.jsx'
import { Choice, NumberField } from '../parts/Inputs.jsx'
import { Menu } from '../parts/Menu.jsx'
import { Notice } from '../parts/Notice.jsx'
import { FieldView } from './Field.jsx'
import { Start } from './Start.jsx'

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
      {FIELDS.map(([name, reading, advice]) => (
        <Part key={name} name={`Pane: ${name}`}><Scene level={reading.water?.percent}><FieldView state="ok" reading={reading} advice={advice} now={NOW} /></Scene></Part>
      ))}
    </main>
  )
}
