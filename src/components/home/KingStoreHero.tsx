"use client"

import { useEffect, useRef } from "react"
import { ArrowRight, ChevronDown, MapPin } from "lucide-react"

// ─────────────────────────────────────────────────────────────
// KING ICE CREAM — scroll-locked "welcome to the palace" hero
//
// Scroll input (wheel / touch / keyboard) scrubs a camera move toward a
// storybook Mysore Palace under a twilight sky, through the arch beneath
// its golden dome and into the King parlour:
//
//   0.00 – 0.45  camera eases toward the palace, under the King banner,
//                and the arch warms up
//   0.30 – 0.92  camera glides into the arch at an even pace while
//                sprinkles burst out toward the visitor
//   0.55 – 1.00  the parlour dissolves in around you, its centre arch
//                lined up with the palace arch, then settles; headline +
//                CTAs fade in
//
// The palace is alive before anyone scrolls: fireworks burst in the sky
// behind the domes (masked to the sky, so they never cover the palace),
// the bulbs along the facade twinkle, a King banner sways over the arch
// and marigold petals drift down.
//
// While the hero is at the top of the viewport the page is locked and
// input only scrubs the animation (forward and backward). Once the reveal
// is finished and the user keeps scrolling down, the page unlocks and
// continues normally; scrolling back up to the top re-locks it and plays
// the scene in reverse.
//
// The scene is adapted from "Front side view of Mysore Palace at Dusk" by
// Shivamallika (CC BY-SA 4.0, via Wikimedia Commons): painterly palace,
// painted sky and a reflecting pool. Credited on screen.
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
  /** Palace scene, painted in an animated-storybook style (3840 × 2316). */
  palace: string
  /** Alpha mask of the sky in the palace scene; fireworks only show through it. */
  skyMask: string
  /** King logo, shown in the palace arch, on the banner and in the parlour. */
  logo: string
}

export interface KingStoreHeroProps {
  /** Intro title shown in front of the store (fades out on scroll). */
  title?: string
  /** Label above the animated arrow at the bottom. */
  scrollHint?: string
  /** Gold lettering on the banner over the arch, under the logo. `false` hides it. */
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
  /** Palace scene layers. */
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
  palace: "/images/palace/palace-storybook.webp",
  skyMask: "/images/palace/sky-mask.png",
  logo: "/images/store-intro/brand/king-logo.png",
}

const PHOTO_CREDIT = {
  text: "Based on a photo by Shivamallika · CC BY-SA 4.0",
  href: "https://commons.wikimedia.org/wiki/File:Front_side_view_of_Mysore_Palace_at_Dusk.jpg",
}

// Natural aspect ratios (width / height) of the product cut-outs
const TUB_RATIO = 0.87
const BAR_RATIO = 0.42

// Brand palette
const YELLOW = "#fab001"
const CREAM = "#fff6e3"
const NIGHT_SKY = "#201b4b" // the painted sky at its top edge
const NIGHT_GROUND = "#4a3444" // and the reflecting pool at its bottom edge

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

// Palace scene, in its own pixel units (3840 × 2316).
const STAGE_W = 3840
const STAGE_H = 2316
// On portrait screens keep about this much of the scene across (the
// central bays and the golden dome) and let sky and pool fill the rest.
const PORTRAIT_SPAN = 1980
// The arch beneath the golden dome (photo units, top-centre point) and its
// twin in the parlour. The camera glides toward the first and comes to rest
// exactly where the second rests, so the scenes dissolve into each other
// with the arches and logos lined up.
const INNER_ARCH = { x: 1997, top: 1455, w: 260 }
const PARLOUR_ARCH = { x: 800, top: 380, w: 420 }
const LOGO_RATIO = 375 / 578
// King banner hung from the parapet above the arch.
const BANNER = { x: INNER_ARCH.x, top: 1236, w: 236, h: 214 }
// The brightest bulbs on the facade (found in the source photo), which twinkle.
const TWINKLES = [[3422,1031],[2956,1072],[1619,1488],[1251,1497],[2856,1702],[2142,929],[1450,1122],[2855,1133],[498,1529],[2264,1531],[1975,1541],[2981,1702],[1296,1703],[2612,1703],[2112,1704],[2366,1704],[489,1288],[3446,1361],[2771,1519],[2639,1521],[1428,1552],[953,1702],[1903,1703],[2256,1705],[1477,1706],[1597,1716],[1779,1722],[3451,1483],[2510,1524],[1142,1703],[1826,1613],[838,1701],[1575,1184],[1701,1625],[1795,1495],[2904,1382],[2481,1705],[2732,1705],[2907,1497],[747,1555],[266,1717],[937,1549]]

// Sprinkles that burst out of the arch as the camera nears it (deterministic,
// so scrolling back rewinds them). Sized relative to the arch.
const CONFETTI_U = INNER_ARCH.w / 162
const CONFETTI = (() => {
  let seed = 7
  const rand = () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const u = CONFETTI_U
  const colors = ["#fece51", "#f9c0d1", "#bee3dd", "#00799b", "#fef8e6", "#d9ccf2", "#ff9f6e", "#e2457f"]
  return Array.from({ length: 96 }, () => {
    const dx = (rand() - 0.5) * 300
    const side = dx < 0 ? -1 : 1
    return {
      ox: INNER_ARCH.x + dx * u,
      oy: INNER_ARCH.top + (110 + rand() * 260) * u,
      vx: (side * (120 + rand() * 620) + (rand() - 0.5) * 160) * u,
      vy: -(220 + rand() * 420) * u,
      g: (820 + rand() * 300) * u,
      start: 0.13 + rand() * 0.2,
      rod: rand() < 0.68,
      color: colors[Math.floor(rand() * colors.length)],
      spin: 0.6 + rand() * 1.4,
      rot: Math.floor(rand() * 180),
    }
  })
})()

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
  const fireworksRef = useRef<HTMLCanvasElement>(null)
  const stillRef = useRef<HTMLImageElement>(null)
  const interiorRef = useRef<HTMLDivElement>(null)
  const archGlowRef = useRef<HTMLDivElement>(null)
  const creditRef = useRef<HTMLAnchorElement>(null)
  const petalsRef = useRef<HTMLDivElement>(null)
  const flashRef = useRef<HTMLDivElement>(null)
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

    // Fireworks over the palace (only stepped while the sky is on screen).
    const fireworks = !reduceMotion && fireworksRef.current ? createFireworks(fireworksRef.current) : null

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
      // Cover on landscape screens; on portrait screens keep the central
      // bays and the golden dome across and let sky and forecourt fill
      // above and below.
      s = Math.max(vw / STAGE_W, Math.min(vh / STAGE_H, vw / PORTRAIT_SPAN))
      tx = (vw - STAGE_W * s) / 2
      ty = (vh - STAGE_H * s) * (STAGE_H * s < vh ? 0.3 : 0.35)
      si = Math.max(vw / INT_W, vh / INT_H)
      zoomEnd = Math.max(1.05, (PARLOUR_ARCH.w * si) / (INNER_ARCH.w * s))
      startX = tx + INNER_ARCH.x * s
      startY = ty + INNER_ARCH.top * s
      restX = vw / 2 + (PARLOUR_ARCH.x - INT_W / 2) * si
      restY = vh / 2 + (PARLOUR_ARCH.top - INT_H / 2) * si
      // Feather the scene's top and bottom edge into sky / pool when they show.
      const feather =
        STAGE_H * s < vh - 1 ? "linear-gradient(180deg, transparent 0, #000 5%, #000 90%, transparent 100%)" : "none"
      if (stillRef.current) {
        stillRef.current.style.maskImage = feather
        stillRef.current.style.webkitMaskImage = feather
      }
      rendered = -1
    }

    // ── scene ─────────────────────────────────────────────────
    // One continuous camera move: a gentle approach while the arch warms up,
    // then an even-paced glide (log-space, so the speed feels constant)
    // that comes to rest on the inner arch.
    function zoomAt(p: number) {
      const approach = Math.min(1.3, Math.sqrt(zoomEnd))
      return Math.exp(
        Math.log(approach) * smooth(range(p, 0, 0.42)) + Math.log(zoomEnd / approach) * easeInOutSine(range(p, 0.28, 0.86)),
      )
    }

    function render(p: number) {
      const open = easeInOutCubic(range(p, 0.06, 0.42))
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

      if (archGlowRef.current) archGlowRef.current.style.opacity = String(0.35 + 0.65 * open)
      // Sprinkles burst out of the arch toward the camera.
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
      if (fireworksRef.current) fireworksRef.current.style.opacity = String(1 - smooth(range(p, 0.16, 0.4)))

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
      if (creditRef.current) {
        const show = p < 0.2
        creditRef.current.style.opacity = show ? "1" : "0"
        creditRef.current.style.pointerEvents = show ? "auto" : "none"
        creditRef.current.tabIndex = show ? 0 : -1
      }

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
      // Fireworks only need stepping while the sky is on screen.
      if (fireworks && inView && current < 0.4 && !document.hidden) fireworks.step(dt)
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
      unlock()
      navigateHandlerRef.current = () => {}
      skipHandlerRef.current = () => {}
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scrubDistance])

  return (
    <section
      ref={sectionRef}
      data-testid="storefront-intro"
      data-lenis-prevent
      aria-label="King Ice Cream — welcome to the palace"
      className={className}
      style={{
        position: "relative",
        height: "100dvh",
        minHeight: 480,
        width: "100%",
        overflow: "hidden",
        background: NIGHT_SKY,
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

      {/* ── Interior: the parlour beyond the arch ── */}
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

      {/* ── Palace ── */}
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
        {/* night sky above and pool below, for tall (portrait) screens */}
        <div style={{ position: "absolute", left: -4000, right: -4000, top: -4800, height: 5000, background: `linear-gradient(180deg, #120d33 0%, ${NIGHT_SKY} 100%)` }} />
        <div style={{ position: "absolute", left: -4000, right: -4000, top: STAGE_H - 200, height: 5000, background: NIGHT_GROUND }} />

        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          ref={stillRef}
          src={art.palace}
          alt=""
          draggable={false}
          fetchPriority="high"
          style={{ position: "absolute", left: 0, top: 0, width: STAGE_W, height: STAGE_H, display: "block" }}
        />

        {/* fireworks, showing only through the sky */}
        <canvas
          ref={fireworksRef}
          width={FW_W}
          height={FW_H}
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            width: STAGE_W,
            height: STAGE_H,
            mixBlendMode: "screen",
            maskImage: `url(${art.skyMask})`,
            maskSize: "100% 100%",
            WebkitMaskImage: `url(${art.skyMask})`,
            WebkitMaskSize: "100% 100%",
          }}
        />

        {/* bulbs along the facade twinkling */}
        {TWINKLES.map(([x, y], i) => (
          <span
            key={i}
            className="king-hero-twinkle"
            style={{
              left: x - 40,
              top: y - 40,
              animationDelay: `${-((i * 0.73) % 3.4).toFixed(2)}s`,
              animationDuration: `${2.6 + (i % 5) * 0.35}s`,
            }}
          />
        ))}

        {/* warm light deep inside the arch, brightening as we approach */}
        <div
          ref={archGlowRef}
          style={{
            position: "absolute",
            left: INNER_ARCH.x - INNER_ARCH.w * 1.4,
            top: INNER_ARCH.top - INNER_ARCH.w * 0.5,
            width: INNER_ARCH.w * 2.8,
            height: INNER_ARCH.w * 2.2,
            background: "radial-gradient(ellipse 30% 36% at 50% 52%, rgba(255,236,180,0.6), rgba(255,206,110,0.2) 50%, rgba(255,206,110,0) 75%)",
            mixBlendMode: "screen",
            opacity: 0.35,
          }}
        />

        {/* King banner hung from the parapet above the arch */}
        <PalaceBanner logo={art.logo} tagline={tagline} />

        {/* Sprinkles bursting out of the arch */}
        <div ref={confettiRef} style={{ position: "absolute", left: 0, top: 0 }}>
          {CONFETTI.map((c, i) => (
            <span key={i} style={{ position: "absolute", left: 0, top: 0, opacity: 0, willChange: "transform" }}>
              <span
                className="king-hero-confetti"
                style={{
                  display: "block",
                  width: (c.rod ? 20 : 10) * CONFETTI_U,
                  height: (c.rod ? 6 : 10) * CONFETTI_U,
                  marginLeft: (c.rod ? -10 : -5) * CONFETTI_U,
                  marginTop: (c.rod ? -3 : -5) * CONFETTI_U,
                  borderRadius: c.rod ? 3 * CONFETTI_U : "50%",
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

      {/* Drifting marigold and rose petals */}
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

      {/* ── Intro copy (in front of the palace) ── */}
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
          background: "linear-gradient(180deg, rgba(26,16,62,0) 0%, rgba(26,16,62,0.42) 45%, rgba(26,16,62,0.74) 100%)",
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

      <a ref={creditRef} href={PHOTO_CREDIT.href} target="_blank" rel="noopener noreferrer" className="king-hero-credit">
        {PHOTO_CREDIT.text}
      </a>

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
// King banner: teal silk with gold trim, the logo and the tagline,
// hung from the palace parapet above the arch and swaying gently.
// ─────────────────────────────────────────────────────────────
function PalaceBanner({ logo, tagline }: { logo: string; tagline: [string, string] | false }) {
  const { x, top, w, h } = BANNER
  const tail = 30 // depth of the swallowtail cut
  const outline = `M0 0 H${w} V${h} L${w / 2} ${h - tail} L0 ${h} Z`
  const inner = `M10 10 H${w - 10} V${h - 12} L${w / 2} ${h - tail - 10} L10 ${h - 12} Z`
  return (
    <div className="king-hero-banner" style={{ position: "absolute", left: x - w / 2, top, width: w, height: h + 16 }}>
      <svg viewBox={`0 -16 ${w} ${h + 16}`} width={w} height={h + 16} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        <defs>
          <linearGradient id="kb-silk" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#043f4f" />
            <stop offset="0.18" stopColor="#0b7c94" />
            <stop offset="0.5" stopColor="#0a6a80" />
            <stop offset="0.82" stopColor="#0b7c94" />
            <stop offset="1" stopColor="#043f4f" />
          </linearGradient>
          <linearGradient id="kb-gold" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff1b8" />
            <stop offset="0.45" stopColor="#f3c552" />
            <stop offset="1" stopColor="#b97a00" />
          </linearGradient>
          <linearGradient id="kb-light" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#000" stopOpacity="0.35" />
            <stop offset="0.35" stopColor="#000" stopOpacity="0" />
            <stop offset="1" stopColor="#ffcf6a" stopOpacity="0.22" />
          </linearGradient>
          <filter id="kb-shadow" x="-20%" y="-10%" width="140%" height="130%">
            <feDropShadow dx="0" dy="8" stdDeviation="8" floodColor="#1a0b00" floodOpacity="0.55" />
          </filter>
        </defs>
        {/* gilded rod and cords */}
        <rect x={-14} y={-14} width={w + 28} height={10} rx={5} fill="url(#kb-gold)" />
        <circle cx={-16} cy={-9} r={8} fill="url(#kb-gold)" />
        <circle cx={w + 16} cy={-9} r={8} fill="url(#kb-gold)" />
        <g filter="url(#kb-shadow)">
          <path d={outline} fill="url(#kb-silk)" />
          {/* folds in the silk */}
          {[0.22, 0.4, 0.6, 0.78].map((f) => (
            <path key={f} d={`M${w * f} 0 V${h - tail * 0.6}`} stroke="#000" strokeOpacity="0.14" strokeWidth={6} />
          ))}
          <path d={inner} fill="none" stroke="url(#kb-gold)" strokeWidth={4} />
          <path d={outline} fill="url(#kb-light)" />
        </g>
        <rect x={w / 2 - 70} y={24} width={140} height={140 * LOGO_RATIO + 14} rx={14} fill={MILK} />
        <image href={logo} x={w / 2 - 63} y={31} width={126} height={126 * LOGO_RATIO} preserveAspectRatio="xMidYMid meet" />
        {tagline &&
          tagline.map((line, i) => (
            <text key={i} x={w / 2} y={150 + i * 21} textAnchor="middle" fontFamily={SERIF} fontSize={16} fontWeight={700} letterSpacing={2.5} fill="url(#kb-gold)">
              {line}
            </text>
          ))}
        {/* tassels */}
        {[0, w].map((tx) => (
          <g key={tx} transform={`translate(${tx} ${h - 2})`}>
            <circle r={6} fill="url(#kb-gold)" />
            <path d="M-5 4 L0 34 L5 4 Z" fill="url(#kb-gold)" />
          </g>
        ))}
      </svg>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────
// Fireworks: rockets rise behind the palace (the sky mask hides them
// until they clear the roofline) and burst in King's colours. Drawn on
// a quarter-resolution canvas with additive light and fading trails.
// ─────────────────────────────────────────────────────────────
const FW_W = 960
const FW_H = 579
const FW_COLORS = [
  ["#ffd36b", "#fff1b8"],
  ["#ff8fc2", "#ffe0ee"],
  ["#5fe0ff", "#e6fbff"],
  ["#ffb347", "#fff1b8"],
  ["#fef8e6", "#ffd36b"],
]

type Rocket = { x: number; y: number; vy: number; burstAt: number; colors: string[] }
type Spark = { x: number; y: number; vx: number; vy: number; life: number; age: number; color: string }

function createFireworks(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d")
  const rockets: Rocket[] = []
  const sparks: Spark[] = []
  let untilNext = 0.4
  const rand = (a: number, b: number) => a + Math.random() * (b - a)

  function launch() {
    rockets.push({
      x: rand(90, FW_W - 90),
      y: rand(400, 470),
      vy: -rand(240, 300),
      burstAt: rand(70, 220),
      colors: FW_COLORS[Math.floor(Math.random() * FW_COLORS.length)],
    })
  }

  function burst(r: Rocket) {
    const n = Math.floor(rand(70, 110))
    const speed = rand(70, 120)
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + rand(-0.05, 0.05)
      const v = speed * rand(0.55, 1)
      sparks.push({ x: r.x, y: r.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rand(1.3, 2.1), age: 0, color: i % 4 ? r.colors[0] : r.colors[1] })
    }
  }

  function step(dt: number) {
    if (!ctx || dt <= 0) return
    untilNext -= dt
    if (untilNext <= 0) {
      launch()
      if (Math.random() < 0.35) launch()
      untilNext = rand(0.9, 1.8)
    }
    // fade what was drawn before, leaving trails
    ctx.globalCompositeOperation = "destination-out"
    ctx.fillStyle = `rgba(0,0,0,${Math.min(1, dt * 7)})`
    ctx.fillRect(0, 0, FW_W, FW_H)
    ctx.globalCompositeOperation = "lighter"

    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i]
      r.y += r.vy * dt
      r.vy += 60 * dt
      ctx.fillStyle = "#fff1b8"
      ctx.beginPath()
      ctx.arc(r.x, r.y, 1.6, 0, Math.PI * 2)
      ctx.fill()
      if (r.y <= r.burstAt || r.vy >= -40) {
        burst(r)
        rockets.splice(i, 1)
      }
    }
    for (let i = sparks.length - 1; i >= 0; i--) {
      const sp = sparks[i]
      sp.age += dt
      if (sp.age >= sp.life) {
        sparks.splice(i, 1)
        continue
      }
      const drag = Math.pow(0.35, dt)
      sp.vx *= drag
      sp.vy = sp.vy * drag + 42 * dt
      sp.x += sp.vx * dt
      sp.y += sp.vy * dt
      const fade = 1 - sp.age / sp.life
      ctx.globalAlpha = fade * (0.75 + Math.random() * 0.25)
      ctx.fillStyle = sp.color
      ctx.beginPath()
      ctx.arc(sp.x, sp.y, 1.1 + fade * 0.9, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.globalAlpha = 1
  }

  return { step }
}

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
  { x: 4, size: 12, color: "#f77f00", dur: 13, delay: -2, drift: 14 },
  { x: 10, size: 10, color: "#ffb627", dur: 16, delay: -9, drift: 10 },
  { x: 16, size: 9, color: "#e63946", dur: 12, delay: -5, drift: 16 },
  { x: 22, size: 11, color: "#ff9f1c", dur: 15, delay: -12, drift: 8 },
  { x: 7, size: 8, color: "#ffd166", dur: 18, delay: -15, drift: 18 },
  { x: 28, size: 9, color: "#e85d04", dur: 14, delay: -7, drift: 12 },
  { x: 72, size: 10, color: "#f77f00", dur: 14, delay: -3, drift: -12 },
  { x: 78, size: 12, color: "#ffb627", dur: 17, delay: -10, drift: -16 },
  { x: 84, size: 9, color: "#e63946", dur: 12, delay: -6, drift: -9 },
  { x: 90, size: 11, color: "#ff9f1c", dur: 15, delay: -13, drift: -14 },
  { x: 95, size: 8, color: "#ffd166", dur: 19, delay: -1, drift: -18 },
  { x: 66, size: 9, color: "#e85d04", dur: 16, delay: -11, drift: -10 },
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
@keyframes king-hero-twinkle {
  0%, 100% { opacity: 0; transform: scale(0.4) rotate(0deg); }
  45% { opacity: 1; transform: scale(1) rotate(20deg); }
  60% { opacity: 0.85; transform: scale(0.85) rotate(30deg); }
}
.king-hero-twinkle {
  position: absolute; width: 80px; height: 80px; opacity: 0; mix-blend-mode: screen;
  background:
    radial-gradient(circle, rgba(255,248,220,1) 0 6%, rgba(255,226,150,0.55) 14%, rgba(255,214,120,0) 34%),
    linear-gradient(90deg, transparent 48%, rgba(255,246,214,0.9) 50%, transparent 52%),
    linear-gradient(0deg, transparent 48%, rgba(255,246,214,0.9) 50%, transparent 52%);
  -webkit-mask-image: radial-gradient(circle, #000 0 40%, transparent 70%);
  mask-image: radial-gradient(circle, #000 0 40%, transparent 70%);
  animation: king-hero-twinkle 3s ease-in-out infinite;
}
@keyframes king-hero-sway { 0%, 100% { transform: rotate(-1.4deg); } 50% { transform: rotate(1.4deg); } }
.king-hero-banner { transform-origin: 50% 0; animation: king-hero-sway 5.5s ease-in-out infinite; }
.king-hero-credit {
  position: absolute; left: clamp(12px, 2.5vw, 24px); bottom: clamp(16px, 2.6vw, 24px); z-index: 3;
  font-family: ${SANS}; font-size: 10px; font-weight: 500; letter-spacing: 0.04em;
  color: rgba(255,246,227,0.6); text-decoration: none; transition: opacity .4s ease, color .2s ease;
}
.king-hero-credit:hover { color: #fff; text-decoration: underline; }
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
  .king-hero-hint-ring, .king-hero-flicker, .king-hero-marquee, .king-hero-spin, .king-hero-confetti, .king-hero-banner { animation: none; }
  .king-hero-twinkle { animation: none; opacity: 0; }
  .king-hero-petal { display: none; }
}
`
