import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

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

// Dev-only middleware: pins an image + metadata to IPFS via Pinata. The PINATA_JWT
// stays server-side (read from .env, NOT a VITE_ var) so it never reaches the browser.
// Only active under `npm run dev`.
function pinataPlugin(jwt) {
  return {
    name: 'pinata-pin',
    configureServer(server) {
      server.middlewares.use('/api/pin-nft', async (req, res) => {
        res.setHeader('Content-Type', 'application/json')
        if (req.method !== 'POST') {
          res.statusCode = 405
          return res.end(JSON.stringify({ error: 'POST only' }))
        }
        if (!jwt) {
          res.statusCode = 500
          return res.end(JSON.stringify({ error: 'PINATA_JWT not set in frontend/.env' }))
        }
        try {
          const { imageBase64, filename, contentType, name, description } = await readJson(req)
          if (!imageBase64) throw new Error('no image')

          // 1) pin the image file
          const buf = Buffer.from(String(imageBase64).replace(/^data:[^;]+;base64,/, ''), 'base64')
          const fd = new FormData()
          fd.append('file', new Blob([buf], { type: contentType || 'application/octet-stream' }), filename || 'nft')
          const imgRes = await fetch('https://api.pinata.cloud/pinning/pinFileToIPFS', {
            method: 'POST',
            headers: { Authorization: `Bearer ${jwt}` },
            body: fd,
          })
          if (!imgRes.ok) throw new Error('image pin failed: ' + (await imgRes.text()).slice(0, 200))
          const imageUri = `ipfs://${(await imgRes.json()).IpfsHash}`

          // 2) pin the metadata JSON (with the image link inside)
          const metadata = { name: name || 'NFT', description: description || '', image: imageUri }
          const metaRes = await fetch('https://api.pinata.cloud/pinning/pinJSONToIPFS', {
            method: 'POST',
            headers: { Authorization: `Bearer ${jwt}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({ pinataContent: metadata }),
          })
          if (!metaRes.ok) throw new Error('metadata pin failed: ' + (await metaRes.text()).slice(0, 200))
          const metadataUri = `ipfs://${(await metaRes.json()).IpfsHash}`

          res.end(JSON.stringify({ imageUri, metadataUri }))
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
    plugins: [react(), pinataPlugin(jwt)],
    build: {
      rollupOptions: {
        output: {
          manualChunks: { ethers: ['ethers'], gsap: ['gsap'] },
        },
      },
    },
  }
})
