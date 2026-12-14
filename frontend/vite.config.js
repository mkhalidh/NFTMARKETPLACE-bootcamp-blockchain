import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { createHash } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const CONFIG_DIR = fileURLToPath(new URL('.', import.meta.url))
const LOCAL_NFT_DIR = path.resolve(CONFIG_DIR, 'public', 'nft')

// Read the request body as JSON (connect-style middleware has no body parser).
function readJson(req, limit = 25 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let data = ''
    req.on('data', (c) => {
      data += c
      if (data.length > limit) reject(new Error('payload too large'))
    })
    req.on('end', () => {
      try {
        resolve(JSON.parse(data || '{}'))
      } catch (e) {
        reject(e)
      }
    })
    req.on('error', reject)
  })
}

const MIME_EXT = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/gif': 'gif',
  'image/webp': 'webp',
  'image/svg+xml': 'svg',
  'image/avif': 'avif',
  'image/bmp': 'bmp',
}

function extFor(contentType, filename) {
  const byMime = MIME_EXT[String(contentType || '').toLowerCase()]
  if (byMime) return byMime
  const byName = path.extname(String(filename || '')).replace('.', '').toLowerCase()
  return /^[a-z0-9]{1,5}$/.test(byName) ? byName : 'png'
}

// Local fallback (no PINATA_JWT): save the image + metadata JSON under public/nft/
// and return real HTTP URLs the app can render and fetch. Good enough for local Anvil.
async function saveLocally({ buffer, contentType, filename, name, description, baseUrl }) {
  const hash = createHash('sha256').update(buffer).digest('hex').slice(0, 16)
  const ext = extFor(contentType, filename)
  const imageFile = `${hash}.${ext}`
  const metaFile = `${hash}.json`
  const imageUri = `${baseUrl}/nft/${imageFile}`

  const metadata = {
    name: name || 'NFT',
    description: description || '',
    image: imageUri,
  }

  await mkdir(LOCAL_NFT_DIR, { recursive: true })
  await writeFile(path.join(LOCAL_NFT_DIR, imageFile), buffer)
  await writeFile(path.join(LOCAL_NFT_DIR, metaFile), JSON.stringify(metadata, null, 2))

  return { imageUri, metadataUri: `${baseUrl}/nft/${metaFile}`, local: true }
}

// Dev-only middleware: pins an image + metadata to IPFS via Pinata when PINATA_JWT
// is set; otherwise falls back to public/nft/ so the admin flow works offline.
// The JWT stays server-side (read from .env, NOT a VITE_ var) so it never reaches
// the browser. Only active under `npm run dev`.
function nftUploadPlugin(jwt) {
  return {
    name: 'nft-upload',
    configureServer(server) {
      server.middlewares.use('/api/pin-nft', async (req, res) => {
        res.setHeader('Content-Type', 'application/json')
        if (req.method !== 'POST') {
          res.statusCode = 405
          return res.end(JSON.stringify({ error: 'POST only' }))
        }
        try {
          const { imageBase64, filename, contentType, name, description } = await readJson(req)
          if (!imageBase64) throw new Error('no image')

          const buffer = Buffer.from(String(imageBase64).replace(/^data:[^;]+;base64,/, ''), 'base64')

          // 1) No Pinata key -> local dev fallback.
          if (!jwt) {
            const proto = String(req.headers['x-forwarded-proto'] || 'http').split(',')[0].trim()
            const host = req.headers.host || 'localhost:5173'
            const saved = await saveLocally({
              buffer,
              contentType,
              filename,
              name,
              description,
              baseUrl: `${proto}://${host}`,
            })
            return res.end(JSON.stringify(saved))
          }

          // 2) Pinata: pin the image file.
          const fd = new FormData()
          fd.append('file', new Blob([buffer], { type: contentType || 'application/octet-stream' }), filename || 'nft')
          const imgRes = await fetch('https://api.pinata.cloud/pinning/pinFileToIPFS', {
            method: 'POST',
            headers: { Authorization: `Bearer ${jwt}` },
            body: fd,
          })
          if (!imgRes.ok) throw new Error('image pin failed: ' + (await imgRes.text()).slice(0, 200))
          const imageUri = `ipfs://${(await imgRes.json()).IpfsHash}`

          // 3) Pinata: pin the metadata JSON (with the image link inside).
          const metadata = { name: name || 'NFT', description: description || '', image: imageUri }
          const metaRes = await fetch('https://api.pinata.cloud/pinning/pinJSONToIPFS', {
            method: 'POST',
            headers: { Authorization: `Bearer ${jwt}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({ pinataContent: metadata }),
          })
          if (!metaRes.ok) throw new Error('metadata pin failed: ' + (await metaRes.text()).slice(0, 200))
          const metadataUri = `ipfs://${(await metaRes.json()).IpfsHash}`

          res.end(JSON.stringify({ imageUri, metadataUri, local: false }))
        } catch (e) {
          res.statusCode = 500
          res.end(JSON.stringify({ error: String(e?.message || e) }))
        }
      })
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '') // load ALL vars (incl. non-VITE PINATA_JWT)
  const jwt = env.PINATA_JWT || process.env.PINATA_JWT || ''
  return {
    plugins: [react(), nftUploadPlugin(jwt)],
    build: {
      rollupOptions: {
        output: {
          manualChunks: { ethers: ['ethers'], gsap: ['gsap'] },
        },
      },
    },
  }
})
