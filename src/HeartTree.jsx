import { useEffect, useRef, useState } from 'react'
import { HER_NAME, TREE_MESSAGE } from './config.js'

const COLORS = ['#ff4d8d', '#ff6f9f', '#ff8fb5', '#ffb3cd', '#e8336f', '#ffc857', '#ffd98a', '#f7a8c4']

const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2)
const clamp01 = (t) => Math.max(0, Math.min(1, t))

function drawHeart(ctx, x, y, size, color, alpha = 1, rot = 0) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(rot)
  ctx.globalAlpha = alpha
  ctx.fillStyle = color
  const s = size / 2
  ctx.beginPath()
  ctx.moveTo(0, s * 0.6)
  ctx.bezierCurveTo(-s * 1.4, -s * 0.3, -s * 0.6, -s * 1.3, 0, -s * 0.5)
  ctx.bezierCurveTo(s * 0.6, -s * 1.3, s * 1.4, -s * 0.3, 0, s * 0.6)
  ctx.fill()
  ctx.restore()
}

// Points inside a heart shape: (x² + y² − 1)³ − x²y³ ≤ 0
function heartPoints(n) {
  const pts = []
  while (pts.length < n) {
    const x = Math.random() * 2.6 - 1.3
    const y = Math.random() * 2.5 - 1.1
    if (Math.pow(x * x + y * y - 1, 3) - x * x * y * y * y <= 0) pts.push({ x, y })
  }
  return pts
}

function buildBranches() {
  // Geometry in units of S (scene size), origin at tree base, y up.
  const segs = []
  const SEG_MS = 380
  const grow = (x, y, angle, len, width, depth, t0) => {
    const x2 = x + Math.sin(angle) * len
    const y2 = y + Math.cos(angle) * len
    // slight curve
    const cx = (x + x2) / 2 + (Math.random() - 0.5) * len * 0.25
    const cy = (y + y2) / 2
    segs.push({ x, y, cx, cy, x2, y2, width, t0, t1: t0 + SEG_MS })
    if (depth === 0) return
    const kids = depth > 3 ? 2 : 2 + (Math.random() < 0.5 ? 1 : 0)
    for (let i = 0; i < kids; i++) {
      const spread = 0.25 + Math.random() * 0.25
      const a = angle + (kids === 2 ? (i ? spread : -spread) : (i - 1) * spread)
      grow(x2, y2, a, len * (0.62 + Math.random() * 0.08), width * 0.62, depth - 1, t0 + SEG_MS)
    }
  }
  grow(0, 0, 0, 0.22, 0.036, 5, 0)
  return segs
}

export default function HeartTree({ onBloom }) {
  const canvasRef = useRef(null)
  const startRef = useRef(null)
  const [started, setStarted] = useState(false)
  const [showText, setShowText] = useState(false)
  const [typed, setTyped] = useState('')

  // main animation
  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    let w, h, S, dpr
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      w = canvas.clientWidth
      h = canvas.clientHeight
      S = Math.min(w, h)
      canvas.width = w * dpr
      canvas.height = h * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    window.addEventListener('resize', resize)

    const branches = buildBranches()
    const canopy = heartPoints(650).map((p) => ({
      ...p,
      size: 0.012 + Math.random() * 0.02,
      color: COLORS[(Math.random() * COLORS.length) | 0],
      rot: (Math.random() - 0.5) * 0.8,
      t: Math.random(),
    }))
    const falling = []
    let bloomFired = false
    let raf

    const T = { fall: 1300, ground: 700, grow: 2700, bloom: 3200, shift: 1300 }
    const tGround = T.fall
    const tGrow = tGround + T.ground
    const tBloom = tGrow + T.grow - 400
    const tShift = tBloom + T.bloom
    const tEnd = tShift + T.shift

    const frame = (now) => {
      ctx.clearRect(0, 0, w, h)
      const wide = w > 820
      const groundY = wide ? h * 0.9 : h * 0.62
      const sc = wide ? S * 0.82 : Math.min(w * 0.95, h * 0.58)
      const start = startRef.current
      const el = start ? now - start : 0

      const shiftP = start ? ease(clamp01((el - tShift) / T.shift)) : 0
      const baseX = w / 2 + (wide ? shiftP * w * 0.2 : 0)

      // ---- seed heart (before click & while falling)
      if (!start || el < tGround) {
        const seedY0 = h * 0.42
        const p = start ? clamp01(el / T.fall) : 0
        const y = seedY0 + (groundY - seedY0) * p * p
        const pulse = start ? 1 : 1 + Math.sin(now / 260) * 0.08
        const size = sc * 0.09 * pulse * (1 - p * 0.6)
        ctx.save()
        ctx.shadowColor = '#ff4d8d'
        ctx.shadowBlur = 40
        drawHeart(ctx, baseX, y, size, '#ff4d8d')
        ctx.restore()
      }

      if (start) {
        // ---- ground line
        const gp = ease(clamp01((el - tGround) / T.ground))
        if (gp > 0) {
          ctx.strokeStyle = '#6b3b2a'
          ctx.lineWidth = 2
          ctx.beginPath()
          const half = gp * Math.min(w * 0.45, 600)
          ctx.moveTo(baseX - half, groundY)
          ctx.lineTo(baseX + half, groundY)
          ctx.stroke()
        }

        // ---- branches
        const ge = el - tGrow
        if (ge > 0) {
          ctx.strokeStyle = '#5a2e22'
          ctx.lineCap = 'round'
          for (const s of branches) {
            if (ge < s.t0) continue
            const p = clamp01((ge - s.t0) / (s.t1 - s.t0))
            const X = (u) => baseX + u * sc
            const Y = (v) => groundY - v * sc
            // partial quadratic curve via subdivision
            ctx.lineWidth = Math.max(1, s.width * sc)
            ctx.beginPath()
            ctx.moveTo(X(s.x), Y(s.y))
            const steps = 8
            for (let i = 1; i <= steps * p; i++) {
              const t = i / steps
              const bx = (1 - t) * (1 - t) * s.x + 2 * (1 - t) * t * s.cx + t * t * s.x2
              const by = (1 - t) * (1 - t) * s.y + 2 * (1 - t) * t * s.cy + t * t * s.y2
              ctx.lineTo(X(bx), Y(by))
            }
            ctx.stroke()
          }
        }

        // ---- canopy bloom
        const cx = baseX
        const cy = groundY - sc * 0.58
        const R = sc * 0.26
        const be = (el - tBloom) / T.bloom
        if (be > 0) {
          for (const c of canopy) {
            const p = clamp01((be - c.t * 0.8) / 0.2)
            if (p <= 0) continue
            const pop = p < 1 ? Math.sin(p * Math.PI * 0.5) * (1 + 0.3 * Math.sin(p * Math.PI)) : 1
            drawHeart(ctx, cx + c.x * R, cy - c.y * R, c.size * sc * pop, c.color, 0.92, c.rot)
          }
          if (!bloomFired && be > 1) {
            bloomFired = true
            onBloom && onBloom()
          }
        }

        // ---- falling hearts
        if (el > tShift - 500 && Math.random() < 0.12) {
          const c = canopy[(Math.random() * canopy.length) | 0]
          falling.push({
            x: cx + c.x * R, y: cy - c.y * R, size: c.size * sc, color: c.color,
            vy: 0.4 + Math.random() * 0.6, sway: Math.random() * Math.PI * 2, rot: c.rot,
          })
        }
        for (let i = falling.length - 1; i >= 0; i--) {
          const f = falling[i]
          f.y += f.vy
          f.sway += 0.03
          f.x += Math.sin(f.sway) * 0.6 - 0.25
          f.rot += 0.01
          const a = clamp01((groundY - f.y) / 60)
          drawHeart(ctx, f.x, f.y, f.size, f.color, a, f.rot)
          if (f.y > groundY) falling.splice(i, 1)
        }

        if (el > tEnd && !showTextRef.current) {
          showTextRef.current = true
          setShowText(true)
        }
      }
      raf = requestAnimationFrame(frame)
    }
    const showTextRef = { current: false }
    raf = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
    }
  }, [onBloom])

  // typewriter
  useEffect(() => {
    if (!showText) return
    let i = 0
    const id = setInterval(() => {
      i++
      setTyped(TREE_MESSAGE.slice(0, i))
      if (i >= TREE_MESSAGE.length) clearInterval(id)
    }, 45)
    return () => clearInterval(id)
  }, [showText])

  const start = () => {
    if (startRef.current) return
    startRef.current = performance.now()
    setStarted(true)
  }

  const done = typed.length >= TREE_MESSAGE.length

  return (
    <section className="tree-scene" onClick={start}>
      <canvas ref={canvasRef} className="tree-canvas" />
      {!started && <p className="tree-hint">Tap the heart ❤️</p>}
      {showText && (
        <div className="tree-text">
          <p className="tree-small">my love, make it count…</p>
          <h1 className="script">Happy Birthday</h1>
          <h2 className="tree-name">{HER_NAME}</h2>
          <p className="tree-typed">{typed}<span className="caret">|</span></p>
          {done && (
            <a href="#hero" className="btn tree-btn" onClick={(e) => e.stopPropagation()}>
              See your surprise ↓
            </a>
          )}
        </div>
      )}
    </section>
  )
}
