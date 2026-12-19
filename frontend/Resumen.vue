<script setup>
import { ref, computed, watch } from "vue";
import {
  House,
  Eye,
  MessagesSquare,
  UsersRound,
  ArrowUpRight,
} from "@lucide/vue";
const props = defineProps({ lista: Array, consultas: Array, api: Function });
defineEmits(["ir", "editar"]);
const dias = ref(7),
  datos = ref(null),
  error = ref(false);
async function leer() {
  error.value = false;
  datos.value = null;
  const periodo = dias.value;
  try {
    const r = await props.api("resumen?dias=" + periodo);
    if (periodo === dias.value) datos.value = r;
  } catch {
    error.value = true;
  }
}
watch(dias, leer, { immediate: true });
const suma = (k) => datos.value.serie.reduce((total, d) => total + d[k], 0);
const activas = computed(() => props.lista.filter((p) => p.activa));
const pendientes = computed(() =>
  props.consultas.filter((c) => c.estado === "Nueva"),
);
const maximo = computed(() =>
  Math.max(1, ...datos.value.serie.map((d) => d.vistas)),
);
const serie = computed(() =>
  datos.value.serie.map((d) => ({
    ...d,
    alto: (100 * d.vistas) / maximo.value,
  })),
);
</script>
<template>
  <div class="resumen">
    <div class="row">
      <h2>Resumen de actividad</h2>
      <select v-model.number="dias" aria-label="Periodo">
        <option value="7">Últimos 7 días</option>
        <option value="30">Últimos 30 días</option>
      </select>
    </div>
    <p role="alert" v-if="error">
      No se pudo leer el resumen. <button @click="leer">Reintentar</button>
    </p>
    <template v-else-if="datos">
      <div class="kpis">
        <div>
          <House /> Publicadas<strong
            >{{ activas.length }} <small>de {{ lista.length }}</small></strong
          >
        </div>
        <div>
          <Eye /> Vistas<strong>{{ suma("vistas") }}</strong>
        </div>
        <div>
          <MessagesSquare /> Consultas<strong>{{ suma("consultas") }}</strong>
        </div>
        <div>
          <UsersRound /> Contactos<strong>{{ datos.contactos }}</strong>
        </div>
      </div>
      <div class="bloques">
        <section>
          <h3>Vistas por día</h3>
          <div class="chart">
            <div
              v-for="d in serie"
              :key="d.dia"
              :title="d.dia + ' · ' + d.vistas + ' vistas'"
            >
              <b v-if="dias === 7">{{ d.vistas }}</b><i
                :style="{ height: d.alto + '%' }"
              ></i
              ><span v-if="dias === 7">{{ d.dia.slice(-2) }}</span>
            </div>
          </div>
          <p>{{ serie[0].dia }} — {{ serie.at(-1).dia }} · UTC</p>
          <p>
            Vistas de portada y fichas, incluidas las visitas repetidas.
            Contactos por correo distinto.
          </p>
        </section>
        <section>
          <h3>Por atender</h3>
          <button @click="$emit('ir', 'Consultas')">
            {{ pendientes.length }} consultas nuevas <ArrowUpRight />
          </button>
          <button @click="$emit('ir', 'Propiedades', 'Sin fotos')">
            {{ activas.filter((p) => !p.fotos.length).length }} publicadas sin
            fotos <ArrowUpRight />
          </button>
          <button
            @click="$emit('ir', 'Propiedades', 'Publicadas sin verificar')"
          >
            {{
              activas.filter((p) => p.disponibilidad === "Sin verificar").length
            }}
            sin verificar <ArrowUpRight />
          </button>
          <p>Estado actual de todo el inventario y la bandeja de consultas.</p>
        </section>
      </div>
      <section>
        <h3>Fichas con mayor actividad</h3>
        <p v-if="!datos.ranking.length">
          Aún no hay vistas o consultas de fichas en este periodo.
        </p>
        <button
          v-for="p in datos.ranking"
          :key="p.id"
          @click="
            $emit(
              'editar',
              lista.find((i) => i.id === p.id),
            )
          "
        >
          <span>{{ p.titulo }} {{ p.activa ? "" : "· Archivada" }}</span
          ><span>{{ p.vistas }} vistas · {{ p.consultas }} consultas</span>
        </button>
      </section>
    </template>
  </div>
</template>
<style scoped>
.row,
button {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: center;
  flex-wrap: wrap;
}
select {
  width: auto;
}
h2,
h3 {
  margin: 0;
}
h3 {
  margin-bottom: 15px;
}
.kpis,
.bloques {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
  margin: 22px 0;
}
.kpis div,
section {
  background: var(--tarjeta);
  border: 1px solid var(--linea);
  border-radius: 16px;
  padding: 20px;
}
.kpis div:first-child {
  background: #15253e;
  color: white;
}
.kpis svg {
  display: block;
  margin-bottom: 16px;
  color: #c07e42;
}
strong {
  display: flex;
  gap: 10px;
  align-items: baseline;
  font: 600 32px system-ui;
}
small {
  color: #eee;
  letter-spacing: 0;
}
.bloques {
  grid-template-columns: 1.5fr 1fr;
}
.chart {
  display: flex;
  height: 150px;
  gap: 4px;
  margin: 40px 0 30px;
}
.chart div {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  flex-direction: column;
  position: relative;
}
i {
  width: 80%;
  min-height: 2px;
  background: light-dark(#346c69, #89c5bd);
  border-radius: 5px 5px 0 0;
}
.chart span {
  position: absolute;
  top: 100%;
  font-size: 13px;
}
button {
  width: 100%;
  text-align: left;
  border: 0;
  border-top: 1px solid var(--linea);
  padding: 12px 0;
  border-radius: 0;
}
button:hover {
  background: #f0f6f5;
  color: #15253e;
}
p {
  font-size: 13px;
}
@media (max-width: 720px) {
  .kpis {
    grid-template-columns: 1fr 1fr;
  }
  .bloques {
    grid-template-columns: 1fr;
  }
  .kpis div,
  section {
    padding: 14px;
  }
  .kpis div {
    font-size: 14px;
  }
}
</style>
