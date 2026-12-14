import { useState } from 'react'
import { Contract, parseUnits } from 'ethers'
import { ImagePlus } from 'lucide-react'
import { Button, Input, Field } from './ui'
import { useToast } from '../lib/toast'
import { ERC20_ABI, TOKEN_TO_NFT_ABI } from '../config/abis'

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(r.result)
    r.onerror = reject
    r.readAsDataURL(file)
  })
}

/**
 * Admin controls for one project. Rendered only to the project's on-chain owner
 * (gated by the caller). `doTx(build, labels)` runs a tx + reloads.
 */
export default function AdminPanel({ data, doTx }) {
  const [inv, setInv] = useState('1000')
  const [rate, setRate] = useState(data.rate.toString())
  const [uris, setUris] = useState('')
  const [wTok, setWTok] = useState('')
  const [wUsdc, setWUsdc] = useState('')
  const [file, setFile] = useState(null)
  const [nftName, setNftName] = useState('')
  const [uploading, setUploading] = useState(false)
  const toast = useToast()

  const invRaw = () => {
    try { return parseUnits(inv || '0', data.tokenDecimals) } catch { return 0n }
  }

  async function uploadNft() {
    if (!file) return
    setUploading(true)
    try {
      const dataUrl = await fileToBase64(file)
      const r = await fetch('/api/pin-nft', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ imageBase64: dataUrl, filename: file.name, contentType: file.type, name: nftName || file.name, description: '' }),
      })
      const j = await r.json().catch(() => ({ error: 'Bad response — run `npm run dev` and try again' }))
      if (!r.ok || j.error) throw new Error(j.error || 'pin failed')
      toast.push({
        status: 'success',
        title: j.local ? 'Saved locally' : 'Pinned to IPFS',
        message: j.local ? `${j.metadataUri} (set PINATA_JWT for real IPFS)` : j.metadataUri,
      })
      await doTx(
        async (s) => new Contract(data.tokenToNFT, TOKEN_TO_NFT_ABI, s).addMetadataURIs([j.metadataUri]),
        { pending: 'Registering NFT on-chain', success: 'NFT added to collection', fail: 'Register failed' },
      )
      setFile(null)
      setNftName('')
    } catch (e) {
      toast.push({ status: 'error', title: 'Upload failed', message: String(e?.message || e) })
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* upload image -> IPFS (Pinata) -> register NFT on-chain */}
      <div className="space-y-3 rounded-[11px] border border-molten/30 bg-ink p-4 lg:col-span-2">
        <div className="flex items-center gap-2">
          <ImagePlus className="h-4 w-4 text-molten" strokeWidth={2} />
          <span className="label text-fg">Add NFT from image — pin to IPFS or save locally</span>
        </div>
        <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <Field label="Image file">
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="block w-full text-[12px] text-fg-dim file:mr-3 file:cursor-pointer file:rounded-md file:border-0 file:bg-ink-700 file:px-3 file:py-2 file:text-[12px] file:text-fg hover:file:bg-ink-600"
            />
          </Field>
          <Field label="NFT name">
            <Input value={nftName} onChange={(e) => setNftName(e.target.value)} placeholder={file?.name || 'My NFT'} />
          </Field>
          <Button onClick={uploadNft} loading={uploading} disabled={!file}>
            Upload &amp; add
          </Button>
        </div>
        <p className="text-[11px] leading-relaxed text-fg-faint">
          Pins the image + metadata to IPFS (Pinata) when{' '}
          <span className="font-mono text-fg-dim">PINATA_JWT</span> is set in{' '}
          <span className="font-mono text-fg-dim">.env</span>; otherwise it saves to{' '}
          <span className="font-mono text-fg-dim">public/nft/</span> for local dev. Either way the URI is
          registered on-chain as a mintable NFT.
        </p>
      </div>

      {/* inventory: approve then deposit */}
      <div className="space-y-3">
        <Field label="Deposit token inventory" suffix={data.tokenSymbol} hint="Approve, then deposit — stocks the USDC→token sale.">
          <Input value={inv} onChange={(e) => setInv(e.target.value)} inputMode="numeric" mono />
        </Field>
        <div className="flex gap-2">
          <Button variant="secondary" className="flex-1"
            onClick={() => doTx(async (s) => new Contract(data.token, ERC20_ABI, s).approve(data.tokenToNFT, invRaw()),
              { pending: 'Approving', success: 'Approved', fail: 'Approval failed' })}>Approve</Button>
          <Button className="flex-1"
            onClick={() => doTx(async (s) => new Contract(data.tokenToNFT, TOKEN_TO_NFT_ABI, s).depositKHCInventory(invRaw()),
              { pending: 'Depositing inventory', success: 'Inventory deposited', fail: 'Deposit failed' })}>Deposit</Button>
        </div>
      </div>

      {/* rate */}
      <div className="space-y-3">
        <Field label="USDC → token rate" suffix={`${data.tokenSymbol} / USDC`} hint="Whole tokens per 1 USDC.">
          <Input value={rate} onChange={(e) => setRate(e.target.value)} inputMode="numeric" mono />
        </Field>
        <Button variant="secondary" className="w-full" disabled={!(Number(rate) > 0)}
          onClick={() => doTx(async (s) => new Contract(data.tokenToNFT, TOKEN_TO_NFT_ABI, s).setRate(BigInt(rate)),
            { pending: 'Updating rate', success: 'Rate updated', fail: 'Update failed' })}>Update rate</Button>
      </div>

      {/* metadata */}
      <div className="space-y-3 lg:col-span-2">
        <Field label="Register NFT metadata URIs" hint="One ipfs:// URI per line. These become the approved NFTs buyers mint.">
          <textarea value={uris} onChange={(e) => setUris(e.target.value)} rows={3}
            placeholder={'ipfs://bafkrei…\nipfs://bafkrei…'}
            className="w-full rounded-[11px] border border-hair bg-ink px-3.5 py-3 font-mono text-[12.5px] text-fg placeholder:text-fg-faint transition-colors hover:border-line focus:border-molten/70 focus:outline-none" />
        </Field>
        <Button variant="secondary"
          onClick={() => {
            const list = uris.split('\n').map((x) => x.trim()).filter(Boolean)
            if (!list.length) return
            doTx(async (s) => new Contract(data.tokenToNFT, TOKEN_TO_NFT_ABI, s).addMetadataURIs(list),
              { pending: 'Registering metadata', success: 'Metadata registered', fail: 'Registration failed' })
          }}>Register metadata</Button>
      </div>

      {/* withdraw */}
      <div className="space-y-3">
        <Field label={`Withdraw ${data.tokenSymbol}`} suffix="to your wallet" hint="Pull collected / inventory tokens out.">
          <Input value={wTok} onChange={(e) => setWTok(e.target.value)} inputMode="numeric" mono placeholder="amount" />
        </Field>
        <Button variant="secondary" className="w-full" disabled={!(Number(wTok) > 0)}
          onClick={() => doTx(async (s) => new Contract(data.tokenToNFT, TOKEN_TO_NFT_ABI, s)
            .withdrawTokens(data.saleOwner, parseUnits(wTok || '0', data.tokenDecimals)),
            { pending: 'Withdrawing tokens', success: 'Tokens withdrawn', fail: 'Withdraw failed' })}>Withdraw {data.tokenSymbol}</Button>
      </div>
      <div className="space-y-3">
        <Field label="Withdraw USDC" suffix="treasury → your wallet" hint="Pull collected USDC out.">
          <Input value={wUsdc} onChange={(e) => setWUsdc(e.target.value)} inputMode="decimal" mono placeholder="amount" />
        </Field>
        <Button variant="secondary" className="w-full" disabled={!(Number(wUsdc) > 0)}
          onClick={() => doTx(async (s) => new Contract(data.tokenToNFT, TOKEN_TO_NFT_ABI, s)
            .withdrawUSDC(data.saleOwner, parseUnits(wUsdc || '0', data.balances?.usdcDec ?? 6)),
            { pending: 'Withdrawing USDC', success: 'USDC withdrawn', fail: 'Withdraw failed' })}>Withdraw USDC</Button>
      </div>
    </div>
  )
}
