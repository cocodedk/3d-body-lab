// WebMCP: hands an agent in the visitor's browser the page's own abilities as typed tools.
// Draft API, silent where the browser lacks it: https://webmachinelearning.github.io/webmcp/
export interface Tool {
  name: string
  description: string
  inputSchema?: object
  annotations?: { readOnlyHint?: boolean }
  execute(input: unknown): Promise<object>
}

declare global {
  interface Document {
    modelContext?: { registerTool(tool: Tool): Promise<void> }
  }
}

export const refuse = (error: string, extra: object = {}) => ({ ok: false, error, ...extra })

/** The browser does not check input against the schema, so every tool reads it through here. */
export const given = (input: unknown): Record<string, unknown> =>
  input && typeof input === 'object' && !Array.isArray(input) ? { ...input } : {}

/** The text in one field of the input; empty when it is none. */
export const textIn = (value: unknown) => (typeof value === 'string' ? value.trim() : '')

export function registerTools(tools: Tool[]) {
  for (const tool of tools) {
    // One refused tool must not take the page or the other tools with it.
    document.modelContext?.registerTool(tool).catch(() => {})
  }
}
