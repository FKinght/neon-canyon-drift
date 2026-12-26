import { chromium } from 'playwright'
import { access } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

export const flags = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl',
  '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-background-timer-throttling']

export async function launch() {
  const explicit = process.env.BROWSER_PATH
  const choices = explicit ? [['BROWSER_PATH', { executablePath: explicit }]] : [
    ['Chrome', { channel: 'chrome' }], ['Edge', { channel: 'msedge' }], ['Chromium', {}],
  ]
  if (!explicit) {
    for (const path of ['/usr/bin/chromium', '/usr/bin/chromium-browser', '/snap/bin/chromium']) {
      if (existsSync(path)) choices.push(['system Chromium', { executablePath: path }])
    }
  }
  const errors = []
  for (const [name, options] of choices) {
    let browser
    try {
      browser = await chromium.launch({ headless: true, args: flags, ...options })
      const page = await browser.newPage()
      const available = await page.evaluate(() => !!document.createElement('canvas').getContext('webgl2'))
      await page.close()
      if (!available) throw new Error('WebGL2 unavailable')
      return { browser, name }
    } catch (e) {
      await browser?.close().catch(() => {})
      errors.push(name + ' ' + e.message.split('\n')[0])
    }
  }
  throw new Error('No usable browser. Run npx playwright install chromium or set BROWSER_PATH. ' + errors.join(' | '))
}

// Load the target's exact locked copy of Vite. No shell or background npm parent to orphan.
export async function serve(target) {
  await access(join(target, 'dist', 'index.html'))
  const { preview } = await import(pathToFileURL(join(target, 'node_modules/vite/dist/node/index.js')).href)
  const server = await preview({
    root: target, logLevel: 'error', preview: { host: '127.0.0.1', port: 0, open: false },
  })
  return {
    url: 'http://127.0.0.1:' + server.httpServer.address().port,
    close: async () => {
      server.httpServer.closeAllConnections()
      await server.close()
    },
  }
}
