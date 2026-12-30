#!/usr/bin/env node
// An MCP server that lets an agent outside the browser use 3D Body Lab: it passes on the tools that the page declares.
//   node mcp/server.mjs [--folder ~/3d-body-lab] [--hidden]
import { homedir } from 'node:os'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import { Server } from '@modelcontextprotocol/sdk/server/index.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js'
import { openFolder } from './folder.mjs'
import { listTools, makeWindow } from './window.mjs'

const NAME = '3d-body-lab'
const { values: { folder: wanted, hidden } } = parseArgs({ options: {
  folder: { type: 'string', default: join(homedir(), NAME) },
  hidden: { type: 'boolean', default: false },
} })
const folder = openFolder(wanted)
const window = makeWindow(folder, hidden)

const INSTRUCTIONS = `3D Body Lab shapes and poses a human body. The first call opens its window on this computer, and the artist can work in it too. Files are read from and saved in ${folder.path}: give a file by its name there, and a tool that saves one answers with its path.`

/** The fields of a tool that take a file. */
const filesOf = ({ inputSchema }) => Object.entries(inputSchema.properties ?? {}).filter(([, field]) => field.contentEncoding === 'base64').map(([key]) => key)

let found = null
/** The tools as the page has them. */
const tools = async () => (found ??= await listTools())

/** A tool as an agent sees it: a file is named, not sent. */
function outside(tool) {
  const named = Object.fromEntries(filesOf(tool).map(key => [key, { type: 'string', description: `The name of a file in ${folder.path}.` }]))
  return { ...tool, inputSchema: { ...tool.inputSchema, properties: { ...tool.inputSchema.properties, ...named } } }
}

async function call({ name, arguments: input = {} }) {
  const tool = (await tools()).find(held => held.name === name)
  if (!tool) throw Error(`There is no tool ${name}.`)
  const sent = { ...input }
  for (const key of filesOf(tool)) if (key in sent) sent[key] = await folder.read(sent[key])
  return window.run(name, sent)
}

// One change after the other, as an artist makes them.
let last = Promise.resolve()
function inTurn(work) {
  const done = last.then(work)
  last = done.catch(() => {})
  return done
}

const server = new Server({ name: NAME, title: '3D Body Lab', version: '1.0.0' }, { capabilities: { tools: {} }, instructions: INSTRUCTIONS })
server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools: (await tools()).map(outside) }))
server.setRequestHandler(CallToolRequestSchema, async ({ params }) => {
  const answer = await inTurn(() => call(params)).catch(({ message }) => ({ ok: false, error: message }))
  return { content: [{ type: 'text', text: JSON.stringify(answer) }], isError: answer.ok === false }
})
await server.connect(new StdioServerTransport())

// The agent has gone, so the window goes too. Its projects are saved.
process.stdin.on('close', async () => {
  await window.close()
  process.exit()
})
