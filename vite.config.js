import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import { inicioTema } from "./inicio-tema.js";
export default defineConfig({
  root: "frontend",
  plugins: [
    vue(),
    {
      name: "preferencia-tema",
      transformIndexHtml() {
        return [
          { tag: "script", children: inicioTema, injectTo: "head-prepend" },
        ];
      },
    },
  ],
  build: { outDir: "../dist", emptyOutDir: true, cssCodeSplit: false },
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
