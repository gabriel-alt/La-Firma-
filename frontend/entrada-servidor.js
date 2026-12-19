import { createSSRApp } from "vue";
import { renderToString } from "vue/server-renderer";
import App from "./App.vue";
import Privacidad from "./Privacidad.vue";
export function render(inicio) {
  return renderToString(
    createSSRApp(inicio.privacidad ? Privacidad : App, { inicio }),
  );
}
