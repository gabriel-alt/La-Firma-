<script setup>
import { ref } from "vue";
import SelectorTema from "./SelectorTema.vue";
const { inicio } = defineProps({ inicio: Object });
const sitio = inicio.sitio;
const enviando = ref(false);
const recibido = ref(false);
const error = ref("");
async function enviar(event) {
  if (enviando.value || sitio.demo) return;
  const datos = Object.fromEntries(new FormData(event.target));
  const digitos = datos.telefono.replace(/\D/g, "").length;
  if (digitos < 7 || digitos > 15) {
    error.value = "Escribe un teléfono con entre 7 y 15 dígitos.";
    return;
  }
  error.value = "";
  enviando.value = true;
  try {
    const r = await fetch("/api/consultas/asesoria", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(datos),
    });
    if (r.ok) recibido.value = true;
    else if (r.status === 400)
      error.value =
        "Revisa los campos. Usa el número de teléfono sin extensión.";
    else if (r.status === 429)
      error.value = "Hay demasiados intentos. Inténtalo en unos minutos.";
    else throw Error();
  } catch {
    error.value =
      "No pudimos confirmar el envío. Revisa tu conexión e inténtalo de nuevo.";
  } finally {
    enviando.value = false;
  }
}
</script>
<template>
  <main class="asesoria">
    <div class="bar">
      <a href="/">← {{ sitio.marca }}</a
      ><SelectorTema />
    </div>
    <section>
      <h1>Asesoría inmobiliaria</h1>
      <div v-if="recibido" role="status">
        <h2>Recibimos tu solicitud</h2>
        <p>Gracias por escribirnos. Un asesor se pondrá en contacto contigo.</p>
        <a href="/#catalogo">Explorar propiedades</a>
      </div>
      <template v-else>
        <p>
          ¿Quieres comprar, rentar o vender? Cuéntanos qué necesitas para que un
          asesor pueda orientarte.
        </p>
        <p v-if="sitio.demo" role="status">
          Vista previa. El envío está desactivado.
        </p>
        <form
          method="post"
          action="/api/consultas/asesoria"
          @submit.prevent="enviar"
        >
          <fieldset :disabled="sitio.demo || enviando">
            <legend>Todos los campos son obligatorios.</legend>
            <label
              >Nombre<input
                name="nombre"
                autocomplete="name"
                required
                maxlength="120"
            /></label>
            <label
              >Teléfono<input
                name="telefono"
                type="tel"
                autocomplete="tel"
                required
                maxlength="30"
            /></label>
            <label
              >Correo electrónico<input
                name="correo"
                type="email"
                autocomplete="email"
                required
                maxlength="254"
            /></label>
            <label
              >Comentario<textarea
                name="mensaje"
                rows="4"
                required
                maxlength="2000"
                placeholder="Por ejemplo, busco una casa en renta cerca de…"
              />
            </label>
            <p>
              Usaremos tus datos para responder a tu solicitud. Consulta el
              <a href="/privacidad" target="_blank" rel="noopener"
                >aviso de privacidad</a
              >.
            </p>
            <p role="alert" v-if="error">{{ error }}</p>
            <button>{{ enviando ? "Enviando…" : "Solicitar asesoría" }}</button>
          </fieldset>
        </form>
      </template>
    </section>
  </main>
</template>
<style scoped>
.asesoria {
  width: min(92%, 620px);
  margin: 0 auto 48px;
  overflow-wrap: anywhere;
}
a {
  color: var(--enlace);
  font-weight: 600;
}
section {
  background: var(--tarjeta);
  border: 1px solid var(--linea);
  border-radius: var(--radio);
  padding: clamp(18px, 4vw, 38px);
  box-shadow: 0 16px 60px #1018260c;
}
h1 {
  font: 600 clamp(28px, 5vw, 42px)/1.12 var(--titulos);
  margin: 0 0 14px;
}
fieldset {
  display: grid;
  gap: 14px;
  border: none;
  padding: 0;
  margin: 0;
  min-width: 0;
}
legend {
  font-size: 14px;
  margin-bottom: 14px;
}
textarea {
  resize: vertical;
}
button {
  background: var(--acento);
  color: var(--tinta);
}
[role="alert"] {
  font-weight: bold;
}
</style>
