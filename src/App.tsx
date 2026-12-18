import { useEffect, useRef, useState, type ReactNode } from 'react'
import Checkout from './Checkout'
import type { Invoice } from './invoice'
import { money, usdToRand } from './pricing'
import Lightfall from './components/lightfall/Lightfall.jsx'
import { gsap } from 'gsap'

const products = [
  { id: 1, name: 'Wordmark Cap', color: 'Black', category: 'Accessories', price: 42, sizes: ['One size'], image: '/images/wordmark-cap.webp', description: 'A black curved-brim cap with an adjustable strap and a white Off The Radar wordmark.' },
  { id: 2, name: 'Portrait Tee', color: 'Black', category: 'Tops', price: 58, sizes: ['XS', 'S', 'M', 'L', 'XL'], image: '/images/portrait-tee-black-back.webp', front: '/images/portrait-tee-black-front.webp', description: 'A black crewneck tee with an Off The Radar chest wordmark and a full-back monochrome portrait.' },
  { id: 3, name: 'Portrait Tee', color: 'White', category: 'Tops', price: 58, sizes: ['XS', 'S', 'M', 'L', 'XL'], image: '/images/portrait-tee-white-back.webp', front: '/images/portrait-tee-white-front.webp', description: 'A white crewneck tee with a black Off The Radar chest wordmark and a full-back monochrome portrait.' },
].map((product) => ({ ...product, price: usdToRand(product.price) }))

type Product = (typeof products)[number]
type BagLine = { product: Product; size: string; quantity: number }
type Panel = 'bag' | 'product' | 'menu' | null
const categories = ['All', 'Tops', 'Accessories'] as const
const navigation = [['Shop', '#/shop'], ['Collections', '#/collections'], ['Help', '#/help']] as const
const readPage = () => {
  const hash = window.location.hash
  if (hash === '#/collections' || hash === '#/lookbook') return 'collections'
  return hash === '#/shop' ? 'shop' : hash === '#/help' ? 'help' : hash === '#/checkout' ? 'checkout' : 'home'
}
const frame = 'mx-auto w-full max-w-[1680px] px-5 sm:px-9 lg:px-12'
const code = 'font-mono text-xs font-medium uppercase tracking-[.12em]'
const primary = 'inline-flex min-h-12 items-center justify-between gap-4 bg-acid px-5 font-mono text-sm font-semibold uppercase tracking-wide text-ink transition-colors hover:bg-white sm:gap-7'

function Icon({ name, size = 20 }: { name: 'arrow' | 'diagonal' | 'bag' | 'plus' | 'minus' | 'close' | 'menu' | 'radar'; size?: number }) {
  const paths = {
    arrow: <path d="M3 12h17m-6-6 6 6-6 6" />,
    diagonal: <path d="M5 19 19 5M7 5h12v12" />,
    bag: <><path d="M5 8h14l1 13H4L5 8Z" /><path d="M9 9V6a3 3 0 0 1 6 0v3" /></>,
    plus: <path d="M5 12h14m-7-7v14" />,
    minus: <path d="M5 12h14" />,
    close: <path d="m6 6 12 12M18 6 6 18" />,
    menu: <path d="M3 8h18M3 16h18" />,
    radar: <><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="3" /><path d="M12 1v5m0 12v5M1 12h5m12 0h5" /></>,
  }
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="square" strokeLinejoin="round">{paths[name]}</svg>
}

function Wordmark() {
  return <span className="inline-flex items-start whitespace-nowrap font-sans text-base font-black leading-none tracking-[-.075em] sm:text-xl">OFF THE RADAR<span className="ml-0.5 font-mono text-xs leading-none tracking-normal">®</span></span>
}

function BrandLogo({ className, fallback = false }: { className: string; fallback?: ReactNode }) {
  const [broken, setBroken] = useState(false)
  return broken
    ? (fallback === true ? <Wordmark /> : fallback)
    : <img src="/images/offradar-logo.png" alt="" width={222} height={228} className={className} onError={() => setBroken(true)} />
}

function BrandPreloader() {
  const [visible, setVisible] = useState(() => readPage() !== 'checkout' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    if (!visible) return
    const dismiss = () => setVisible(false)
    const timer = window.setTimeout(dismiss, 1050)
    window.addEventListener('keydown', dismiss)
    window.addEventListener('pointerdown', dismiss, { passive: true })
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('keydown', dismiss)
      window.removeEventListener('pointerdown', dismiss)
    }
  }, [visible])

  if (!visible) return null
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[60] grid animate-[brand-preloader_1s_ease-in-out_both] place-items-center bg-ink text-paper motion-reduce:hidden" onAnimationEnd={(event) => { if (event.target === event.currentTarget) setVisible(false) }}>
      <div className="grid animate-[brand-logo-in_.68s_cubic-bezier(.22,1,.36,1)_both] justify-items-center gap-6">
        <BrandLogo fallback className="h-32 w-auto brightness-0 invert sm:h-40" />
        <div className="h-px w-20 overflow-hidden bg-white/30"><div className="h-full origin-left animate-[brand-progress_.66s_cubic-bezier(.22,1,.36,1)_both] bg-acid" /></div>
      </div>
    </div>
  )
}

function Photo({ src, label, className, eager = false }: { src: string; label: string; className: string; eager?: boolean }) {
  const [broken, setBroken] = useState(false)
  return broken
    ? <div role="img" aria-label={`${label} — image unavailable`} className={`${className} grid place-items-center bg-[#deded8] font-mono text-sm uppercase text-ink`}>Image unavailable</div>
    : <img src={src} alt={label} loading={eager ? 'eager' : 'lazy'} className={className} onError={() => setBroken(true)} />
}

const campaignFrames = products.map((product) => ({
  image: product.image,
  title: `${product.name} / ${product.color}`,
  label: `${product.color} ${product.name}${product.front ? ', back view' : ''}`,
}))

function CampaignHero({ backgroundControl }: { backgroundControl?: ReactNode }) {
  const [selected, setSelected] = useState(0)
  const [hovered, setHovered] = useState<number | null>(null)
  const active = hovered ?? selected
  return (
    <section aria-labelledby="campaign-title" className="border-b border-ink/15 text-ink">
      <div className={`${frame} grid gap-9 pt-10 pb-9 sm:pt-12 sm:pb-11 lg:min-h-[600px] lg:grid-cols-[.8fr_1.2fr] lg:items-center lg:gap-12 xl:gap-20`}>
        <div className="min-w-0">
          <div className="mb-5 flex items-center gap-2.5 font-mono text-sm font-medium uppercase tracking-[.12em]"><span className="h-px w-6 shrink-0 bg-ink" /> Issue 01 / Campaign 001</div>
          <h1 id="campaign-title" className="font-display text-[clamp(4rem,17vw,7rem)] leading-[.78] font-extrabold tracking-[-.02em] uppercase lg:text-[clamp(6rem,9.2vw,10rem)]">Low<br />Visibility</h1>
          <p className="mt-6 text-base font-medium">Made to be worn. Not to be seen.</p>
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2">
            <a href="#/shop" className={`${primary} hover:bg-ink hover:text-paper`}>Shop Drop 001 <Icon name="arrow" size={18} /></a>
            <a href="#/collections" className="inline-flex min-h-12 items-center gap-2 font-mono text-sm uppercase underline-offset-4 hover:underline">Collections <Icon name="diagonal" size={16} /></a>
          </div>
          {backgroundControl}
        </div>
        <div className="min-w-0">
          <div className="mb-3 flex items-center justify-between gap-4 border-b border-ink/25 pb-3">
            <span className="flex items-center gap-2 font-mono text-sm font-medium uppercase tracking-wide"><span className="size-1.5 shrink-0 bg-acid ring-1 ring-ink/35" /> Campaign contact sheet</span>
            <BrandLogo className="h-9 w-auto shrink-0" />
          </div>
          <figure id="campaign-preview">
            <div className="relative isolate aspect-[16/10] max-h-[470px] overflow-hidden border border-ink/25 bg-[#eaeae5]">
              {campaignFrames.map((shot, index) => <div key={shot.image} aria-hidden={active !== index} className={`absolute inset-0 bg-[#eaeae5] transition-[clip-path,opacity] duration-500 ease-out motion-reduce:transition-none ${active === index ? 'z-10 opacity-100 [clip-path:inset(0)]' : 'opacity-0 [clip-path:inset(100%_0_0)]'}`}>
                <Photo src={shot.image} label={shot.label} eager className="h-full w-full object-contain" />
              </div>)}
              <span aria-hidden="true" className={`${code} absolute top-3 left-3 z-20 bg-ink px-2 py-1 text-acid`}>Fig. 0{active + 1}</span>
            </div>
            <figcaption className="mt-2 font-mono text-sm uppercase tracking-wide">{campaignFrames[active].title}</figcaption>
          </figure>
          <div role="group" aria-label="Choose a campaign photograph" className="mt-3 grid max-w-[28rem] grid-cols-3 gap-2 sm:gap-3" onPointerLeave={() => setHovered(null)}>
            {campaignFrames.map((shot, index) => <button key={shot.image} type="button" aria-label={`Preview ${shot.title}`} aria-controls="campaign-preview" aria-pressed={index === selected} onPointerEnter={(event) => { if (event.pointerType === 'mouse') setHovered(index) }} onFocus={(event) => { if (event.currentTarget.matches(':focus-visible')) setHovered(index) }} onBlur={() => setHovered(null)} onClick={() => { setSelected(index); setHovered(null) }} className={`relative grid min-h-11 min-w-0 grid-rows-[1fr_auto] border-2 text-left transition-colors ${active === index ? 'border-ink' : 'border-ink/25 hover:border-ink'}`}>
              <div aria-hidden="true" className="aspect-[4/3] overflow-hidden bg-[#eaeae5] sm:aspect-[2/1]">
                <Photo src={shot.image} label="" eager className="h-full w-full object-cover object-[center_38%]" />
              </div>
              <span aria-hidden="true" className={`px-1.5 py-0.5 font-mono text-xs ${active === index ? 'bg-acid' : 'bg-paper'}`}>0{index + 1}</span>
            </button>)}
          </div>
        </div>
      </div>
    </section>
  )
}

function Drawer({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      element?.close()
      document.body.style.overflow = previousOverflow
    }
  }, [])
  return (
    <dialog ref={dialog} aria-labelledby="panel-title" onCancel={(event) => { event.preventDefault(); onClose() }} onClick={(event) => { if (event.target === event.currentTarget) onClose() }} className="fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-full max-w-[460px] bg-paper text-ink backdrop:bg-black/60">
      <div className="flex min-h-full animate-[drawer-in_.24s_ease-out] flex-col">
        <header className="flex items-center justify-between border-b border-black/20 px-6 py-3">
          <h2 id="panel-title" className="font-display text-3xl font-extrabold uppercase">{title}</h2>
          <button type="button" aria-label="Close panel" onClick={onClose} className="grid size-11 place-items-center hover:bg-black/5"><Icon name="close" /></button>
        </header>
        {children}
      </div>
    </dialog>
  )
}

export default function App() {
  const [page, setPage] = useState(readPage)
  const [panel, setPanel] = useState<Panel>(null)
  const [selected, setSelected] = useState(products[0])
  const [size, setSize] = useState('')
  const [showFront, setShowFront] = useState(false)
  const [bag, setBag] = useState<BagLine[]>([])
  const [order, setOrder] = useState<Invoice | null>(null)
  const [category, setCategory] = useState<(typeof categories)[number]>('All')
  const [compactNav, setCompactNav] = useState(() => window.scrollY > 48)
  const [backgroundPaused, setBackgroundPaused] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const trigger = useRef<HTMLElement | null>(null)
  const main = useRef<HTMLElement>(null)
  const homeLink = useRef<HTMLAnchorElement>(null)
  const backgroundRef = useRef<HTMLDivElement>(null)
  const count = bag.reduce((sum, line) => sum + line.quantity, 0)
  const total = bag.reduce((sum, line) => sum + line.product.price * line.quantity, 0)
  const visibleProducts = products.filter((product) => page === 'home' || category === 'All' || product.category === category)
  const motionDisabled = backgroundPaused || reducedMotion
  const backgroundControl = !reducedMotion && <button type="button" onClick={() => setBackgroundPaused((paused) => !paused)} className="inline-flex min-h-11 items-center gap-2 font-mono text-sm uppercase underline-offset-4 hover:underline">
    <span aria-hidden="true">{backgroundPaused ? '▷' : 'Ⅱ'}</span>{backgroundPaused ? 'Resume background' : 'Pause background'}
  </button>
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReducedMotion(media.matches)
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])
  useEffect(() => {
    const background = backgroundRef.current
    if (!background || motionDisabled) return
    const orbs = background.querySelectorAll<HTMLElement>('[data-ambient-orb]')
    const context = gsap.context(() => {
      gsap.to(orbs[0], { x: '16vw', y: '12vh', scale: 1.18, duration: 13, ease: 'sine.inOut', repeat: -1, yoyo: true })
      gsap.to(orbs[1], { x: '-18vw', y: '-10vh', scale: 1.22, duration: 17, ease: 'sine.inOut', repeat: -1, yoyo: true })
    }, background)
    return () => context.revert()
  }, [motionDisabled])
  useEffect(() => {
    const syncScroll = () => setCompactNav(window.scrollY > 48)
    syncScroll()
    window.addEventListener('scroll', syncScroll, { passive: true })
    return () => window.removeEventListener('scroll', syncScroll)
  }, [])
  useEffect(() => {
    let frameId = 0
    function navigate() {
      setPanel(null)
      setPage(readPage())
      cancelAnimationFrame(frameId)
      frameId = requestAnimationFrame(() => {
        window.scrollTo({ top: 0, behavior: 'instant' })
        main.current?.focus({ preventScroll: true })
      })
    }
    window.addEventListener('hashchange', navigate)
    return () => {
      window.removeEventListener('hashchange', navigate)
      cancelAnimationFrame(frameId)
    }
  }, [])

  function open(next: Panel) {
    if (!panel && document.activeElement instanceof HTMLElement) trigger.current = document.activeElement
    setPanel(next)
  }
  function close() {
    setPanel(null)
    requestAnimationFrame(() => trigger.current?.focus())
  }
  function select(product: Product) {
    setSelected(product)
    setShowFront(false)
    setSize(product.sizes.length === 1 ? product.sizes[0] : '')
    open('product')
  }
  function add() {
    if (!size) return
    setBag((lines) => {
      const existing = lines.find((line) => line.product.id === selected.id && line.size === size)
      return existing ? lines.map((line) => line === existing ? { ...line, quantity: line.quantity + 1 } : line) : [...lines, { product: selected, size, quantity: 1 }]
    })
    setPanel('bag')
  }
  function change(line: BagLine, delta: number) {
    setBag((lines) => lines.map((item) => item === line ? { ...item, quantity: item.quantity + delta } : item).filter((item) => item.quantity > 0))
  }

  return (
    <div className="relative isolate flex min-h-screen flex-col">
      <div ref={backgroundRef} aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 bg-[#bbc6d3] bg-[radial-gradient(ellipse_at_55%_0%,#94a3b8_0%,#bac5d1_53%,#e4e9ec_100%)] bg-[length:200%_200%] bg-[position:0%_0%]">
        <Lightfall colors={['#ffffff']} backgroundColor="#94a3b8" speed={0.3} streakCount={2} streakWidth={0.8} twinkle={0.3} backgroundGlow={0.1} headGlow={0.6} bloom={0.35} mouseInteraction={!motionDisabled} holdToWarp={!motionDisabled} intro={!motionDisabled} paused={motionDisabled} dpr={1} />
        <div data-ambient-orb className="absolute -top-[18vh] -left-[12vw] h-[58vh] w-[58vw] rounded-full bg-[radial-gradient(ellipse_at_center,#90a8c5_0%,#90a8c500_70%)] opacity-55 blur-3xl" />
        <div data-ambient-orb className="absolute -right-[12vw] -bottom-[20vh] h-[62vh] w-[62vw] rounded-full bg-[radial-gradient(ellipse_at_center,#c7d4df_0%,#c7d4df00_70%)] opacity-70 blur-3xl" />
      </div>
      <BrandPreloader />
      <a href="#main" onClick={(event) => { event.preventDefault(); main.current?.focus(); main.current?.scrollIntoView() }} className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:bg-white focus:p-3">Skip to content</a>
      <div id="top" className="flex min-h-8 items-center justify-center gap-2 bg-acid px-4 py-2 text-center font-mono text-xs font-semibold uppercase tracking-[.15em]">
        <span className="size-1.5 shrink-0 rounded-full bg-ink" /> Drop 001 is live <span aria-hidden="true">/</span> Low Visibility
      </div>
      <header className="pointer-events-none sticky top-0 z-40 h-18">
        <div className={`pointer-events-auto mx-auto grid grid-cols-[1fr_auto_1fr] items-center border bg-nav-glass/85 bg-[linear-gradient(167deg,#e2ecf538,transparent_48%,#4c688526)] backdrop-blur-xl backdrop-saturate-150 transition-[width,max-width,height,transform,border-radius,border-color,box-shadow] duration-500 ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none ${compactNav ? 'h-14 w-[calc(100%_-_1.5rem)] max-w-[940px] translate-y-2 rounded-full border-[#e2ecf5]/55 px-4 shadow-[inset_0_1px_1px_#e2ecf580,0_8px_26px_#26384d40] sm:px-6' : 'h-18 w-full max-w-full rounded-none border-x-transparent border-t-[#e2ecf5]/45 border-b-footer-slate/25 px-[19px] shadow-[inset_0_1px_0_#e2ecf557,0_4px_14px_#26384d24] sm:px-[35px] lg:px-[47px]'}`}>
          <a ref={homeLink} href="#/" aria-label="Off The Radar home" className="col-start-2 row-start-1 inline-flex min-h-11 min-w-11 items-center justify-center justify-self-center md:col-start-1 md:justify-self-start"><BrandLogo fallback className={`w-auto object-contain transition-[height] duration-500 motion-reduce:transition-none ${compactNav ? 'h-9' : 'h-13 md:h-14'}`} /></a>
          <nav aria-label="Main navigation" className="col-start-2 row-start-1 hidden items-center gap-6 md:flex lg:gap-9">
            {navigation.map(([label, href]) => <a key={href} href={href} aria-current={href === `#/${page}` ? 'page' : undefined} className="inline-flex min-h-11 items-center font-mono text-sm font-medium uppercase tracking-wide underline-offset-4 hover:underline aria-[current=page]:underline">{label}</a>)}
          </nav>
          <button type="button" aria-label="Open navigation" onClick={() => open('menu')} className="col-start-1 row-start-1 grid size-11 place-items-center justify-self-start md:hidden"><Icon name="menu" /></button>
          <button type="button" aria-label={`Open bag, ${count} items`} onClick={() => open('bag')} className="col-start-3 row-start-1 inline-flex min-h-11 min-w-11 items-center justify-end gap-2 font-mono text-sm font-medium uppercase hover:underline hover:underline-offset-4"><Icon name="bag" size={18} /><span className="hidden sm:inline">Bag</span> ({count})</button>
        </div>
      </header>

      <main ref={main} id="main" tabIndex={-1} className="min-h-[60vh] flex-1 scroll-mt-20 focus:outline-none">
        {page === 'home' && <CampaignHero backgroundControl={backgroundControl && <div className="mt-2">{backgroundControl}</div>} />}

        {(page === 'home' || page === 'shop') && <section id="shop" aria-labelledby="shop-title" className={`${frame} pt-10 pb-16 sm:pt-12 sm:pb-20`}>
          <div className="mb-5 flex flex-wrap items-end justify-between gap-x-5 gap-y-3 sm:mb-6">
            <div>
              <div className={`${code} mb-2 flex items-center gap-2 text-[#474741]`}><span className="size-2 bg-acid outline outline-1 outline-black/25" /> 01 / Shop the drop</div>
              {page === 'shop'
                ? <h1 id="shop-title" className="font-display text-6xl leading-[.82] font-extrabold tracking-[-.02em] uppercase sm:text-8xl">Drop 001</h1>
                : <h2 id="shop-title" className="font-display text-6xl leading-[.82] font-extrabold tracking-[-.02em] uppercase sm:text-7xl">Drop 001</h2>}
            </div>
            <span aria-live="polite" className={`${code} mb-0.5 flex items-center gap-2 text-[#474741]`}>[ {String(visibleProducts.length).padStart(2, '0')} {visibleProducts.length === 1 ? 'piece' : 'pieces'} ]</span>
          </div>
          {page === 'shop' && <div role="group" aria-label="Filter by category" className="mb-6 flex flex-wrap gap-2 border-y border-black/15 py-3">
            {categories.map((option) => <button key={option} type="button" aria-pressed={category === option} onClick={() => setCategory(option)} className={`min-h-11 border border-black/25 px-3 font-mono text-sm font-medium uppercase transition-colors sm:px-4 ${category === option ? 'bg-ink text-white' : 'hover:bg-acid'}`}>{option}</button>)}
          </div>}
          <div className="grid grid-cols-2 gap-x-3 gap-y-7 sm:grid-cols-3 sm:gap-x-4">
            {visibleProducts.map((product) => (
              <article key={product.id} className="min-w-0">
                <button type="button" onClick={() => select(product)} aria-label={`View ${product.name} in ${product.color.toLowerCase()}`} className="group flex h-full w-full flex-col overflow-hidden rounded-lg border border-footer-slate/20 bg-card-frost text-left shadow-product transition-[translate,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-product-raised focus-visible:shadow-product-raised motion-reduce:translate-none motion-reduce:transition-none">
                  <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#dededc]">
                    <Photo src={product.image} label={`${product.color} ${product.name}${product.front ? ', back view' : ''}`} eager className={`h-full w-full transition-transform duration-500 group-hover:scale-[1.04] group-focus-visible:scale-[1.04] ${product.front ? 'object-cover' : 'object-contain'}`} />
                    <span className={`${code} absolute top-3 left-3 bg-paper px-1.5 py-0.5 sm:top-4 sm:left-4`}>OTR–00{product.id}</span>
                    <span className="absolute right-2 bottom-2 grid size-11 place-items-center bg-paper transition-colors group-hover:bg-acid group-focus-visible:bg-acid sm:right-3 sm:bottom-3"><span className="transition-transform group-hover:rotate-90"><Icon name="plus" size={17} /></span></span>
                  </div>
                  <div className="flex w-full grow flex-col justify-between gap-2 border-t border-footer-slate/15 px-3 py-3.5 sm:px-4">
                    <h3 className="text-base font-extrabold leading-tight tracking-tight sm:text-lg">{product.name}</h3>
                    <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1 text-sm">
                      <p className="text-[#40516a]">{product.color}</p>
                      <span className="font-mono font-semibold text-footer-slate">{money(product.price)}</span>
                    </div>
                  </div>
                </button>
              </article>
            ))}
          </div>
          {page === 'home' && <a href="#/shop" className={`${primary} mt-8 hover:bg-ink hover:text-white`}>View all {products.length} pieces <Icon name="arrow" size={18} /></a>}
        </section>}

        {page === 'collections' && <section className={`${frame} py-12 sm:py-16`}>
          <h1 className="font-display text-[clamp(3.25rem,10vw,9rem)] leading-[.84] font-extrabold uppercase">Collections</h1>
          <p className={`${code} mt-7 mb-2 text-[#474741]`}>Campaign 001 / Field Notes</p>
          <h2 className="font-display text-4xl leading-none font-extrabold uppercase sm:text-5xl">Low Visibility</h2>
          <p className="mt-3 max-w-lg text-sm leading-6">The black-and-white campaign for Drop 001, set against bare concrete.</p>
          <div className="mt-8 grid gap-6 md:grid-cols-2">
            {[
              ['campaign.webp', 'Two models in black streetwear in a parking deck', '01 / The campaign'],
              ['editorial.webp', 'Close-up of textured fabric and a figure in a concrete passage', '02 / Fabric in the field'],
            ].map(([file, label, caption]) => <figure key={file} className="min-w-0">
              <div className="aspect-[4/3] overflow-hidden bg-ink"><Photo src={`/images/${file}`} label={label} eager className="h-full w-full object-cover transition-transform duration-700 hover:scale-[1.04]" /></div>
              <figcaption className={`${code} border-b border-black/20 py-3`}>{caption}</figcaption>
            </figure>)}
          </div>
          <a href="#/shop" className={`${primary} mt-8 hover:bg-ink hover:text-white`}>Shop the collection <Icon name="arrow" size={18} /></a>
        </section>}
        {page === 'help' && <section className={`${frame} py-12 sm:py-16`}>
          <p className={`${code} mb-3 text-[#474741]`}>OTR® / Customer care</p>
          <h1 className="font-display text-7xl leading-none font-extrabold uppercase sm:text-8xl">Help</h1>
          <div className="mt-7 max-w-3xl border-t border-black/20">
            {[
              ['What sizes are available?', 'Both Portrait Tees come in sizes XS–XL. The Wordmark Cap is one size with an adjustable strap.'],
              ['Where can I check delivery costs?', 'Checkout shows standard and express delivery estimates for South African addresses.'],
              ['How do I download my invoice?', 'Review your checkout and select Prepare invoice, then Download Excel invoice. The workbook includes items, quantities, and delivery costs in rand.'],
              ['Can I place an order online?', 'Online ordering and payment are not available yet. You can still download a pro forma invoice from checkout.'],
            ].map(([question, answer]) => <details key={question} className="group border-b border-black/20">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-3 text-sm font-semibold hover:underline [&::-webkit-details-marker]:hidden">{question}<span className="shrink-0 transition-transform group-open:rotate-45"><Icon name="plus" size={18} /></span></summary>
              <p className="max-w-xl pb-5 text-sm leading-6 text-[#50504a]">{answer}</p>
            </details>)}
          </div>
          {order && <a href="#/checkout" className={`${primary} mt-6 hover:bg-ink hover:text-white`}>View latest invoice <Icon name="arrow" size={18} /></a>}
        </section>}
        {page === 'checkout' && <section className={`${frame} py-10 sm:py-14`}>
          <Checkout lines={bag.map(({ product, size: lineSize, quantity }) => ({ name: `${product.name} — ${product.color}`, price: product.price, size: lineSize, quantity }))} order={order} onComplete={setOrder} onBag={() => open('bag')} />
        </section>}
      </main>

      {page === 'home' && <button type="button" aria-label="Back to top" onClick={() => {
        window.scrollTo({ top: 0 })
        if (document.activeElement?.matches(':focus-visible')) homeLink.current?.focus({ preventScroll: true })
      }} className={`fixed right-[max(12px,env(safe-area-inset-right))] bottom-[max(12px,env(safe-area-inset-bottom))] z-30 grid place-items-center rounded-full border border-ink/20 bg-paper p-2.5 shadow-[0_6px_25px_#14141424] transition-[width,height,transform,background-color] duration-500 ease-[cubic-bezier(.22,1,.36,1)] hover:-translate-y-1 hover:bg-acid motion-reduce:transform-none motion-reduce:transition-none sm:right-7 sm:bottom-7 ${compactNav ? 'size-12 sm:size-14' : 'size-15 sm:size-21'}`}>
        <BrandLogo fallback={<Icon name="radar" />} className="h-full w-full object-contain" />
      </button>}

      <footer className="border-t border-nav-glass/40 bg-footer-slate/95 text-paper">
        <div className={`${frame} flex flex-wrap items-center justify-between gap-x-5 gap-y-2 py-4`}>
          <a href="#/" aria-label="Off The Radar home" className="inline-flex min-h-11 min-w-11 items-center justify-center"><BrandLogo fallback className="h-13 w-auto object-contain brightness-0 invert md:h-14" /></a>
          {backgroundControl}
          <button type="button" onClick={() => { main.current?.focus({ preventScroll: true }); window.scrollTo({ top: 0 }) }} className="inline-flex min-h-11 items-center gap-2 font-mono text-sm uppercase hover:underline">Back to top <Icon name="diagonal" size={15} /></button>
          <div className="flex w-full flex-wrap items-center gap-x-6 gap-y-1 border-t border-nav-glass/35 pt-2 pr-14 font-mono text-sm">
            <small className="text-sm">© {new Date().getFullYear()} Off The Radar</small>
            <a href="https://www.banele.dev" className="inline-flex min-h-11 items-center gap-1.5 underline-offset-4 hover:underline">Built by <span className="underline">www.banele.dev</span></a>
          </div>
        </div>
      </footer>

      {panel && <Drawer key={panel} title={panel === 'product' ? selected.name : panel === 'bag' ? `Bag (${count})` : 'Navigation'} onClose={close}>
        {panel === 'menu' && <nav aria-label="Mobile navigation" className="grid gap-1 p-6">
          {navigation.map(([label, href]) => <a key={href} href={href} aria-current={href === `#/${page}` ? 'page' : undefined} onClick={close} className="flex min-h-12 items-center justify-between border-b border-black/15 font-mono text-sm font-semibold uppercase hover:underline">{label}<Icon name="arrow" size={17} /></a>)}
        </nav>}
        {panel === 'product' && <div className="p-6">
          <div className="h-[min(24rem,46dvh)] bg-[#e4e4e1]">
            <Photo key={showFront ? selected.front : selected.image} src={showFront && selected.front ? selected.front : selected.image} label={`${selected.color} ${selected.name}${selected.front ? (showFront ? ', front view' : ', back view') : ''}`} className="mx-auto h-full w-full object-contain" />
          </div>
          {selected.front && <div role="group" aria-label="Product photo view" className="mt-2 flex gap-2">
            {['Back', 'Front'].map((view) => <button key={view} type="button" aria-pressed={showFront === (view === 'Front')} onClick={() => setShowFront(view === 'Front')} className="min-h-11 min-w-16 border border-ink px-3 font-mono text-sm uppercase hover:bg-black/5 aria-pressed:bg-ink aria-pressed:text-white">{view}</button>)}
          </div>}
          <div className="my-4 flex justify-between gap-4 text-sm font-semibold"><span>{selected.color}</span><span className="font-mono">{money(selected.price)}</span></div>
          <p className="text-sm leading-6 text-[#50504a]">{selected.description}</p>
          <fieldset className="mt-6">
            <legend className="mb-2 font-mono text-sm font-semibold uppercase">Select size</legend>
            <div className="flex flex-wrap gap-2">{selected.sizes.map((option) => <button key={option} type="button" aria-pressed={size === option} onClick={() => setSize(option)} className={`min-h-11 min-w-11 border border-ink px-3 font-mono text-sm ${size === option ? 'bg-ink text-white' : 'hover:bg-black/5'}`}>{option}</button>)}</div>
          </fieldset>
          <button type="button" disabled={!size} onClick={add} className={`${primary} mt-6 w-full enabled:hover:bg-ink enabled:hover:text-white disabled:bg-[#e5e5de] disabled:text-[#50504a]`}>{size ? 'Add to bag' : 'Choose a size'} <Icon name="arrow" size={18} /></button>
        </div>}
        {panel === 'bag' && <div className="flex grow flex-col p-6">
          {!bag.length ? <><p className="text-sm">Your bag is empty.</p><a href="#/shop" onClick={close} className={`${primary} mt-5 self-start hover:bg-ink hover:text-white`}>Explore Drop 001 <Icon name="arrow" size={18} /></a></> : <>
            <ul className="divide-y divide-black/15">
              {bag.map((line) => <li key={`${line.product.id}-${line.size}`} className="flex gap-4 py-3 first:pt-0">
                <Photo src={line.product.image} label={`${line.product.color} ${line.product.name}`} className="h-24 w-20 shrink-0 bg-[#e4e4e1] object-contain" />
                <div className="min-w-0 grow">
                  <div className="flex flex-wrap justify-between gap-x-2 text-sm font-semibold"><span>{line.product.name}</span><span className="font-mono">{money(line.product.price * line.quantity)}</span></div>
                  <p className="mt-1 text-sm text-[#50504a]">{line.product.color} / {line.size}</p>
                  <div className="mt-1 flex items-center gap-2">
                    <button type="button" aria-label={`Decrease quantity of ${line.product.name}, ${line.size}`} onClick={() => change(line, -1)} className="grid size-11 place-items-center hover:bg-black/5"><Icon name="minus" size={14} /></button>
                    <span className="font-mono text-sm">{line.quantity}</span>
                    <button type="button" aria-label={`Increase quantity of ${line.product.name}, ${line.size}`} onClick={() => change(line, 1)} className="grid size-11 place-items-center hover:bg-black/5"><Icon name="plus" size={14} /></button>
                  </div>
                </div>
              </li>)}
            </ul>
            <div className="mt-auto border-t border-black/20 pt-5">
              <div className="mb-4 flex justify-between font-mono text-sm font-semibold uppercase"><span>Subtotal</span><span>{money(total)}</span></div>
              <a href="#/checkout" onClick={() => { setOrder(null); close() }} className={`${primary} w-full hover:bg-ink hover:text-white`}>Go to checkout <Icon name="arrow" size={18} /></a>
            </div>
          </>}
        </div>}
      </Drawer>}
    </div>
  )
}
