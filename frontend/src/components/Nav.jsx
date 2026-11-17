import { NavLink, Link } from 'react-router-dom'
import WalletButton from './WalletButton'

const links = [
  { to: '/explore', label: 'Explore' },
  { to: '/create', label: 'Create' },
  { to: '/admin', label: 'Admin' },
]

export default function Nav() {
  return (
    <header className="sticky top-0 z-40 border-b border-hair/70 bg-ink/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
        <Link to="/" className="group flex items-center gap-2.5" aria-label="NFT Foundry home">
          <Mark />
          <span className="font-mono text-[13px] font-semibold tracking-[0.14em] text-fg">
            NFT<span className="text-molten">·</span>FOUNDRY
          </span>
        </Link>

        <nav className="flex items-center gap-0.5 sm:gap-1">
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              className={({ isActive }) =>
                `rounded-[9px] px-2.5 py-2 text-[13.5px] transition-colors duration-200 sm:px-3.5 ${
                  isActive ? 'text-fg' : 'text-fg-dim hover:text-fg'
                }`
              }
            >
              {l.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <WalletButton />
        </div>
      </div>
    </header>
  )
}

// The foundry mark: a molten square being stamped — crisp geometry, not an emoji.
function Mark() {
  return (
    <span className="relative grid h-7 w-7 place-items-center rounded-[8px] border border-hair bg-ink-700 transition-colors duration-200 group-hover:border-line">
      <span className="h-2.5 w-2.5 rounded-[2px] bg-molten transition-transform duration-300 ease-out group-hover:rotate-45" />
    </span>
  )
}
