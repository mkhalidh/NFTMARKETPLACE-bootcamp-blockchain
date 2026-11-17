import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import gsap from 'gsap'
import { ArrowRight, ArrowUpRight } from 'lucide-react'
import { Button } from '../components/ui'
import Schematic from '../components/Schematic'

const STEPS = [
  {
    t: 'Configure & deploy',
    d: 'Name the token, set supply, NFT price and USDC rate. One call deploys three contracts and hands NFT ownership to the sale.',
    fn: 'createProject()',
  },
  {
    t: 'Stock the sale',
    d: 'As admin you deposit token inventory and register approved NFT metadata. The supply is yours to hold — the factory never touches it.',
    fn: 'depositInventory()',
  },
  {
    t: 'Buyers mint',
    d: 'A buyer swaps USDC for your token, then spends it to mint an NFT. Payment and mint settle in one atomic transaction, or revert together.',
    fn: 'buyNFT()',
  },
]

const SHIPS = [
  ['ERC-20 token', 'Configurable name, symbol and supply. Admin-only minting.'],
  ['ERC-721 collection', 'Unique token ids, each with its own IPFS metadata.'],
  ['TokenToNFT sale', 'USDC→token and token→NFT, with SafeERC20 and a reentrancy guard.'],
  ['On-chain registry', 'Every deployment is discoverable from the factory.'],
]

export default function Landing() {
  const root = useRef(null)

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduce) return
    const ctx = gsap.context(() => {
      gsap.from('[data-rise]', { y: 20, opacity: 0, duration: 0.8, ease: 'power3.out', stagger: 0.07 })
    }, root)
    return () => ctx.revert()
  }, [])

  return (
    <div ref={root}>
      {/* ------------------------------------------------------- Hero */}
      <section className="mx-auto max-w-6xl px-5 pb-10 pt-24 sm:px-8 sm:pt-32">
        <h1 data-rise className="max-w-[16ch] text-mega font-semibold text-fg">
          Deploy a token economy in one transaction.
        </h1>
        <p data-rise className="mt-7 max-w-[46ch] text-[18px] leading-relaxed text-fg-dim">
          One form. Three wired contracts — a token, an NFT collection, and the sale that mints it.
          Deployed on Sepolia and owned by you.
        </p>
        <div data-rise className="mt-10 flex flex-wrap items-center gap-3">
          <Button as={Link} to="/create" size="lg">
            Create a project <ArrowRight className="h-4 w-4" strokeWidth={2} />
          </Button>
          <Button as={Link} to="/explore" size="lg" variant="ghost">
            Explore projects
          </Button>
        </div>
      </section>

      {/* -------------------------------------------- Schematic centerpiece */}
      <section data-rise className="border-y border-hair/70">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-20">
          <div className="flex items-center justify-between">
            <span className="label">The wiring</span>
            <span className="label">one transaction</span>
          </div>
          <div className="mx-auto mt-10 max-w-3xl">
            <Schematic tokenLabel="Token" nftLabel="NFTs" saleLabel="Sale" />
          </div>
          <p className="mx-auto mt-10 max-w-[52ch] text-center text-[15px] leading-relaxed text-fg-dim">
            You own the token and the sale contract. The sale contract owns and mints the NFTs —
            so nothing is minted without payment, and no admin can bypass it.
          </p>
        </div>
      </section>

      {/* ----------------------------------------------------- Process */}
      <section className="mx-auto max-w-6xl px-5 py-24 sm:px-8">
        <h2 className="text-display font-semibold text-fg">How it works</h2>
        <div className="mt-14 divide-y divide-hair/70 border-t border-hair/70">
          {STEPS.map((s, i) => (
            <div key={s.t} className="grid gap-5 py-10 md:grid-cols-[1.1fr_1.4fr_auto] md:items-baseline md:gap-12">
              <h3 className="text-[26px] font-medium tracking-[-0.02em] text-fg">{s.t}</h3>
              <p className="max-w-measure text-[15px] leading-relaxed text-fg-dim">{s.d}</p>
              <code className="font-mono text-[13px] text-molten">{s.fn}</code>
            </div>
          ))}
        </div>
      </section>

      {/* ------------------------------------------------ Independence */}
      <section className="mx-auto max-w-6xl px-5 pb-28 sm:px-8">
        <div className="grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <h2 className="text-display font-semibold text-fg">Every project is its own economy.</h2>
            <p className="mt-6 max-w-measure text-[16px] leading-relaxed text-fg-dim">
              No shared pool, no platform custody. Each deployment is an independent set of contracts
              with its own admin — you. The Foundry only wires them and records the addresses.
            </p>
            <Link
              to="/create"
              className="mt-8 inline-flex items-center gap-1.5 text-[15px] font-medium text-fg underline-offset-4 transition-colors hover:text-molten"
            >
              Launch yours <ArrowUpRight className="h-4 w-4" strokeWidth={2} />
            </Link>
          </div>
          <dl className="divide-y divide-hair/70 border-t border-hair/70">
            {SHIPS.map(([k, v]) => (
              <div key={k} className="grid gap-2 py-7 sm:grid-cols-[1fr_1.3fr] sm:gap-10">
                <dt className="text-[16px] font-medium text-fg">{k}</dt>
                <dd className="text-[14px] leading-relaxed text-fg-dim">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
    </div>
  )
}
