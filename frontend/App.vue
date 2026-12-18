<script setup>
import { ref, computed, onMounted } from "vue";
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
const propiedades = ref([]),
  cargando = ref(true),
  error = ref(false);
const q = ref(""),
  op = ref(""),
  tipo = ref(""),
  max = ref(""),
  solo = ref(false),
  actual = ref(null);
const favoritos = ref([]);
try {
  const ids = JSON.parse(localStorage.getItem("favoritos"));
  if (Array.isArray(ids)) favoritos.value = ids.filter(Number.isInteger);
} catch {}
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
    const r = await fetch("/api/propiedades");
    if (!r.ok) throw Error();
    propiedades.value = await r.json();
    sincronizar();
  } catch {
    error.value = true;
  } finally {
    cargando.value = false;
  }
}
function sincronizar() {
  actual.value =
    propiedades.value.find(
      (p) => location.pathname === "/propiedades/" + p.id,
    ) || null;
}
function mostrar(p) {
  history.pushState({ ficha: true }, "", "/propiedades/" + p.id);
  actual.value = p;
}
function cerrar() {
  if (history.state?.ficha) history.back();
  else {
    history.replaceState(null, "", "/");
    actual.value = null;
  }
}
window.addEventListener("popstate", sincronizar);
onMounted(cargar);
const tipos = computed(() => [
  ...new Set(propiedades.value.map((p) => p.tipo)),
]);
const normalizar = (s) =>
  s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const resultados = computed(() =>
  propiedades.value.filter(
    (p) =>
      (!solo.value || favoritos.value.includes(p.id)) &&
      (!op.value || p.operacion === op.value) &&
      (!tipo.value || p.tipo === tipo.value) &&
      (max.value === "" || (p.unidad === "total" && p.precio <= max.value)) &&
      normalizar(p.titulo + " " + p.descripcion + " " + p.ubicacion).includes(
        normalizar(q.value.trim()),
      ),
  ),
);
function limpiar() {
  q.value = op.value = tipo.value = max.value = "";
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
  <header>
    <div class="wrap bar">
      <div class="marca"><Landmark :size="32" />La Firma</div>
      <button class="favoritos" :aria-pressed="solo" @click="solo = !solo">
        <Heart /> Favoritos ({{ favoritos.length }})
      </button>
    </div>
  </header>
  <main class="wrap">
    <div class="intro">
      <small><MapPin /> Veracruz, México</small>
      <h1>{{ solo ? "Mis favoritos" : "Explora propiedades" }}</h1>
      <p>
        Catálogo histórico · Precios en MXN y disponibilidad sin verificar. Los
        dibujos son ilustrativos.
      </p>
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
    </section>
    <p v-if="max !== ''">El límite excluye precios por m².</p>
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
            <strong>{{ precio(p) }}</strong>
            <h3>
              <button @click="mostrar(p)">
                {{ p.titulo.toLowerCase() }} <ArrowUpRight />
              </button>
            </h3>
            <div class="datos">
              <BedDouble /> {{ p.recamaras }} rec. <Bath /> {{ p.banos }}
              {{ p.banos === 1 ? "baño" : "baños" }}
            </div>
          </div>
        </article>
      </div></template
    >
    <Ficha
      v-if="actual"
      :item="actual"
      :precio="precio(actual)"
      @cerrar="cerrar"
    />
    <footer><a href="/admin">Administración</a></footer>
  </main>
</template>
