import { defineConfig } from "@playwright/test";
const baseURL = "http://127.0.0.1:3179";
export default defineConfig({
  workers: 1,
  testDir: "./e2e",
  use: { baseURL, channel: process.env.BROWSER_CHANNEL || "msedge" },
  webServer: {
    command: "node server.js",
    url: baseURL,
    env: {
      PORT: "3179",
      DB_PATH: ":memory:",
      TEST_CODE: "test-local",
      SMTP_HOST: "",
    },
  },
});
