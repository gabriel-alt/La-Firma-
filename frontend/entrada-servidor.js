import { createSSRApp } from "vue";
import { renderToString } from "vue/server-renderer";
import App from "./App.vue";
export function render(inicio) {
  return renderToString(createSSRApp(App, { inicio }));
}
