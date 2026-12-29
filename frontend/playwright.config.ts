import { defineConfig } from '@playwright/test';

const baseURL = 'http://127.0.0.1:5174';

export default defineConfig({
  testDir: './tests',
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  use: { browserName: 'chromium', baseURL, trace: 'retain-on-failure' },
  projects: [
    { name: 'desktop-1440', use: { viewport: { width: 1440, height: 900 } } },
    { name: 'mobile-390', use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } },
  ],
  webServer: [
    {
      command: 'python -m uv run --locked uvicorn market_api:app --host 127.0.0.1 --port 8001',
      cwd: '../backend',
      env: { MARKET_DESK_MODE: 'demo' },
      url: 'http://127.0.0.1:8001/api/market/overview',
    },
    { command: 'npm run dev', url: baseURL, env: { VITE_API_PROXY_TARGET: 'http://127.0.0.1:8001' } },
  ],
});
