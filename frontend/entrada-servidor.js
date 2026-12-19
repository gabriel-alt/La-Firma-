import { createSSRApp } from "vue";
import { renderToString } from "vue/server-renderer";
import App from "./App.vue";
import Privacidad from "./Privacidad.vue";
import Asesoria from "./Asesoria.vue";
export function render(inicio) {
  return renderToString(
    createSSRApp(
      inicio.asesoria ? Asesoria : inicio.privacidad ? Privacidad : App,
      { inicio },
    ),
  );
}
