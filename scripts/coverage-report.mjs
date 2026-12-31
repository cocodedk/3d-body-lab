// Which lines of web/src ran in any browser test: `node scripts/coverage-report.mjs <folder>`, the last step of
// scripts/check-coverage.sh. The folder holds what Chromium recorded for each test (raw/) and the build with its source map (dist/).
// A line counts as run when any piece of the built code that comes from it ran.
import { readdirSync, readFileSync } from 'node:fs'
import { SourceMapConsumer } from 'source-map-js'

const [, , folder] = process.argv
const [RAW, ASSETS] = [`${folder}/raw`, `${folder}/dist/assets`]
/** Our own code in the source map, and how its files are named here. */
const [OURS, SHOWN] = [/^.*\/src\//, 'web/src/']
const NAME_WIDTH = 30

const read = path => readFileSync(path, 'utf8')
const built = Object.fromEntries(readdirSync(ASSETS).filter(name => name.endsWith('.js')).map(name => [name, read(`${ASSETS}/${name}`)]))
const ran = Object.fromEntries(Object.entries(built).map(([name, text]) => [name, new Uint8Array(text.length)]))

const tests = readdirSync(RAW)
for (const test of tests) for (const { url, functions } of JSON.parse(read(`${RAW}/${test}`))) {
  const name = url.split('/').pop()
  if (!ran[name]) continue
  // Outer ranges first, so an inner one has the last word. A test only adds to what the others ran.
  const pieces = functions.flatMap(({ ranges }) => ranges).toSorted((a, b) => a.startOffset - b.startOffset || b.endOffset - a.endOffset)
  const here = new Uint8Array(ran[name].length)
  for (const { startOffset, endOffset, count } of pieces) here.fill(count ? 1 : 0, startOffset, endOffset)
  here.forEach((did, at) => { if (did) ran[name][at] = 1 })
}

/** For each file of ours, whether each of its lines ran. */
const files = new Map()
for (const [name, text] of Object.entries(built)) {
  const starts = [0]
  for (let at = text.indexOf('\n'); at >= 0; at = text.indexOf('\n', at + 1)) starts.push(at + 1)
  new SourceMapConsumer(JSON.parse(read(`${ASSETS}/${name}.map`))).eachMapping(({ source, generatedLine, generatedColumn, originalLine }) => {
    if (!source || source.includes('node_modules') || !OURS.test(source)) return
    const file = source.replace(OURS, SHOWN)
    const lines = files.get(file) ?? files.set(file, new Map()).get(file)
    lines.set(originalLine, (lines.get(originalLine) ?? 0) | ran[name][starts[generatedLine - 1] + generatedColumn])
  })
}

let [all, done] = [0, 0]
for (const [file, lines] of [...files].toSorted()) {
  const never = [...lines].filter(([, did]) => !did).map(([line]) => line).toSorted((a, b) => a - b)
  all += lines.size
  done += lines.size - never.length
  console.log(`${file.padEnd(NAME_WIDTH)} ${lines.size - never.length} of ${lines.size}${never.length ? `, never ran: ${never.join(' ')}` : ''}`)
}
console.log(`${tests.length} tests ran ${done} of ${all} lines of the page, ${(100 * done / all).toFixed(1)}%`)
// No line at all means the build or its source map was not read.
process.exitCode = all && done === all ? 0 : 1
