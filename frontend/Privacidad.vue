<script setup>
import { ref, onMounted, computed } from "vue";
import SelectorTema from "./SelectorTema.vue";
import { aplicar } from "./tema.js";
const props = defineProps({ inicio: Object });
const sitio = ref(props.inicio?.sitio);
const error = ref(false);
onMounted(async () => {
  if (sitio.value) return;
  try {
    const r = await fetch("/api/sitio");
    if (!r.ok) throw Error();
    sitio.value = await r.json();
    aplicar(sitio.value);
  } catch {
    error.value = true;
  }
});
const correo = computed(
  () => sitio.value.correoPrivacidad || sitio.value.correo,
);
const domicilio = computed(
  () => sitio.value.domicilioPrivacidad || sitio.value.direccion,
);
const secciones = computed(() =>
  sitio.value.privacidad
    .trim()
    .split(/\r?\n\s*\r?\n/)
    .map((b) => {
      const [titulo, ...texto] = b.split(/\r?\n/);
      return texto.length
        ? { titulo, texto: texto.join("\n") }
        : { texto: titulo };
    }),
);
</script>
<template>
  <main class="privacidad">
    <div class="bar">
      <a href="/">← {{ sitio?.marca || "Inicio" }}</a
      ><SelectorTema />
    </div>
    <h1>Aviso de privacidad</h1>
    <template v-if="sitio">
      <p>
        {{ sitio.responsable || sitio.marca }} es responsable del tratamiento de
        los datos personales que compartes a través de este sitio.
      </p>
      <section>
        <h2>Contacto para solicitudes de privacidad</h2>
        <p v-if="domicilio">{{ domicilio }}</p>
        <a v-if="correo" :href="'mailto:' + correo">{{ correo }}</a>
        <a v-if="sitio.telefono" :href="'tel:' + sitio.telefono">{{
          sitio.telefono
        }}</a>
        <a
          v-if="sitio.whatsapp"
          :href="
            'https://wa.me/' +
            sitio.whatsapp +
            '?text=' +
            encodeURIComponent(
              'Quisiera presentar una solicitud de privacidad.',
            )
          "
          target="_blank"
          rel="noopener noreferrer"
          >WhatsApp +{{ sitio.whatsapp }}</a
        >
        <a
          v-if="!correo && !sitio.telefono && !sitio.whatsapp"
          href="/#contacto"
          >Contactar a {{ sitio.marca }}</a
        >
      </section>
      <template v-for="(s, i) in secciones" :key="i"
        ><h2 v-if="s.titulo">{{ s.titulo }}</h2>
        <p>{{ s.texto }}</p></template
      >
    </template>
    <p v-else-if="error" role="alert">
      No pudimos cargar el aviso. Vuelve a intentarlo.
    </p>
    <a href="/#catalogo">Volver al catálogo</a>
  </main>
</template>
<style scoped>
.privacidad {
  width: min(740px, 90%);
  margin: auto;
  padding-bottom: 60px;
  overflow-wrap: anywhere;
}
h1 {
  font: 600 clamp(34px, 5vw, 54px)/1.15 var(--titulos);
  margin: 32px 0 20px;
}
h2 {
  font-family: var(--titulos);
}
p {
  line-height: 1.75;
  font-size: 16px;
  white-space: pre-line;
  margin-bottom: 22px;
}
section {
  background: var(--tarjeta);
  border: 1px solid var(--linea);
  border-radius: var(--radio);
  padding: 22px;
}
section h2 {
  margin: 0 0 10px;
}
section a {
  display: block;
  margin-top: 10px;
}
</style>
