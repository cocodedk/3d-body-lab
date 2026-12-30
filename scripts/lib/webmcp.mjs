// Calls a tool of the page the way an agent does.
import { runTool, toolsReady } from '../../mcp/page.mjs'

export async function call(page, name, input = {}) {
  await toolsReady(page)
  return runTool(page, name, input)
}
