<script setup>
import { computed } from "vue";
import { paletas, variables, modos, luminancia } from "./tema.js";
const s = defineModel({ required: true });
const campos = {
  principal: "Principal",
  color: "Acento",
  claro: "Fondo claro",
  oscuro: "Fondo oscuro",
};
const estilos = computed(() => variables(s.value));
</script>
<template>
  <details>
    <summary>Apariencia y colores</summary>
    <p>
      Elige una paleta o ajusta cada color. La vista previa se actualiza antes
      de publicar.
    </p>
    <div class="opciones">
      <button
        type="button"
        v-for="(paleta, nombre) in paletas"
        :key="nombre"
        @click="Object.assign(s, paleta)"
        :aria-pressed="Object.keys(campos).every((k) => s[k] === paleta[k])"
      >
        <i :style="{ background: paleta.principal }"></i
        ><i :style="{ background: paleta.color }"></i>{{ nombre }}
      </button>
    </div>
    <div class="colores">
      <label v-for="(nombre, k) in campos" :key="k"
        >{{ nombre }}
        <span><input type="color" v-model="s[k]" />{{ s[k] }}</span></label
      >
    </div>
    <p
      role="alert"
      v-if="luminancia(s.claro) < 0.65 || luminancia(s.oscuro) > 0.09"
    >
      Usa un fondo más luminoso para el modo claro y un tono profundo para el
      oscuro.
    </p>
    <div class="ajustes">
      <label
        >Tema predeterminado<select v-model="s.modo">
          <option v-for="(nombre, id) in modos" :key="id" :value="id">
            {{ nombre }}
          </option>
        </select></label
      >
      <label
        >Fuente de títulos<select v-model="s.fuente">
          <option value="moderna">Moderna</option>
          <option value="clasica">Clásica</option>
          <option value="limpia">Sencilla</option>
        </select></label
      >
      <label
        >Esquinas<select v-model="s.bordes">
          <option value="rectos">Rectas</option>
          <option value="suaves">Suaves</option>
          <option value="redondos">Redondeadas</option>
        </select></label
      >
    </div>
    <p>
      Automático sigue al dispositivo. Cada visitante puede elegir su propio
      tema en el encabezado.
    </p>
    <div class="muestras" :style="estilos">
      <div v-for="modo in ['claro', 'oscuro']" :key="modo" :class="modo">
        <b>{{ modos[modo] }}</b>
        <div class="ejemplo">
          <h3>{{ s.marca }}</h3>
          <span>{{ s.primario }}</span>
        </div>
      </div>
    </div>
  </details>
</template>
<style scoped>
details {
  min-width: 0;
  padding: 18px;
  background: var(--tarjeta);
  border: 1px solid var(--linea);
  border-radius: 12px;
}
summary {
  font-weight: 650;
  cursor: pointer;
}
.opciones,
.colores,
.ajustes,
.muestras {
  display: grid;
  gap: 12px;
  grid-template-columns: repeat(auto-fit, minmax(min(145px, 100%), 1fr));
  margin: 18px 0;
}
.opciones button {
  color: var(--texto);
  background: var(--tarjeta);
  gap: 5px;
  padding: 8px;
}
.opciones button[aria-pressed="true"] {
  outline: 2px solid var(--texto);
}
i {
  width: 16px;
  height: 16px;
  border-radius: 50%;
  border: 1px solid #8886;
}
input {
  width: 46px;
  cursor: pointer;
  padding: 3px;
}
.muestras {
  grid-template-columns: repeat(auto-fit, minmax(min(220px, 100%), 1fr));
}
.muestras > div {
  padding: 16px;
  border: 1px solid #8885;
  border-radius: var(--radio);
}
.claro {
  background: var(--claro);
  color: #182840;
}
.oscuro {
  background: var(--oscuro);
  color: white;
}
.ejemplo {
  background: var(--principal);
  color: var(--sobre-principal);
  border-radius: var(--radio);
  padding: 16px;
  margin-top: 10px;
  overflow-wrap: anywhere;
}
.ejemplo span {
  display: inline-block;
  padding: 8px 12px;
  background: var(--acento);
  color: var(--tinta);
  border-radius: var(--radio);
  font-size: 14px;
}
.ejemplo h3 {
  font: 600 23px var(--titulos);
}
</style>
