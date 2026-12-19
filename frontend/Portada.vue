<script setup>
import { computed, ref } from "vue";
import {
  House,
  Building2,
  KeyRound,
  MapPin,
  Star,
  Waves,
  Heart,
  Menu,
  X,
  ArrowRight,
} from "@lucide/vue";
import SelectorTema from "./SelectorTema.vue";
import Paisaje from "./Paisaje.vue";
const props = defineProps({
  s: Object,
  lista: Array,
  total: Number,
  solo: Boolean,
});
const emit = defineEmits(["filtrar", "favoritos", "abrir"]);
const abierto = ref(false);
const iconos = {
  Casa: House,
  Edificio: Building2,
  Llave: KeyRound,
  Mapa: MapPin,
  Estrella: Star,
  Olas: Waves,
};
const seleccion = computed(() =>
  [...new Set(props.s.destacados)]
    .map((id) => props.lista.find((p) => p.id === id))
    .filter(Boolean),
);
function ir(id) {
  abierto.value = false;
  if (id === "asesoria") return location.assign("/asesoria");
  if (["Venta", "Renta", "catalogo"].includes(id)) {
    emit("filtrar", id === "catalogo" ? "" : id);
    id = "catalogo";
  }
  document.getElementById(id)?.scrollIntoView();
}
</script>
<template>
  <div class="landing">
    <div id="inicio" class="hero">
      <img
        class="fondo"
        :src="s.archivos.portada || '/veracruz.webp'"
        alt=""
        fetchpriority="high"
      />
      <div class="centro">
        <div class="top" @keydown.esc="abierto = false">
          <a class="identidad" href="#inicio" @click="abierto = false">
            <img v-if="s.archivos.logo" :src="s.archivos.logo" :alt="s.marca" />
            <template v-else
              ><svg
                width="44"
                height="48"
                viewBox="0 0 46 50"
                fill="none"
                stroke="currentColor"
                stroke-width="3"
              >
                <path
                  d="M3 44V17L23 5 43 17V44M11 44V22L23 15V44M31 44V22L37 26"
                />
              </svg>
              <span
                >{{ s.marca }}<em>{{ s.lema }}</em></span
              ></template
            ></a
          >
          <nav :class="{ abierto }">
            <button @click="ir('inicio')">{{ s.inicio }}</button><button
              @click="ir('catalogo')"
            >
              {{ s.enlaceCatalogo }}</button
            ><button @click="ir('nosotros')">{{ s.enlaceNosotros }}</button
            ><button v-if="s.articulos.length" @click="ir('blog')">
              {{ s.enlaceBlog }}
            </button>
            <button class="cta" @click="ir('contacto')">
              {{ s.enlaceContacto }}
            </button>
          </nav>
          <SelectorTema />
          <button
            :aria-label="'Favoritos (' + total + ')'"
            class="saved"
            :aria-pressed="solo"
            @click="
              abierto = false;
              emit('favoritos');
            "
          >
            <Heart /> {{ total }}
          </button>
          <button
            class="menu"
            aria-label="Menú"
            :aria-expanded="abierto"
            @click="abierto = !abierto"
          >
            <X v-if="abierto" /><Menu v-else />
          </button>
        </div>
        <div class="copy">
          <h1>{{ s.titulo }}</h1>
          <p>{{ s.resumen }}</p>
          <div class="acciones">
            <button class="cta" @click="ir(s.destino1)">
              {{ s.primario }}</button><button
              class="borde"
              @click="ir(s.destino2)"
            >
              {{ s.secundario }}
            </button>
          </div>
        </div>
      </div>
    </div>
    <div class="centro cuerpo">
      <div class="servicios" v-if="s.servicios.length">
        <button v-for="(b, i) in s.servicios" :key="i" @click="ir(b.destino)">
          <component :is="iconos[b.icono]" /><b>{{ b.nombre }}</b
          ><span>{{ b.texto }}</span>
        </button>
      </div>
      <section v-if="seleccion.length">
        <div class="linea">
          <h2>{{ s.especiales }}</h2>
          <button @click="ir('catalogo')">
            {{ s.verTodas }} <ArrowRight />
          </button>
        </div>
        <div class="pares">
          <button
            v-for="p in seleccion"
            :key="p.id"
            class="prop"
            @click="emit('abrir', p)"
          >
            <img
              v-if="p.fotos.length"
              :src="'/api/fotos/' + p.fotos[0]"
              alt=""
            /><Paisaje v-else :item="p" />
            <span
              ><b>{{ p.titulo.toLowerCase() }}</b
              >{{ p.operacion }} · $ {{ p.precio.toLocaleString("es-MX") }}
              {{ p.unidad === "total" ? "" : "/ m²" }}</span
            ><ArrowRight class="flecha" />
          </button>
        </div>
      </section>
      <section id="nosotros">
        <div>
          <h2>{{ s.nosotros }}</h2>
          <p>{{ s.historia }}</p>
          <button class="cta" @click="ir('contacto')">
            {{ s.enlaceContacto }}
          </button>
        </div>
        <img
          loading="lazy"
          :src="s.archivos.empresa || s.archivos.portada || '/veracruz.webp'"
          alt=""
        />
      </section>
      <section id="blog" v-if="s.articulos.length">
        <h2>{{ s.blog }}</h2>
        <details v-for="(art, i) in s.articulos" :key="i">
          <summary>{{ art.titulo }}</summary>
          <p>{{ art.texto }}</p>
        </details>
      </section>
    </div>
  </div>
</template>
<style scoped src="./portada.css"></style>
