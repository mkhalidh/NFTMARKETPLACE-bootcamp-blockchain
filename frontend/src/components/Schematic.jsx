import { useEffect, useRef } from 'react'
import gsap from 'gsap'

/**
 * Ownership schematic — the signature. Minimal: four clear nodes, two "owns"
 * links and one molten "mints" link. Shows the real Phase-5 wiring (you own the
 * token and the sale contract; the sale contract owns & mints the NFTs).
 * Doubles as a live preview in Create.
 */
export default function Schematic({
  tokenLabel = 'Token',
  nftLabel = 'NFTs',
  saleLabel = 'Sale',
  active = { token: true, sale: true, nft: true },
  animate = true,
  className = '',
}) {
  const root = useRef(null)
  const MINT_PATH = 'M400 206 L 440 206'

  useEffect(() => {
    const el = root.current
    if (!el) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const paths = el.querySelectorAll('path[data-wire]')
    const nodes = el.querySelectorAll('[data-node]')
    const dot = el.querySelector('[data-dot]')

    if (reduce || !animate) {
      paths.forEach((p) => (p.style.strokeDashoffset = '0'))
      gsap.set(nodes, { opacity: 1, y: 0 })
      return
    }

    const ctx = gsap.context(() => {
      paths.forEach((p) => {
        const len = p.getTotalLength()
        p.style.strokeDasharray = `${len}`
        p.style.strokeDashoffset = `${len}`
      })
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } })
      tl.from(nodes, { opacity: 0, y: 8, duration: 0.5, stagger: 0.08 })
        .to(paths, { strokeDashoffset: 0, duration: 0.65, stagger: 0.12 }, '-=0.25')
      if (dot) {
        tl.fromTo(
          dot,
          { opacity: 0, offsetDistance: '0%' },
          { opacity: 1, offsetDistance: '100%', duration: 1.1, ease: 'power2.inOut', repeat: -1, repeatDelay: 1.1 },
          '-=0.1',
        )
      }
    }, el)
    return () => ctx.revert()
  }, [animate])

  const dim = (on) => `transition-opacity duration-300 ${on ? 'opacity-100' : 'opacity-30'}`

  const Node = ({ x, y, cx, label, on = true }) => (
    <g data-node className={dim(on)}>
      <rect x={x} y={y} width="150" height="52" rx="12" fill="#1C1F24" stroke="#363B43" />
      <text x={cx} y={Number(y) + 31} textAnchor="middle" className="fill-fg" fontSize="14" fontWeight="500">
        {label}
      </text>
    </g>
  )

  return (
    <svg
      ref={root}
      viewBox="0 0 620 280"
      className={`w-full ${className}`}
      role="img"
      aria-label="You own the token and the sale contract; the sale contract owns and mints the NFTs."
    >
      <defs>
        <marker id="arw" markerWidth="7" markerHeight="7" refX="5.5" refY="3" orient="auto">
          <path d="M0,0 L6,3 L0,6 Z" fill="#4A4F57" />
        </marker>
        <marker id="arwM" markerWidth="7" markerHeight="7" refX="5.5" refY="3" orient="auto">
          <path d="M0,0 L6,3 L0,6 Z" fill="#FF5A1F" />
        </marker>
      </defs>

      {/* links */}
      <path data-wire d="M134 134 C 192 108, 192 78, 250 72" fill="none" stroke="#4A4F57" strokeWidth="1.5" markerEnd="url(#arw)" />
      <path data-wire d="M134 150 C 192 178, 192 200, 250 206" fill="none" stroke="#4A4F57" strokeWidth="1.5" markerEnd="url(#arw)" />
      <path data-wire d={MINT_PATH} fill="none" stroke="#FF5A1F" strokeWidth="1.75" markerEnd="url(#arwM)" />

      {/* link labels — lowercase, quiet */}
      <text x="186" y="100" className="fill-fg-faint" fontSize="11">owns</text>
      <text x="186" y="196" className="fill-fg-faint" fontSize="11">owns</text>
      <text x="406" y="198" className="fill-molten" fontSize="11">mints</text>

      {/* YOU */}
      <g data-node className={dim(true)}>
        <rect x="24" y="116" width="110" height="52" rx="12" fill="#16181C" stroke="#363B43" />
        <circle cx="46" cy="142" r="3.4" fill="#FF5A1F" />
        <text x="60" y="147" className="fill-fg" fontSize="14" fontWeight="500">You</text>
      </g>

      <Node x="250" y="46" cx="325" label={tokenLabel} on={active.token} />
      <Node x="250" y="180" cx="325" label={saleLabel} on={active.sale} />
      <Node x="446" y="180" cx="521" label={nftLabel} on={active.nft} />

      <circle data-dot r="3.5" fill="#FF5A1F" style={{ offsetPath: `path('${MINT_PATH}')`, opacity: 0 }} />
    </svg>
  )
}
