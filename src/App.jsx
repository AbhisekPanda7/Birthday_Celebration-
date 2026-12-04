import { useCallback, useEffect, useRef, useState } from 'react'
import confetti from 'canvas-confetti'
import {
  HER_NAME, FROM_NAME, HERO_PHOTO, DIWALI_PHOTOS, GALLERY,
  REASONS, LETTER, FINAL_PHOTO,
} from './config.js'
import HeartTree from './HeartTree.jsx'
import ArrowHeart from './ArrowHeart.jsx'

const burst = () => {
  const colors = ['#ff4d8d', '#ffd166', '#ff9a3c', '#ffffff', '#36c5d6']
  confetti({ particleCount: 140, spread: 90, origin: { y: 0.6 }, colors })
  setTimeout(() => confetti({ particleCount: 80, angle: 60, spread: 70, origin: { x: 0 }, colors }), 250)
  setTimeout(() => confetti({ particleCount: 80, angle: 120, spread: 70, origin: { x: 1 }, colors }), 400)
}

/* Fades sections in as you scroll */
function Reveal({ children, className = '', delay = 0 }) {
  const ref = useRef(null)
  const [shown, setShown] = useState(false)
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setShown(true), { threshold: 0.15 })
    if (ref.current) io.observe(ref.current)
    return () => io.disconnect()
  }, [])
  return (
    <div ref={ref} className={`reveal ${shown ? 'shown' : ''} ${className}`} style={{ transitionDelay: `${delay}ms` }}>
      {children}
    </div>
  )
}

function FloatingHearts() {
  const hearts = Array.from({ length: 18 }, (_, i) => ({
    left: Math.random() * 100,
    dur: 8 + Math.random() * 10,
    delay: Math.random() * 10,
    size: 12 + Math.random() * 22,
    char: ['💖', '💗', '✨', '🌸', '💕'][i % 5],
  }))
  return (
    <div className="hearts" aria-hidden>
      {hearts.map((h, i) => (
        <span key={i} style={{ left: `${h.left}%`, animationDuration: `${h.dur}s`, animationDelay: `${h.delay}s`, fontSize: h.size }}>
          {h.char}
        </span>
      ))}
    </div>
  )
}

function Intro({ onOpen }) {
  const [opening, setOpening] = useState(false)
  const open = () => {
    setOpening(true)
    setTimeout(onOpen, 900)
  }
  return (
    <div className={`intro ${opening ? 'leaving' : ''}`}>
      <p className="intro-small">Someone special has a surprise for you…</p>
      <button className={`envelope ${opening ? 'open' : ''}`} onClick={open} aria-label="Open your surprise">
        <div className="flap" />
        <div className="paper">💌</div>
        <div className="pocket" />
      </button>
      <p className="intro-hint">Tap the envelope</p>
    </div>
  )
}

function Hero() {
  return (
    <header className="hero" id="hero">
      <div className="hero-text">
        <p className="eyebrow">Today is all about you</p>
        <h1 className="script">Happy Birthday</h1>
        <h2 className="name">{HER_NAME}</h2>
        <p className="lead">To the girl who makes every day feel like a festival 🪔</p>
        <a href="#letter" className="btn">Read my letter ↓</a>
      </div>
      <div className="hero-photo">
        <div className="ring" />
        <img src={HERO_PHOTO} alt="Birthday girl" />
      </div>
    </header>
  )
}

const DRIPS = [14, 22, 10, 26, 16, 12, 24, 18, 11, 20]
const SPRINKLE_COLORS = ['#ffc857', '#36c5d6', '#ffffff', '#8be28b', '#b388ff', '#ff4d8d']
const SPRINKLES = Array.from({ length: 18 }, (_, i) => ({
  left: 8 + Math.random() * 84,
  top: 50 + Math.random() * 38,
  rot: Math.random() * 180,
  color: SPRINKLE_COLORS[i % SPRINKLE_COLORS.length],
}))

function Cake() {
  const [lit, setLit] = useState([true, true, true, true, true])
  const [mic, setMic] = useState('off') // off | listening | denied
  const allOut = lit.every((l) => !l)
  const cakeRef = useRef(null)
  const litRef = useRef(lit)
  const micRef = useRef(null)
  litRef.current = lit

  useEffect(() => { if (allOut) burst() }, [allOut])
  const blow = (i) => setLit((arr) => arr.map((l, j) => (j === i ? false : l)))

  const stopMic = () => {
    const m = micRef.current
    if (!m) return
    cancelAnimationFrame(m.raf)
    m.stream.getTracks().forEach((t) => t.stop())
    m.ctx.close()
    micRef.current = null
    cakeRef.current?.style.setProperty('--wind', 0)
    setMic('off')
  }

  const startMic = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const ctx = new (window.AudioContext || window.webkitAudioContext)()
      const analyser = ctx.createAnalyser()
      analyser.fftSize = 512
      ctx.createMediaStreamSource(stream).connect(analyser)
      const data = new Uint8Array(analyser.fftSize)
      const m = { stream, ctx, raf: 0, blowMs: 0, last: performance.now() }
      micRef.current = m
      setMic('listening')
      const tick = (now) => {
        analyser.getByteTimeDomainData(data)
        let sum = 0
        for (const v of data) sum += ((v - 128) / 128) ** 2
        const rms = Math.sqrt(sum / data.length)
        const wind = Math.min(1, rms / 0.25)
        cakeRef.current?.style.setProperty('--wind', wind.toFixed(2))
        const dt = now - m.last
        m.last = now
        m.blowMs = rms > 0.12 ? m.blowMs + dt : Math.max(0, m.blowMs - dt)
        if (m.blowMs > 220) {
          m.blowMs = 0
          const litIdx = litRef.current.map((l, i) => (l ? i : -1)).filter((i) => i >= 0)
          if (litIdx.length) blow(litIdx[(Math.random() * litIdx.length) | 0])
        }
        m.raf = requestAnimationFrame(tick)
      }
      m.raf = requestAnimationFrame(tick)
    } catch {
      setMic('denied')
    }
  }

  useEffect(() => { if (allOut) stopMic() }, [allOut])
  useEffect(() => stopMic, [])

  const hint = allOut
    ? 'Your wish is on its way ✨'
    : mic === 'listening'
      ? 'Now blow on your screen like a real cake 🌬️'
      : 'Close your eyes, make a wish, then blow out the candles'

  return (
    <section className="section cake-section">
      <Reveal>
        <h3 className="title">Make a wish 🎂</h3>
        <p className="sub">{hint}</p>
        <div className="cake" ref={cakeRef}>
          <div className="candles">
            {lit.map((l, i) => (
              <button key={i} className="candle" onClick={() => blow(i)} aria-label="Blow out candle">
                {l ? <span className="flame" /> : <span className="smoke" />}
              </button>
            ))}
          </div>
          <div className="tier top">
            <div className="drips">
              {DRIPS.slice(0, 7).map((d, i) => <span key={i} style={{ height: d }} />)}
            </div>
            {SPRINKLES.map((s, i) => (
              <i key={i} className="sprinkle" style={{ left: `${s.left}%`, top: `${s.top}%`, background: s.color, transform: `rotate(${s.rot}deg)` }} />
            ))}
          </div>
          <div className="tier bottom">
            <div className="drips">
              {DRIPS.map((d, i) => <span key={i} style={{ height: d + 4 }} />)}
            </div>
            <span className="cake-name script">{HER_NAME}</span>
          </div>
          <div className="plate" />
        </div>
        {!allOut && mic !== 'listening' && (
          <button className="btn mic-btn" onClick={startMic}>🎤 Blow with your breath</button>
        )}
        {mic === 'listening' && !allOut && <p className="mic-live"><span className="mic-dot" /> Listening… blow!</p>}
        {mic === 'denied' && !allOut && <p className="mic-live">Mic not allowed. Just tap the candles instead 💕</p>}
        {!allOut && <p className="tap-alt">or tap each candle</p>}
        {allOut && <button className="btn ghost" onClick={() => setLit([true, true, true, true, true])}>Light them again</button>}
      </Reveal>
    </section>
  )
}

function Gallery({ items, title, sub, onOpen, variant }) {
  return (
    <section className={`section ${variant || ''}`}>
      <Reveal>
        <h3 className="title">{title}</h3>
        <p className="sub">{sub}</p>
      </Reveal>
      <div className={`grid ${variant === 'diwali' ? 'grid-4' : ''}`}>
        {items.map((p, i) => (
          <Reveal key={p.src} delay={(i % 3) * 120}>
            <figure className="polaroid" style={{ '--tilt': `${(i % 2 ? 1 : -1) * (1 + (i % 3))}deg` }} onClick={() => onOpen(items, i)}>
              <img src={p.src} alt={p.caption} loading="lazy" />
              <figcaption>{p.caption}</figcaption>
            </figure>
          </Reveal>
        ))}
      </div>
    </section>
  )
}

function Lightbox({ state, onClose, onMove }) {
  useEffect(() => {
    if (!state) return
    const key = (e) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight') onMove(1)
      if (e.key === 'ArrowLeft') onMove(-1)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [state, onClose, onMove])
  if (!state) return null
  const p = state.items[state.index]
  return (
    <div className="lightbox" onClick={onClose}>
      <button className="lb-nav left" onClick={(e) => { e.stopPropagation(); onMove(-1) }}>‹</button>
      <figure onClick={(e) => e.stopPropagation()}>
        <img src={p.src} alt={p.caption} />
        <figcaption>{p.caption}</figcaption>
      </figure>
      <button className="lb-nav right" onClick={(e) => { e.stopPropagation(); onMove(1) }}>›</button>
      <button className="lb-close" onClick={onClose}>✕</button>
    </div>
  )
}

function Reasons() {
  const [flipped, setFlipped] = useState({})
  return (
    <section className="section">
      <Reveal>
        <h3 className="title">Why I love you</h3>
        <p className="sub">Tap each card</p>
      </Reveal>
      <div className="cards">
        {REASONS.map((r, i) => (
          <Reveal key={i} delay={i * 90}>
            <button className={`card ${flipped[i] ? 'flipped' : ''}`} onClick={() => setFlipped((f) => ({ ...f, [i]: !f[i] }))}>
              <div className="card-inner">
                <div className="card-front"><span>{r.front}</span><small>Reason #{i + 1}</small></div>
                <div className="card-back">{r.back}</div>
              </div>
            </button>
          </Reveal>
        ))}
      </div>
    </section>
  )
}

function Letter() {
  return (
    <section className="section" id="letter">
      <Reveal>
        <div className="letter">
          <p className="script letter-head">My dearest {HER_NAME},</p>
          {LETTER.map((para, i) => <p key={i}>{para}</p>)}
          <p className="script letter-sign">— {FROM_NAME} ❤️</p>
        </div>
      </Reveal>
    </section>
  )
}

function Finale() {
  return (
    <section className="section finale">
      <Reveal>
        <img src={FINAL_PHOTO} alt="Her smile" className="finale-photo" />
        <h3 className="script finale-title">Keep shining, always</h3>
        <p className="sub">Happy Birthday, {HER_NAME}. I love you more than words (and websites) can say.</p>
        <button className="btn" onClick={burst}>One more celebration 🎉</button>
      </Reveal>
    </section>
  )
}

export default function App() {
  const [stage, setStage] = useState('intro') // intro → arrow → main
  const opened = stage === 'main'
  const [lb, setLb] = useState(null)

  const handleOpen = useCallback(() => setStage('arrow'), [])
  const handleArrowDone = useCallback(() => setStage('main'), [])

  return (
    <>
      <FloatingHearts />
      {stage === 'intro' && <Intro onOpen={handleOpen} />}
      {stage === 'arrow' && <ArrowHeart onDone={handleArrowDone} />}
      {opened && (
        <main>
          <HeartTree onBloom={burst} />
          <Hero />
          <Gallery
            variant="diwali"
            items={DIWALI_PHOTOS}
            title="My Festival of Lights 🪔"
            sub="No diya ever glowed the way you do"
            onOpen={(items, index) => setLb({ items, index })}
          />
          <Cake />
          <Gallery
            items={GALLERY}
            title="So many shades of you"
            sub="Tap any photo to see it bigger"
            onOpen={(items, index) => setLb({ items, index })}
          />
          <Reasons />
          <Letter />
          <Finale />
          <footer>Made with all my love, just for you 💖</footer>
        </main>
      )}
      <Lightbox
        state={lb}
        onClose={() => setLb(null)}
        onMove={(d) => setLb((s) => s && { ...s, index: (s.index + d + s.items.length) % s.items.length })}
      />
    </>
  )
}
