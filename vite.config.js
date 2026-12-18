import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
export default defineConfig({
  root: "frontend",
  plugins: [vue()],
  build: { outDir: "../dist", emptyOutDir: true },
  server: {
    fs: {
      deny: [
        ".env",
        ".env.*",
        "*.{crt,pem}",
        "**/.git/**",
        "**/*.sqlite*",
        "**/activar.txt",
      ],
    },
    proxy: { "/api": "http://127.0.0.1:3000" },
  },
});
