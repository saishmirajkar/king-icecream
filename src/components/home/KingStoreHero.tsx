"use client"

import { useEffect, useRef } from "react"
import { ArrowRight, ChevronDown, MapPin } from "lucide-react"

// ─────────────────────────────────────────────────────────────
// KING ICE CREAM — scroll-locked "store doors opening" hero
//
// Same interaction model as the reference MetroHero (scroll-locked
// scrub), but instead of seeking a video, scroll input drives the
// King Ice Cream storefront artwork:
//
//   0.00 – 0.45  camera eases toward the store, the glass doors swing in
//                and the King logo lights up, centred on the wall inside
//   0.30 – 0.92  camera glides through the doorway at an even pace
//   0.55 – 1.00  the parlour dissolves in around you, its centre arch
//                lined up with the arch seen through the door, then
//                settles; headline + CTAs fade in
//
// The storefront is alive before anyone scrolls: a small WebGL shader
// sways the flowers and trees and ripples the sea (driven by a wind
// mask), petals drift down and the lanterns flicker. Without WebGL the
// same artwork shows as a still image.
//
// While the hero is at the top of the viewport the page is locked and
// wheel / touch / keyboard input only scrubs the animation (forward and
// backward). Once the reveal is finished and the user keeps scrolling
// down, the page unlocks and continues normally; scrolling back up to
// the top re-locks it and plays the scene in reverse.
// ─────────────────────────────────────────────────────────────

export interface KingHeroProducts {
  /** Front and centre inside the parlour (a tub works best). */
  hero: string
  /** Bars standing either side of the hero. */
  heroLeft: string
  heroRight: string
  /** Tubs and bars for the parlour shelves. */
  tubs: string[]
  bars: string[]
}

export interface KingStoreAssets {
  /** Storefront artwork with the door leaves painted out (2000 × 1116). */
  storefront: string
  /** The two door leaves, cut out at their exact place in the artwork. */
  doorLeft: string
  doorRight: string
  /** Wind mask (half size): red = foliage that sways, green = sea that ripples. */
  windMask: string
  /** King logo, shown on the arch inside the store and in the parlour. */
  logo: string
}

export interface KingStoreHeroProps {
  /** Intro title shown in front of the store (fades out on scroll). */
  title?: string
  /** Label above the animated arrow at the bottom. */
  scrollHint?: string
  /** Gold lettering on the teal fascia, left and right of the sign. `false` hides it. */
  tagline?: [string, string] | false
  /** Final reveal copy, shown once you are inside the parlour. */
  eyebrow?: string
  headline?: string
  /** A word in the headline drawn as outline lettering, like the website hero. */
  headlineAccent?: string
  subheadline?: string
  primaryCta?: { label: string; href: string } | false
  secondaryCta?: { label: string; href: string } | false
  /** Product photos (transparent PNG/WebP) used inside the parlour. */
  products?: Partial<KingHeroProducts>
  /** Storefront artwork layers. */
  assets?: Partial<KingStoreAssets>
  /** Words for the ticker band across the top of the ending frame. `false` hides it. */
  ticker?: string[] | false
  /** Round sticker on the hero display. `false` hides it. */
  badge?: string | false
  /** Total input distance (px) needed to scrub the full scene. */
  scrubDistance?: number
  /** Show a small "Skip intro" button while the intro is playing. */
  showSkip?: boolean
  className?: string
  style?: React.CSSProperties
}

export const DEFAULT_PRODUCTS: KingHeroProducts = {
  hero: "/images/store-intro/products/tub-chocolate-hazelnut.webp",
  heroLeft: "/images/store-intro/products/bar-majesto-belgian-chocolate.webp",
  heroRight: "/images/store-intro/products/bar-triple-crown-coffee.webp",
  tubs: [
    "/images/store-intro/products/tub-tender-coconut.webp",
    "/images/store-intro/products/tub-jack-fruit.webp",
    "/images/store-intro/products/tub-chocolate-brownie.webp",
    "/images/store-intro/products/tub-chocolate-hazelnut.webp",
  ],
  bars: [
    "/images/store-intro/products/bar-majesto-french-vanilla.webp",
    "/images/store-intro/products/bar-majesto-belgian-chocolate.webp",
    "/images/store-intro/products/bar-triple-crown-coffee.webp",
  ],
}

export const DEFAULT_ASSETS: KingStoreAssets = {
  storefront: "/images/store-intro/store/storefront.webp",
  doorLeft: "/images/store-intro/store/door-left.webp",
  doorRight: "/images/store-intro/store/door-right.webp",
  windMask: "/images/store-intro/store/wind-mask.png",
  logo: "/images/store-intro/brand/king-logo.png",
}

// Natural aspect ratios (width / height) of the product cut-outs
const TUB_RATIO = 0.87
const BAR_RATIO = 0.42

// Brand palette
const TEAL = "#0b6a7c"
const YELLOW = "#fab001"
const CREAM = "#fff6e3"
const SKY = "#64b9fb"
const STONE = "#ece2d4"

// The King website's look, used for the ending frame
const SUN = "#fece51"
const INK = "#073f52"
const OCEAN = "#00799b"
const OCEAN_DEEP = "#075974"
const MILK = "#fef8e6"
const PINK = "#f9c0d1"
const MINT = "#bee3dd"
const DISPLAY = "'Inter Tight', 'Archivo Black', 'Helvetica Neue', Arial, sans-serif"

const SERIF = "'Playfair Display', 'Cormorant Garamond', Georgia, 'Times New Roman', serif"
const SANS = "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"
const GOLD_CSS_H = "linear-gradient(90deg, #b97a00 0%, #f7cf5a 22%, #fff1b8 45%, #d99a0b 70%, #f9c846 100%)"

// Storefront artwork, in its own pixel units (2000 × 1116).
const STAGE_W = 2000
const STAGE_H = 1116
const DOOR = { x: 803, y: 345, w: 394, h: 608 } // the doorway the camera flies through
const LEAVES = { x: 800, y: 342, w: 400, h: 614 } // bounding box of both door leaves
const LEAF = { w: 204, leftHinge: 3.5, rightHinge: 201, glass: { x: 18, y: 17, w: 166, h: 573 } }
// The teal arch seen through the doors (artwork units, top-centre point) and
// its twin in the parlour. The camera glides toward the first and comes to
// rest exactly where the second rests, so the rooms dissolve into each other
// with the arches, logos and side shelves lined up.
const INNER_ARCH = { x: 1000, top: 450, w: 162 }
const PARLOUR_ARCH = { x: 800, top: 380, w: 420 }
const LOGO_RATIO = 375 / 578
// King logo centred on the teal wall inside the store, and where it ends up
// (on top of the parlour's logo) once the rooms have dissolved into each other.
const WALL_LOGO = { top: 492, w: 100 }
const WALL_LOGO_END = { top: 459, w: 65 }
// The store's own shelves (artwork units): products hop onto them during the walk-in.
const SHELF_ROWS = [535, 583, 631] // tops of the three gold shelves in each side arch
const LEFT_SHELF_X = [826, 866] // tubs (left arch, right of the door post)
const RIGHT_SHELF_X = [1122, 1143, 1164, 1185] // bars (right arch, left of the door post)
const POP = 0.07 // scroll progress each product takes to hop into place

type ShelfItem = { src: string; cx: number; bottom: number; height: number; ratio: number; start: number }
function shelfItems(p: KingHeroProducts): ShelfItem[] {
  const left: Omit<ShelfItem, "start">[] = []
  const right: Omit<ShelfItem, "start">[] = []
  SHELF_ROWS.forEach((y, row) => {
    LEFT_SHELF_X.forEach((x, i) => {
      const src = p.tubs.length ? p.tubs[(row * 2 + i) % p.tubs.length] : null
      if (src) left.push({ src, cx: x, bottom: y, height: 42, ratio: TUB_RATIO })
    })
    RIGHT_SHELF_X.forEach((x, i) => {
      if (row === 0 && i === 0) return // the top shelf is narrower under the arch
      const src = p.bars.length ? p.bars[(i + row) % p.bars.length] : null
      if (src) right.push({ src, cx: x, bottom: y, height: 44, ratio: BAR_RATIO })
    })
  })
  // alternate sides so the shelves fill up like a little dance
  const order: Omit<ShelfItem, "start">[] = []
  for (let i = 0; i < Math.max(left.length, right.length); i++) {
    if (left[i]) order.push(left[i])
    if (right[i]) order.push(right[i])
  }
  return order.map((it, i) => ({ ...it, start: 0.2 + (i / Math.max(1, order.length - 1)) * 0.3 }))
}

// Sprinkles that burst out of the doorway as it opens (deterministic, so scrolling back rewinds them)
const CONFETTI = (() => {
  let seed = 7
  const rand = () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const colors = ["#fece51", "#f9c0d1", "#bee3dd", "#00799b", "#fef8e6", "#d9ccf2", "#ff9f6e", "#e2457f"]
  return Array.from({ length: 96 }, () => {
    const ox = 1000 + (rand() - 0.5) * 300
    const side = ox < 1000 ? -1 : 1
    return {
      ox,
      oy: 560 + rand() * 260,
      vx: side * (120 + rand() * 620) + (rand() - 0.5) * 160,
      vy: -(220 + rand() * 420),
      g: 820 + rand() * 300,
      start: 0.13 + rand() * 0.2,
      rod: rand() < 0.68,
      color: colors[Math.floor(rand() * colors.length)],
      spin: 0.6 + rand() * 1.4,
      rot: Math.floor(rand() * 180),
    }
  })
})()

const LANTERNS = [
  { x: 408, y: 498, r: 90 },
  { x: 1590, y: 505, r: 90 },
]
// Interior (parlour) stage, scaled to cover the viewport
const INT_W = 1600
const INT_H = 1000

function clamp(v: number, min = 0, max = 1) {
  return Math.min(max, Math.max(min, v))
}
const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3)
const easeInOutSine = (t: number) => 0.5 - 0.5 * Math.cos(Math.PI * t)
const backOut = (t: number) => {
  const c1 = 2.2
  const c3 = c1 + 1
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2)
}
const smooth = (t: number) => t * t * (3 - 2 * t)
const range = (p: number, start: number, end: number) => clamp((p - start) / (end - start))

export default function KingStoreHero({
  title = "Welcome to the Kingdom",
  scrollHint = "Scroll",
  tagline = ["THE TASTE", "OF ROYALTY"],
  eyebrow = "Welcome to the Kingdom",
  headline = "Every scoop, a royal treat.",
  headlineAccent = "royal",
  subheadline = "Ice creams made with the goodness of milk.",
  primaryCta = { label: "Explore Flavours", href: "#flavours" },
  secondaryCta = { label: "Find a Store", href: "#stores" },
  products,
  assets,
  ticker = ["Pure milk", "No palm oil", "Made in Belagavi", "Big smiles"],
  badge = "Pure milk",
  scrubDistance = 3400,
  showSkip = true,
  className,
  style,
}: KingStoreHeroProps) {
  const sectionRef = useRef<HTMLElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const stillRef = useRef<HTMLImageElement>(null)
  const interiorRef = useRef<HTMLDivElement>(null)
  const leftDoorRef = useRef<HTMLDivElement>(null)
  const rightDoorRef = useRef<HTMLDivElement>(null)
  const doorGlowRef = useRef<HTMLDivElement>(null)
  const petalsRef = useRef<HTMLDivElement>(null)
  const flashRef = useRef<HTMLDivElement>(null)
  const innerLogoRef = useRef<HTMLDivElement>(null)
  const shelfRef = useRef<SVGGElement>(null)
  const confettiRef = useRef<HTMLDivElement>(null)
  const introRef = useRef<HTMLDivElement>(null)
  const hintRef = useRef<HTMLDivElement>(null)
  const finaleRef = useRef<HTMLDivElement>(null)
  const skipRef = useRef<HTMLButtonElement>(null)
  const progressBarRef = useRef<HTMLDivElement>(null)
  const skipHandlerRef = useRef<() => void>(() => {})
  const navigateHandlerRef = useRef<() => void>(() => {})
  const items: KingHeroProducts = { ...DEFAULT_PRODUCTS, ...products }
  const art: KingStoreAssets = { ...DEFAULT_ASSETS, ...assets }

  useEffect(() => {
    const section = sectionRef.current
    if (!section) return

    const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false

    let rafId = 0
    let target = 0
    let current = 0
    let rendered = -1
    let started = false
    let locked = false
    let lockedScrollY = 0
    let overflow = 0 // extra forward input after the reveal finished
    let autoRelease = false // set by "Skip intro"
    let touchY = 0
    let touchT = 0
    let touchVelocity = 0
    let inertia = 0
    let inView = true
    const originalOverscroll = document.documentElement.style.overscrollBehavior
    const originalScrollBehavior = document.documentElement.style.scrollBehavior
    const navigationHasInput = (event: Event) =>
      Boolean(document.getElementById("king-mobile-nav")) ||
      (event.target instanceof Element && Boolean(event.target.closest("header")))

    // Living storefront (WebGL wind). Falls back to the still <img>.
    const wind = canvasRef.current ? createWindScene(canvasRef.current, art.storefront, art.windMask) : null
    if (wind) {
      wind.ready.then((ok) => {
        if (!ok) return
        wind.draw(performance.now() / 1000)
        if (canvasRef.current) canvasRef.current.style.opacity = "1"
      })
    }

    // ── layout (recomputed on resize) ─────────────────────────
    let vw = 1
    let vh = 1
    let s = 1 // stage scale
    let tx = 0
    let ty = 0
    let si = 1 // interior scale
    let zoomEnd = 3 // artwork zoom at which its arch matches the resting parlour arch
    let startX = 0 // inner arch on screen before any scrolling…
    let startY = 0
    let restX = 0 // …and where the parlour arch rests at the end
    let restY = 0

    function measure() {
      vw = section!.clientWidth || window.innerWidth
      vh = section!.clientHeight || window.innerHeight
      // Cover on landscape screens; on portrait screens keep ~1030px of the
      // artwork across (doors, windows, potted flowers) and let sky and
      // paving fill above and below.
      s = Math.max(vw / STAGE_W, Math.min(vh / STAGE_H, vw / 1030))
      tx = (vw - STAGE_W * s) / 2
      ty = (vh - STAGE_H * s) * (STAGE_H * s < vh ? 0.3 : 0.35)
      si = Math.max(vw / INT_W, vh / INT_H)
      zoomEnd = Math.max(1.05, (PARLOUR_ARCH.w * si) / (INNER_ARCH.w * s))
      startX = tx + INNER_ARCH.x * s
      startY = ty + INNER_ARCH.top * s
      restX = vw / 2 + (PARLOUR_ARCH.x - INT_W / 2) * si
      restY = vh / 2 + (PARLOUR_ARCH.top - INT_H / 2) * si
      // Feather the artwork's top and bottom edge into sky / paving when they show.
      const feather =
        STAGE_H * s < vh - 1 ? "linear-gradient(180deg, transparent 0, #000 5%, #000 90%, transparent 100%)" : "none"
      for (const el of [canvasRef.current, stillRef.current]) {
        if (!el) continue
        el.style.maskImage = feather
        el.style.webkitMaskImage = feather
      }
      rendered = -1
    }

    // ── scene ─────────────────────────────────────────────────
    // One continuous camera move: a gentle approach while the doors open,
    // then an even-paced glide (log-space, so the speed feels constant)
    // that comes to rest on the inner arch.
    function zoomAt(p: number) {
      const approach = Math.min(1.3, Math.sqrt(zoomEnd))
      return Math.exp(
        Math.log(approach) * smooth(range(p, 0, 0.42)) + Math.log(zoomEnd / approach) * easeInOutSine(range(p, 0.28, 0.86)),
      )
    }

    function render(p: number) {
      const door = easeInOutCubic(range(p, 0.06, 0.42))
      const zoom = zoomAt(p)
      const S = s * zoom
      // The inner arch drifts from where it starts to where the parlour arch
      // rests, in step with the zoom.
      const u = clamp((zoom - 1) / (zoomEnd - 1))
      const archX = startX + (restX - startX) * u
      const archY = startY + (restY - startY) * u

      const stage = stageRef.current
      if (stage) {
        stage.style.transform = `translate3d(${archX - INNER_ARCH.x * S}px, ${archY - INNER_ARCH.top * S}px, 0) scale(${S})`
        const fade = 1 - smooth(range(p, 0.6, 0.84))
        stage.style.opacity = String(fade)
        stage.style.visibility = fade <= 0.001 ? "hidden" : "visible"
      }

      const angle = door * 96
      if (leftDoorRef.current) leftDoorRef.current.style.transform = `rotateY(${angle}deg)`
      if (rightDoorRef.current) rightDoorRef.current.style.transform = `rotateY(${-angle}deg)`
      for (const leaf of [leftDoorRef.current, rightDoorRef.current]) {
        const glass = leaf?.firstElementChild as HTMLElement | null
        if (glass) glass.style.opacity = String(Math.sin(door * Math.PI) * 0.9)
      }
      if (doorGlowRef.current) doorGlowRef.current.style.opacity = String(door)
      const logo = innerLogoRef.current
      if (logo) {
        // Pops onto the teal wall with a bounce as the doors open…
        const popT = range(p, 0.12, 0.3)
        logo.style.opacity = String(smooth(range(p, 0.1, 0.18)))
        const pop = 0.35 + 0.65 * backOut(popT)
        // …and during the dissolve glides up into the parlour logo's place,
        // so only one logo is ever seen.
        const m = easeInOutSine(range(p, 0.5, 0.74))
        const k = 1 + (WALL_LOGO_END.w / WALL_LOGO.w - 1) * m
        const fromY = WALL_LOGO.top + (WALL_LOGO.w * LOGO_RATIO) / 2
        const toY = WALL_LOGO_END.top + (WALL_LOGO_END.w * LOGO_RATIO) / 2
        logo.style.transform = `translateY(${(toY - fromY) * m}px) scale(${k * pop})`
        const rays = logo.firstElementChild as SVGElement | null
        if (rays) rays.style.opacity = String(1 - smooth(range(p, 0.5, 0.64)))
      }

      // Products hop onto the shelves one after another.
      const shelf = shelfRef.current
      if (shelf) {
        for (const el of Array.from(shelf.children) as SVGGElement[]) {
          const start = Number(el.dataset.start)
          const t = range(p, start, start + POP)
          const cx = Number(el.dataset.cx)
          const b = Number(el.dataset.b)
          const k = t <= 0 ? 0.001 : backOut(t)
          const lift = (1 - smooth(t)) * 14
          el.setAttribute("transform", `translate(${cx} ${b - lift}) scale(${k}) translate(${-cx} ${-b})`)
          el.style.opacity = t > 0 ? "1" : "0"
        }
      }

      // Sprinkles burst out of the doorway toward the camera.
      const confetti = confettiRef.current
      if (confetti) {
        const kids = confetti.children
        for (let i = 0; i < kids.length; i++) {
          const el = kids[i] as HTMLElement
          const c = CONFETTI[i]
          const t = range(p, c.start, c.start + 0.34)
          if (t <= 0 || t >= 1) {
            el.style.opacity = "0"
            continue
          }
          const x = c.ox + c.vx * t
          const y = c.oy + c.vy * t + 0.5 * c.g * t * t
          el.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${0.5 + 1.9 * t})`
          el.style.opacity = String(smooth(range(t, 0, 0.06)) * (1 - smooth(range(t, 0.7, 1))))
        }
      }
      if (petalsRef.current) petalsRef.current.style.opacity = String(1 - range(p, 0.25, 0.5))

      const interior = interiorRef.current
      if (interior) {
        // Locked to the inner arch: same place, same size, so the dissolve is seamless.
        const k = (S * INNER_ARCH.w) / PARLOUR_ARCH.w
        interior.style.transform = `translate3d(${archX}px, ${archY}px, 0) scale(${k}) translate(${-PARLOUR_ARCH.x}px, ${-PARLOUR_ARCH.top}px)`
        interior.style.visibility = p > 0.58 ? "visible" : "hidden"
      }

      if (flashRef.current) {
        // a soft warm bloom while the rooms cross over, never a white-out
        const f = clamp(1 - Math.abs(p - 0.72) / 0.12)
        flashRef.current.style.opacity = String(smooth(f) * 0.3)
      }

      if (introRef.current) {
        const t = 1 - clamp(p / 0.22)
        introRef.current.style.opacity = String(t)
        introRef.current.style.transform = `translate3d(0, ${(1 - t) * -24}px, 0)`
        introRef.current.style.filter = `blur(${(1 - t) * 8}px)`
      }
      if (hintRef.current) hintRef.current.style.opacity = started ? "0" : "1"

      if (finaleRef.current) {
        const t = easeOutCubic(range(p, 0.86, 0.99))
        finaleRef.current.style.opacity = String(t)
        finaleRef.current.style.transform = `translate3d(0, ${(1 - t) * 22}px, 0)`
        finaleRef.current.style.filter = `blur(${(1 - t) * 8}px)`
        finaleRef.current.style.pointerEvents = t > 0.6 ? "auto" : "none"
        finaleRef.current.setAttribute("aria-hidden", t > 0.6 ? "false" : "true")
        finaleRef.current.inert = t <= 0.6
      }

      if (skipRef.current) {
        const show = locked && p < 0.85
        skipRef.current.style.opacity = show ? "1" : "0"
        skipRef.current.style.pointerEvents = show ? "auto" : "none"
        skipRef.current.disabled = !show
      }

      if (progressBarRef.current) progressBarRef.current.style.transform = `scaleX(${p})`
    }

    // ── locking ───────────────────────────────────────────────
    function lock() {
      if (locked) return
      locked = true
      lockedScrollY = window.scrollY
      overflow = 0
      document.documentElement.style.overscrollBehavior = "none"
      document.documentElement.style.scrollBehavior = "auto"
      section!.style.touchAction = "none"
    }
    function unlock() {
      if (!locked) return
      locked = false
      autoRelease = false
      document.documentElement.style.overscrollBehavior = originalOverscroll
      document.documentElement.style.scrollBehavior = originalScrollBehavior
      section!.style.touchAction = "pan-y"
    }
    const heroAtTop = () => section!.getBoundingClientRect().top >= -2

    function addDelta(dy: number) {
      target = clamp(target + dy / scrubDistance)
      if (target > 0.002) started = true
    }

    /** Returns true when the event was consumed by the hero. */
    function handleInput(dy: number, threshold: number): boolean {
      if (!locked) {
        // Scrolling back up into the hero: re-lock and rewind.
        if (dy < 0 && heroAtTop() && current > 0) {
          lock()
          addDelta(dy)
          return true
        }
        return false
      }
      if (dy > 0 && target >= 1 && current > 0.985) {
        overflow += dy
        if (overflow > threshold) {
          unlock()
          return false // let this very input scroll the page
        }
        return true
      }
      if (dy < 0) overflow = 0
      addDelta(dy)
      return true
    }

    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || navigationHasInput(e)) return // pinch-zoom / navigation
      const dy = e.deltaMode === 1 ? e.deltaY * 32 : e.deltaMode === 2 ? e.deltaY * vh : e.deltaY
      if (handleInput(dy, 160)) e.preventDefault()
    }

    const onTouchStart = (e: TouchEvent) => {
      if (navigationHasInput(e)) return
      touchY = e.touches[0]?.clientY ?? 0
      touchT = performance.now()
      touchVelocity = 0
      inertia = 0
    }
    const onTouchMove = (e: TouchEvent) => {
      if (navigationHasInput(e)) return
      const y = e.touches[0]?.clientY ?? touchY
      const now = performance.now()
      const dy = (touchY - y) * 1.6
      const dt = Math.max(1, now - touchT)
      touchVelocity = touchVelocity * 0.6 + (dy / dt) * 0.4
      touchY = y
      touchT = now
      if (handleInput(dy, 90) && e.cancelable) e.preventDefault()
    }
    const onTouchEnd = () => {
      if (locked && Math.abs(touchVelocity) > 0.05) inertia = touchVelocity * 16
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented || navigationHasInput(e)) return
      const el = e.target as HTMLElement | null
      if (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return
      let dy = 0
      if (e.key === "ArrowDown") dy = 120
      else if (e.key === "ArrowUp") dy = -120
      else if (e.key === "PageDown") dy = vh * 0.8
      else if (e.key === "PageUp") dy = -vh * 0.8
      else if (e.key === " " && !(el && /^(BUTTON|A)$/.test(el.tagName))) dy = e.shiftKey ? -vh * 0.8 : vh * 0.8
      else if (e.key === "Home" && (locked || heroAtTop())) {
        lock()
        target = 0
        e.preventDefault()
        return
      } else return
      if (handleInput(dy, 1)) e.preventDefault()
    }

    // Belt and braces: if anything (scrollbar drag, find-in-page, a hash
    // link) moves the page while locked, put it back.
    const onScroll = () => {
      if (locked && Math.abs(window.scrollY - lockedScrollY) > 1) window.scrollTo(0, lockedScrollY)
    }

    skipHandlerRef.current = () => {
      started = true
      target = 1
      autoRelease = true
    }

    navigateHandlerRef.current = () => {
      // CTA anchors may become clickable a moment before the reveal finishes.
      // Release the lock synchronously so the real destination can scroll/load.
      started = true
      target = current = 1
      render(1)
      rendered = 1
      unlock()
      inertia = 0
    }

    // ── loop ──────────────────────────────────────────────────
    let last = performance.now()
    function frame(now: number) {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000))
      last = now
      if (inertia !== 0) {
        if (locked) handleInput(inertia, 90)
        inertia *= 0.9
        if (Math.abs(inertia) < 0.5) inertia = 0
      }
      const diff = target - current
      current = Math.abs(diff) < 0.0003 ? target : current + diff * (1 - Math.exp(-dt * 5.5))
      if (autoRelease && current > 0.995) unlock()
      if (current !== rendered) {
        render(current)
        rendered = current
      }
      // The wind only needs drawing while the storefront is on screen.
      if (wind && inView && current < 0.88 && !document.hidden) wind.draw(now / 1000)
      rafId = requestAnimationFrame(frame)
    }

    measure()
    const ro = new ResizeObserver(() => {
      measure()
      render(current)
      rendered = current
    })
    ro.observe(section)
    const io = new IntersectionObserver(([entry]) => {
      inView = entry?.isIntersecting ?? true
    })
    io.observe(section)

    if (reduceMotion) {
      // Skip the choreography: show the finished parlour, never lock.
      target = current = 1
      started = true
      render(1)
      section.style.touchAction = "pan-y"
      return () => {
        ro.disconnect()
        io.disconnect()
        wind?.dispose()
      }
    }

    const rect = section.getBoundingClientRect()
    if (!window.location.hash && rect.top >= -2 && rect.top < vh * 0.5) {
      lock()
    } else {
      // Page was restored mid-scroll: the visitor is already past the hero.
      target = current = 1
      started = true
      section.style.touchAction = "pan-y"
    }
    render(current)
    rendered = current

    window.addEventListener("wheel", onWheel, { passive: false })
    window.addEventListener("touchstart", onTouchStart, { passive: true })
    window.addEventListener("touchmove", onTouchMove, { passive: false })
    window.addEventListener("touchend", onTouchEnd, { passive: true })
    window.addEventListener("keydown", onKeyDown)
    window.addEventListener("scroll", onScroll, { passive: true })
    rafId = requestAnimationFrame(frame)

    return () => {
      ro.disconnect()
      io.disconnect()
      window.removeEventListener("wheel", onWheel)
      window.removeEventListener("touchstart", onTouchStart)
      window.removeEventListener("touchmove", onTouchMove)
      window.removeEventListener("touchend", onTouchEnd)
      window.removeEventListener("keydown", onKeyDown)
      window.removeEventListener("scroll", onScroll)
      cancelAnimationFrame(rafId)
      wind?.dispose()
      unlock()
      navigateHandlerRef.current = () => {}
      skipHandlerRef.current = () => {}
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scrubDistance, art.storefront, art.windMask])

  return (
    <section
      ref={sectionRef}
      data-testid="storefront-intro"
      data-lenis-prevent
      aria-label="King Ice Cream — step inside"
      className={className}
      style={{
        position: "relative",
        height: "100dvh",
        minHeight: 480,
        width: "100%",
        overflow: "hidden",
        background: SKY,
        touchAction: "none",
        isolation: "isolate",
        ...style,
      }}
    >
      <style>{KEYFRAMES}</style>
      <link
        rel="stylesheet"
        precedence="default"
        href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Inter+Tight:wght@800;900&family=Playfair+Display:ital,wght@0,600;0,700;0,800;1,600&display=swap"
      />

      {/* ── Interior: the parlour behind the doors ── */}
      <div
        ref={interiorRef}
        aria-hidden
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: INT_W,
          height: INT_H,
          transformOrigin: "0 0",
          pointerEvents: "none",
          visibility: "hidden",
        }}
      >
        <Parlour products={items} logo={art.logo} ticker={ticker} badge={badge} />
      </div>

      {/* ── Storefront ── */}
      <div
        ref={stageRef}
        aria-hidden
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: STAGE_W,
          height: STAGE_H,
          transformOrigin: "0 0",
          pointerEvents: "none",
        }}
      >
        {/* sky above and paving below, for tall (portrait) screens */}
        <div style={{ position: "absolute", left: -2000, right: -2000, top: -2400, height: 2500, background: `linear-gradient(180deg, #2f8fe0 0%, ${SKY} 100%)` }} />
        <div style={{ position: "absolute", left: -2000, right: -2000, top: STAGE_H - 100, height: 2500, background: `linear-gradient(180deg, ${STONE} 0%, #ddd0be 60%)` }} />

        {/* still artwork (also the fallback when WebGL is unavailable) */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          ref={stillRef}
          src={art.storefront}
          alt=""
          draggable={false}
          style={{ position: "absolute", left: 0, top: 0, width: STAGE_W, height: STAGE_H, display: "block" }}
        />
        {/* the same artwork, alive: swaying flowers and a rippling sea */}
        <canvas
          ref={canvasRef}
          width={STAGE_W}
          height={STAGE_H}
          style={{ position: "absolute", left: 0, top: 0, width: STAGE_W, height: STAGE_H, opacity: 0, transition: "opacity .6s ease" }}
        />

        {/* Real King products hopping onto the store's shelves */}
        <svg
          viewBox={`0 0 ${STAGE_W} ${STAGE_H}`}
          width={STAGE_W}
          height={STAGE_H}
          style={{ position: "absolute", inset: 0, overflow: "visible", filter: "sepia(0.12) saturate(0.96) brightness(0.98)" }}
        >
          <g ref={shelfRef}>
            {shelfItems(items).map((it, i) => (
              <g key={i} data-start={it.start} data-cx={it.cx} data-b={it.bottom} style={{ opacity: 0 }}>
                <g className="king-hero-wobble" style={{ animationDelay: `${-(i % 5) * 0.37}s` }}>
                  <Product src={it.src} cx={it.cx} bottom={it.bottom} height={it.height} ratio={it.ratio} />
                </g>
              </g>
            ))}
          </g>
        </svg>

        {/* King logo popping onto the teal arch inside the store */}
        <div
          ref={innerLogoRef}
          style={{
            position: "absolute",
            left: INNER_ARCH.x - WALL_LOGO.w / 2,
            top: WALL_LOGO.top,
            width: WALL_LOGO.w,
            height: WALL_LOGO.w * LOGO_RATIO,
            transformOrigin: "50% 50%",
            opacity: 0,
          }}
        >
          {/* sun rays, like the sun in the logo, turning slowly behind it */}
          <svg
            viewBox="-100 -100 200 200"
            width={210}
            height={210}
            className="king-hero-spin"
            style={{ position: "absolute", left: "50%", top: "50%", marginLeft: -105, marginTop: -105 }}
          >
            {Array.from({ length: 16 }, (_, i) => (
              <polygon
                key={i}
                points="-3.5,-48 3.5,-48 1.2,-82 -1.2,-82"
                fill={i % 2 ? "#fef8e6" : "#fece51"}
                opacity={0.6}
                transform={`rotate(${i * 22.5})`}
              />
            ))}
          </svg>
          <div
            className="king-hero-flicker"
            style={{
              position: "absolute",
              inset: -34,
              borderRadius: "50%",
              background: "radial-gradient(circle, rgba(255,236,180,0.55) 0%, rgba(255,214,120,0.18) 40%, rgba(255,214,120,0) 70%)",
              mixBlendMode: "screen",
            }}
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={art.logo}
            alt=""
            draggable={false}
            style={{ position: "absolute", inset: 0, width: "100%", height: "100%", filter: "drop-shadow(0 2px 4px rgba(0,20,28,0.45))" }}
          />
        </div>

        {/* lantern glow */}
        {LANTERNS.map((l) => (
          <div
            key={l.x}
            className="king-hero-flicker"
            style={{
              position: "absolute",
              left: l.x - l.r,
              top: l.y - l.r,
              width: l.r * 2,
              height: l.r * 2,
              borderRadius: "50%",
              background: "radial-gradient(circle, rgba(255,226,150,0.65) 0%, rgba(255,200,90,0.22) 35%, rgba(255,200,90,0) 70%)",
              mixBlendMode: "screen",
              animationDelay: l.x > 1000 ? "-1.3s" : "0s",
            }}
          />
        ))}

        {/* brand tagline on the teal fascia */}
        {tagline && (
          <svg viewBox={`0 0 ${STAGE_W} ${STAGE_H}`} width={STAGE_W} height={STAGE_H} style={{ position: "absolute", inset: 0 }}>
            <defs>
              <linearGradient id="kg-tagline-gold" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#fff1b8" />
                <stop offset="0.45" stopColor="#f3c552" />
                <stop offset="1" stopColor="#c48a12" />
              </linearGradient>
              <filter id="kg-tagline-shadow" x="-10%" y="-40%" width="120%" height="180%">
                <feDropShadow dx="0" dy="2" stdDeviation="1.5" floodColor="#00242f" floodOpacity="0.55" />
              </filter>
            </defs>
            {tagline.map((text, i) => (
              <text
                key={i}
                x={i === 0 ? 630 : 1362}
                y={246}
                textAnchor="middle"
                fontFamily={SERIF}
                fontSize={31}
                fontWeight={700}
                letterSpacing={6}
                fill="url(#kg-tagline-gold)"
                filter="url(#kg-tagline-shadow)"
              >
                {text}
              </text>
            ))}
          </svg>
        )}

        {/* Glass doors (3D), cut from the artwork */}
        <div
          style={{
            position: "absolute",
            left: LEAVES.x,
            top: LEAVES.y,
            width: LEAVES.w,
            height: LEAVES.h,
            perspective: 1100,
            perspectiveOrigin: "50% 50%",
          }}
        >
          <DoorLeaf side="left" src={art.doorLeft} leafRef={leftDoorRef} />
          <DoorLeaf side="right" src={art.doorRight} leafRef={rightDoorRef} />
        </div>

        {/* Warm light from inside as the doors open */}
        <div
          ref={doorGlowRef}
          style={{
            position: "absolute",
            left: DOOR.x - 300,
            top: DOOR.y - 160,
            width: DOOR.w + 600,
            height: DOOR.h + 400,
            background: "radial-gradient(ellipse 34% 40% at 50% 52%, rgba(255,232,170,0.5), rgba(255,210,120,0.16) 50%, rgba(255,210,120,0) 75%)",
            mixBlendMode: "screen",
            opacity: 0,
          }}
        />

        {/* Sprinkles bursting out of the doorway */}
        <div ref={confettiRef} style={{ position: "absolute", left: 0, top: 0 }}>
          {CONFETTI.map((c, i) => (
            <span key={i} style={{ position: "absolute", left: 0, top: 0, opacity: 0, willChange: "transform" }}>
              <span
                className="king-hero-confetti"
                style={{
                  display: "block",
                  width: c.rod ? 20 : 10,
                  height: c.rod ? 6 : 10,
                  marginLeft: c.rod ? -10 : -5,
                  marginTop: c.rod ? -3 : -5,
                  borderRadius: c.rod ? 3 : "50%",
                  background: c.color,
                  boxShadow: "0 1px 2px rgba(0,0,0,0.18)",
                  rotate: `${c.rot}deg`,
                  animationDuration: `${c.spin}s`,
                  animationDirection: c.rot % 2 ? "reverse" : "normal",
                }}
              />
            </span>
          ))}
        </div>
      </div>

      {/* Drifting bougainvillea petals */}
      <div ref={petalsRef} aria-hidden style={{ position: "absolute", inset: 0, pointerEvents: "none", overflow: "hidden" }}>
        {PETALS.map((pt, i) => (
          <span
            key={i}
            className="king-hero-petal"
            style={
              {
                left: `${pt.x}%`,
                animationDuration: `${pt.dur}s`,
                animationDelay: `${pt.delay}s`,
                "--drift": `${pt.drift}vw`,
              } as React.CSSProperties
            }
          >
            <span
              style={{
                width: pt.size,
                height: pt.size * 0.75,
                background: pt.color,
                animationDuration: `${pt.dur / 4}s`,
              }}
            />
          </span>
        ))}
      </div>

      {/* Light flash as we cross the threshold */}
      <div
        ref={flashRef}
        aria-hidden
        style={{
          position: "absolute",
          inset: 0,
          background: "radial-gradient(ellipse at 50% 55%, #fff6e2 0%, #ffe6b5 55%, rgba(246,214,160,0.6) 100%)",
          opacity: 0,
          pointerEvents: "none",
        }}
      />

      {/* ── Intro copy (in front of the store) ── */}
      <div
        ref={introRef}
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          paddingBottom: "calc(clamp(16px, 3.5vh, 32px) + 90px)",
          paddingTop: "18vh",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          textAlign: "center",
          background: "linear-gradient(180deg, rgba(0,36,47,0) 0%, rgba(0,36,47,0.45) 45%, rgba(0,36,47,0.78) 100%)",
          pointerEvents: "none",
        }}
      >
        <h1
          style={{
            margin: 0,
            padding: "0 6%",
            fontFamily: SERIF,
            fontWeight: 700,
            fontSize: "clamp(28px, 3.4vw, 48px)",
            lineHeight: 1.05,
            letterSpacing: "-0.01em",
            color: CREAM,
            textShadow: "0 4px 30px rgba(0,0,0,0.55)",
          }}
        >
          {title}
        </h1>
      </div>

      <div
        ref={hintRef}
        aria-hidden
        style={{
          position: "absolute",
          left: "50%",
          bottom: "clamp(16px, 3.5vh, 32px)",
          transform: "translateX(-50%)",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 10,
          transition: "opacity 0.5s ease",
          pointerEvents: "none",
        }}
      >
        <span
          style={{
            fontFamily: SANS,
            fontSize: "clamp(12px, 1.3vw, 14px)",
            fontWeight: 700,
            letterSpacing: "0.42em",
            marginRight: "-0.42em",
            textTransform: "uppercase",
            whiteSpace: "nowrap",
            color: CREAM,
            textShadow: "0 2px 12px rgba(0,0,0,0.6)",
          }}
        >
          {scrollHint}
        </span>
        <span className="king-hero-hint-ring">
          <ChevronDown size={22} strokeWidth={2.4} style={{ animation: "king-hero-bounce 1.6s ease-in-out infinite" }} />
        </span>
      </div>

      {/* ── Finale copy (inside the parlour), in the website's type ── */}
      <div
        ref={finaleRef}
        aria-hidden
        inert
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "clamp(70px, 11vh, 120px) 6% clamp(36px, 7vh, 72px)",
          textAlign: "center",
          opacity: 0,
          pointerEvents: "none",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "clamp(8px, 1.4vh, 14px)", maxWidth: 900 }}>
          <span
            className="king-hero-ribbon"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "0.7em",
              padding: "0.75em 1.6em",
              borderRadius: 999,
              background: GOLD_CSS_H,
              boxShadow: `0 6px 0 ${INK}22, 0 12px 26px rgba(150,95,0,0.28), inset 0 0 0 2px rgba(255,255,255,0.45)`,
              fontFamily: DISPLAY,
              fontSize: "clamp(13px, 1.6vw, 20px)",
              fontWeight: 900,
              letterSpacing: "0.14em",
              textTransform: "uppercase",
              color: INK,
            }}
          >
            <span aria-hidden="true" style={{ fontSize: "1.25em", lineHeight: 1 }}>♛</span>
            {eyebrow}
            <span aria-hidden="true" style={{ fontSize: "1.25em", lineHeight: 1 }}>♛</span>
          </span>
          <h2
            style={{
              margin: 0,
              fontFamily: DISPLAY,
              fontWeight: 900,
              fontSize: "clamp(34px, 5.6vw, 84px)",
              lineHeight: 0.95,
              letterSpacing: "-0.045em",
              color: INK,
            }}
          >
            {splitAccent(headline, headlineAccent).map((part, i) =>
              part.accent ? (
                <span key={i} className="king-hero-outline">
                  {part.text}
                </span>
              ) : (
                <span key={i}>{part.text}</span>
              ),
            )}
          </h2>
          {subheadline && (
            <p
              style={{
                margin: 0,
                fontFamily: SANS,
                fontSize: "clamp(14px, 1.4vw, 17px)",
                fontWeight: 500,
                lineHeight: 1.45,
                color: INK,
                opacity: 0.85,
                maxWidth: 520,
              }}
            >
              {subheadline}
            </p>
          )}
        </div>

        {(primaryCta || secondaryCta) && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 12, justifyContent: "center" }}>
            {primaryCta && (
              <a href={primaryCta.href} onClick={() => navigateHandlerRef.current()} className="king-hero-btn king-hero-btn--primary" data-testid="intro-explore-flavours">
                {primaryCta.label}
                <ArrowRight size={16} strokeWidth={2.6} />
              </a>
            )}
            {secondaryCta && (
              <a href={secondaryCta.href} onClick={() => navigateHandlerRef.current()} className="king-hero-btn king-hero-btn--ghost" data-testid="intro-find-store">
                <MapPin size={15} strokeWidth={2.4} />
                {secondaryCta.label}
              </a>
            )}
          </div>
        )}
      </div>

      {showSkip && (
        <button ref={skipRef} type="button" onClick={() => skipHandlerRef.current()} className="king-hero-skip" data-testid="intro-skip">
          Skip intro
        </button>
      )}

      {/* Gold progress line */}
      <div aria-hidden style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 3, background: "rgba(255,255,255,0.15)" }}>
        <div
          ref={progressBarRef}
          style={{
            height: "100%",
            width: "100%",
            background: GOLD_CSS_H,
            transform: "scaleX(0)",
            transformOrigin: "left center",
          }}
        />
      </div>
    </section>
  )
}

// ─────────────────────────────────────────────────────────────
// Door leaf: the gold frame cut from the artwork, plus a glass
// sheen that only shows while the door is moving.
// ─────────────────────────────────────────────────────────────
function DoorLeaf({
  side,
  src,
  leafRef,
}: {
  side: "left" | "right"
  src: string
  leafRef: React.RefObject<HTMLDivElement | null>
}) {
  const isLeft = side === "left"
  return (
    <div
      ref={leafRef}
      style={{
        position: "absolute",
        top: 0,
        left: isLeft ? 0 : LEAVES.w - LEAF.w,
        width: LEAF.w,
        height: LEAVES.h,
        transformOrigin: `${isLeft ? LEAF.leftHinge : LEAF.rightHinge}px 50%`,
      }}
    >
      <div
        style={{
          position: "absolute",
          left: LEAF.glass.x,
          top: LEAF.glass.y,
          width: LEAF.glass.w,
          height: LEAF.glass.h,
          background:
            "linear-gradient(115deg, rgba(255,255,255,0.32) 0%, rgba(255,255,255,0.06) 26%, rgba(255,255,255,0) 42%, rgba(255,255,255,0.16) 55%, rgba(255,255,255,0) 64%), rgba(220,235,240,0.12)",
          opacity: 0,
        }}
      />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" draggable={false} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block" }} />
    </div>
  )
}

// ─────────────────────────────────────────────────────────────
// WebGL wind: sways foliage and ripples the sea using a mask.
// ─────────────────────────────────────────────────────────────
const VERT = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`

const FRAG = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D uImg;
uniform sampler2D uMask;
uniform float uTime;
uniform vec2 uRes;
varying vec2 vUv;
void main() {
  vec2 px = vUv * uRes;
  vec2 m = texture2D(uMask, vUv).rg;
  float t = uTime;
  // Foliage: slow gusts rolling across the scene + leaf-level flutter.
  float gust = 0.55 + 0.45 * sin(t * 0.55 - px.x * 0.0025) * sin(t * 0.31 + 1.7);
  float sway = sin(t * 1.35 + px.y * 0.035 + px.x * 0.008) + 0.45 * sin(t * 2.9 + px.x * 0.06 + px.y * 0.025);
  float flutter = sin(t * 4.3 + px.x * 0.21 + px.y * 0.17) * 0.35;
  vec2 off = vec2((sway * gust + flutter) * 2.6, (cos(t * 1.9 + px.x * 0.03) * 0.6 + flutter * 0.6)) * m.r;
  // Sea: gentle horizontal drift and vertical ripple.
  off += vec2(sin(t * 0.9 + px.y * 0.35) * 0.9, sin(t * 2.2 + px.x * 0.045 + px.y * 0.6) * 1.1) * m.g;
  vec4 c = texture2D(uImg, (px - off) / uRes);
  // Sun glints on the water, broken up so they never read as a grid.
  float g = sin(px.x * 0.19 + t * 1.6 + sin(px.y * 0.11) * 3.0) * sin(px.y * 0.73 - t * 1.1 + px.x * 0.02);
  float patch = smoothstep(0.35, 1.0, sin(px.x * 0.013 + px.y * 0.05 + t * 0.35) * sin(px.x * 0.031 - t * 0.2 + 1.3));
  c.rgb += pow(max(g, 0.0), 24.0) * 0.5 * patch * m.g;
  gl_FragColor = vec4(c.rgb, 1.0);
}`

function createWindScene(canvas: HTMLCanvasElement, imgSrc: string, maskSrc: string) {
  let gl: WebGLRenderingContext | null = null
  try {
    gl = canvas.getContext("webgl", { alpha: false, antialias: false, premultipliedAlpha: false }) as WebGLRenderingContext | null
  } catch {
    gl = null
  }
  if (!gl) return null
  const g = gl

  const compile = (type: number, src: string) => {
    const sh = g.createShader(type)!
    g.shaderSource(sh, src)
    g.compileShader(sh)
    return g.getShaderParameter(sh, g.COMPILE_STATUS) ? sh : null
  }
  const vs = compile(g.VERTEX_SHADER, VERT)
  const fs = compile(g.FRAGMENT_SHADER, FRAG)
  if (!vs || !fs) return null
  const prog = g.createProgram()!
  g.attachShader(prog, vs)
  g.attachShader(prog, fs)
  g.linkProgram(prog)
  if (!g.getProgramParameter(prog, g.LINK_STATUS)) return null
  g.useProgram(prog)

  const buf = g.createBuffer()
  g.bindBuffer(g.ARRAY_BUFFER, buf)
  g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), g.STATIC_DRAW)
  const aPos = g.getAttribLocation(prog, "aPos")
  g.enableVertexAttribArray(aPos)
  g.vertexAttribPointer(aPos, 2, g.FLOAT, false, 0, 0)
  const uTime = g.getUniformLocation(prog, "uTime")
  g.uniform2f(g.getUniformLocation(prog, "uRes"), canvas.width, canvas.height)
  g.uniform1i(g.getUniformLocation(prog, "uImg"), 0)
  g.uniform1i(g.getUniformLocation(prog, "uMask"), 1)

  let ok = false
  let disposed = false
  const load = (src: string, unit: number) =>
    new Promise<boolean>((resolve) => {
      const img = new Image()
      img.decoding = "async"
      img.onload = () => {
        if (disposed) return resolve(false)
        const tex = g.createTexture()
        g.activeTexture(g.TEXTURE0 + unit)
        g.bindTexture(g.TEXTURE_2D, tex)
        g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, true)
        g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, img)
        g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR)
        g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR)
        g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE)
        g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE)
        resolve(true)
      }
      img.onerror = () => resolve(false)
      img.src = src
    })

  const ready = Promise.all([load(imgSrc, 0), load(maskSrc, 1)]).then(([a, b]) => (ok = a && b && !disposed))

  return {
    ready,
    draw(time: number) {
      if (!ok) return
      g.uniform1f(uTime, time % 1000)
      g.drawArrays(g.TRIANGLE_STRIP, 0, 4)
    },
    dispose() {
      disposed = true
      ok = false
      g.getExtension("WEBGL_lose_context")?.loseContext()
    },
  }
}

// ─────────────────────────────────────────────────────────────
// Parlour interior (1600 × 1000 units): cream marble, teal arches
// and gold, matching the store seen through the windows.
// ─────────────────────────────────────────────────────────────
function rotate<T>(list: T[], by: number): T[] {
  if (list.length === 0) return list
  const n = by % list.length
  return list.slice(n).concat(list.slice(0, n))
}

/** A product photo standing on a baseline (x = centre, y = bottom). */
function Product({
  src,
  cx,
  bottom,
  height,
  ratio,
  rotate: deg = 0,
  shadow = true,
}: {
  src: string
  cx: number
  bottom: number
  height: number
  ratio: number
  rotate?: number
  shadow?: boolean
}) {
  const w = height * ratio
  return (
    <g transform={deg ? `rotate(${deg} ${cx} ${bottom})` : undefined}>
      {shadow && <ellipse cx={cx} cy={bottom - 2} rx={w * 0.46} ry={Math.max(3, w * 0.07)} fill="#3b2a10" opacity={0.25} />}
      <image href={src} x={cx - w / 2} y={bottom - height} width={w} height={height} preserveAspectRatio="xMidYMax meet" />
    </g>
  )
}

function arch(x0: number, x1: number, top: number, bottom: number) {
  const r = (x1 - x0) / 2
  return `M${x0} ${bottom} V${top + r} A${r} ${r} 0 0 1 ${x1} ${top + r} V${bottom} Z`
}

function splitAccent(text: string, accent?: string) {
  if (!accent) return [{ text, accent: false }]
  const i = text.toLowerCase().indexOf(accent.toLowerCase())
  if (i < 0) return [{ text, accent: false }]
  return [
    { text: text.slice(0, i), accent: false },
    { text: text.slice(i, i + accent.length), accent: true },
    { text: text.slice(i + accent.length), accent: false },
  ].filter((part) => part.text)
}

/** The little sun doodle from the website hero. */
function SunDoodle({ x, y, r, stroke = INK }: { x: number; y: number; r: number; stroke?: string }) {
  return (
    <g stroke={stroke} strokeWidth={r * 0.28} strokeLinecap="round" fill="none">
      <circle cx={x} cy={y} r={r} />
      {Array.from({ length: 8 }, (_, i) => {
        const a = (Math.PI * 2 * i) / 8
        return (
          <line
            key={i}
            x1={x + Math.cos(a) * r * 1.7}
            y1={y + Math.sin(a) * r * 1.7}
            x2={x + Math.cos(a) * r * 2.3}
            y2={y + Math.sin(a) * r * 2.3}
          />
        )
      })}
    </g>
  )
}

function Parlour({
  products,
  logo,
  ticker,
  badge,
}: {
  products: KingHeroProducts
  logo: string
  ticker: string[] | false
  badge: string | false
}) {
  const { tubs, bars } = products
  const center = arch(590, 1010, 380, 790)
  const left = arch(170, 470, 400, 790)
  const right = arch(1130, 1430, 400, 790)
  const tickerLine = ticker && ticker.length ? ticker.map((t) => t.toUpperCase()) : null
  return (
    <svg viewBox={`0 0 ${INT_W} ${INT_H}`} width={INT_W} height={INT_H} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
      <defs>
        <clipPath id="ki-center-clip">
          <path d={center} />
        </clipPath>
        <filter id="ki-shadow" x="-30%" y="-20%" width="160%" height="150%">
          <feDropShadow dx="0" dy="12" stdDeviation="10" floodColor="#062f3d" floodOpacity="0.35" />
        </filter>
        <filter id="ki-soft" x="-20%" y="-20%" width="140%" height="160%">
          <feDropShadow dx="0" dy="6" stdDeviation="6" floodColor="#8a6500" floodOpacity="0.25" />
        </filter>
      </defs>

      {/* sunny wall with the website's thin circle lines */}
      <rect x={-1200} y={-1200} width={INT_W + 2400} height={INT_H + 2400} fill={SUN} />
      <circle cx={1380} cy={130} r={300} fill="none" stroke={INK} strokeWidth={1.5} opacity={0.12} />
      <circle cx={140} cy={860} r={260} fill="none" stroke={INK} strokeWidth={1.5} opacity={0.12} />
      <SunDoodle x={1078} y={392} r={13} />
      <SunDoodle x={520} y={520} r={9} stroke={OCEAN_DEEP} />

      {/* side arches as pastel cards with milk-white shelves: tubs left, bars right */}
      {[left, right].map((d, side) => (
        <g key={side}>
          <path d={d} fill={side === 0 ? PINK : MINT} />
          {[615, 772].map((y, row) => {
            const x0 = side === 0 ? 170 : 1130
            return (
              <g key={y}>
                {side === 0
                  ? rotate(tubs, row * 2)
                      .slice(0, 2)
                      .map((src, i) => <Product key={i} src={src} cx={x0 + 88 + i * 124} bottom={y} height={122} ratio={TUB_RATIO} />)
                  : rotate(bars, row)
                      .slice(0, 3)
                      .map((src, i) => <Product key={i} src={src} cx={x0 + 70 + i * 80} bottom={y} height={142} ratio={BAR_RATIO} />)}
                <rect x={x0 + 14} y={y - 1} width={272} height={9} rx={4.5} fill={MILK} filter="url(#ki-soft)" />
              </g>
            )
          })}
        </g>
      ))}

      {/* centre arch: deep teal with the pink blob behind the hero display */}
      <path d={center} fill={OCEAN_DEEP} />
      <g clipPath="url(#ki-center-clip)">
        <ellipse cx={800} cy={640} rx={170} ry={190} fill={PINK} />
        <ellipse cx={800} cy={640} rx={150} ry={170} fill="none" stroke={INK} strokeWidth={1.5} strokeDasharray="3 6" opacity={0.35} />
      </g>
      <image href={logo} x={800 - 84} y={404} width={168} height={168 * LOGO_RATIO} preserveAspectRatio="xMidYMid meet" filter="url(#ki-shadow)" />
      <g filter="url(#ki-shadow)">
        <Product src={products.heroLeft} cx={688} bottom={748} height={226} ratio={BAR_RATIO} rotate={-10} shadow={false} />
        <Product src={products.heroRight} cx={912} bottom={748} height={226} ratio={BAR_RATIO} rotate={10} shadow={false} />
        <Product src={products.hero} cx={800} bottom={758} height={212} ratio={TUB_RATIO} shadow={false} />
      </g>
      {/* plinth */}
      <rect x={636} y={752} width={328} height={38} rx={10} fill={MILK} />

      {badge && (
        <g transform="translate(1004 700) rotate(-12)">
          <circle r={50} fill={OCEAN} stroke={MILK} strokeWidth={4} />
          <text textAnchor="middle" fontFamily={DISPLAY} fontWeight={900} fontSize={13} letterSpacing={0.5} fill={MILK}>
            {badge
              .toUpperCase()
              .split(" ")
              .map((w, i, all) => (
                <tspan key={i} x={0} y={(i - (all.length - 1) / 2) * 15 + 5}>
                  {w}
                </tspan>
              ))}
          </text>
        </g>
      )}

      {/* counter: milk-white top, ocean-teal front */}
      <rect x={-1200} y={790} width={INT_W + 2400} height={18} fill={MILK} />
      <rect x={-1200} y={808} width={INT_W + 2400} height={1400} fill={OCEAN} />

      {/* ticker band, like the website */}
      {tickerLine && (
        <g>
          <rect x={-1200} y={0} width={INT_W + 2400} height={58} fill={OCEAN} />
          <g className="king-hero-marquee">
            {Array.from({ length: 6 }, (_, i) => (
              <text
                key={i}
                x={-1200 + i * 1000}
                y={37}
                fontFamily={DISPLAY}
                fontWeight={900}
                fontSize={19}
                letterSpacing={1}
                fill={MILK}
                textLength={960}
                lengthAdjust="spacing"
              >
                {tickerLine.map((t, j) => (
                  <tspan key={j}>
                    {t}
                    <tspan fill={SUN}>{"   •   "}</tspan>
                  </tspan>
                ))}
              </text>
            ))}
          </g>
        </g>
      )}
    </svg>
  )
}

// Petals start near the bougainvillea on both sides of the scene.
const PETALS = [
  { x: 4, size: 12, color: "#d6247f", dur: 13, delay: -2, drift: 14 },
  { x: 10, size: 10, color: "#ef5aa8", dur: 16, delay: -9, drift: 10 },
  { x: 16, size: 9, color: "#f28a2e", dur: 12, delay: -5, drift: 16 },
  { x: 22, size: 11, color: "#b5179e", dur: 15, delay: -12, drift: 8 },
  { x: 7, size: 8, color: "#ff7ab8", dur: 18, delay: -15, drift: 18 },
  { x: 28, size: 9, color: "#e04f97", dur: 14, delay: -7, drift: 12 },
  { x: 72, size: 10, color: "#f07c22", dur: 14, delay: -3, drift: -12 },
  { x: 78, size: 12, color: "#d6247f", dur: 17, delay: -10, drift: -16 },
  { x: 84, size: 9, color: "#ff8fc2", dur: 12, delay: -6, drift: -9 },
  { x: 90, size: 11, color: "#c2188a", dur: 15, delay: -13, drift: -14 },
  { x: 95, size: 8, color: "#f59a3d", dur: 19, delay: -1, drift: -18 },
  { x: 66, size: 9, color: "#e85aa6", dur: 16, delay: -11, drift: -10 },
]

const KEYFRAMES = `
@keyframes king-hero-bounce {
  0%, 100% { transform: translateY(0); opacity: 0.55; }
  50% { transform: translateY(5px); opacity: 1; }
}
@keyframes king-hero-pulse {
  0% { box-shadow: 0 0 0 0 rgba(250,176,1,0.55); }
  100% { box-shadow: 0 0 0 16px rgba(250,176,1,0); }
}
@keyframes king-hero-flicker {
  0%, 100% { opacity: 0.85; } 22% { opacity: 1; } 40% { opacity: 0.78; } 63% { opacity: 0.95; } 80% { opacity: 0.82; }
}
@keyframes king-hero-fall {
  0% { transform: translate3d(0, -6vh, 0); opacity: 0; }
  8% { opacity: 1; }
  85% { opacity: 1; }
  100% { transform: translate3d(var(--drift), 106vh, 0); opacity: 0; }
}
@keyframes king-hero-tumble {
  0% { transform: translateX(0) rotate(0deg) rotateX(0deg); }
  25% { transform: translateX(14px) rotate(80deg) rotateX(60deg); }
  50% { transform: translateX(0) rotate(170deg) rotateX(0deg); }
  75% { transform: translateX(-14px) rotate(260deg) rotateX(60deg); }
  100% { transform: translateX(0) rotate(360deg) rotateX(0deg); }
}
.king-hero-petal {
  position: absolute; top: 0; display: block;
  animation-name: king-hero-fall; animation-timing-function: linear; animation-iteration-count: infinite;
}
.king-hero-petal > span {
  display: block; border-radius: 70% 0 70% 0; opacity: 0.92;
  box-shadow: inset -2px -2px 4px rgba(0,0,0,0.15);
  animation: king-hero-tumble 4s ease-in-out infinite;
}
.king-hero-flicker { animation: king-hero-flicker 3.2s ease-in-out infinite; }
@keyframes king-hero-spin { to { transform: rotate(360deg); } }
.king-hero-spin { animation: king-hero-spin 22s linear infinite; }
.king-hero-confetti { animation: king-hero-spin 1.2s linear infinite; }
@keyframes king-hero-wobble { 0%, 100% { transform: rotate(-2.5deg); } 50% { transform: rotate(2.5deg); } }
.king-hero-wobble { transform-box: fill-box; transform-origin: 50% 100%; animation: king-hero-wobble 1.9s ease-in-out infinite; }
.king-hero-hint-ring {
  display: inline-flex; align-items: center; justify-content: center;
  width: 46px; height: 46px; border-radius: 999px; color: ${YELLOW};
  border: 1.5px solid rgba(255,214,107,0.9); background: rgba(0,30,42,0.45);
  backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px);
  animation: king-hero-pulse 2s ease-out infinite;
}
.king-hero-btn {
  display: inline-flex; align-items: center; gap: 10px;
  height: 50px; padding: 0 24px; border-radius: 999px;
  font-family: ${SANS}; font-size: 13px; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase;
  text-decoration: none; transition: transform .2s ease, box-shadow .2s ease, background .2s ease;
}
.king-hero-btn:hover { transform: translateY(-2px); }
.king-hero-btn:focus-visible { outline: 3px solid ${INK}; outline-offset: 3px; }
.king-hero-btn--primary { background: ${SUN}; color: ${INK}; box-shadow: 0 8px 22px rgba(6,47,61,0.25); }
.king-hero-btn--primary:hover { box-shadow: 0 12px 28px rgba(6,47,61,0.35); }
.king-hero-btn--ghost { background: ${MILK}; color: ${INK}; box-shadow: 0 8px 22px rgba(6,47,61,0.2); }
.king-hero-btn--ghost:hover { background: #fff; }
.king-hero-outline { color: transparent; -webkit-text-stroke: 2px ${INK}; }
.king-hero-ribbon { position: relative; overflow: hidden; isolation: isolate; }
.king-hero-ribbon::after { content: ""; position: absolute; inset: -20% auto -20% -40%; width: 30%; z-index: -1; background: linear-gradient(100deg, transparent, rgba(255,255,255,0.85), transparent); transform: skewX(-18deg); animation: king-hero-shine 3.2s ease-in-out infinite; }
@keyframes king-hero-shine { 0%, 55% { left: -40%; } 100% { left: 130%; } }
@media (prefers-reduced-motion: reduce) { .king-hero-ribbon::after { animation: none; display: none; } }
@keyframes king-hero-marquee { from { transform: translateX(0); } to { transform: translateX(-1000px); } }
.king-hero-marquee { animation: king-hero-marquee 26s linear infinite; }
.king-hero-skip {
  position: absolute; right: clamp(12px, 2.5vw, 24px); bottom: clamp(14px, 2.4vw, 22px); z-index: 3;
  font-family: ${SANS}; font-size: 12px; font-weight: 600; letter-spacing: 0.14em; text-transform: uppercase;
  color: rgba(255,246,227,0.85); background: rgba(0,30,42,0.4); border: 1px solid rgba(255,241,184,0.4);
  border-radius: 999px; padding: 8px 14px; cursor: pointer; transition: opacity .4s ease, color .2s ease;
  backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px);
}
.king-hero-skip:hover { color: #fff; }
@media (max-width: 480px) {
  .king-hero-btn { height: 46px; padding: 0 18px; font-size: 14px; }
}
@media (prefers-reduced-motion: reduce) {
  .king-hero-hint-ring, .king-hero-flicker, .king-hero-marquee, .king-hero-spin, .king-hero-confetti, .king-hero-wobble { animation: none; }
  .king-hero-petal { display: none; }
}
`
