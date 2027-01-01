import { defineConfig } from 'vite'
import { pathToFileURL } from 'node:url'

const analyticsId = process.env.GA_MEASUREMENT_ID?.trim()
const root = pathToFileURL(process.cwd() + '/')

// Shared links and the sitemap need full addresses. Netlify gives the address of the site as URL while it builds.
// Anywhere else, name it: SITE_URL=https://example.com npm run build
const site = (process.env.SITE_URL ?? (/^https?:/.test(process.env.URL ?? '') ? process.env.URL : '')).replace(/\/+$/, '')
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
// The readable pages know all trails, so they are loaded only when one is needed.
const readable = () => import(new URL('pages.js', root).href)
const pages = {
  name: 'pages',
  transformIndexHtml(html) {
    if (site) return html.replaceAll('{{site}}', site)
    return html.replace(/^(?:<link rel="canonical"|<meta property="og:url")[^\n]*\n/gm, '').replaceAll('{{site}}', '')
  },
  // While developing, /treks/ and the page of each trek are written on the spot.
  configureServer(server) {
    server.middlewares.use(async (request, response, next) => {
      const path = request.url.split('?')[0]
      if (!/^\/treks(\/|$)/.test(path)) return next()
      if (!path.endsWith('/')) { response.writeHead(301, { location: path + '/' }); return response.end() }
      try {
        const html = await (await readable()).write(path, site)
        if (!html) return next()
        response.setHeader('content-type', 'text/html; charset=utf-8'); response.end(html)
      } catch (error) { next(error) }
    })
  },
  async generateBundle() {
    const { paths, write, sitemap } = await readable()
    for (const path of paths.slice(1)) this.emitFile({ type: 'asset', fileName: path.slice(1) + 'index.html', source: await write(path, site) })
    this.emitFile({ type: 'asset', fileName: 'robots.txt', source: 'User-agent: *\nAllow: /\n' + (site ? `Sitemap: ${site}/sitemap.xml\n` : '') })
    if (site) this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: sitemap(site) })
  },
}

export default defineConfig({
  plugins: [pages, analytics()],
  build:{target:'esnext'},
  server: {
    allowedHosts: ['finishing-suggesting-off-cleveland.trycloudflare.com'],
  },
})
