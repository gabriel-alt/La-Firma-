<script setup>
import { ref } from "vue";
const props = defineProps({
  lista: Array,
  api: Function,
  ejecutar: Function,
  cargar: Function,
});
const campos = [
  "titulo",
  "tipo",
  "operacion",
  "precio",
  "unidad",
  "descripcion",
  "ubicacion",
  "recamaras",
  "banos",
  "superficie",
  "disponibilidad",
];
const titulos = [
  "Título",
  "Tipo",
  "Operación",
  "Precio MXN",
  "Unidad",
  "Descripción",
  "Ubicación",
  "Recámaras",
  "Baños",
  "Superficie m²",
  "Disponibilidad",
];
const lote = ref([]);
function exportar() {
  props.ejecutar(async () => {
    const { default: escribir } = await import("write-excel-file/browser");
    const datos = [
      titulos.map((value) => ({ value, fontWeight: "bold" })),
      ...props.lista.map((p) => campos.map((k) => p[k] ?? null)),
    ];
    await escribir(datos, {
      columns: campos.map((k) => ({
        width: ["titulo", "descripcion", "ubicacion"].includes(k) ? 45 : 20,
      })),
    }).toFile("inventario.xlsx");
  });
}
function leer(e) {
  const archivo = e.target.files[0];
  e.target.value = "";
  lote.value = [];
  if (!archivo) return;
  props.ejecutar(async () => {
    if (archivo.size > 2 * 1024 * 1024) throw Error("El Excel supera 2 MB.");
    const { readSheet } = await import("read-excel-file/browser");
    const [cab, ...filas] = await readSheet(archivo);
    if (
      !cab ||
      cab.length !== titulos.length ||
      titulos.some((v, i) => v !== cab[i])
    )
      throw Error(
        "Usa los encabezados del archivo exportado en el mismo orden.",
      );
    if (!filas.length || filas.length > 100)
      throw Error("Selecciona un archivo con 1 a 100 inmuebles.");
    lote.value = filas.map((f) =>
      Object.fromEntries(
        campos.map((k, i) => [
          k,
          f[i] ??
            (k === "ubicacion"
              ? ""
              : k === "disponibilidad"
                ? "Sin verificar"
                : null),
        ]),
      ),
    );
  });
}
function confirmar() {
  props.ejecutar(async () => {
    await props.api("importar", "POST", lote.value);
    lote.value = [];
    await props.cargar();
  }, "Borradores importados.");
}
</script>
<template>
  <details>
    <summary>Importar y exportar Excel</summary>
    <p>
      Exporta el inventario y usa sus encabezados como plantilla. Solo se
      importa la primera hoja. Cada fila crea un borrador nuevo, incluso si ya
      existe el inmueble. No se copian fotos ni asesores.
    </p>
    <button @click="exportar">Exportar Excel</button>
    <label
      >Importar .xlsx · hasta 100 filas<input
        type="file"
        accept=".xlsx"
        @change="leer"
    /></label>
    <template v-if="lote.length"
      ><p>{{ lote.length }} borradores · Primero: {{ lote[0].titulo }}</p>
      <button @click="confirmar">Crear borradores</button
      ><button @click="lote = []">Cancelar</button></template
    >
  </details>
</template>
<style scoped>
details {
  margin: 14px 0;
  padding: 14px;
  background: var(--tarjeta);
  border-radius: 10px;
}
summary {
  cursor: pointer;
  font-weight: 600;
}
button,
label {
  margin-top: 12px;
}
</style>
