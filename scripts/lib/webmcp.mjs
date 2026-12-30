// Calls a tool of the page the way an agent does.
import { expect } from '@playwright/test'

export async function call(page, name, input = {}) {
  const names = () => page.evaluate(async () => (await document.modelContext?.getTools())?.map(tool => tool.name))
  await expect.poll(names).toContain(name)
  return page.evaluate(async ([wanted, given]) => {
    const tool = (await document.modelContext.getTools()).find(held => held.name === wanted)
    const run = value => document.modelContext.executeTool(tool, value)
    // Chrome 153 takes the input as text, later versions as an object.
    const answer = run(JSON.stringify(given)).catch(error => {
      if (error instanceof TypeError) return run(given)
      throw error
    })
    return JSON.parse(await answer)
  }, [name, input])
}
