import { formatUnits } from 'ethers'

export function shortAddress(a, lead = 6, tail = 4) {
  if (!a) return ''
  return `${a.slice(0, lead)}…${a.slice(-tail)}`
}

// Format a raw bigint token amount to a readable string with grouping.
export function formatAmount(raw, decimals = 18, maxFrac = 4) {
  if (raw === undefined || raw === null) return '—'
  try {
    const s = formatUnits(raw, decimals)
    const [int, frac = ''] = s.split('.')
    const grouped = Number(int).toLocaleString('en-US')
    const trimmed = frac.replace(/0+$/, '').slice(0, maxFrac)
    return trimmed ? `${grouped}.${trimmed}` : grouped
  } catch {
    return String(raw)
  }
}

// Turn ethers / wallet errors into one honest human line (problem + recovery).
export function readableError(err) {
  const code = err?.code
  if (code === 'ACTION_REJECTED' || code === 4001) return 'You rejected the request in your wallet.'
  if (code === 'INSUFFICIENT_FUNDS') return 'Not enough ETH to cover gas.'

  // Decoded custom errors (ethers populates err.revert when the ABI has the error).
  const revertName = err?.revert?.name || err?.info?.error?.data?.name
  const named = {
    InsufficientInventory: 'This project is out of token inventory — the admin must deposit more before you can buy.',
    NoMetadataAvailable: 'No NFTs left to mint in this collection.',
    ZeroAmount: 'Enter an amount greater than zero.',
    ZeroOutput: 'That amount is too small to receive any tokens.',
    InvalidRate: 'Rate must be greater than zero.',
    InvalidPrice: 'Price must be greater than zero.',
    EmptyBatch: 'Add at least one metadata URI.',
  }
  if (revertName && named[revertName]) return named[revertName]

  const reason = err?.reason || err?.shortMessage || err?.info?.error?.message || err?.message || ''
  if (/insufficient allowance/i.test(reason)) return 'Allowance too low — approve the amount first.'
  if (/insufficient balance/i.test(reason)) return 'Your balance is too low for this amount.'
  if (/NoMetadataAvailable/i.test(reason)) return 'This project has no NFTs left to mint.'
  if (/InsufficientInventory/i.test(reason)) return 'The project is out of token inventory right now.'
  if (/user rejected/i.test(reason)) return 'You rejected the request in your wallet.'
  const clean = reason.replace(/^execution reverted:?\s*/i, '').trim()
  return clean ? clean.slice(0, 160) : 'Transaction failed. Please try again.'
}
