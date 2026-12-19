import { createApp, createSSRApp } from "vue";
import "./style.css";
const { default: Page } = await (location.pathname === "/admin"
  ? import("./Admin.vue")
  : location.pathname === "/asesoria"
    ? import("./Asesoria.vue")
    : location.pathname === "/privacidad"
      ? import("./Privacidad.vue")
      : import("./App.vue"));
const datos = document.getElementById("estado-inicial");
if (!datos && location.pathname === "/asesoria") {
  const sitio = await (await fetch("/api/sitio")).json();
  createApp(Page, { inicio: { sitio } }).mount("#app");
} else if (datos)
  createSSRApp(Page, { inicio: JSON.parse(datos.textContent) }).mount("#app");
else createApp(Page).mount("#app");

document.documentElement.dataset.vue = "listo";
