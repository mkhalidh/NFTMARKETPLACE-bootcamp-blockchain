import { forwardRef, useState } from 'react'
import { Loader2, Check, Copy } from 'lucide-react'
import { shortAddress } from '../lib/format'
import { explorerAddress } from '../config/contracts'

/* ---------------------------------------------------------------- Button */
const base =
  'relative inline-flex items-center justify-center gap-2 font-medium transition-[transform,background-color,border-color,color] duration-200 ease-out select-none disabled:pointer-events-none disabled:opacity-45 active:scale-[0.985]'
const sizes = {
  sm: 'h-9 px-3.5 text-[13px] rounded-[10px]',
  md: 'h-11 px-5 text-[14px] rounded-[11px]',
  lg: 'h-[52px] px-6 text-[15px] rounded-xl',
}
const variants = {
  primary: 'bg-molten text-white hover:bg-molten-600',
  secondary: 'bg-ink-700 text-fg border border-hair hover:border-line hover:bg-ink-600',
  ghost: 'text-fg-dim hover:text-fg hover:bg-ink-700',
  danger: 'bg-ink-700 text-danger border border-hair hover:border-danger/50',
}

export const Button = forwardRef(function Button(
  { as: Tag = 'button', variant = 'primary', size = 'md', loading, className = '', children, ...props },
  ref,
) {
  return (
    <Tag ref={ref} className={`${base} ${sizes[size]} ${variants[variant]} ${className}`} {...props}>
      {loading && <Loader2 className="h-[15px] w-[15px] animate-spin" strokeWidth={2.2} />}
      {children}
    </Tag>
  )
})

/* ----------------------------------------------------------------- Field */
export function Field({ label, hint, suffix, error, children, htmlFor }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={htmlFor} className="label text-fg-dim">
          {label}
        </label>
        {suffix && <span className="font-mono text-[11px] text-fg-faint">{suffix}</span>}
      </div>
      {children}
      {error ? (
        <p className="text-[12px] text-danger">{error}</p>
      ) : hint ? (
        <p className="text-[12px] leading-snug text-fg-faint">{hint}</p>
      ) : null}
    </div>
  )
}

export const Input = forwardRef(function Input({ className = '', invalid, mono, ...props }, ref) {
  return (
    <input
      ref={ref}
      className={`h-11 w-full rounded-[11px] border bg-ink px-3.5 text-[14px] text-fg placeholder:text-fg-faint transition-colors duration-200 ease-out
        ${invalid ? 'border-danger/60' : 'border-hair hover:border-line focus:border-molten/70'}
        focus:outline-none focus:ring-0 ${mono ? 'font-mono nums' : ''} ${className}`}
      {...props}
    />
  )
})

/* --------------------------------------------------------------- Address */
export function AddressChip({ address, label, className = '' }) {
  const [copied, setCopied] = useState(false)
  if (!address) return null
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(address)
      setCopied(true)
      setTimeout(() => setCopied(false), 1300)
    } catch {
      /* clipboard blocked — the Etherscan link still works */
    }
  }
  const href = explorerAddress(address)
  return (
    <span className={`inline-flex items-center gap-1.5 ${className}`}>
      {label && <span className="label">{label}</span>}
      {href ? (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="font-mono text-[12px] text-fg-dim underline-offset-2 transition-colors hover:text-fg hover:underline"
        >
          {shortAddress(address)}
        </a>
      ) : (
        <span className="font-mono text-[12px] text-fg-dim">{shortAddress(address)}</span>
      )}
      <button onClick={copy} aria-label="Copy address" className="text-fg-faint transition-colors hover:text-molten">
        {copied ? <Check className="h-3.5 w-3.5 text-confirmed" /> : <Copy className="h-3.5 w-3.5" />}
      </button>
    </span>
  )
}

/* ------------------------------------------------------------- Data row  */
export function SpecRow({ k, children, accent }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-hair/60 py-2.5 last:border-0">
      <span className="label">{k}</span>
      <span className={`nums font-mono text-[13px] ${accent ? 'text-molten' : 'text-fg'}`}>{children}</span>
    </div>
  )
}

/* -------------------------------------------------------------- Spinner  */
export function Spinner({ className = '' }) {
  return <Loader2 className={`h-4 w-4 animate-spin text-fg-dim ${className}`} strokeWidth={2.2} />
}

/* -------------------------------------------------------------- Skeleton */
export function Skeleton({ className = '' }) {
  return <div className={`animate-pulse rounded-md bg-ink-700 ${className}`} />
}

export function PlateSkeleton() {
  return (
    <div className="plate bg-ink-800 p-5">
      <Skeleton className="h-3 w-16" />
      <Skeleton className="mt-3 h-5 w-3/4" />
      <Skeleton className="mt-6 h-7 w-24" />
      <div className="mt-6 space-y-3 border-t border-hair/60 pt-4">
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-3 w-5/6" />
        <Skeleton className="h-3 w-2/3" />
      </div>
    </div>
  )
}
