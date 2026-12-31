import { globSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

// The look is one piece of glass in front of a landscape. This test keeps out the parts that look the same on every website.
// Whoever needs an exception adds a line with its reason. An exception that nothing needs any more fails too.
const ALLOWED = [
  ['round shape', 'styles/tokens.css', '--r-pill', 'Buttons and the menu are fully round, like the glass that they are made of'],
  ['shadow', 'styles/tokens.css', '--cast', 'The simple glass throws the same soft shadow that the full one draws'],
  ['shadow', 'styles/parts.css', 'nav > .simple', 'The simple glass: the menu'],
  ['shadow', 'styles/parts.css', '.pane > .simple.air', 'The simple glass: the pane above the water'],
  ['shadow', 'styles/parts.css', '.pane > .simple.wet', 'The simple glass: the pane below the water'],
  ['shadow', 'styles/parts.css', '.button.window .simple', 'The simple glass: the button of the start page'],
  ['round shape', 'styles/tokens.css', '--r-drop', 'A drop of water is round'],
  ['gradient', 'styles/leaf.css', '.photo :is(video', 'The same: --sink'],
  ['shadow', 'styles/leaf.css', '.drop .simple', 'The simple glass: the drop'],
  ['gradient', 'styles/tokens.css', '--sink', 'The live picture sinks into the dark next to the words, like the photo that ground.js paints'],
  ['gradient', 'styles/tokens.css', '--haze', 'The morning light on the start page begins and ends softly in the sky'],
  ['gradient', 'styles/base.css', '.morning > div > div', 'The same: --haze'],
  ['loose text size', 'styles/leaf.css', '.answer-name', 'The longest word of an illness decides how large its name can be'],
  ['loose text size', 'styles/crops.css', '.names b', 'How sure the model is decides how large the name of a crop is'],
]

const SRC = fileURLToPath(new URL('..', import.meta.url))
const read = (pattern) => globSync(pattern, { cwd: SRC }).map((file) => [file.replaceAll('\\', '/'), readFileSync(SRC + file, 'utf8')])

// Every declaration of a stylesheet with everything that it stands in: { where: '@media (…) .button', name: 'color', value: 'white' }
function declarations(css) {
  const found = [], around = []
  let text = '', inside = 0, quote = ''
  const end = () => {
    const [, name, value] = text.trim().match(/^([\w-]+)\s*:\s*([^]+)$/) ?? []
    if (name) found.push({ where: around.join(' '), name, value: value.trim() })
    text = ''
  }
  for (const letter of css.replace(/\/\*[^]*?\*\//g, '')) {
    if (quote) { text += letter; if (letter === quote) quote = '' }
    else if (letter === '"' || letter === "'") { quote = letter; text += letter }
    else if (letter === '(' || letter === ')') { inside += letter === '(' ? 1 : -1; text += letter }
    else if (inside) text += letter
    else if (letter === '{') { around.push(text.trim()); text = '' }
    else if (letter === '}') { end(); around.pop() }
    else if (letter === ';') end()
    else text += letter
  }
  return found
}

const layers = (value) => value.split(/,(?![^(]*\))/)
const blurred = (value) => layers(value).some((layer) => {
  const [, , blur] = layer.replace(/[\w-]+\([^)]*\)|#[\da-f]+|\b(inset|currentcolor|white|black|transparent)\b/gi, ' ').trim().split(/\s+/)
  return blur !== undefined && parseFloat(blur) !== 0
})
const LOOSE = /#[\da-f]{3,8}\b|\b(rgba?|hsla?|oklch|oklab|lab|lch|color)\(/i
const pixels = (size) => (/^[\d.]+(px|rem)$/.test(size) ? parseFloat(size) * (size.endsWith('rem') ? 16 : 1) : null)

// css: what may not stand in a declaration. code: what may not stand in a component. full: the value with every token looked up.
const RULES = {
  underline: { css: (d) => /underline/.test(d.value), code: /underline/i },
  ring: { css: (d) => /^outline(-color)?$/.test(d.name) && !/^(0|none)$|transparent/.test(d.value), code: /outline(Color|Width|Style)?:(?! *['"]?(0|none)\b)/ },
  'tick box': { css: (d) => d.name === 'accent-color', code: /checkbox/ },
  switch: { css: () => false, code: /role=["']switch["']/ },
  slider: { css: () => false, code: /type=["']range["']/ },
  'round shape': { css: (d) => /radius$|^--r-/.test(d.name) && /\b50%|\b9{3,}px|vmax|infinity/.test(d.value), code: /borderRadius: *['"](50%|9{3,}px)/ },
  shadow: { css: (d) => /^(box|text)-shadow$|^--cast/.test(d.name) && blurred(d.full) || /drop-shadow/.test(d.full), code: /(box|text)Shadow:/ },
  'glass blur': { css: (d) => /backdrop-filter$/.test(d.name), code: /backdropFilter/ },
  dashes: { css: (d) => /\b(dashed|dotted)\b/.test(d.value), code: /['"](dashed|dotted)/ },
  capitals: { css: (d) => /\buppercase\b|small-caps/.test(d.value), code: /textTransform/ },
  gradient: { css: (d) => /gradient\(/.test(d.full), code: /-gradient\(/ },
  'moves everything': { css: (d) => /^transition(-property)?$/.test(d.name) && layers(d.value).some((one) => /\ball\b/.test(one) || /^\s*[\d.]+m?s/.test(one)), code: /transition: *['"]all/ },
  'focus by mouse': { css: (d) => /:focus(?![-\w])/.test(d.where) && !/\binput\b/.test(d.where) && !(d.name === 'outline' && /none/.test(d.value)), code: /onFocus/ },
  'loose colour': { css: (d) => !d.name.startsWith('--') && LOOSE.test(d.value), code: /(color|background)\w*: *['"]#/i },
  'loose text size': { css: (d) => d.name === 'font-size' && !/^var\(--t-|^[\d.]+em$/.test(d.value), code: /fontSize/ },
  'text below 17 px': { css: (d) => d.name.startsWith('--t-') && !/^--t-(ight)/.test(d.name) && (pixels(d.value.replace(/^clamp\(([^,]+),.*/, '$1')) ?? 17) < 17, code: /(?!)/ },
  'loose time': { css: (d) => /^(transition|animation)$/.test(d.name) && /\d(ms|s)\b/.test(d.value), code: /(?!)/ },
  emoji: { css: (d) => /\p{Extended_Pictographic}/u.test(d.value), code: /\p{Extended_Pictographic}/u },
  'words of the old site': { css: () => false, code: /\b(specimen|foci|telemetry|calibrated|inference cascade|foliage)\b/i },
  'words of every site': { css: () => false, code: /\b(seamless|powerful|unlock|oops|insights|powered by)\b|Learn more|[a-z]!['"<]/i },
}

const sheets = read('**/*.css')
const pages = [...read('**/*.jsx'), ...read('words.js')].map(([file, code]) => [file, code.replace(/\/\*[^]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '$1')])
const tokens = new Map(sheets.flatMap(([, css]) => declarations(css)).filter((d) => d.name.startsWith('--')).map((d) => [d.name, d.value]))
const lookUp = (value, deep = 4) => (deep ? value.replace(/var\((--[\w-]+)[^()]*\)/g, (all, name) => (tokens.has(name) ? lookUp(tokens.get(name), deep - 1) : all)) : value)

// Windows high contrast takes our colours away, so there lines have to be drawn.
const inStyles = (css) => declarations(css).filter((d) => !/forced-colors/.test(d.where)).flatMap((d) => Object.entries(RULES)
  .filter(([, rule]) => rule.css({ ...d, full: lookUp(d.value) })).map(([name]) => ({ name, text: `${d.where} { ${d.name}: ${d.value} }` })))
const inCode = (code) => code.split('\n').flatMap((line) => Object.entries(RULES).filter(([, rule]) => rule.code.test(line)).map(([name]) => ({ name, text: line.trim() })))

const all = [...sheets.flatMap(([file, css]) => inStyles(css).map((one) => ({ file, ...one }))), ...pages.flatMap(([file, code]) => inCode(code).map((one) => ({ file, ...one })))]
const covers = ([name, file, words]) => (one) => one.name === name && one.file === file && one.text.includes(words)

describe('nothing generic', () => {
  it.each(Object.keys(RULES))('no %s', (name) => {
    const left = all.filter((one) => one.name === name && !ALLOWED.some((line) => covers(line)(one)))
    expect(left.map(({ file, text }) => `${file}: ${text.slice(0, 160)}`)).toEqual([])
  })
  it('has no exception that nothing needs any more', () => expect(ALLOWED.filter((line) => !all.some(covers(line)))).toEqual([]))
  it('uses no token that is not written down', () => {
    const used = sheets.flatMap(([, css]) => [...css.matchAll(/var\((--[\w-]+)/g)].map(([, name]) => name))
    expect(used.filter((name) => !tokens.has(name) && !['--level', '--letters', '--x', '--part', '--longest', '--all', '--gaps'].includes(name))).toEqual([]) // these come from the reading, the name of the illness, the finger and the names of the crops
  })
})

describe('the test itself', () => {
  it('reads every stylesheet and every page', () => { expect(sheets.length).toBeGreaterThan(2); expect(pages.length).toBeGreaterThan(8) })
  it.each([
    ['underline', 'a:hover{text-decoration:underline}', 'textDecoration: "underline"'],
    ['ring', '.b:focus-visible{outline:3px solid var(--night)}', '<b style={{ outline: \'3px solid\' }}>'],
    ['tick box', 'input{accent-color:blue}', '<input type="checkbox" />'],
    ['round shape', '@media (min-width:1px){.b{border-radius:50%}}', '<i style={{ borderRadius: \'50%\' }} />'],
    ['shadow', '.b{box-shadow:0 0 0 1px rgb(0 0 0/.1),0 12px 34px rgb(18, 22, 29, .12)}', '<b style={{ boxShadow: x }}>'],
    ['glass blur', '.b{-webkit-backdrop-filter:blur(8px)}', '<b style={{ backdropFilter: x }}>'],
    ['dashes', '.b{border:1px dashed red}', "<b style={{ border: 'dashed' }}>"],
    ['capitals', '.b{text-transform:uppercase}', '<b style={{ textTransform: x }}>'],
    ['gradient', '.b{background:linear-gradient(red,blue)}', "background: 'linear-gradient(red, blue)'"],
    ['moves everything', '.b{transition:.2s ease}', '<b style={{ transition: \'all 1s\' }}>'],
    ['focus by mouse', '.b:focus{color:red}', '<b onFocus={x}>'],
    ['loose colour', '.b{color:#fff}', "color: '#fff'"],
    ['loose text size', '.b{font-size:13px}', 'fontSize: 13'],
    ['emoji', '.b::before{content:"🌿"}', '<b>🌿 Leaf</b>'],
  ])('finds %s', (name, css, code) => {
    expect(inStyles(css).map((one) => one.name)).toContain(name)
    expect(inCode(code).map((one) => one.name)).toContain(name)
  })
  it('finds small text', () => expect(inStyles(':root{--t-tiny:1rem}').map((one) => one.name)).toEqual(['text below 17 px']))
  it('finds old and empty words', () => expect(inCode("a: 'Calibrated specimen'\nb: 'Seamless!'").map((one) => one.name)).toEqual(['words of the old site', 'words of every site']))
  it('leaves alone what the look asks for', () => {
    expect(inStyles(':focus-visible{outline:2px solid transparent}.b:focus-visible{background:var(--night)}.b{transition:scale var(--press) var(--out);box-shadow:inset 0 0 0 .25rem var(--night)}.e input:focus{color:var(--milk)}')).toEqual([])
    expect(inCode("go: 'Take a photo'")).toEqual([])
  })
})
