<script setup>
import { aplicar } from "./tema.js";
import Portada from "./Portada.vue";
import Red from "./Red.vue";
import { redes } from "./contenido.js";
import { inicial } from "./contenido.js";
const { inicio } = defineProps({ inicio: Object });
const sitio = ref(inicio?.sitio ?? { ...inicial, archivos: {} });
function filtrar(v) {
  limpiar();
  op.value = v;
}
function favoritosVer() {
  const previo = solo.value;
  limpiar();
  solo.value = !previo;
  document.getElementById("catalogo").scrollIntoView();
}
import { ruta, nombre, metadatos } from "./inmuebles.js";
import { ref, computed, onMounted, watch } from "vue";
import {
  Heart,
  Search,
  MapPin,
  ArrowUpRight,
  BedDouble,
  Bath,
  Landmark,
  RotateCcw,
} from "@lucide/vue";
import Paisaje from "./Paisaje.vue";
import Ficha from "./Ficha.vue";
const propiedades = ref(inicio?.lista ?? []),
  cargando = ref(!inicio),
  error = ref(false);
const q = ref(""),
  op = ref(""),
  tipo = ref(""),
  max = ref(""),
  solo = ref(false),
  actual = ref(propiedades.value.find((p) => p.id === inicio?.id) ?? null);
const habitaciones = ref(""),
  banos = ref(""),
  minArea = ref(""),
  maxArea = ref(""),
  zona = ref("");
function zonaDe(p) {
  return (
    p.ubicacion.trim() ||
    p.titulo
      .replace(/^(?:CASA|DEPTO\.?|TERRENO|RENTA)\s+(?:FRACC\.\s+)?/i, "")
      .trim()
  );
}
const zonas = computed(() =>
  [
    ...new Set(
      propiedades.value
        .filter((p) => p.ubicacion || zonaDe(p) !== p.titulo)
        .map(zonaDe),
    ),
  ].sort((a, b) => a.localeCompare(b, "es")),
);
const porArea = computed(() => minArea.value !== "" || maxArea.value !== "");
const rangoInvalido = computed(
  () =>
    minArea.value < 0 ||
    maxArea.value < 0 ||
    (minArea.value !== "" &&
      maxArea.value !== "" &&
      minArea.value > maxArea.value),
);
const cuentaFiltros = computed(
  () =>
    [habitaciones, banos, minArea, maxArea, zona].filter((f) => f.value !== "")
      .length,
);
const favoritos = ref([]);
onMounted(() => {
  try {
    const ids = JSON.parse(localStorage.getItem("favoritos"));
    if (Array.isArray(ids)) favoritos.value = ids.filter(Number.isInteger);
  } catch {}
  window.addEventListener("popstate", sincronizar);
  if (inicio) registrarVista(actual.value);
  else cargar();
});
function marcar(id) {
  favoritos.value = favoritos.value.includes(id)
    ? favoritos.value.filter((x) => x !== id)
    : [...favoritos.value, id];
  try {
    localStorage.setItem("favoritos", JSON.stringify(favoritos.value));
  } catch {}
}
async function cargar() {
  error.value = false;
  cargando.value = true;
  try {
    const [r, datos] = await Promise.all([
      fetch("/api/propiedades"),
      fetch("/api/sitio"),
    ]);
    if (datos.ok) {
      sitio.value = await datos.json();
      aplicar(sitio.value);
    }
    if (!r.ok) throw Error();
    propiedades.value = await r.json();
    sincronizar();
    if (!actual.value) registrarVista(null);
  } catch {
    error.value = true;
  } finally {
    cargando.value = false;
  }
}
function registrarVista(p) {
  if (sitio.value.demo) return;
  fetch("/api/vistas/" + (p?.id || 0), {
    method: "POST",
    headers: { "X-Catalogo": "1" },
    keepalive: true,
  }).catch(() => {});
}
watch(actual, (p) => {
  const canonical = document.querySelector("link[rel=canonical]");
  const { titulo, descripcion, imagen, url, datos } = metadatos(
    sitio.value,
    p,
    canonical ? new URL(canonical.href).origin : location.origin,
  );
  document.title = titulo;
  if (canonical) canonical.href = url;
  for (const [k, v] of Object.entries({
    description: descripcion,
    "og:title": titulo,
    "og:description": descripcion,
    "og:url": url,
    "og:image": imagen,
    "twitter:title": titulo,
    "twitter:description": descripcion,
    "twitter:image": imagen,
  })) {
    const tag = document.querySelector(
      'meta[name="' + k + '"],meta[property="' + k + '"]',
    );
    if (tag) tag.content = v;
  }
  const json = document.querySelector('script[type="application/ld+json"]');
  if (json) json.textContent = JSON.stringify(datos).replaceAll("<", "\u003c");
  registrarVista(p);
});
function sincronizar() {
  actual.value =
    propiedades.value.find(
      (p) =>
        location.pathname === ruta(p) ||
        location.pathname === "/propiedades/" + p.id,
    ) || null;
}
function mostrar(p) {
  if (actual.value) history.replaceState(history.state, "", ruta(p));
  else history.pushState({ ficha: true }, "", ruta(p));
  actual.value = p;
}
function cerrar() {
  if (history.state?.ficha) history.back();
  else {
    history.replaceState(null, "", "/");
    actual.value = null;
  }
}

const tipos = computed(() => [
  ...new Set(propiedades.value.map((p) => p.tipo)),
]);
const normalizar = (s) =>
  s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const resultados = computed(() =>
  propiedades.value.filter(
    (p) =>
      (!solo.value || favoritos.value.includes(p.id)) &&
      (!zona.value || zonaDe(p) === zona.value) &&
      (!habitaciones.value || p.recamaras >= habitaciones.value) &&
      (!banos.value || p.banos >= banos.value) &&
      (!porArea.value ||
        (!rangoInvalido.value &&
          p.superficie != null &&
          (minArea.value === "" || p.superficie >= minArea.value) &&
          (maxArea.value === "" || p.superficie <= maxArea.value))) &&
      (!op.value || p.operacion === op.value) &&
      (!tipo.value || p.tipo === tipo.value) &&
      (max.value === "" || (p.unidad === "total" && p.precio <= max.value)) &&
      normalizar(p.titulo + " " + p.descripcion + " " + p.ubicacion).includes(
        normalizar(q.value.trim()),
      ),
  ),
);
function limpiar() {
  zona.value =
    habitaciones.value =
    banos.value =
    minArea.value =
    maxArea.value =
    q.value =
    op.value =
    tipo.value =
    max.value =
      "";
  solo.value = false;
}
const pesos = new Intl.NumberFormat("es-MX", {
  style: "currency",
  currency: "MXN",
  maximumFractionDigits: 0,
});
const precio = (p) =>
  pesos.format(p.precio) + (p.unidad === "total" ? "" : " / m²");
</script>
<template>
  <Portada
    :s="sitio"
    :lista="propiedades"
    :total="favoritos.length"
    :solo="solo"
    @abrir="mostrar"
    @filtrar="filtrar"
    @favoritos="favoritosVer"
  />
  <main class="wrap" id="catalogo">
    <div class="intro">
      <small><MapPin /> {{ sitio.zona }}</small>
      <h2 class="catalogo-title">
        {{ solo ? "Mis favoritos" : sitio.catalogo }}
      </h2>
      <p v-if="sitio.aviso?.trim()">{{ sitio.aviso }}</p>
    </div>
    <section aria-label="Filtros" class="busqueda">
      <label
        ><span><Search /> Ubicación</span
        ><input type="search" v-model="q" placeholder="Colonia o ciudad"
      /></label>
      <label
        >Operación<select v-model="op">
          <option value="">Todas</option>
          <option>Venta</option>
          <option>Renta</option>
        </select></label
      >
      <label
        >Tipo<select v-model="tipo">
          <option value="">Todos</option>
          <option v-for="t in tipos" :key="t">{{ t }}</option>
        </select></label
      >
      <label
        >Precio total máximo<input
          type="number"
          min="0"
          v-model="max"
          placeholder="Sin límite"
      /></label>
      <button @click="limpiar"><RotateCcw /> Limpiar</button>
      <details class="avanzados">
        <summary>
          Más filtros {{ cuentaFiltros ? "(" + cuentaFiltros + ")" : "" }}
        </summary>
        <div>
          <label
            >Zona<select v-model="zona">
              <option value="">Todas</option>
              <option v-for="z in zonas" :key="z">{{ z }}</option>
            </select></label
          >
          <label
            >Recámaras<select v-model="habitaciones">
              <option value="">Cualquiera</option>
              <option v-for="n in 5" :key="n" :value="n">{{ n }} o más</option>
            </select></label
          >
          <label
            >Baños<select v-model="banos">
              <option value="">Cualquiera</option>
              <option v-for="n in 5" :key="n" :value="n">{{ n }} o más</option>
            </select></label
          >
          <label
            >Superficie mínima (m²)<input
              type="number"
              min="0"
              step="any"
              v-model="minArea"
              placeholder="Desde"
          /></label>
          <label
            >Superficie máxima (m²)<input
              type="number"
              min="0"
              step="any"
              v-model="maxArea"
              placeholder="Hasta"
          /></label>
        </div>
      </details>
    </section>
    <p v-if="max !== ''">El límite excluye precios por m².</p>
    <p v-if="rangoInvalido" role="alert">
      Revisa las superficies. El mínimo debe ser menor o igual al máximo y ambos
      deben ser positivos o cero.
    </p>
    <p v-else-if="porArea">
      {{
        propiedades.some((p) => p.superficie)
          ? "Se excluyen los anuncios sin superficie registrada."
          : "Todavía no hay anuncios con superficie registrada. Quita el filtro de m² para ver el catálogo."
      }}
    </p>
    <p v-if="cargando">Cargando propiedades…</p>
    <p v-else-if="error" role="alert">
      No pudimos cargar el catálogo. <button @click="cargar">Reintentar</button>
    </p>
    <template v-else>
      <h2 aria-live="polite">
        {{ resultados.length }}
        {{ resultados.length === 1 ? "propiedad" : "propiedades" }}
      </h2>
      <p v-if="!resultados.length">
        {{
          solo && !favoritos.length
            ? "Usa el corazón de cada ficha para guardarla aquí."
            : "Prueba otra ubicación o amplía los filtros."
        }}
        <button @click="limpiar">Ver todas</button>
      </p>
      <div class="grid">
        <article v-for="p in resultados" :key="p.id">
          <img
            class="foto"
            loading="lazy"
            v-if="p.fotos.length"
            :src="'/api/fotos/' + p.fotos[0]"
            :alt="p.titulo"
          /><Paisaje v-else :item="p" /><span class="tag">{{
            p.operacion
          }}</span>
          <button
            class="heart"
            :aria-pressed="favoritos.includes(p.id)"
            :aria-label="'Favorito: ' + p.titulo"
            @click="marcar(p.id)"
          >
            <Heart />
          </button>
          <div class="info">
            <small v-if="p.disponibilidad">{{
              p.disponibilidad
            }}</small><strong>{{ precio(p) }}</strong>
            <h3>
              <a :href="ruta(p)" @click.exact.prevent="mostrar(p)">
                {{ p.titulo.toLowerCase() }} <ArrowUpRight />
              </a>
            </h3>
            <p v-if="p.ubicacion">{{ p.ubicacion }}</p>
            <div class="datos">
              <BedDouble /> {{ p.recamaras }} rec. <Bath /> {{ p.banos }}
              {{ p.banos === 1 ? "baño" : "baños"
              }}<span v-if="p.superficie"> · {{ p.superficie }} m²</span>
            </div>
          </div>
        </article>
      </div></template
    >
    <Ficha
      v-if="actual"
      :key="actual.id"
      :item="actual"
      :origen="inicio?.origen"
      :lista="propiedades"
      :marca="sitio.marca"
      :aviso="sitio.aviso"
      :demo="sitio.demo"
      :sitio="sitio"
      @abrir="mostrar"
      :precio="precio(actual)"
      @cerrar="cerrar"
    />
  </main>
  <footer id="contacto">
    <div class="wrap">
      <h2>{{ sitio.contacto }}</h2>
      <p>{{ sitio.pie }}</p>
      <p>{{ sitio.direccion }}</p>
      <a v-if="sitio.telefono" :href="'tel:' + sitio.telefono">{{
        sitio.telefono
      }}</a>
      <a v-if="sitio.correo" :href="'mailto:' + sitio.correo">{{
        sitio.correo
      }}</a>
      <a href="#catalogo">{{ sitio.enlaceCatalogo }}</a><a href="#inicio">{{
        sitio.inicio
      }}</a>
      <a href="/privacidad">Aviso de privacidad</a>
      <hr />
      <div class="pie-marca">
        <b>{{ sitio.marca }}</b>
        <div class="canales">
          <Red
            v-if="sitio.whatsapp"
            nombre="WhatsApp"
            :url="'https://wa.me/' + sitio.whatsapp"
          />
          <template v-for="(_, nombre) in redes" :key="nombre">
            <Red
              v-if="sitio.redes?.[nombre]"
              :nombre="nombre"
              :url="sitio.redes[nombre]"
            />
          </template>
        </div>
      </div>
    </div>
  </footer>
</template>
