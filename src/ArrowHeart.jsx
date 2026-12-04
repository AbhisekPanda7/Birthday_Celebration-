import { useEffect, useMemo, useState } from 'react'

// Cupid's arrow scene: an arrow flies in and pierces a glowing heart, then calls onDone.
export default function ArrowHeart({ onDone }) {
  const [leaving, setLeaving] = useState(false)

  useEffect(() => {
    const t1 = setTimeout(() => setLeaving(true), 2900)
    const t2 = setTimeout(onDone, 3500)
    return () => { clearTimeout(t1); clearTimeout(t2) }
  }, [onDone])

  const dots = useMemo(() => Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * Math.PI * 2 + Math.random() * 0.4
    const r = 95 + Math.random() * 45
    return { x: Math.cos(a) * r, y: Math.sin(a) * r, d: Math.random() * 1.5, s: 4 + Math.random() * 5 }
  }), [])

  const burst = useMemo(() => Array.from({ length: 16 }, (_, i) => ({
    a: (i / 16) * 360 + Math.random() * 15,
    dist: 140 + Math.random() * 120,
    s: 12 + Math.random() * 14,
    c: ['#ff4d8d', '#ff8fb5', '#ffc857', '#e8336f'][i % 4],
  })), [])

  return (
    <div className={`arrow-scene ${leaving ? 'leaving' : ''}`}>
      <div className="ah-center">
        {dots.map((d, i) => (
          <span key={i} className="ah-dot" style={{ '--x': `${d.x}px`, '--y': `${d.y}px`, width: d.s, height: d.s, animationDelay: `${d.d}s` }} />
        ))}

        <div className="ah-arrow-wrap">
          <svg className="ah-arrow" viewBox="0 0 260 30" aria-hidden>
            <line x1="20" y1="15" x2="235" y2="15" stroke="#5a2e22" strokeWidth="4" strokeLinecap="round" />
            <polygon points="260,15 230,3 236,15 230,27" fill="#5a2e22" />
            <path d="M8 4 L30 15 L8 26 M20 4 L42 15 L20 26" stroke="#ff4d8d" strokeWidth="4" fill="none" strokeLinecap="round" />
          </svg>
        </div>

        <svg className="ah-heart" viewBox="0 0 100 90" aria-hidden>
          <path d="M50 86 C20 62 2 46 2 26 C2 12 13 2 27 2 C37 2 45 8 50 16 C55 8 63 2 73 2 C87 2 98 12 98 26 C98 46 80 62 50 86 Z" fill="url(#ahg)" />
          <defs>
            <radialGradient id="ahg" cx="40%" cy="35%" r="70%">
              <stop offset="0%" stopColor="#ffd0e0" />
              <stop offset="45%" stopColor="#ff6f9f" />
              <stop offset="100%" stopColor="#d81b60" />
            </radialGradient>
          </defs>
        </svg>

        {burst.map((b, i) => (
          <span key={i} className="ah-burst" style={{ '--a': `${b.a}deg`, '--dist': `${b.dist}px`, fontSize: b.s, color: b.c }}>❤</span>
        ))}
      </div>
    </div>
  )
}
