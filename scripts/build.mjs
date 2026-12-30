/**
 * Build the browser half into the DSH client-module wrapper:
 *   window.__ModuleLoader__.load({ id, factory(require) { ...; return module.exports } })
 * React stays external and is provided by the harness module loader.
 */
import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { build } from 'esbuild'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const pkg = JSON.parse(await readFile(join(root, 'package.json'), 'utf8'))

const result = await build({
  entryPoints: [join(root, 'src/client.jsx')],
  bundle: true,
  write: false,
  format: 'cjs',
  platform: 'browser',
  target: ['es2022'],
  jsx: 'transform',
  external: ['react', 'react-dom', 'react/jsx-runtime'],
  legalComments: 'none',
  logLevel: 'silent',
})

const code = result.outputFiles[0].text
const wrapped = `window.__ModuleLoader__.load({id:${JSON.stringify(pkg.name)},factory(require){const module={exports:{}};\n${code}\nreturn module.exports;}});\n`
await writeFile(join(root, 'client.js'), wrapped, 'utf8')
console.log(`built client.js (${Buffer.byteLength(wrapped)} bytes) for ${pkg.name}`)
