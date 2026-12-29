import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import process from 'process';
import { fileURLToPath } from 'url';
import { writeSeoPages } from './scripts/seo-pages.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function localFirstProxy() {
  return {
    target: 'http://localhost:5000',
    changeOrigin: true,
    bypass(req) {
      const localPath = path.join(__dirname, 'public', decodeURIComponent(req.url));
      if (fs.existsSync(localPath)) {
        return req.url;
      }
    }
  };
}

// "Havodan yangilash" uchun fayllar ro'yxati: ilova faqat o'zgarganlarini yuklaydi
function liveUpdateManifest() {
  let outDir = 'dist';
  return {
    name: 'zumo-live-update-manifest',
    apply: 'build',
    configResolved(c) { outDir = path.resolve(c.root, c.build.outDir); },
    closeBundle() {
      // Qidiruv sahifalari faqat saytga kerak (Render yig'adi), ilova yig'masiga qo'shilmaydi
      if (process.env.RENDER || process.env.ZUMO_SEO) writeSeoPages(outDir);
      const name = 'capawesome-live-update-manifest.json';
      const items = fs.readdirSync(outDir, { recursive: true, withFileTypes: true })
        .filter((e) => e.isFile() && e.name !== name)
        .map((e) => {
          const file = path.join(e.parentPath, e.name);
          const data = fs.readFileSync(file);
          return {
            href: path.relative(outDir, file).split(path.sep).join('/'),
            checksum: crypto.createHash('sha256').update(data).digest('hex'),
            sizeInBytes: data.length,
          };
        });
      fs.writeFileSync(path.join(outDir, name), JSON.stringify(items));
    },
  };
}

export default defineConfig({
  define: { __BUILD_ID__: JSON.stringify(process.env.ZUMO_BUILD_ID || String(Date.now())) },
  plugins: [react(), liveUpdateManifest()],
  build: {
    rolldownOptions: {
      output: {
        // Mayda bo'laklarni birlashtiramiz: ikonkalar va React yadrosi bitta-bittadan fayl,
        // og'ir kutubxonalar (xarita, markdown) esa kerak bo'lganda alohida yuklanadi
        codeSplitting: {
          groups: [
            { name: 'icons', test: /node_modules[\/]lucide-react/ },
            { name: 'react', test: /node_modules[\/](react|react-dom|react-router|react-router-dom|scheduler)[\/]/ },
          ],
        },
      },
    },
  },
  server: {
    proxy: {
      '/images': localFirstProxy(),
      '/videos': localFirstProxy(),
      '/uploads': { target: 'http://localhost:5000', changeOrigin: true },
      
      // 🔥 YANGI – barcha /api so‘rovlarini backendga yuborish
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
        rewrite: (path) => path, // yo‘nalishni o‘zgartirmaslik
      }
    }
  }
});