import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { useEffect, useRef, useState } from 'react'
import { cover, createEngine } from './engine.js'
import { JOBS, MENU, PEEK, SCENES } from './jobs.js'
import { wantsSimple, watchSpeed } from './version.js'

gsap.registerPlugin(useGSAP)

const TALL = '(max-aspect-ratio: 4/5)'
const pictures = new Map(), ready = new Set()
function load(url) {
  if (!pictures.has(url)) {
    const picture = new Image()
    picture.src = url
    pictures.set(url, picture.decode().then(() => { ready.add(url); return picture }, (problem) => { pictures.delete(url); throw problem }))
  }
  return pictures.get(url)
}
// Who works with the keyboard goes from page to page quickly, so there the next page is simply there.
let byKeys = false
if (typeof window !== 'undefined') {
  addEventListener('keydown', () => { byKeys = true }, true)
  addEventListener('pointerdown', () => { byKeys = false }, true)
}
const urlOf = (scene) => (matchMedia(TALL).matches ? SCENES[scene].tall : SCENES[scene].wide)
const loadScene = async (scene) => ({ picture: await load(urlOf(scene)), at: SCENES[scene].at })
const loadPeek = async () => ({ picture: await load(PEEK.picture), at: [0.5, 0.5] })

// The scene, the glass in front of it, and the movement from one place to the next.
// place: { id, scene, job, ink }. level: water in the pane, 0 to 100.
export function Stage({ place, level = 0, children }) {
  const stage = useRef(null), canvas = useRef(null), first = useRef(true)
  const [version, setVersion] = useState('simple')
  const now = useRef({ place, level })
  now.current = { place, level }
  // What GSAP moves. It lives outside React, because it changes with every frame.
  const world = useRef({ g: { visible: 0, inner: 0, ripple: 0, press: 1, dpr: 2 }, base: null, within: null, engine: null, move: null }).current

  const boxOf = (one) => { const r = one.getBoundingClientRect(); return { cx: r.x + r.width / 2, cy: r.y + r.height / 2, hw: r.width / 2, hh: r.height / 2 } }
  const cornerOf = (one, box) => { const said = getComputedStyle(one).borderTopLeftRadius; return Math.min(said.endsWith('%') ? Infinity : parseFloat(said), box.hw, box.hh) }

  function aim() {
    const main = stage.current.querySelector('[data-glass=main]'), job = JOBS[now.current.place.job]
    if (!main || !job) return null
    const box = boxOf(main), { tint, ...rest } = job, look = { lx: 0, ly: 0 }
    if (now.current.place.job === 'window' && world.peek) {
      const [x, y, w, h] = cover(world.peek.picture, canvas.current.clientWidth, canvas.current.clientHeight)
      look.lx = x + w * PEEK.drop[0] - (box.cx + box.hw * 0.56)
      look.ly = y + h * PEEK.drop[1] - box.cy
    }
    return { visible: 1, ...box, r: cornerOf(main, box), ...rest, ...look, t0: tint[0], t1: tint[1], t2: tint[2], t3: tint[3], water: job === JOBS.water ? Math.max(now.current.level / 100, 0.0001) : 0 }
  }

  function draw() {
    const { g, engine, base, within } = world
    if (!engine || !base) return
    const glasses = [{ ...g, hw: g.hw * g.press, hh: g.hh * g.press, tint: [g.t0, g.t1, g.t2, g.t3] }]
    const menu = stage.current.querySelector('[data-glass=menu]')
    if (menu) { const box = boxOf(menu); glasses.push({ ...box, r: cornerOf(menu, box), bevel: 22, bend: 50, frost: 4, tint: MENU[world.ink ?? now.current.place.ink] }) }
    if (g.visible <= 0.003) glasses[0] = null
    engine.draw({ width: canvas.current.clientWidth, height: canvas.current.clientHeight, dpr: Math.min(devicePixelRatio, g.dpr), a: base, b: within ?? base, inner: g.inner, look: [g.lx ?? 0, g.ly ?? 0], fog: g.fog, ripple: g.ripple, time: performance.now() / 1000 % 600, glasses })
  }
  const showLevel = (part) => stage.current?.style.setProperty('--level', `${(part * 100).toFixed(2)}%`)

  // No movement: the first picture, a new size, and for people who want less of it.
  function settle() {
    world.move?.kill()
    world.move = null
    world.ink = now.current.place.ink
    Object.assign(world.g, { visible: 0, inner: now.current.place.job === 'window' ? 1 : 0, ripple: 0, press: 1 }, aim())
    showLevel(now.current.level / 100)
    draw()
  }

  async function bring() {
    const { scene, id } = now.current.place
    const [base, peek] = await Promise.all([loadScene(scene), loadPeek(), document.fonts.ready])
    if (now.current.place.id !== id) return bring()
    world.peek = peek
    world.base = base
    world.within = now.current.place.job === 'window' ? peek : base
    settle()
  }

  const less = () => matchMedia('(prefers-reduced-motion: reduce)').matches

  // A new water level while the page stays the same.
  function follow() {
    const { g, engine } = world, water = aim()?.water ?? 0
    if (!engine || !world.base || less()) { if (engine && world.base) settle(); else showLevel(now.current.level / 100); return }
    if (Math.abs(g.water - water) < 0.001) return
    gsap.to(g, { water, duration: 0.8, ease: 'power2.out', overwrite: true, onUpdate() { draw(); showLevel(g.water) } })
  }

  function giveUp() { world.engine?.end(); world.engine = null; world.move?.progress(1); setVersion('simple') }

  useEffect(() => {
    let gone = false
    showLevel(now.current.level / 100)
    // The page is longer than the screen, or it moved: the menu becomes solid, and the glass goes with its words.
    const fit = () => {
      stage.current.toggleAttribute('data-scrolls', document.documentElement.scrollHeight > innerHeight + 1)
      const menu = stage.current.querySelector('[data-glass=menu]')
      stage.current.toggleAttribute('data-wraps', menu.scrollHeight > 1.5 * parseFloat(getComputedStyle(menu).minHeight))
      if (!world.base || world.move?.isActive()) return
      const goal = aim()
      if (goal) for (const one of ['cx', 'cy', 'hw', 'hh', 'r', 'lx', 'ly']) world.g[one] = goal[one]
      draw()
    }
    const sizes = new ResizeObserver(fit)
    sizes.observe(stage.current)
    addEventListener('scroll', fit, { passive: true })
    // A pressed button gets smaller, and the glass that it is made of with it.
    const press = () => gsap.to({}, { duration: 0.2, onUpdate: fit })
    const presses = ['pointerdown', 'pointerup', 'pointercancel']
    presses.forEach((one) => addEventListener(one, press))
    const stop = () => { gone = true; sizes.disconnect(); removeEventListener('scroll', fit); presses.forEach((one) => removeEventListener(one, press)) }
    if (wantsSimple()) return stop
    world.engine = createEngine(canvas.current)
    if (!world.engine) return stop
    world.speed = watchSpeed()
    bring().then(() => {
      if (gone) return
      setVersion('full')
      const later = window.requestIdleCallback ?? ((run) => setTimeout(run, 1500))
      later(() => Object.keys(SCENES).forEach((scene) => loadScene(scene).catch(() => {})))
    }, giveUp)
    const lost = (event) => { event.preventDefault(); giveUp() }
    const resize = () => { if (world.engine) bring().catch(giveUp) }
    canvas.current.addEventListener('webglcontextlost', lost)
    addEventListener('resize', resize)
    return () => { stop(); removeEventListener('resize', resize); world.engine?.end(); world.engine = null }
  }, [])

  useGSAP(() => {
    if (first.current) { first.current = false; return }
    const { g, engine } = world, stageNow = stage.current, job = place.job
    world.move?.kill()
    gsap.killTweensOf(g)
    delete stageNow.dataset.moving
    scrollTo(0, 0)
    // Nobody waits for a movement: when the next picture is not here yet, the words are simply there.
    if (!engine || !world.base || less() || byKeys || !ready.has(urlOf(place.scene))) { world.ink = place.ink; if (engine) bring().catch(giveUp); else showLevel(level / 100); return }

    const width = canvas.current.clientWidth, height = canvas.current.clientHeight, round = Math.hypot(width, height) * 0.62
    const lead = stageNow.querySelector('[data-lead]'), rest = [...stageNow.querySelectorAll('[data-sup]')]
    gsap.set([lead, ...rest].filter(Boolean), { opacity: 0 })
    stageNow.dataset.moving = ''
    world.speed.rest()
    // A page without its own glass had none to open, so the glass comes out of the menu.
    if (g.visible < 0.01) Object.assign(g, boxOf(stageNow.querySelector('[data-glass=menu]')), { visible: 1, r: 30, zoom: 1, frost: 4, bend: 50, bevel: 22, drop: 0, fog: 0, t0: 1, t1: 1, t2: 1, t3: 0.5, water: 0, inner: 0, lx: 0, ly: 0 })

    const move = world.move = gsap.timeline({ defaults: { ease: 'power3.out' }, paused: true, onUpdate() {
      draw()
      if (job === 'water') showLevel(g.water)
      const said = world.speed.frame(performance.now())
      if (said === 'smaller') g.dpr = 1
      if (said === 'simple') giveUp()
    }, onComplete() { delete stageNow.dataset.moving; follow() } })
    let next
    move.to(g, { press: 0.965, duration: 0.1 }, 0).to(g, { press: 1, duration: 0.25 }, 0.1)
    // The next place appears inside the glass,
    let open = 0.08
    if (g.inner > 0.01) { move.to(g, { inner: 0, duration: 0.14, ease: 'none' }, 0); open = 0.14 }
    move.call(() => { world.within = next }, null, open).to(g, { inner: 1, lx: 0, ly: 0, duration: 0.24, ease: 'none' }, open + 0.001)
    // the glass opens until it is the whole page,
    move.to(g, { cx: width / 2, cy: height / 2, hw: round, hh: round, r: round, zoom: 1, drop: 0, frost: 0, fog: 0, water: 0, t3: 0, bend: 60, bevel: 90, duration: 0.62, ease: 'power3.in' }, open)
    move.addLabel('there').call(() => { world.base = next; world.within = job === 'window' ? world.peek : next; world.ink = place.ink; g.inner = 0; delete stageNow.dataset.moving }, null, 'there')
    // and gathers again as the thing that this place needs.
    const goal = aim()
    if (goal) {
      move.to(g, { ...goal, water: goal.water ? 0.0001 : 0, duration: 0.78, ease: 'expo.out' }, 'there+=0.001')
      if (job === 'window') move.to(g, { inner: 1, duration: 0.5 }, 'there+=0.12')
      if (goal.water) move.to(g, { water: () => Math.max(now.current.level / 100, 0.0001), duration: 0.85, ease: 'power2.out' }, 'there+=0.22').set(g, { ripple: 1 }, 'there+=0.22').to(g, { ripple: 0, duration: 1.4, ease: 'power1.out' }, 'there+=0.9')
    } else move.to(g, { visible: 0, duration: 0.4 }, 'there+=0.001')
    if (lead) move.fromTo(lead, { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.55, clearProps: 'all' }, 'there+=0.1')
    rest.forEach((one, i) => move.fromTo(one, { opacity: 0, y: 9 }, { opacity: 1, y: 0, duration: 0.45, clearProps: 'all' }, `there+=${0.18 + 0.15 * (1 - 0.6 ** i)}`))

    loadScene(place.scene).then((scene) => { if (world.move === move) { next = scene; move.play() } }, giveUp)
  }, { dependencies: [place.id], scope: stage })

  // A new reading while the page is open. During a movement the end of it looks after this.
  useGSAP(() => { if (!world.move?.isActive()) follow() }, { dependencies: [level], scope: stage })

  const { wide, tall, at } = SCENES[place.scene]
  return (
    <div className="stage" ref={stage} data-ink={place.ink} data-version={version}>
      <picture key={place.scene}>
        <source media={TALL} srcSet={tall} />
        <img className="scene" src={wide} alt="" fetchPriority="high" style={{ objectPosition: `${at[0] * 100}% ${at[1] * 100}%` }} />
      </picture>
      <canvas ref={canvas} aria-hidden="true" />
      {children}
    </div>
  )
}
