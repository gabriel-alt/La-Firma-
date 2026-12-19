<script setup>
import { onMounted, ref } from "vue";
import { Sun, Moon, Monitor } from "@lucide/vue";
import { modos } from "./tema.js";
const preferencia = ref("");
onMounted(() => {
  preferencia.value = document.documentElement.dataset.preferencia || "";
});
function cambiar() {
  const root = document.documentElement;
  if (preferencia.value) root.dataset.preferencia = preferencia.value;
  else delete root.dataset.preferencia;
  try {
    if (preferencia.value)
      localStorage.setItem("firma-tema", preferencia.value);
    else localStorage.removeItem("firma-tema");
  } catch {}
}
</script>
<template>
  <label class="selector" title="Cambiar tema">
    <Sun class="sol" /><Moon class="luna" /><Monitor class="auto" />
    <select
      aria-label="Tema de visualización"
      v-model="preferencia"
      @change="cambiar"
    >
      <option value="">Tema del sitio</option>
      <option v-for="(nombre, id) in modos" :key="id" :value="id">
        {{ nombre }}
      </option>
    </select></label
  >
</template>
<style scoped>
.selector {
  position: relative;
  display: grid;
  place-items: center;
  flex: none;
  width: 44px;
  height: 44px;
  border: 1px solid currentColor;
  border-radius: 50%;
  margin: 0;
}
.selector svg {
  width: 20px;
  height: 20px;
  display: none;
}
.selector .sol {
  display: block;
}
:global(html[data-preferencia="oscuro"] .selector .sol),
:global(html[data-preferencia="sistema"] .selector .sol),
:global(html[data-modo="oscuro"]:not([data-preferencia]) .selector .sol) {
  display: none;
}
:global(html[data-preferencia="oscuro"] .selector .luna),
:global(html[data-preferencia="sistema"] .selector .auto),
:global(html[data-modo="oscuro"]:not([data-preferencia]) .selector .luna) {
  display: block;
}
@media (prefers-color-scheme: dark) {
  :global(html[data-modo="sistema"]:not([data-preferencia]) .selector .luna) {
    display: block;
  }
  :global(html[data-modo="sistema"]:not([data-preferencia]) .selector .sol) {
    display: none;
  }
}
select {
  position: absolute;
  inset: 0;
  opacity: 0;
  cursor: pointer;
  height: 100%;
  padding: 0;
}
.selector:focus-within {
  outline: 3px solid var(--acento);
  outline-offset: 3px;
}
</style>
