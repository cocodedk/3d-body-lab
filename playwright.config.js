const PORT = 4179

export default {
  testDir: 'web/tests',
  reporter: 'dot',
  fullyParallel: true,
  workers: '40%',
  timeout: 60_000,
  use: { baseURL: `http://localhost:${PORT}`, launchOptions: { args: ['--enable-features=WebMCP', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-rasterization'] } },
  webServer: { command: `npx vite preview web --port ${PORT} --strictPort`, port: PORT },
}
