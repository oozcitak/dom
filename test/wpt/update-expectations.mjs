// Regenerates test/wpt/expectations.json for the given WPT test files: their known failures are
// cleared, the files are run, and every failing test is recorded with a short reason. A reason
// already in the file (for example one written by hand) is kept while the test still fails, unless
// --reset is given.
// usage (from the repo root): node test/wpt/update-expectations.mjs [--reset] test/wpt/dom/lists/*.test.ts
import { run } from 'node:test'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'

const root = path.dirname(new URL(import.meta.url).pathname)
const jsonPath = path.join(root, 'expectations.json')
const reset = process.argv.includes('--reset')
const files = process.argv.slice(2).filter(a => a !== '--reset').map(f => path.resolve(f))
const key = f => path.relative(root, f).split(path.sep).join('/')

const rules = [
  [/expected "\[object \w+\]" but got "\[object (Object|Function)\]"/, 'no Symbol.toStringTag'],
  [/expected "\[object DOMTokenList\]" but got "\[object Undefined\]"/, 'HTML-only attribute'],
]
const reason = msg => rules.find(([re]) => re.test(msg))?.[1] ??
  msg.replace(/\(0 , import_\w+\.(\w+)\)/g, '$1').replace(/import_\w+\./g, '').slice(0, 140)

function message(err) {
  const e = err?.cause ?? err
  return String(e?.message ?? e).split('\n').filter(l => l.trim()).slice(0, 2).join(' | ')
}

const expectations = JSON.parse(fs.readFileSync(jsonPath, 'utf8'))
const previous = reset ? {} : structuredClone(expectations)
for (const f of files) delete expectations[key(f)]
fs.writeFileSync(jsonPath, JSON.stringify(expectations, null, 2) + '\n')

let count = 0
async function record(file) {
  for await (const event of run({ files: [file], execArgv: ['--import', 'tsx'] })) {
    const d = event.data
    if (event.type !== 'test:fail' || d.todo || d.details?.type === 'suite') continue
    if (d.nesting === 0 && d.name === file) { console.error(`${file} failed to run: ${message(d.details?.error)}`); process.exitCode = 1; continue }
    ;(expectations[key(file)] ??= {})[d.name] = previous[key(file)]?.[d.name] ?? reason(message(d.details?.error))
    count++
  }
}
const queue = [...files]
await Promise.all(Array.from({ length: os.availableParallelism() }, async () => {
  while (queue.length) await record(queue.shift())
}))
const sorted = Object.fromEntries(Object.entries(expectations).sort(([a], [b]) => a.localeCompare(b)))
fs.writeFileSync(jsonPath, JSON.stringify(sorted, null, 2) + '\n')
console.log(`${count} known failures in ${files.filter(f => expectations[key(f)]).length} of ${files.length} files`)
