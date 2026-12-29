const PORT = 4179

export default {
  testDir: 'web/tests',
  reporter: 'line',
  use: { baseURL: `http://localhost:${PORT}`, launchOptions: { args: ['--enable-features=WebMCP', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] } },
  webServer: { command: `npx vite preview web --port ${PORT} --strictPort`, port: PORT },
}
