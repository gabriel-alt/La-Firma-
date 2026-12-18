<script setup>
import { ref, onMounted } from "vue";
import { X } from "@lucide/vue";
const props = defineProps({ item: Object, precio: String });
defineEmits(["cerrar"]);
const indice = ref(0);
const ventana = ref(null),
  estado = ref(""),
  error = ref("");
onMounted(() => ventana.value.showModal());
async function guardar(e) {
  if (estado.value === "enviando") return;
  estado.value = "enviando";
  error.value = "";
  const datos = Object.fromEntries(new FormData(e.target));
  try {
    const r = await fetch("/api/consultas", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...datos, id: props.item.id }),
    });
    if (!r.ok) {
      error.value =
        r.status === 400
          ? "Revisa los datos de contacto."
          : "No se pudo guardar. Intenta de nuevo.";
      estado.value = "";
    } else estado.value = "ok";
  } catch {
    estado.value = "";
    error.value = "No hay conexión con el servidor.";
  }
}
</script>
<template>
  <dialog ref="ventana" aria-labelledby="titulo" @close="$emit('cerrar')">
    <button aria-label="Cerrar" class="cerrar" @click="ventana.close()">
      <X />
    </button>
    <small>{{ item.operacion }} · {{ precio }}</small>
    <h2 id="titulo">{{ item.titulo.toLowerCase() }}</h2>
    <section v-if="item.fotos.length">
      <img
        class="galeria"
        :src="'/api/fotos/' + item.fotos[indice]"
        :alt="item.titulo + ' · ' + (indice + 1)"
      />
      <div class="bar" v-if="item.fotos.length > 1">
        <button :disabled="indice === 0" @click="indice--">Anterior</button
        >{{ indice + 1 }} / {{ item.fotos.length
        }}<button
          :disabled="indice === item.fotos.length - 1"
          @click="indice++"
        >
          Siguiente
        </button>
      </div>
    </section>
    <p>{{ item.descripcion }}</p>
    <p v-if="item.ubicacion">
      <a
        target="_blank"
        rel="noopener noreferrer"
        :href="
          'https://www.google.com/maps/search/?api=1&query=' +
          encodeURIComponent(item.ubicacion)
        "
        >Ver en Google Maps · {{ item.ubicacion }}</a
      >
    </p>
    <p v-if="item.whatsapp">
      <a
        target="_blank"
        rel="noopener noreferrer"
        :href="
          'https://wa.me/' +
          item.whatsapp +
          '?text=' +
          encodeURIComponent('Solicito informes de ' + item.titulo)
        "
        >Consultar por WhatsApp</a
      >
    </p>
    <p>{{ item.recamaras }} recámaras · {{ item.banos }} baños</p>
    <p role="status" v-if="estado === 'ok'">Consulta guardada localmente.</p>
    <form v-else @submit.prevent="guardar">
      <b>Solicitar informes</b>
      <label
        >Nombre completo<input
          name="nombre"
          autocomplete="name"
          required
          maxlength="120"
      /></label>
      <label
        >Correo<input
          name="correo"
          type="email"
          autocomplete="email"
          required
          maxlength="254"
      /></label>
      <label
        >Teléfono opcional<input
          name="telefono"
          type="tel"
          autocomplete="tel"
          maxlength="30"
      /></label>
      <label
        >Mensaje<textarea name="mensaje" required maxlength="2000"></textarea>
      </label>
      <p>La consulta se guarda en este servidor local. No se envía correo.</p>
      <p v-if="error" role="alert">{{ error }}</p>
      <button :disabled="estado === 'enviando'">
        {{ estado === "enviando" ? "Guardando…" : "Guardar consulta" }}
      </button>
    </form>
  </dialog>
</template>
