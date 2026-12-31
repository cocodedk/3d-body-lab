// What every browser test starts from. When COVERAGE_DIR names a folder (scripts/check-coverage.sh does), Chromium records
// which code of the page ran in each test, and the test leaves that there as one file.
import { randomUUID } from 'node:crypto'
import { writeFileSync } from 'node:fs'
import { expect, test as plain } from '@playwright/test'

const OUT = process.env.COVERAGE_DIR
/** The page's own code is served from here; nothing else is kept. */
const OURS = '/assets/'

export { expect }
export const test = !OUT ? plain : plain.extend({
  recorded: [async ({ page }, use) => {
    const session = await page.context().newCDPSession(page)
    await session.send('Profiler.enable')
    await session.send('Profiler.startPreciseCoverage', { callCount: false, detailed: true })
    const ran = []
    const take = async () => ran.push(...(await session.send('Profiler.takePreciseCoverage')).result.filter(({ url }) => url.includes(OURS)))
    // A reload forgets what ran before it, so that is taken first.
    const reload = page.reload.bind(page)
    page.reload = async () => {
      await take()
      return reload()
    }
    await use()
    await take()
    writeFileSync(`${OUT}/${randomUUID()}.json`, JSON.stringify(ran))
  }, { auto: true }],
})
