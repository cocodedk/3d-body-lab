// The window that the artist and the agent share. It opens at the first call, and again after it was closed.
import { join } from 'node:path'
import { chromium } from '@playwright/test'
import { openPage, runTool, toolsOf, WEBMCP } from './page.mjs'

const PROFILE = '.profile'
const IN_USE = /ProcessSingleton|existing browser session/

/** The tools of the page, read in a browser that nobody sees, so that starting an agent opens no window. */
export async function listTools() {
  const browser = await chromium.launch({ args: WEBMCP })
  try {
    return await toolsOf(await openPage(await browser.newContext()))
  } finally {
    await browser.close()
  }
}

export function makeWindow(folder, hidden) {
  let opened = null
  /** Takes the path of a file when it is saved: the last call waits for it, or nobody. */
  let saved = null

  async function open() {
    // Named as a channel, so that a hidden one is the same browser. The small one for tests would let two agents write one profile.
    const context = await chromium.launchPersistentContext(join(folder.path, PROFILE), { channel: 'chromium', headless: hidden, viewport: null, args: WEBMCP }).catch(error => {
      throw IN_USE.test(error.message) ? Error('The app is already open for another agent. Close that window, or end that agent, and try again.') : error
    })
    context.on('close', () => { opened = null })
    try {
      const page = await openPage(context)
      // Also what the artist downloads by hand belongs in the folder.
      page.on('download', download => {
        const path = folder.save(download)
        // Nobody waits for the artist's own files, so one that cannot be saved must not end the server.
        path.catch(() => {})
        saved?.(path)
      })
      // The browser may be gone already.
      page.on('close', () => context.close().catch(() => {}))
      return page
    } catch (error) {
      await context.close()
      throw error
    }
  }

  return {
    /** Runs a tool of the page, one at a time. When that downloads a file, the answer also has its path. */
    async run(name, input) {
      opened ??= await open()
      const path = new Promise(resolve => { saved = resolve })
      const answer = await runTool(opened, name, input)
      return answer.download ? { ...answer, path: await path } : answer
    },
    close: async () => opened?.context().close(),
  }
}
