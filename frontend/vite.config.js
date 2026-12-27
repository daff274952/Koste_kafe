import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'

// Membuat sw.js berisi daftar file hasil build, supaya aplikasi bisa dibuka tanpa internet.
const serviceWorker = () => ({
  name: 'service-worker',
  apply: 'build',
  generateBundle: {
    order: 'post',
    handler(_, bundle) {
      const files = Object.keys(bundle).filter((f) => f.startsWith('assets/'))
      const source = readFileSync(new URL('./sw.template.js', import.meta.url), 'utf8')
      const version = createHash('sha256').update(source + JSON.stringify(files) + (bundle['index.html']?.source ?? '')).digest('hex').slice(0, 10)
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: source.replace('__VERSI__', version).replace("'__FILE__'", files.map((f) => `'${f}'`).join(', ')) })
    },
  },
})

// Hanya kode dari aplikasi ini sendiri yang boleh berjalan di halaman (tidak dipasang saat "npm run dev").
const contentPolicy = () => ({
  name: 'content-policy',
  apply: 'build',
  transformIndexHtml: () => [{
    tag: 'meta',
    injectTo: 'head-prepend',
    attrs: {
      'http-equiv': 'Content-Security-Policy',
      content: "default-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' blob: data:; object-src 'none'; base-uri 'none'; form-action 'self'",
    },
  }],
})

// Saat "npm run dev", permintaan /api diteruskan ke backend PHP di Apache XAMPP.
// "npm run build" menaruh hasilnya di folder app/, yang disajikan Apache (lihat .htaccess).
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const backend = env.VITE_BACKEND_URL || 'http://localhost/kasir-kafe%202'
  return {
    plugins: [react(), contentPolicy(), serviceWorker()],
    base: './', // alamat relatif, jadi nama folder di htdocs bebas
    server: {
      port: 5173,
      proxy: { '/api': { target: backend, changeOrigin: true } },
    },
    build: {
      outDir: '../app',
      emptyOutDir: true,
    },
  }
})
