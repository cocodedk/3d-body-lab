// The browser tests on the build with a source map, as scripts/check-coverage.sh runs them with Bloodwright.
import usual from './playwright.config.js'

const PORT = 4180
const BUILT = `${import.meta.dirname}/build/coverage/dist`
/** Bloodwright refuses a browser switch it does not know. */
const UNKNOWN = '--disable-gpu-rasterization'

export default {
  ...usual,
  use: { baseURL: `http://localhost:${PORT}`, launchOptions: { args: usual.use.launchOptions.args.filter(arg => arg !== UNKNOWN) } },
  webServer: { command: `npx vite preview web --outDir ${BUILT} --port ${PORT} --strictPort`, port: PORT },
}
