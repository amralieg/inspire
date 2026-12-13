import { fileURLToPath } from 'node:url'
import { defineConfig, searchForWorkspaceRoot } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import bootGuard from '../shared/bootGuardPlugin.mjs'

// FX-113: jspdf's output('pdfobjectnewwindow') loads pdfobject from cdnjs; Inspire only uses
// output('arraybuffer'), and the offline gate refuses any outside host, so drop that URL.
const PDFOBJECT_CDN = 'https://cdnjs.cloudflare.com/ajax/libs/pdfobject/2.1.1/pdfobject.min.js'
const jspdfOffline = () => ({
  name: 'jspdf-offline',
  transform(code, id) {
    if (!/[\\/]node_modules[\\/]jspdf[\\/]/.test(id) || !code.includes('cdnjs.cloudflare.com')) return null
    const out = code.split(PDFOBJECT_CDN).join('')
    if (out.includes('cdnjs.cloudflare.com')) throw new Error(`jspdf-offline: ${id} names a cdnjs URL this plugin does not know`)
    return { code: out, map: null }
  }
})

export default defineConfig({
  plugins: [react(), tailwindcss(), bootGuard(), jspdfOffline()],
  // REQ-806: the PDF worker (src/lib/docgen/pdfWorker.js) imports jspdf, whose lazy imports split it into chunks, which only an ES module worker can load.
  worker: { format: 'es', plugins: () => [jspdfOffline()] },
  // REQ-574: the pdf.js worker is an emitted asset named *.mjs; the server types a file by a fixed table that has no .mjs
  // (assetTypes.js), so ship it as .js (still an ES module worker, served as text/javascript).
  build: {
    rollupOptions: {
      output: {
        assetFileNames: (info) => {
          const name = (info.names && info.names[0]) || info.name || ''
          return name.endsWith('.mjs') ? 'assets/[name]-[hash].js' : 'assets/[name]-[hash][extname]'
        }
      }
    }
  },
  resolve: {
    dedupe: ['react', 'react-dom', 'react/jsx-runtime'],
    // FX-113: jspdf's doc.html() deps are never used; ship neither chunk (see jspdfHtmlStub.js).
    alias: {
      html2canvas: fileURLToPath(new URL('./src/lib/docgen/jspdfHtmlStub.js', import.meta.url)),
      dompurify: fileURLToPath(new URL('./src/lib/docgen/jspdfHtmlStub.js', import.meta.url))
    }
  },
  server: {
    fs: {
      allow: [searchForWorkspaceRoot(fileURLToPath(new URL('.', import.meta.url))), fileURLToPath(new URL('../agent/agent/app_shell', import.meta.url))]
    },
    proxy: {
      '/api': 'http://localhost:8080'
    }
  },
  // `vite preview` does not use `server.proxy` — without this, POST /api/* hits Vite and returns "Cannot POST /api/..."
  preview: {
    proxy: {
      '/api': 'http://localhost:8080'
    }
  }
})
