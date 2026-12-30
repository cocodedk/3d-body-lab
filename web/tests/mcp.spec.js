// The MCP server as an agent has it: its own process, over stdio, with the built page behind it.
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, symlinkSync } from 'node:fs'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js'
import { expect, test as base } from '@playwright/test'

const test = base.extend({
  folder: async ({}, use, info) => use(info.outputPath('work')),
  /** Starts an agent with the server, and answers how to call a tool of it. */
  start: async ({ folder }, use) => {
    const clients = []
    await use(async () => {
      const client = new Client({ name: 'test', version: '1' })
      clients.push(client)
      await client.connect(new StdioClientTransport({ command: process.execPath, args: ['mcp/server.mjs', '--hidden', '--folder', folder] }))
      return { client, call: async (name, input) => JSON.parse((await client.callTool({ name, arguments: input })).content[0].text) }
    })
    await Promise.all(clients.map(client => client.close()))
  },
})

const [ELBOW, BENT] = ['elbow-bend.R', 70]
const bend = call => call('set_value', { id: ELBOW, value: BENT })
const elbow = async call => (await call('describe_body')).values.find(({ id }) => id === ELBOW).value

test('an agent finds every tool of the page, and bends an elbow', async ({ start }) => {
  const { client, call } = await start()
  const { tools } = await client.listTools()
  const told = [...readFileSync('web/public/llms.txt', 'utf8').matchAll(/^- (`.*?`)(?=:)/gm)].flatMap(([, names]) => names.replaceAll('`', '').split(', '))
  expect(tools.map(({ name }) => name).toSorted()).toEqual(told.toSorted())
  expect(JSON.stringify(tools)).not.toContain('base64')
  expect(await bend(call)).toMatchObject({ ok: true })
  expect(await elbow(call)).toBe(BENT)
  expect((await client.callTool({ name: 'open_project' })).isError).toBe(true)
  expect(await call('fly')).toMatchObject({ ok: false })
})

test('files go out to the folder and come back from it, and from nowhere else', async ({ start, folder }) => {
  const { call } = await start()
  await bend(call)
  const first = await call('download_project')
  await call('reset_pose')
  const second = await call('download_project')
  expect(second.path).not.toBe(first.path)
  expect([first, second].every(({ path }) => path.startsWith(folder) && existsSync(path))).toBe(true)
  expect(await call('open_project', { file: first.name })).toMatchObject({ ok: true })
  expect(await elbow(call)).toBe(BENT)
  symlinkSync('/etc/hostname', `${folder}/link.limb`)
  for (const file of ['../../../package.json', 'link.limb', 'missing.limb']) expect((await call('open_project', { file })).error).toContain(folder)
})

test('the projects are there again after the window or the agent was closed', async ({ start, folder }) => {
  const { client, call } = await start()
  await bend(call)
  const other = await start()
  expect((await other.call('describe')).error).toContain('another agent')
  await expect.poll(async () => (await call('list_projects')).projects.length).toBe(1)
  execFileSync('pkill', ['-f', `user-data-dir=${folder}`])
  await expect.poll(() => elbow(call).catch(() => null)).toBe(BENT)
  await client.close()
  await expect.poll(() => elbow(other.call).catch(() => null)).toBe(BENT)
})
