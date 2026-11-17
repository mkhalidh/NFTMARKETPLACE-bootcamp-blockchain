import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import { shortAddress } from '../lib/format'

export default function ProjectPlate({ p }) {
  return (
    <Link
      to={`/project/${p.id}`}
      className="group plate block bg-ink-800 p-5 transition-[border-color,transform,box-shadow] duration-300 ease-out hover:-translate-y-0.5 hover:border-line hover:shadow-lift"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="label mb-2">Collection</p>
          <h3 className="truncate text-[18px] font-medium text-fg">{p.nftName}</h3>
        </div>
        <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-[8px] border border-hair text-fg-faint transition-colors duration-300 group-hover:border-molten/50 group-hover:text-molten">
          <ArrowUpRight className="h-4 w-4" strokeWidth={2} />
        </span>
      </div>

      <div className="mt-5 flex items-baseline gap-2">
        <span className="nums font-mono text-[26px] leading-none text-fg">{p.priceTokens.toString()}</span>
        <span className="font-mono text-[13px] text-fg-dim">{p.tokenSymbol} / NFT</span>
      </div>

      <dl className="mt-5 space-y-2 border-t border-hair/60 pt-4">
        <Row k="Token">
          {p.tokenName} <span className="text-fg-faint">·</span> {p.tokenSymbol}
        </Row>
        <Row k="Rate">
          1 USDC = <span className="nums">{p.rate.toString()}</span> {p.tokenSymbol}
        </Row>
        <Row k="Minted">
          <span className="nums">{p.minted}</span>
          <span className="text-fg-faint"> · {p.available} left</span>
        </Row>
        <Row k="Token addr">
          <span className="font-mono text-fg-dim">{shortAddress(p.token)}</span>
        </Row>
      </dl>
    </Link>
  )
}

function Row({ k, children }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <dt className="label">{k}</dt>
      <dd className="text-[13px] text-fg">{children}</dd>
    </div>
  )
}
