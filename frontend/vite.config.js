import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// Saat "npm run dev", permintaan /api diteruskan ke backend PHP di Apache XAMPP.
// "npm run build" menaruh hasilnya di folder app/, yang disajikan Apache (lihat .htaccess).
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const backend = env.VITE_BACKEND_URL || 'http://localhost/kasir-kafe%202'
  return {
    plugins: [react()],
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
