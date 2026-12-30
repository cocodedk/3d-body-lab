// Works in a Bloodshot checkout: puts the core of the studio there as the package `limb`, and runs probes.
import { execFileSync, spawnSync } from 'node:child_process'
import { cpSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const PINNED = 'e09f8ba64bf775b39b5f65c6cafebcb3e2997478'
const PACKAGE = 'pkg/limb'
const LISTS = [
  { file: 'workspace.blood', before: '        "pkg/materials",\n', line: `        "${PACKAGE}",\n` },
  { file: 'src/package.blood', before: '        Dep { name: "materials" }\n', line: '        Dep { name: "limb" }\n' },
]
const LINUX_LINK = /^ {8}linux: Link \{\n[\s\S]*?^ {8}\}\n/m
const NO_LINK = '        linux: Link { libs: ["m"] }\n'

/** The checkout named on the command line, at the commit all of this was tried with. */
export function checkoutOf(path) {
  if (!path) throw new Error('Name a Bloodshot checkout')
  const checkout = resolve(path)
  const commit = execFileSync('git', ['-C', checkout, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim()
  if (commit !== PINNED) throw new Error(`${checkout} must be a Bloodshot checkout at ${PINNED}`)
  return checkout
}

/** Copies the core without its tests, and names the package in both lists of the checkout. */
export function install(checkout) {
  rmSync(`${checkout}/${PACKAGE}`, { recursive: true, force: true })
  cpSync('core', `${checkout}/${PACKAGE}`, { recursive: true, filter: file => !file.endsWith('_tests.blood') })
  cpSync('adapters/bloodshot/pose_in.blood', `${checkout}/src/character/mesh/limb_pose_in.blood`)
  for (const { file, before, line } of LISTS) {
    const text = readFileSync(`${checkout}/${file}`, 'utf8')
    if (text.includes(line)) continue
    if (!text.includes(before)) throw new Error(`${file} has no place for the package`)
    writeFileSync(`${checkout}/${file}`, text.replace(before, line + before))
  }
}

/** Runs one probe, a Blood test, and gives what it printed. The checkout is put back afterwards. Reading and writing GLB files
 * is plain Blood there, so the graphics C code is left out of the link. */
export function runProbe(checkout, name, text) {
  const [toolchain] = readdirSync(`${checkout}/.toolchain`).filter(folder => folder.startsWith('blood-'))
  const compiler = `${checkout}/.toolchain/${toolchain}/bin`
  const kept = ['src/package.blood', 'pkg/ui/package.blood'].map(file => ({ path: `${checkout}/${file}`, was: readFileSync(`${checkout}/${file}`, 'utf8') }))
  const placed = `${checkout}/src/geometry/io/limb_probe_tests.blood`
  console.log(`PROBE ${checkout}, compiler ${toolchain}`)
  try {
    for (const { path, was } of kept) writeFileSync(path, was.replace(LINUX_LINK, NO_LINK))
    writeFileSync(placed, text)
    const { status, stdout, stderr } = spawnSync(`${compiler}/blood`, ['test', '-k', name, '--show-output'], {
      cwd: checkout, encoding: 'utf8', maxBuffer: 1e8, env: { ...process.env, BLOOD_STD_STORE: `${compiler}/std-store` },
    })
    if (status !== 0) throw new Error(`the probe did not finish:\n${(stdout + stderr).slice(0, 3000)}`)
    return stdout + stderr
  } finally {
    rmSync(placed, { force: true })
    for (const { path, was } of kept) writeFileSync(path, was)
  }
}
