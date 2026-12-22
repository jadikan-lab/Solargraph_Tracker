import { defineConfig } from 'vite'
import { resolve } from 'node:path'
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'

// Écrit dist/service-worker.js avec la liste des fichiers à garder hors ligne.
function offline() {
  let outDir
  return {
    name: 'offline',
    apply: 'build',
    configResolved(config) { outDir = resolve(config.root, config.build.outDir) },
    closeBundle() {
      const files = readdirSync(outDir, { recursive: true, withFileTypes: true })
        .filter((f) => f.isFile())
        .map((f) => resolve(f.parentPath || f.path, f.name).slice(outDir.length + 1).replaceAll('\\', '/'))
        .filter((f) => /\.(html|js|css|woff2|png|json)$/.test(f))
        .filter((f) => !['preview.html', 'quick.html', 'service-worker.js'].includes(f))
        .sort()
      const template = readFileSync(resolve(__dirname, 'service-worker.js'), 'utf8')
      const hash = createHash('sha256').update(template)
      for (const f of files) hash.update(f).update(readFileSync(resolve(outDir, f)))
      writeFileSync(resolve(outDir, 'service-worker.js'), template
        .replace("'__VERSION__'", JSON.stringify(hash.digest('hex').slice(0, 12)))
        .replace('= __ASSETS__', '= ' + JSON.stringify(files)))
    },
  }
}

export default defineConfig({
  base: './',
  plugins: [offline()],
  server: {
    allowedHosts: ['.loca.lt'],
  },
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        preview: resolve(__dirname, 'preview.html'),
      },
    },
  },
})
