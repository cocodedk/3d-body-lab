import { readFileSync } from 'node:fs'

const ROUNDS = 40
const FRAME_MILLISECONDS = 16.7
const ENDINGS = ['arrived', 'stopped', 'unresolved']
// From, to (metres), how much the body swells on the way, and how it must end.
const CASES = [
  ['approach', [0.3, 0, 0.18, 0], 0, 'stopped'],
  ['one frame toward the body', [0.23, 0, 0.215, 0], 0, 'arrived'],
  ['crossing in one jump', [0.6, 0.05, -0.6, 0.05], 0, 'stopped'],
  ['slide past, clear', [0.212, -0.1, 0.212, 0.1], 0, 'arrived'],
  ['withdraw', [0.2085, 0, 0.3, 0], 0, 'arrived'],
  ['one frame, body moves too', [0.23, 0, 0.215, 0], 0.002, 'arrived'],
  ['approach, body moves too', [0.3, 0, 0.18, 0], 0.01, 'stopped'],
]

const { exports: core } = new WebAssembly.Instance(new WebAssembly.Module(readFileSync('build/bench.wasm')), {})
core['__wasm_call_ctors']()
const out = core.blood_alloc(4 * 8, 16) >>> 0

function time(run) {
  const times = Array.from({ length: ROUNDS }, () => {
    const start = performance.now()
    run()
    return performance.now() - start
  }).toSorted((a, b) => a - b)
  return { median: times[ROUNDS / 2], worst: times.at(-1) }
}

const start = performance.now()
const scene = core.bench_open()
console.log(`build ${core.bench_triangles(scene)} triangles: ${(performance.now() - start).toFixed(1)} ms`)
const show = ({ median, worst }) => `median ${median.toFixed(2)} ms, worst ${worst.toFixed(2)} ms`
console.log(`refit all boxes: ${show(time(() => core.bench_refit(scene)))}`)

let wrong = 0
for (const [name, path, swell, expected] of CASES) {
  const spent = time(() => core.bench_sweep(scene, ...path, swell, out, 4))
  const [share, gap, ending, measured] = new Float64Array(core.memory.buffer, out, 4)
  const right = ENDINGS[ending] === expected
  if (!right) wrong += 1
  const late = spent.median > FRAME_MILLISECONDS ? ' OVER ONE FRAME' : ''
  console.log(`${right ? 'ok   ' : 'WRONG'} ${name}: ${ENDINGS[ending]} at ${(share * 100).toFixed(1)} %, gap ${(gap * 1000).toFixed(3)} mm, ${measured} measurements, ${show(spent)}${late}`)
}
process.exitCode = wrong
