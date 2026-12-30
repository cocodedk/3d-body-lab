// The built page in a browser, and the tools it declares there. The page is answered from the disk under a made-up
// address, so there is no web server and no open port, and the browser finds its projects again next time.
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ORIGIN = 'https://3d-body-lab.localhost'
const BUILT = fileURLToPath(new URL('../dist', import.meta.url))
const START_MS = 30_000

/** What a browser needs to offer the tools of a page. */
export const WEBMCP = ['--enable-features=WebMCP']

/** Waits until the page has declared its tools. */
export const toolsReady = page => page.locator('html[data-tools]').waitFor({ state: 'attached', timeout: START_MS })

/** Opens the page in a browser context, and waits until its tools are there. Nothing else can be loaded in that context. */
export async function openPage(context) {
  if (!existsSync(join(BUILT, 'index.html'))) throw Error('The app is not built yet. Run `npm run build` in its folder and try again.')
  await context.route('**/*', route => {
    const { origin, pathname } = new URL(route.request().url())
    if (origin !== ORIGIN) return route.abort()
    const path = join(BUILT, pathname === '/' ? 'index.html' : decodeURIComponent(pathname))
    return existsSync(path) ? route.fulfill({ path }) : route.fulfill({ status: 404 })
  })
  const page = context.pages()[0] ?? await context.newPage()
  await page.goto(ORIGIN)
  await toolsReady(page).catch(async () => {
    throw Error(`The app did not start. It says: ${await page.locator('#message').textContent()}`)
  })
  return page
}

/** The tools of the page, each with its name, its description and the schema of its input. */
export const toolsOf = page => page.evaluate(async () => (await document.modelContext.getTools())
  .map(({ name, description, inputSchema }) => ({ name, description, inputSchema: JSON.parse(inputSchema || '{"type":"object"}') })))

export const runTool = (page, name, input) => page.evaluate(async ([wanted, given]) => {
  const tool = (await document.modelContext.getTools()).find(held => held.name === wanted)
  if (!tool) throw Error(`There is no tool ${wanted}.`)
  const run = value => document.modelContext.executeTool(tool, value)
  // Chrome 153 takes the input as text, later versions as an object.
  const answer = run(JSON.stringify(given)).catch(error => {
    if (error instanceof TypeError) return run(given)
    throw error
  })
  return JSON.parse(await answer)
}, [name, input])
