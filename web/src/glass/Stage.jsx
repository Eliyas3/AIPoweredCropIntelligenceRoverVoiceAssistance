import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createEngine } from './engine.js'
import { lay, paintGround, paintLens } from './ground.js'
import { ACTION, JOBS, LOOKS_INSIDE, MENU, PEEK, SCENES } from './jobs.js'
import { Morning } from './Morning.jsx'
import { isSlow, wantsSimple, watchSpeed } from './version.js'
import { createWind } from './wind.js'

// The first page does not move, so what moves the others comes after it. Without it the next page is simply there.
let gsap
const loadMotion = () => import('gsap').then((file) => { gsap = file.default })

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
const shape = () => (matchMedia(TALL).matches ? 'tall' : 'wide')
const urlOf = (scene) => SCENES[scene][shape()]
async function loadScene(scene) {
  const { at, air } = SCENES[scene], side = shape()
  const [picture, map] = await Promise.all([load(urlOf(scene)), air[side] && load(air[side]).catch(() => null)]) // without its map only the light moves
  return { picture, at, air: { map, wind: [air.horizon[side], air.shade, air.mist] } }
}
const isReady = ({ scene, photo }) => (scene === 'leaf' ? photo !== undefined || ready.has(PEEK) : ready.has(urlOf(scene)))
const loadPeek = async () => ({ picture: await load(PEEK), at: [0.5, 0.5] })

// The scene, the glass in front of it, and the movement from one place to the next.
// place: { id, scene, job, ink, photo }. level: water in the pane, 0 to 100.
// photo: only for the scene 'leaf': { key, picture, width, height, focus }, null for none, undefined for the leaf of the start button.
export function Stage({ place, level = 0, children }) {
  const stage = useRef(null), canvas = useRef(null), ground = useRef(null), first = useRef(true)
  const [version, setVersion] = useState('simple')
  const now = useRef({ place, level })
  now.current = { place, level }
  // What GSAP moves. It lives outside React, because it changes with every frame.
  const world = useRef({ g: { visible: 0, inner: 0, ripple: 0, press: 1, dpr: 2, action: 1, water: 0 }, base: null, within: null, engine: null, move: null, scene: place.scene, look: [0, 0], blown: 1 }).current

  const boxOf = (one) => { const r = one.getBoundingClientRect(); return { cx: r.x + r.width / 2, cy: r.y + r.height / 2, hw: r.width / 2, hh: r.height / 2 } }
  const cornerOf = (one, box) => { const said = getComputedStyle(one).borderTopLeftRadius; return Math.min(said.endsWith('%') ? Infinity : parseFloat(said), box.hw, box.hh) }

  // The person's photo in the free place of the page, and the drop on the part that matters.
  function paint() {
    const { photo } = now.current.place, picture = photo === undefined ? world.peek?.picture : photo?.picture
    const spot = stage.current.querySelector('[data-photo]'), page = stage.current.getBoundingClientRect(), box = spot?.getBoundingClientRect(), drop = stage.current.querySelector('.drop')
    const size = drop?.offsetWidth ?? 0, dpr = Math.min(devicePixelRatio, 2, 4000 / page.height)
    const sign = [photo === undefined ? Boolean(picture) : photo?.key, now.current.place.job, page.width, page.height, box?.x, box && box.y - page.y, box?.width, box?.height, size, dpr].join()
    if (sign === world.sign) return
    world.sign = sign
    world.engine?.forget(ground.current)
    const colour = getComputedStyle(stage.current).getPropertyValue('--leaf')
    if (!picture || !box) return paintGround(ground.current, { width: 2, height: 2, dpr: 1, colour })
    // Whole pixels, or a thin line stays where the photo begins.
    const x = Math.round(box.x - page.x), y = Math.round(box.y - page.y), hole = { x, y, w: Math.round(box.right - page.x) - x, h: Math.round(box.bottom - page.y) - y }
    const wide = hole.x > 1, top = hole.y > 1, bottom = hole.y + hole.h < page.height - 1
    const fade = [top ? Math.min(hole.h * 0.22, 96) : 0, 0, bottom ? Math.min(hole.h * 0.22, 96) : 0, wide ? hole.w * 0.34 : 0]
    const over = wide ? stage.current.querySelector('header').offsetHeight : fade[0] * 0.4, left = fade[3] * 0.5
    const safe = { x: hole.x + left + 12, y: hole.y + over + 8, w: hole.w - left - 24, h: Math.min(hole.h, innerHeight) - over - fade[2] * 0.4 - (wide ? 32 : 8) }
    const seen = { width: picture.naturalWidth || picture.width, height: picture.naturalHeight || picture.height }
    const put = lay({ photo: seen, hole, safe, focus: photo?.focus, size, reach: size / JOBS.drop.zoom })
    paintGround(ground.current, { width: page.width, height: page.height, dpr, colour, photo: picture, place: put, hole, fade })
    world.look = put.look
    world.blown = put.w / seen.width
    if (!drop) return
    drop.style.left = `${put.drop[0] - hole.x - size / 2}px`
    drop.style.top = `${put.drop[1] - hole.y - size / 2}px`
    const cloudy = now.current.place.job === 'cloudy'
    paintLens(drop.querySelector('canvas'), ground.current, { dpr, drop: put.drop, look: put.look, size, zoom: zoomOf(), cloudy })
  }
  // A small photo is already blown up, so the drop makes it a little less larger.
  const zoomOf = () => { const { zoom } = JOBS[now.current.place.job] ?? { zoom: 1 }; return world.blown > 2 ? 1 + (zoom - 1) * 0.65 : zoom }
  // Kept with its own size, because it is still seen inside the glass when the next page is already there.
  function leaf() {
    paint()
    const { width, height } = stage.current.getBoundingClientRect()
    return { picture: ground.current, leaf: true, place: () => [0, world.scene === 'leaf' ? stage.current.getBoundingClientRect().y : 0, width, Math.max(height, innerHeight)] }
  }
  function swap(next) {
    if (world.base?.leaf && world.base.picture !== next.picture) world.engine?.forget(world.base.picture)
    world.base = next
    world.wind?.wake()
  }
  const bringScene = async (scene) => { if (scene !== 'leaf') return loadScene(scene); if (now.current.place.photo === undefined) world.peek ??= await loadPeek(); return leaf() }

  function aim() {
    const main = stage.current.querySelector('[data-glass=main]'), job = JOBS[now.current.place.job]
    if (!main || !job) return null
    const box = boxOf(main), { tint, ...rest } = job, look = { lx: 0, ly: 0 }
    if (main.matches('.drop')) { [look.lx, look.ly] = world.look; rest.zoom = zoomOf() }
    return { visible: 1, ...box, r: cornerOf(main, box), ...rest, ...look, t0: tint[0], t1: tint[1], t2: tint[2], t3: tint[3], water: job === JOBS.water ? Math.max(now.current.level / 100, 0.0001) : 0 }
  }

  function draw(part = 1) {
    const { g, engine, base, within } = world
    if (!engine || !base) return
    const glasses = [{ ...g, hw: g.hw * g.press, hh: g.hh * g.press, tint: [g.t0, g.t1, g.t2, g.t3] }]
    const menu = stage.current.querySelector('[data-glass=menu]')
    if (menu) { const box = boxOf(menu); glasses.push({ ...box, r: cornerOf(menu, box), bevel: 22, bend: 50, frost: 4, tint: MENU[world.ink ?? now.current.place.ink] }) }
    const action = stage.current.querySelector('[data-glass=action]')
    if (action && g.action > 0.003) { const box = boxOf(action); glasses.push({ ...box, visible: g.action, r: cornerOf(action, box), bevel: 24, bend: 40, frost: 5, tint: ACTION }) }
    if (g.visible <= 0.003) glasses[0] = null
    engine.draw({ width: canvas.current.clientWidth, height: canvas.current.clientHeight, dpr: Math.min(devicePixelRatio, g.dpr), a: base, b: within ?? base, inner: g.inner, look: [g.lx ?? 0, g.ly ?? 0], fog: g.fog, ripple: g.ripple, time: performance.now() / 1000 % 600, air: world.wind?.time ?? 0, part, glasses })
  }
  const showLevel = (part) => stage.current?.style.setProperty('--level', `${(part * 100).toFixed(2)}%`)

  // The words rise, the title first. They are looked up only now: a camera may have started meanwhile and changed them.
  function say(move, at) {
    const all = [...stage.current.querySelectorAll('[data-lead], [data-sup]')], lead = all.find((one) => one.hasAttribute('data-lead'))
    const words = gsap.timeline({ defaults: { ease: 'power3.out', duration: 0.45 }, onComplete: () => gsap.set(all, { clearProps: 'all' }) })
    gsap.set(all, { opacity: 0 }) // each one waits for its turn
    if (lead) words.fromTo(lead, { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.55 }, 0.1)
    // A button of glass is carried by its glass.
    all.filter((one) => one !== lead).forEach((one, i) => words.fromTo(one, { opacity: 0, y: one.dataset.glass ? 0 : 9 }, { opacity: 1, y: 0 }, 0.18 + 0.15 * (1 - 0.6 ** i)))
    move.add(words, at)
    delete stage.current.dataset.moving
    delete stage.current.dataset.before
  }

  // Ends a movement in the middle. What it had not shown yet is simply there.
  function still() {
    if (!world.move) return
    world.move.kill()
    world.move = null
    gsap.set(stage.current.querySelectorAll('[data-lead], [data-sup]'), { clearProps: 'all' })
    delete stage.current.dataset.moving
    delete stage.current.dataset.before
  }

  // No movement: the first picture, a new size, and for people who want less of it.
  function settle() {
    still()
    world.ink = now.current.place.ink
    Object.assign(world.g, { visible: 0, inner: LOOKS_INSIDE.includes(now.current.place.job) ? 1 : 0, ripple: 0, press: 1, action: 1 }, aim())
    showLevel(now.current.level / 100)
    draw()
  }

  async function bring() {
    const { scene, id } = now.current.place
    const [base] = await Promise.all([bringScene(scene), document.fonts.ready])
    if (now.current.place.id !== id) return bring()
    swap(base)
    world.within = base
    settle()
  }

  // Also true while the movement waits for its picture. Until it is over, nobody else moves the glass.
  const moving = () => Boolean(world.move) && world.move.progress() < 1
  const less = () => matchMedia('(prefers-reduced-motion: reduce)').matches

  // How long the graphics chip needs for one more picture. To wait for it takes time too, so that part is taken away again.
  function cost() {
    const time = (count, part) => { const from = performance.now(); for (let i = 0; i < count; i++) draw(part); world.engine.finish(); return performance.now() - from }
    // A thin strip first, so that a weak device is not kept busy only to find out that it is weak.
    time(1, 1 / 32)
    if (time(1, 1 / 32) > 12) { draw(); return Infinity }
    const one = time(1)
    return one > 40 ? one : (time(4) - one) / 3
  }

  // A new water level while the page stays the same.
  function follow() {
    const { g, engine } = world, water = aim()?.water ?? 0
    if (!engine || !world.base || !gsap || less()) { if (engine && world.base) settle(); else showLevel(now.current.level / 100); return }
    if (Math.abs(g.water - water) < 0.001) return
    gsap.to(g, { water, duration: 0.8, ease: 'power2.out', overwrite: true, onUpdate() { draw(); showLevel(g.water) } })
  }

  // The free place for the photo can change its size while the page keeps its own.
  function watch() {
    world.sizes?.disconnect()
    for (const one of [stage.current, stage.current.querySelector('[data-photo]')]) if (one) world.sizes?.observe(one)
  }

  function giveUp() { world.wind?.end(); world.engine?.end(); world.engine = null; still(); showLevel(now.current.level / 100); setVersion('simple') }

  useEffect(() => {
    let gone = false
    showLevel(now.current.level / 100)
    // The page is longer than the screen, or it moved: the menu becomes solid, and the glass goes with its words.
    const fit = () => {
      stage.current.toggleAttribute('data-scrolls', document.documentElement.scrollHeight > innerHeight + 1)
      stage.current.toggleAttribute('data-moved', scrollY > 8)
      const menu = stage.current.querySelector('[data-glass=menu]')
      stage.current.toggleAttribute('data-wraps', menu.scrollHeight > 1.5 * parseFloat(getComputedStyle(menu).minHeight))
      if (moving()) return
      if (now.current.place.scene === 'leaf') { const next = leaf(); if (world.base) world.base = world.within = next }
      if (!world.base) return
      const goal = aim()
      if (goal) for (const one of ['cx', 'cy', 'hw', 'hh', 'r', 'lx', 'ly']) world.g[one] = goal[one]
      draw()
    }
    world.fit = fit // also after a movement, because the page may have grown meanwhile
    const sizes = world.sizes = new ResizeObserver(fit)
    watch()
    addEventListener('scroll', fit, { passive: true })
    // A pressed button gets smaller, and the glass that it is made of with it.
    const press = () => (gsap ? gsap.to({}, { duration: 0.2, onUpdate: fit }) : fit())
    const presses = ['pointerdown', 'pointerup', 'pointercancel']
    presses.forEach((one) => addEventListener(one, press))
    const stop = () => { sizes.disconnect(); removeEventListener('scroll', fit); presses.forEach((one) => removeEventListener(one, press)) }
    const resize = () => { if (world.engine) bring().catch(giveUp); else fit() }
    addEventListener('resize', resize)
    const touches = ['pointermove', 'pointerdown', 'keydown', 'scroll'], touch = () => world.wind?.touch()
    touches.forEach((one) => addEventListener(one, touch, { passive: true }))
    const lost = (event) => { event.preventDefault(); giveUp() }
    const end = () => { gone = true; stop(); removeEventListener('resize', resize); touches.forEach((one) => removeEventListener(one, touch)); world.wind?.end(); world.move?.kill(); world.engine?.end(); world.engine = null }
    function begin() {
      if (gone) return
      world.engine = wantsSimple() ? null : createEngine(canvas.current)
      if (!world.engine) { bringScene(now.current.place.scene).catch(() => {}); return }
      world.speed = watchSpeed()
      canvas.current.addEventListener('webglcontextlost', lost)
      bring().then(() => {
        if (gone) return
        setVersion('full')
        // Everything for the next pages, when there is nothing else to do. A slow connection keeps it for what the person wants now.
        const later = window.requestIdleCallback ?? ((run) => setTimeout(run, 1500))
        // Not before the first picture is really there: to measure the device would have to wait for it.
        setTimeout(() => later(() => {
          if (gone || !world.engine) return
          world.wind = createWind({ blows: () => world.engine && scrollY < innerHeight && world.base?.air, busy: moving, draw, cost, less, watch: watchSpeed({ limit: 50, frames: 8 }) })
          world.wind.wake()
        }), 1500)
        if (!isSlow()) later(() => [loadPeek().then((peek) => { world.peek ??= peek }), ...Object.keys(SCENES).map(loadScene), less() || loadMotion()].forEach((one) => one.catch?.(() => {})))
      }, giveUp)
    }
    // The words are painted first. To build the glass keeps a slow phone busy for a moment.
    requestAnimationFrame(() => setTimeout(begin))
    return end
  }, [])

  useLayoutEffect(() => {
    if (first.current) { first.current = false; return }
    const { g, engine } = world, stageNow = stage.current, job = place.job, sameLeaf = world.scene === 'leaf' && place.scene === 'leaf'
    world.scene = place.scene
    if (place.scene !== 'leaf') world.sign = null
    still()
    gsap?.killTweensOf(g)
    scrollTo(0, 0)
    watch()
    // Nobody waits for a movement: when the next picture is not here yet, the words are simply there.
    if (!engine || !world.base || !gsap || less() || byKeys || !isReady(place)) {
      world.ink = place.ink
      if (engine) bring().catch(giveUp)
      else { showLevel(level / 100); bringScene(place.scene).catch(() => {}) }
      return
    }
    // The photo stays where it is, and the drop falls on it.
    if (sameLeaf) {
      world.base = world.within = leaf()
      settle()
      const goal = aim()
      if (!goal) return
      world.move = gsap.timeline({ defaults: { ease: 'expo.out' }, onUpdate: draw })
        .fromTo(g, { visible: 0, hw: goal.hw * 0.4, hh: goal.hh * 0.4, cy: goal.cy - goal.hh * 0.35 }, { visible: 1, hw: goal.hw, hh: goal.hh, cy: goal.cy, duration: 0.75 }, 0)
      say(world.move, 0)
      return
    }

    const width = canvas.current.clientWidth, height = canvas.current.clientHeight, round = Math.hypot(width, height) * 0.62
    // Until the glass is open the new words are hidden, and the menu keeps the colour of the page that is still behind it.
    stageNow.dataset.moving = ''
    if (world.ink) stageNow.dataset.before = world.ink
    g.action = 0
    world.speed.rest()
    // A page without its own glass had none to open, so the glass comes out of the menu.
    if (g.visible < 0.01) Object.assign(g, boxOf(stageNow.querySelector('[data-glass=menu]')), { visible: 1, r: 30, zoom: 1, frost: 4, bend: 50, bevel: 22, drop: 0, fog: 0, t0: 1, t1: 1, t2: 1, t3: 0.5, water: 0, inner: 0, lx: 0, ly: 0 })

    const move = world.move = gsap.timeline({ defaults: { ease: 'power3.out' }, paused: true, onUpdate() {
      draw()
      if (job === 'water') showLevel(g.water)
      const said = world.speed.frame(performance.now())
      if (said === 'smaller') g.dpr = 1
      if (said === 'simple') giveUp()
    }, onComplete() { follow(); world.fit?.() } })
    let next
    move.to(g, { press: 0.965, duration: 0.1 }, 0).to(g, { press: 1, duration: 0.25 }, 0.1)
    // The next place appears inside the glass,
    let open = 0.08
    if (g.inner > 0.01) { move.to(g, { inner: 0, duration: 0.14, ease: 'none' }, 0); open = 0.14 }
    move.call(() => { world.within = next }, null, open).to(g, { inner: 1, lx: 0, ly: 0, duration: 0.24, ease: 'none' }, open + 0.001)
    // the glass opens until it is the whole page,
    move.to(g, { cx: width / 2, cy: height / 2, hw: round, hh: round, r: round, zoom: 1, drop: 0, frost: 0, fog: 0, water: 0, t3: 0, bend: 60, bevel: 90, duration: 0.52, ease: 'power1.in' }, open)
    move.addLabel('there').call(() => { swap(next); world.within = next; world.ink = place.ink; g.inner = 1; say(move, 'there') }, null, 'there')
    // and gathers again as the thing that this place needs.
    if (place.scene === 'leaf') paint()
    const goal = aim()
    move.to(g, { action: 1, duration: 0.4 }, 'there+=0.25')
    if (goal) {
      move.to(g, { ...goal, water: goal.water ? 0.0001 : 0, duration: 0.78, ease: 'expo.out' }, 'there+=0.001')
      if (goal.water) move.to(g, { water: () => Math.max(now.current.level / 100, 0.0001), duration: 0.85, ease: 'power2.out' }, 'there+=0.22').set(g, { ripple: 1 }, 'there+=0.22').to(g, { ripple: 0, duration: 1.4, ease: 'power1.out' }, 'there+=0.9')
    } else move.to(g, { visible: 0, duration: 0.4 }, 'there+=0.001')
    bringScene(place.scene).then((scene) => { if (world.move === move) { next = scene; move.play() } }, giveUp)
  }, [place.id])

  // A new reading while the page is open. During a movement the end of it looks after this.
  useLayoutEffect(() => { if (!moving()) follow() }, [level])

  const scene = SCENES[place.scene]
  return (
    <div className="stage" ref={stage} data-scene={place.scene} data-ink={place.ink} data-version={version}>
      {scene ? (
        <picture key={place.scene}>
          <source media={TALL} srcSet={scene.tall} />
          <img className="scene" src={scene.wide} alt="" fetchPriority="high" style={{ objectPosition: `${scene.at[0] * 100}% ${scene.at[1] * 100}%` }} />
        </picture>
      ) : <canvas key="leaf" className="ground" ref={ground} aria-hidden="true" />}
      <canvas className="glass" ref={canvas} aria-hidden="true" />
      <Morning on={place.id === 'start' && version === 'full'} />
      {children}
    </div>
  )
}
