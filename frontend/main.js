import { createApp } from "vue";
import "./style.css";
const { default: Page } = await (location.pathname === "/admin"
  ? import("./Admin.vue")
  : import("./App.vue"));
createApp(Page).mount("#app");
