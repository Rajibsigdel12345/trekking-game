import { defineConfig } from 'vite'
import { treks } from './treks.js'

// Shared links need full addresses. Give the address of the finished site when building: SITE_URL=https://example.com npm run build
const site = (process.env.SITE_URL ?? '').replace(/\/+$/, '')
const pages = {
  name: 'pages',
  transformIndexHtml: html => html.replaceAll('{{site}}', site),
  generateBundle() {
    this.emitFile({ type: 'asset', fileName: 'robots.txt', source: 'User-agent: *\nAllow: /\n' + (site ? `Sitemap: ${site}/sitemap.xml\n` : '') })
    if (site) this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + ['', ...Object.keys(treks).map(id => '?trail=' + id)].map(q => `<url><loc>${site}/${q}</loc></url>`).join('\n') + '\n</urlset>\n' })
  },
}

export default defineConfig({
  plugins: [pages],
  build:{target:'esnext'},
  server: {
    allowedHosts: ['finishing-suggesting-off-cleveland.trycloudflare.com'],
  },
})
