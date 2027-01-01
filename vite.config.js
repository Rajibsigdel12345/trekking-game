import { defineConfig } from 'vite'

// Shared links need full addresses. Give the address of the finished site when building: SITE_URL=https://example.com npm run build
const site = (process.env.SITE_URL || process.env.URL || '').replace(/\/+$/, '')
const analyticsId = process.env.GA_MEASUREMENT_ID?.trim()

function analytics() {
  return {
    name: 'google-analytics',
    apply: 'build',
    transformIndexHtml() {
      if (!analyticsId || (process.env.CONTEXT && process.env.CONTEXT !== 'production')) return
      if (!/^G-[A-Z0-9]+$/.test(analyticsId)) {
        throw new Error('GA_MEASUREMENT_ID must be a Google Analytics 4 measurement ID starting with G-')
      }
      return [
        {
          tag: 'script',
          attrs: { async: true, src: `https://www.googletagmanager.com/gtag/js?id=${analyticsId}` },
          injectTo: 'head',
        },
        {
          tag: 'script',
          children: `
            window.dataLayer = window.dataLayer || [];
            function gtag() { window.dataLayer.push(arguments); }
            gtag('js', new Date());
            gtag('config', '${analyticsId}');
          `,
          injectTo: 'head',
        },
      ]
    },
  }
}
const pages = {
  name: 'pages',
  transformIndexHtml(html) {
    if (site) return html.replaceAll('{{site}}', site)
    return html.replace(/^(?:<link rel="canonical"|<meta property="og:url")[^\n]*\n/gm, '').replaceAll('{{site}}', '')
  },
  generateBundle() {
    this.emitFile({ type: 'asset', fileName: 'robots.txt', source: 'User-agent: *\nAllow: /\n' + (site ? `Sitemap: ${site}/sitemap.xml\n` : '') })
    if (site) this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n<url><loc>${site}/</loc></url>\n</urlset>\n` })
  },
}

export default defineConfig({
  plugins: [pages, analytics()],
  build:{target:'esnext'},
  server: {
    allowedHosts: ['finishing-suggesting-off-cleveland.trycloudflare.com'],
  },
})
