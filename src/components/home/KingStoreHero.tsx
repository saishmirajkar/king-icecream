"use client"

import { useEffect, useRef } from "react"
import { ArrowRight, ChevronDown, MapPin } from "lucide-react"

// ─────────────────────────────────────────────────────────────
// KING ICE CREAM — scroll-locked "welcome to the palace" hero
//
// Scroll input (wheel / touch / keyboard) scrubs a camera move toward
// King's palace parlour, through its golden doors and into the royal
// shelf:
//
//   0.00 – 0.45  camera eases toward the palace while the glass doors
//                swing open and golden light floods out of the doorway,
//                with the King logo appearing in it
//   0.30 – 0.92  camera glides into the light at an even pace while
//                sprinkles burst out toward the visitor
//   0.55 – 1.00  the royal shelf dissolves in around you, its centre
//                arch lined up with the doorway, then settles; headline +
//                CTAs fade in
//
// The palace is alive before anyone scrolls: the chandelier and the
// fountains sparkle and bougainvillea petals drift down.
//
// While the hero is at the top of the viewport the page is locked and
// input only scrubs the animation (forward and backward). Once the reveal
// is finished and the user keeps scrolling down, the page unlocks and
// continues normally; scrolling back up to the top re-locks it and plays
// the scene in reverse.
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
  /** The palace parlour artwork (2752 × 1536). */
  palace: string
  /** The two door leaves, cut from the artwork at their exact place. */
  doorLeft: string
  doorRight: string
  /** King logo, shown in the doorway light and on the royal shelf. */
  logo: string
}

export interface KingStoreHeroProps {
  /** Intro title shown in front of the store (fades out on scroll). */
  title?: string
  /** Label above the animated arrow at the bottom. */
  scrollHint?: string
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
  palace: "/images/palace/palace-storefront.webp",
  doorLeft: "/images/palace/door-left.webp",
  doorRight: "/images/palace/door-right.webp",
  logo: "/images/store-intro/brand/king-logo.png",
}

// Natural aspect ratios (width / height) of the product cut-outs
const TUB_RATIO = 0.87
const BAR_RATIO = 0.42

// Brand palette
const YELLOW = "#fab001"
const CREAM = "#fff6e3"
const SKY_TOP = "#95b2d7" // the artwork's sky at its top edge
const PAVING = "#6b6354" // and its forecourt at the bottom edge

// The King website's look, used for the ending frame
const SUN = "#fece51"
const INK = "#073f52"
const MILK = "#fef8e6"
const DISPLAY = "var(--font-prata), Prata, Georgia, 'Times New Roman', serif"

const SERIF = DISPLAY
const SANS = DISPLAY
const GOLD_CSS_H = "linear-gradient(90deg, #b97a00 0%, #f7cf5a 22%, #fff1b8 45%, #d99a0b 70%, #f9c846 100%)"

// Palace artwork, in its own pixel units (2752 × 1536).
const STAGE_W = 2752
const STAGE_H = 1536
// On portrait screens keep about this much of the artwork across (the
// columns, the doors and the potted flowers) and let sky and paving fill
// the rest.
const PORTRAIT_SPAN = 1640
// The teal arch seen through the doors (artwork units, top-centre point) and
// its twin on the royal shelf. The camera glides toward the first and comes
// to rest exactly where the second rests, so the scenes dissolve into each
// other with the arches lined up.
const INNER_ARCH = { x: 1378, top: 818, w: 172 }
const PARLOUR_ARCH = { x: 800, top: 380, w: 420 }
const LOGO_RATIO = 375 / 578
// Shelf units → artwork units, once the shelf's arch sits on the doorway arch.
const ARCH_K = INNER_ARCH.w / PARLOUR_ARCH.w
// The double doors: both leaves together, and each leaf's width (the left
// one is hinged on its left edge, the right one on its right edge).
const LEAVES = { x: 1158, y: 558, w: 442, h: 664 }
const LEAF_W = { left: 220, right: 222 }
// King logo appearing in the doorway light, and where it ends up (on top of
// the shelf's logo, drawn 168 wide with its top at y = 404) once the scenes
// have dissolved into each other.
const WALL_LOGO = { top: 870, w: 190 }
const WALL_LOGO_END = { top: INNER_ARCH.top + (404 - PARLOUR_ARCH.top) * ARCH_K, w: 168 * ARCH_K }
// Glints on the chandelier crystals, the door handles and the fountains.
const SPARKLES = [
  [1352, 732], [1404, 748], [1378, 700], [1330, 770], [1428, 778],
  [1360, 942], [1396, 942],
  [178, 1136], [206, 1176], [190, 1214], [2586, 1130], [2560, 1172], [2598, 1210],
]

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
  const stillRef = useRef<HTMLImageElement>(null)
  const interiorRef = useRef<HTMLDivElement>(null)
  const leftDoorRef = useRef<HTMLDivElement>(null)
  const rightDoorRef = useRef<HTMLDivElement>(null)
  const doorLightRef = useRef<HTMLDivElement>(null)
  const doorGlowRef = useRef<HTMLDivElement>(null)
  const innerLogoRef = useRef<HTMLDivElement>(null)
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
      // Cover on landscape screens; on portrait screens keep the columns,
      // doors and flowers across and let sky and paving fill above and below.
      s = Math.max(vw / STAGE_W, Math.min(vh / STAGE_H, vw / PORTRAIT_SPAN))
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
      if (stillRef.current) {
        stillRef.current.style.maskImage = feather
        stillRef.current.style.webkitMaskImage = feather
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

      const angle = open * 96
      if (leftDoorRef.current) leftDoorRef.current.style.transform = `rotateY(${angle}deg)`
      if (rightDoorRef.current) rightDoorRef.current.style.transform = `rotateY(${-angle}deg)`
      for (const leaf of [leftDoorRef.current, rightDoorRef.current]) {
        const sheen = leaf?.lastElementChild as HTMLElement | null
        if (sheen) sheen.style.opacity = String(Math.sin(open * Math.PI) * 0.9)
      }
      // Golden light fills the doorway behind the leaves as they part…
      if (doorLightRef.current) doorLightRef.current.style.opacity = String(smooth(range(open, 0.04, 0.45)))
      // …and spills out over the steps.
      if (doorGlowRef.current) doorGlowRef.current.style.opacity = String(open)
      const logo = innerLogoRef.current
      if (logo) {
        // Pops into the light with a bounce as the doors open…
        const popT = range(p, 0.12, 0.3)
        logo.style.opacity = String(smooth(range(p, 0.1, 0.18)))
        const pop = 0.35 + 0.65 * backOut(popT)
        // …and during the dissolve glides into the shelf logo's place, so
        // only one logo is ever seen.
        const m = easeInOutSine(range(p, 0.5, 0.74))
        const k = 1 + (WALL_LOGO_END.w / WALL_LOGO.w - 1) * m
        const fromY = WALL_LOGO.top + (WALL_LOGO.w * LOGO_RATIO) / 2
        const toY = WALL_LOGO_END.top + (WALL_LOGO_END.w * LOGO_RATIO) / 2
        logo.style.transform = `translateY(${(toY - fromY) * m}px) scale(${k * pop})`
        const rays = logo.firstElementChild as SVGElement | null
        if (rays) rays.style.opacity = String(1 - smooth(range(p, 0.5, 0.64)))
      }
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
        background: SKY_TOP,
        touchAction: "none",
        isolation: "isolate",
        ...style,
      }}
    >
      <style>{KEYFRAMES}</style>

      {/* ── Interior: the royal shelf beyond the doors ── */}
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
        {/* sky above and paving below, for tall (portrait) screens */}
        <div style={{ position: "absolute", left: -3000, right: -3000, top: -3400, height: 3500, background: `linear-gradient(180deg, #6f97cc 0%, ${SKY_TOP} 100%)` }} />
        <div style={{ position: "absolute", left: -3000, right: -3000, top: STAGE_H - 100, height: 3500, background: `linear-gradient(180deg, ${PAVING} 0%, #4f493e 60%)` }} />

        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          ref={stillRef}
          src={art.palace}
          alt=""
          draggable={false}
          fetchPriority="high"
          style={{ position: "absolute", left: 0, top: 0, width: STAGE_W, height: STAGE_H, display: "block" }}
        />

        {/* glints on the chandelier, the handles and the fountains */}
        {SPARKLES.map(([x, y], i) => (
          <span
            key={i}
            className="king-hero-twinkle"
            style={{
              left: x - 40,
              top: y - 40,
              animationDelay: `${-((i * 0.81) % 3.4).toFixed(2)}s`,
              animationDuration: `${2.4 + (i % 4) * 0.4}s`,
            }}
          />
        ))}

        {/* golden light in the doorway, revealed as the doors part */}
        <div
          ref={doorLightRef}
          style={{
            position: "absolute",
            left: LEAVES.x,
            top: LEAVES.y,
            width: LEAVES.w,
            height: LEAVES.h,
            opacity: 0,
            overflow: "hidden",
            background:
              "radial-gradient(ellipse 70% 55% at 50% 48%, #fffdf4 0%, #fff3cf 32%, #ffd98a 68%, #e9ad3c 100%)",
          }}
        >
          <div className="king-hero-rays" />
        </div>

        {/* King logo appearing in the doorway light */}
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
            width={400}
            height={400}
            className="king-hero-spin"
            style={{ position: "absolute", left: "50%", top: "50%", marginLeft: -200, marginTop: -200 }}
          >
            {Array.from({ length: 16 }, (_, i) => (
              <polygon
                key={i}
                points="-3.5,-48 3.5,-48 1.2,-82 -1.2,-82"
                fill={i % 2 ? "#ffffff" : "#f3c552"}
                opacity={0.7}
                transform={`rotate(${i * 22.5})`}
              />
            ))}
          </svg>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={art.logo}
            alt=""
            draggable={false}
            style={{ position: "absolute", inset: 0, width: "100%", height: "100%", filter: "drop-shadow(0 4px 8px rgba(120,70,0,0.35))" }}
          />
        </div>

        {/* glass doors (3D), cut from the artwork */}
        <div
          style={{
            position: "absolute",
            left: LEAVES.x,
            top: LEAVES.y,
            width: LEAVES.w,
            height: LEAVES.h,
            perspective: 1400,
            perspectiveOrigin: "50% 50%",
          }}
        >
          <DoorLeaf side="left" src={art.doorLeft} leafRef={leftDoorRef} />
          <DoorLeaf side="right" src={art.doorRight} leafRef={rightDoorRef} />
        </div>

        {/* warm light spilling out over the steps as the doors open */}
        <div
          ref={doorGlowRef}
          style={{
            position: "absolute",
            left: LEAVES.x - 420,
            top: LEAVES.y - 240,
            width: LEAVES.w + 840,
            height: LEAVES.h + 600,
            background: "radial-gradient(ellipse 34% 40% at 50% 50%, rgba(255,236,180,0.55), rgba(255,210,120,0.18) 50%, rgba(255,210,120,0) 75%)",
            mixBlendMode: "screen",
            opacity: 0,
          }}
        />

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
            letterSpacing: "0",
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
          padding: "clamp(52px, 8.5vh, 96px) 6% clamp(36px, 7vh, 72px)",
          textAlign: "center",
          opacity: 0,
          pointerEvents: "none",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "clamp(6px, 1.1vh, 12px)", maxWidth: 900 }}>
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
              fontSize: "clamp(28px, 4.2vw, 64px)",
              lineHeight: 1.05,
              letterSpacing: "-0.012em",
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
// Door leaf: an exact cut of the artwork, hinged on its outer edge,
// with a glass sheen that only shows while it is moving.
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
  const w = LEAF_W[side]
  return (
    <div
      ref={leafRef}
      style={{
        position: "absolute",
        top: 0,
        left: isLeft ? 0 : LEAVES.w - w,
        width: w,
        height: LEAVES.h,
        transformOrigin: `${isLeft ? 0 : w}px 50%`,
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" draggable={false} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block" }} />
      <div
        style={{
          position: "absolute",
          inset: "4% 6%",
          background:
            "linear-gradient(115deg, rgba(255,255,255,0.4) 0%, rgba(255,255,255,0.08) 26%, rgba(255,255,255,0) 42%, rgba(255,255,255,0.2) 55%, rgba(255,255,255,0) 64%)",
          opacity: 0,
        }}
      />
    </div>
  )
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
  const centerInner = arch(606, 994, 397, 790)
  const left = arch(170, 470, 400, 790)
  const right = arch(1130, 1430, 400, 790)
  const tickerLine = ticker && ticker.length ? ticker.map((t) => t.toUpperCase()) : null
  return (
    <svg viewBox={`0 0 ${INT_W} ${INT_H}`} width={INT_W} height={INT_H} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
      <defs>
        <clipPath id="ki-center-clip">
          <path d={center} />
        </clipPath>
        <linearGradient id="kp-gold" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#a8700a" />
          <stop offset="0.25" stopColor="#e9c25e" />
          <stop offset="0.5" stopColor="#fff0b8" />
          <stop offset="0.75" stopColor="#d49a1c" />
          <stop offset="1" stopColor="#f1cd6b" />
        </linearGradient>
        <linearGradient id="kp-gold-v" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff0b8" />
          <stop offset="0.45" stopColor="#e3b549" />
          <stop offset="1" stopColor="#a8700a" />
        </linearGradient>
        <radialGradient id="kp-wall" cx="0.5" cy="0.42" r="0.75">
          <stop offset="0" stopColor="#fdf9ef" />
          <stop offset="0.6" stopColor="#f5ead2" />
          <stop offset="1" stopColor="#e8d6b2" />
        </radialGradient>
        <linearGradient id="kp-teal" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0f6a7e" />
          <stop offset="1" stopColor="#06485b" />
        </linearGradient>
        <linearGradient id="kp-niche" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fffdf6" />
          <stop offset="1" stopColor="#f3e7cc" />
        </linearGradient>
        <linearGradient id="kp-marble" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#e6dccb" />
          <stop offset="0.35" stopColor="#fbf7ef" />
          <stop offset="0.7" stopColor="#f1e9da" />
          <stop offset="1" stopColor="#d9cdb8" />
        </linearGradient>
        {/* damask on the ivory wall and on the teal arch */}
        <pattern id="kp-damask" width="120" height="150" patternUnits="userSpaceOnUse">
          <Damask color="#c9a24a" opacity={0.16} />
        </pattern>
        <pattern id="kp-damask-teal" width="90" height="112" patternUnits="userSpaceOnUse" patternTransform="scale(0.75)">
          <Damask color="#e3c06a" opacity={0.12} />
        </pattern>
        <filter id="ki-shadow" x="-30%" y="-20%" width="160%" height="150%">
          <feDropShadow dx="0" dy="12" stdDeviation="10" floodColor="#062f3d" floodOpacity="0.35" />
        </filter>
        <filter id="ki-soft" x="-20%" y="-20%" width="140%" height="160%">
          <feDropShadow dx="0" dy="5" stdDeviation="5" floodColor="#7a5600" floodOpacity="0.28" />
        </filter>
        <filter id="kp-glow" x="-30%" y="-30%" width="160%" height="160%">
          <feDropShadow dx="0" dy="0" stdDeviation="14" floodColor="#fff4d0" floodOpacity="0.9" />
        </filter>
      </defs>

      {/* ivory damask wall with gold suns */}
      <rect x={-1200} y={-1200} width={INT_W + 2400} height={INT_H + 2400} fill="url(#kp-wall)" />
      <rect x={-1200} y={-1200} width={INT_W + 2400} height={INT_H + 2400} fill="url(#kp-damask)" />
      <GoldSun cx={1395} cy={300} r={88} />
      <GoldSun cx={205} cy={330} r={62} />
      <GoldSun cx={1078} cy={500} r={34} />
      <GoldSun cx={522} cy={632} r={22} />

      {/* side niches: ivory arches in double gold frames, gold-edged shelves */}
      {[left, right].map((d, side) => {
        const x0 = side === 0 ? 170 : 1130
        return (
          <g key={side}>
            <path d={d} fill="url(#kp-niche)" filter="url(#kp-glow)" />
            <path d={d} fill="none" stroke="url(#kp-gold)" strokeWidth={7} />
            <path d={arch(x0 + 13, x0 + 287, 413, 790)} fill="none" stroke="url(#kp-gold)" strokeWidth={2} />
            {[615, 772].map((y, row) => (
              <g key={y}>
                {side === 0
                  ? rotate(tubs, row * 2)
                      .slice(0, 2)
                      .map((src, i) => <Product key={i} src={src} cx={x0 + 88 + i * 124} bottom={y} height={122} ratio={TUB_RATIO} />)
                  : rotate(bars, row)
                      .slice(0, 3)
                      .map((src, i) => <Product key={i} src={src} cx={x0 + 70 + i * 80} bottom={y} height={142} ratio={BAR_RATIO} />)}
                <g filter="url(#ki-soft)">
                  <rect x={x0 + 10} y={y - 1} width={280} height={13} rx={3} fill="url(#kp-marble)" />
                  <rect x={x0 + 10} y={y - 2} width={280} height={3} fill="url(#kp-gold)" />
                  <rect x={x0 + 10} y={y + 10} width={280} height={4} fill="url(#kp-gold)" />
                </g>
              </g>
            ))}
          </g>
        )
      })}

      {/* centre arch: teal damask in a gilded frame, crest on top */}
      <path d={center} fill="url(#kp-teal)" />
      <path d={center} fill="url(#kp-damask-teal)" />
      <g clipPath="url(#ki-center-clip)">
        <ellipse cx={800} cy={600} rx={190} ry={230} fill="#ffffff" opacity={0.06} />
      </g>
      <path d={center} fill="none" stroke="url(#kp-gold)" strokeWidth={10} />
      <path d={centerInner} fill="none" stroke="url(#kp-gold)" strokeWidth={2.5} />
      <Crest x={800} y={384} scale={0.82} />

      {/* the logo in a gold-framed plaque */}
      <rect x={708} y={398} width={184} height={168 * LOGO_RATIO + 14} rx={18} fill="none" stroke="url(#kp-gold)" strokeWidth={4} />
      <image href={logo} x={800 - 84} y={404} width={168} height={168 * LOGO_RATIO} preserveAspectRatio="xMidYMid meet" filter="url(#ki-shadow)" />

      <g filter="url(#ki-shadow)">
        <Product src={products.heroLeft} cx={688} bottom={748} height={226} ratio={BAR_RATIO} rotate={-10} shadow={false} />
        <Product src={products.heroRight} cx={912} bottom={748} height={226} ratio={BAR_RATIO} rotate={10} shadow={false} />
        <Product src={products.hero} cx={800} bottom={758} height={212} ratio={TUB_RATIO} shadow={false} />
      </g>
      {/* marble pedestal with gold bands */}
      <g filter="url(#ki-soft)">
        <rect x={650} y={754} width={300} height={36} fill="url(#kp-marble)" />
        <path d="M672 762 C700 770 720 758 748 772 M820 760 C850 774 880 762 920 776" stroke="#c9bba3" strokeWidth={1.2} fill="none" opacity={0.8} />
        <ellipse cx={800} cy={754} rx={150} ry={14} fill="#fbf7ef" />
        <ellipse cx={800} cy={754} rx={150} ry={14} fill="none" stroke="url(#kp-gold)" strokeWidth={3} />
        <rect x={650} y={784} width={300} height={6} fill="url(#kp-gold)" />
      </g>

      {badge && (
        <g transform="translate(1004 700)">
          <circle r={54} fill="url(#kp-teal)" stroke="url(#kp-gold)" strokeWidth={5} />
          <circle r={45} fill="none" stroke="url(#kp-gold)" strokeWidth={2} strokeDasharray="2 5" strokeLinecap="round" />
          <text textAnchor="middle" fontFamily={DISPLAY} fontSize={15} letterSpacing={1.5} fill="#fff1c4">
            {badge
              .toUpperCase()
              .split(" ")
              .map((w, i, all) => (
                <tspan key={i} x={0} y={(i - (all.length - 1) / 2) * 18 + 5}>
                  {w}
                </tspan>
              ))}
          </text>
        </g>
      )}

      {/* gilded ledge and teal base with a double gold line */}
      <rect x={-1200} y={790} width={INT_W + 2400} height={16} fill="url(#kp-gold-v)" />
      <rect x={-1200} y={806} width={INT_W + 2400} height={1400} fill="url(#kp-teal)" />
      <rect x={-1200} y={822} width={INT_W + 2400} height={2} fill="url(#kp-gold)" />
      <rect x={-1200} y={828} width={INT_W + 2400} height={1} fill="url(#kp-gold)" opacity={0.7} />

      {/* ticker band: teal with gold rules and gold lettering */}
      {tickerLine && (
        <g>
          <rect x={-1200} y={0} width={INT_W + 2400} height={60} fill="url(#kp-teal)" />
          <rect x={-1200} y={5} width={INT_W + 2400} height={1.5} fill="url(#kp-gold)" />
          <rect x={-1200} y={53} width={INT_W + 2400} height={1.5} fill="url(#kp-gold)" />
          <rect x={-1200} y={60} width={INT_W + 2400} height={4} fill="url(#kp-gold-v)" />
          <g className="king-hero-marquee">
            {Array.from({ length: 6 }, (_, i) => (
              <text
                key={i}
                x={-1200 + i * 1000}
                y={37}
                fontFamily={DISPLAY}
                fontSize={20}
                letterSpacing={2}
                fill="#f3cf72"
                textLength={960}
                lengthAdjust="spacing"
              >
                {tickerLine.map((t, j) => (
                  <tspan key={j}>
                    {t}
                    <tspan fill="#fff1c4">{"   •   "}</tspan>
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

// A gold sunburst: a ring with long and short rays, turning very slowly.
function GoldSun({ cx, cy, r }: { cx: number; cy: number; r: number }) {
  return (
    <g transform={`translate(${cx} ${cy})`} filter="url(#ki-soft)">
      <g className="king-hero-sun">
        {Array.from({ length: 24 }, (_, i) => {
          const long = i % 2 === 0
          const len = long ? r : r * 0.72
          const wdt = r * (long ? 0.075 : 0.06)
          return <polygon key={i} points={`${-wdt},${-r * 0.5} ${wdt},${-r * 0.5} 0,${-len}`} fill="url(#kp-gold-v)" transform={`rotate(${i * 15})`} />
        })}
        <circle r={r * 0.4} fill="none" stroke="url(#kp-gold)" strokeWidth={r * 0.07} />
        <circle r={r * 0.3} fill="none" stroke="url(#kp-gold)" strokeWidth={r * 0.025} opacity={0.8} />
      </g>
    </g>
  )
}

// The gilded crest above the centre arch: a crown between two scrolls.
function Crest({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`} filter="url(#ki-soft)">
      {[-1, 1].map((d) => (
        <g key={d} transform={`scale(${d} 1)`}>
          <path d="M18 2 C40 -6 62 -2 78 10 C86 16 84 28 74 28 C66 28 64 18 72 16" fill="none" stroke="url(#kp-gold-v)" strokeWidth={6} strokeLinecap="round" />
          <path d="M14 -6 C30 -26 54 -30 70 -20" fill="none" stroke="url(#kp-gold-v)" strokeWidth={4} strokeLinecap="round" />
          <circle cx={74} cy={-18} r={4} fill="url(#kp-gold-v)" />
        </g>
      ))}
      <path d="M-30 6 L-38 -30 L-16 -12 L0 -44 L16 -12 L38 -30 L30 6 Z" fill="url(#kp-gold-v)" stroke="#9a6406" strokeWidth={1.5} />
      <rect x={-32} y={4} width={64} height={9} rx={2} fill="url(#kp-gold)" />
      <circle cx={0} cy={-48} r={5} fill="url(#kp-gold-v)" />
      <circle cx={-38} cy={-33} r={4} fill="url(#kp-gold-v)" />
      <circle cx={38} cy={-33} r={4} fill="url(#kp-gold-v)" />
    </g>
  )
}

// One tile of the damask motif (a lotus-and-scroll medallion).
function Damask({ color, opacity }: { color: string; opacity: number }) {
  return (
    <g fill={color} opacity={opacity}>
      <path d="M60 18 C72 36 74 52 60 66 C46 52 48 36 60 18 Z" />
      <path d="M60 66 C84 60 100 72 102 92 C88 84 74 84 60 96 C46 84 32 84 18 92 C20 72 36 60 60 66 Z" />
      <path d="M60 96 C68 110 66 124 60 134 C54 124 52 110 60 96 Z" />
      <circle cx="60" cy="80" r="5" />
      <path d="M0 0 C10 10 10 22 0 30 M120 0 C110 10 110 22 120 30 M0 120 C10 130 10 142 0 150 M120 120 C110 130 110 142 120 150" fill="none" stroke={color} strokeWidth="3" />
    </g>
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
.king-hero-sun { transform-box: fill-box; transform-origin: 50% 50%; animation: king-hero-spin 90s linear infinite; }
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
.king-hero-rays {
  position: absolute; left: 50%; top: 46%; width: 260%; aspect-ratio: 1; translate: -50% -50%;
  background: repeating-conic-gradient(from 0deg, rgba(255,255,255,0.55) 0deg 5deg, rgba(255,255,255,0) 5deg 15deg);
  -webkit-mask-image: radial-gradient(circle, #000 0 18%, transparent 52%);
  mask-image: radial-gradient(circle, #000 0 18%, transparent 52%);
  animation: king-hero-spin 40s linear infinite;
}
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
  .king-hero-hint-ring, .king-hero-flicker, .king-hero-marquee, .king-hero-spin, .king-hero-confetti, .king-hero-rays, .king-hero-sun { animation: none; }
  .king-hero-twinkle { animation: none; opacity: 0; }
  .king-hero-petal { display: none; }
}
`
