<script setup>
import { ref, onMounted, computed } from "vue";
import { X, Copy, Share2, Printer, Expand, MapPin } from "@lucide/vue";
import Red from "./Red.vue";
import Paisaje from "./Paisaje.vue";
import { ruta, nombre, precio as importe } from "./inmuebles.js";
const props = defineProps({
  item: Object,
  origen: String,
  precio: String,
  previa: Boolean,
  demo: Boolean,
  sitio: Object,
  lista: { type: Array, default: () => [] },
  marca: { type: String, default: "La Firma" },
  aviso: String,
});
defineEmits(["cerrar", "abrir"]);
const indice = ref(0),
  ventana = ref(null),
  ampliada = ref(false),
  estado = ref(""),
  error = ref(""),
  mensaje = ref("");
const enlace = computed(
  () => new URL(ruta(props.item), props.origen || location.origin).href,
);
const compartirTexto = computed(() => nombre(props.item) + " " + enlace.value);
const otras = computed(() =>
  props.lista
    .filter(
      (p) =>
        p.id !== props.item.id &&
        p.operacion === props.item.operacion &&
        p.unidad === props.item.unidad &&
        !["Vendida", "Rentada"].includes(p.disponibilidad),
    )
    .sort(
      (a, b) =>
        Number(b.tipo === props.item.tipo) -
          Number(a.tipo === props.item.tipo) ||
        Math.abs(a.precio - props.item.precio) -
          Math.abs(b.precio - props.item.precio),
    )
    .slice(0, 3),
);
const foto = (id) => (props.previa ? "/api/admin/fotos/" : "/api/fotos/") + id;
onMounted(() => {
  ventana.value.removeAttribute("open");
  ventana.value.showModal();
});
let toque;
function inicioToque(e) {
  toque = e.touches.length === 1 ? e.touches[0] : null;
}
function finToque(e) {
  if (!toque) return;
  const dx = e.changedTouches[0].clientX - toque.clientX;
  const dy = e.changedTouches[0].clientY - toque.clientY;
  toque = null;
  if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5)
    paso(dx < 0 ? 1 : -1);
}
function paso(n) {
  if (props.item.fotos.length)
    indice.value = Math.min(
      props.item.fotos.length - 1,
      Math.max(0, indice.value + n),
    );
}
function teclas(e) {
  if (e.target.matches("input,textarea,select")) return;
  if (e.key === "ArrowLeft") paso(-1);
  if (e.key === "ArrowRight") paso(1);
}
function cancelar(e) {
  if (ampliada.value) {
    e.preventDefault();
    ampliada.value = false;
  }
}
function imprimir() {
  ampliada.value = false;
  window.print();
}
async function copiar() {
  try {
    await navigator.clipboard.writeText(enlace.value);
    mensaje.value = "Enlace copiado.";
  } catch {
    mensaje.value = enlace.value;
  }
}
async function compartir() {
  if (!navigator.share) return copiar();
  try {
    await navigator.share({
      title: props.item.titulo,
      text: nombre(props.item),
      url: enlace.value,
    });
  } catch (e) {
    if (e.name !== "AbortError") copiar();
  }
}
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
          : "No pudimos recibir tu consulta. Intenta de nuevo.";
      estado.value = "";
    } else estado.value = "ok";
  } catch {
    estado.value = "";
    error.value = "Revisa tu conexión e intenta de nuevo.";
  }
}
</script>
<template>
  <dialog
    class="ficha"
    open
    :class="{ ampliada }"
    ref="ventana"
    aria-labelledby="titulo"
    @keydown="teclas"
    @cancel="cancelar"
    @close="$emit('cerrar')"
  >
    <div class="cab">
      <b>{{ marca }} · {{ previa ? "Vista previa" : "Ref. " + item.id }}</b
      ><button
        :aria-label="ampliada ? 'Reducir' : 'Cerrar'"
        @click="ampliada ? (ampliada = false) : ventana.close()"
      >
        <X />
      </button>
    </div>
    <div class="dos">
      <div>
        <section
          v-if="item.fotos.length"
          class="album"
          @touchstart.passive="inicioToque"
          @touchend.passive="finToque"
        >
          <button
            class="imagen"
            :aria-label="ampliada ? 'Reducir foto' : 'Ampliar foto'"
            @click="ampliada = !ampliada"
          >
            <img
              class="galeria"
              :src="foto(item.fotos[indice])"
              :alt="item.titulo + ' · ' + (indice + 1)"
            /><Expand />
          </button>
          <div class="pasos" v-if="item.fotos.length > 1">
            <button :disabled="!indice" @click="indice--">Anterior</button
            >{{ indice + 1 }} / {{ item.fotos.length
            }}<button
              :disabled="indice >= item.fotos.length - 1"
              @click="indice++"
            >
              Siguiente
            </button>
          </div>
          <div class="tira" v-if="item.fotos.length > 1 && !ampliada">
            <button
              v-for="(id, i) in item.fotos"
              :aria-label="'Ver foto ' + (i + 1)"
              :key="id"
              :aria-pressed="indice === i"
              @click="indice = i"
            >
              <img :src="foto(id)" alt="" />
            </button>
          </div>
        </section>
        <Paisaje v-else :item="item.id ? item : { ...item, id: 0 }" />
        <div v-show="!ampliada">
          <small
            >{{ item.operacion
            }}<template
              v-if="
                item.disponibilidad && item.disponibilidad !== 'Sin verificar'
              "
            >
              · {{ item.disponibilidad }}</template
            ></small
          >
          <h2 id="titulo">{{ item.titulo.toLowerCase() }}</h2>
          <strong>{{ precio }} MXN</strong>
          <div class="datos">
            <span>{{ item.recamaras }} recámaras</span
            ><span>{{ item.banos }} baños</span
            ><span v-if="item.superficie">{{ item.superficie }} m²</span>
          </div>
          <p class="descripcion">{{ item.descripcion }}</p>
          <p v-if="item.ubicacion">
            <a
              target="_blank"
              rel="noopener noreferrer"
              :href="
                'https://www.google.com/maps/search/?api=1&query=' +
                encodeURIComponent(item.ubicacion)
              "
              ><MapPin :size="16" /> Ver en Google Maps ·
              {{ item.ubicacion }}</a
            >
          </p>
          <p v-if="aviso?.trim()">{{ aviso }}</p>
          <template v-if="!previa">
            <div class="acciones">
              <button @click="copiar"><Copy /> Copiar enlace</button
              ><button @click="compartir"><Share2 /> Compartir</button>
              <Red
                nombre="WhatsApp"
                etiqueta="Compartir por WhatsApp"
                :url="
                  'https://wa.me/?text=' + encodeURIComponent(compartirTexto)
                "
              />
              <Red
                nombre="Facebook"
                etiqueta="Compartir en Facebook"
                :url="
                  'https://www.facebook.com/sharer/sharer.php?u=' +
                  encodeURIComponent(enlace)
                "
              />
              <Red
                nombre="X"
                etiqueta="Compartir en X"
                :url="
                  'https://twitter.com/intent/tweet?text=' +
                  encodeURIComponent(compartirTexto)
                "
              />
              <Red
                nombre="LinkedIn"
                etiqueta="Compartir en LinkedIn"
                :url="
                  'https://www.linkedin.com/sharing/share-offsite/?url=' +
                  encodeURIComponent(enlace)
                "
              />
              <button @click="imprimir"><Printer /> Imprimir / PDF</button>
            </div>
            <p aria-live="polite">{{ mensaje }}</p>
            <p class="papel">
              {{ enlace }}<br />{{
                item.whatsapp ? "WhatsApp +" + item.whatsapp : ""
              }}
            </p>
          </template>
        </div>
      </div>
      <aside v-if="!ampliada && !previa && (!demo || item.whatsapp)">
        <b v-if="demo">Consulta el precio y la disponibilidad por WhatsApp</b>
        <Red
          nombre="WhatsApp"
          v-if="item.whatsapp"
          etiqueta="Consultar por WhatsApp"
          :url="
            'https://wa.me/' +
            item.whatsapp +
            '?text=' +
            encodeURIComponent('Solicito informes de ' + compartirTexto)
          "
        />
        <template v-if="!demo">
          <p role="status" v-if="estado === 'ok'">
            Gracias. Recibimos tu consulta.
          </p>
          <form v-else @submit.prevent="guardar">
            <b>Consulta el precio y la disponibilidad</b>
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
              >Mensaje<textarea
                name="mensaje"
                required
                maxlength="2000"
              ></textarea>
            </label>
            <p v-if="sitio">
              {{ sitio.responsable || sitio.marca
              }}<template v-if="sitio.domicilioPrivacidad || sitio.direccion"
                >, con domicilio en
                {{ sitio.domicilioPrivacidad || sitio.direccion }}</template
              >, usa tu nombre, correo, teléfono opcional, mensaje y referencia
              del inmueble para atender tu consulta y darle seguimiento. Para
              limitar su uso o divulgación, consulta los medios de contacto del
              <a href="/privacidad" target="_blank" rel="noopener"
                >Aviso de privacidad</a
              >.
            </p>
            <p v-if="error" role="alert">{{ error }}</p>
            <button :disabled="estado === 'enviando'">
              {{ estado === "enviando" ? "Enviando…" : "Enviar consulta" }}
            </button>
          </form>
        </template>
        <a v-if="demo" href="/privacidad" target="_blank" rel="noopener"
          >Aviso de privacidad</a
        >
      </aside>
    </div>
    <section v-if="!ampliada && otras.length" class="otras">
      <h3>Propiedades similares</h3>
      <div class="recomendaciones">
        <button v-for="p in otras" :key="p.id" @click="$emit('abrir', p)">
          <img v-if="p.fotos.length" :src="foto(p.fotos[0])" alt="" /><Paisaje
            v-else
            :item="p"
          />{{ p.titulo }}<b>{{ importe(p) }}</b>
        </button>
      </div>
    </section>
  </dialog>
</template>
<style scoped>
.ficha[open]:not(:modal) {
  position: fixed;
  inset: 0;
  z-index: 10;
  margin: auto;
  box-shadow: 0 0 0 100vmax #10292399;
}
.ficha {
  width: min(1080px, 96vw);
  max-height: 94dvh;
  padding: 0 clamp(14px, 3vw, 32px) 25px;
  color: var(--texto);
}
.cab,
.pasos,
.acciones,
.tira {
  display: flex;
  align-items: center;
  gap: 10px;
}
.cab,
.pasos {
  justify-content: space-between;
  padding: 10px 0;
}
.cab {
  position: sticky;
  top: 0;
  background: var(--tarjeta);
  z-index: 2;
}
.dos {
  display: grid;
  grid-template-columns: minmax(0, 1.65fr) minmax(0, 1fr);
  gap: 28px;
}
aside {
  display: grid;
  gap: 12px;
  background: var(--fondo);
  padding: 18px;
  border-radius: var(--radio);
  align-self: start;
}
.imagen {
  position: relative;
  display: block;
  width: 100%;
  padding: 0;
  overflow: hidden;
  border: 0;
  background: #101c2f;
}
.imagen svg {
  position: absolute;
  bottom: 12px;
  right: 12px;
  color: white;
  background: #182840;
  padding: 6px;
  width: 34px;
  height: 34px;
}
.galeria {
  display: block;
  height: clamp(210px, 34vw, 430px);
  max-height: 54dvh;
}
.tira {
  overflow: auto;
  padding-bottom: 6px;
}
.tira button {
  padding: 2px;
  flex: none;
}
.tira img {
  width: 75px;
  height: 50px;
  object-fit: cover;
  border-radius: 6px;
}
.ampliada {
  width: 100vw;
  height: 100dvh;
  max-height: 100dvh;
  max-width: 100vw;
  border: 0;
  border-radius: 0;
}
.ampliada .dos,
.dos:has(> div:only-child) {
  display: block;
}
.ampliada .galeria {
  height: calc(100dvh - 170px);
  max-height: none;
}
small {
  margin-top: 18px;
}
.datos,
.acciones {
  margin: 18px 0;
  flex-wrap: wrap;
  gap: 12px;
}
.acciones :deep(.red:not(.wa)) {
  background: #192d48;
  color: white;
}
.acciones :deep(.red:hover) {
  opacity: 0.85;
}
.descripcion {
  white-space: pre-line;
  font-size: 17px;
}
.recomendaciones {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}
.recomendaciones button {
  flex-direction: column;
  text-align: left;
  align-items: start;
}
.recomendaciones :deep(.foto) {
  width: 100%;
  height: auto;
}
.recomendaciones img {
  width: 100%;
  aspect-ratio: 2;
  object-fit: cover;
}
.papel {
  display: none;
}
@media (max-width: 780px) {
  .dos,
  .recomendaciones {
    grid-template-columns: minmax(0, 1fr);
    gap: 14px;
  }
  aside {
    padding: 12px;
  }
}
</style>
<style>
@media print {
  body:has(dialog.ficha[open]) #app > *:not(main),
  body:has(dialog.ficha[open]) main > *:not(dialog.ficha) {
    display: none !important;
  }
  dialog.ficha[open] {
    position: static !important;
    width: 100% !important;
    max-height: none !important;
    overflow: visible !important;
    padding: 0 !important;
    box-shadow: none;
    border: none;
  }
  dialog.ficha::backdrop {
    background: var(--tarjeta);
  }
  dialog.ficha .dos,
  dialog.ficha .papel {
    display: block !important;
  }
  dialog.ficha
    :is(aside, .otras, .acciones, .tira, .pasos, .cab button, .imagen svg) {
    display: none !important;
  }
}
</style>
