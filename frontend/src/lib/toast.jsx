import { createContext, useCallback, useContext, useState } from 'react'
import { CheckCircle2, Loader2, XCircle, ArrowUpRight } from 'lucide-react'
import { explorerTx } from '../config/contracts'

const ToastCtx = createContext(null)
export const useToast = () => useContext(ToastCtx)

let idSeq = 0

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const dismiss = useCallback((id) => {
    setToasts((t) => t.filter((x) => x.id !== id))
  }, [])

  const push = useCallback(
    (toast) => {
      const id = ++idSeq
      setToasts((t) => [...t, { id, ...toast }])
      if (toast.status !== 'pending') {
        setTimeout(() => dismiss(id), toast.duration ?? 6500)
      }
      return id
    },
    [dismiss],
  )

  const update = useCallback((id, patch) => {
    setToasts((t) => t.map((x) => (x.id === id ? { ...x, ...patch } : x)))
    if (patch.status && patch.status !== 'pending') {
      setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), patch.duration ?? 6500)
    }
  }, [])

  return (
    <ToastCtx.Provider value={{ push, update, dismiss }}>
      {children}
      <div className="pointer-events-none fixed bottom-4 right-4 z-50 flex w-[min(92vw,380px)] flex-col gap-2.5">
        {toasts.map((t) => (
          <ToastRow key={t.id} toast={t} onClose={() => dismiss(t.id)} />
        ))}
      </div>
    </ToastCtx.Provider>
  )
}

function ToastRow({ toast, onClose }) {
  const { status, title, message, hash } = toast
  const Icon = status === 'pending' ? Loader2 : status === 'success' ? CheckCircle2 : XCircle
  const tint =
    status === 'pending' ? 'text-molten' : status === 'success' ? 'text-confirmed' : 'text-danger'
  return (
    <div className="pointer-events-auto plate flex items-start gap-3 bg-ink-700 p-3.5 shadow-lift animate-[toastIn_.4s_cubic-bezier(.16,1,.3,1)]">
      <Icon className={`mt-0.5 h-[18px] w-[18px] shrink-0 ${tint} ${status === 'pending' ? 'animate-spin' : ''}`} strokeWidth={2} />
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-medium text-fg">{title}</p>
        {message && <p className="mt-0.5 text-[12px] leading-snug text-fg-dim">{message}</p>}
        {hash && explorerTx(hash) && (
          <a
            href={explorerTx(hash)}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1.5 inline-flex items-center gap-1 font-mono text-[11px] text-fg-dim underline-offset-2 transition-colors hover:text-molten"
          >
            View on Etherscan <ArrowUpRight className="h-3 w-3" />
          </a>
        )}
      </div>
      <button onClick={onClose} className="text-fg-faint transition-colors hover:text-fg" aria-label="Dismiss">
        <XCircle className="h-4 w-4" strokeWidth={2} />
      </button>
    </div>
  )
}
