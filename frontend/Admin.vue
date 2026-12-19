<script setup>
import SelectorTema from "./SelectorTema.vue";
import Excel from "./Excel.vue";
import Resumen from "./Resumen.vue";
import Ficha from "./Ficha.vue";
import { estados, precio } from "./inmuebles.js";
const filtro = ref(""),
  vista = ref(false),
  arrastre = ref(null),
  historial = ref([]);
function mover(inicio, fin) {
  if (
    inicio === null ||
    inicio === fin ||
    fin < 0 ||
    fin >= edit.value.fotos.length
  )
    return;
  const orden = [...edit.value.fotos];
  orden.splice(fin, 0, ...orden.splice(inicio, 1));
  ejecutar(async () => {
    await api("propiedades/" + edit.value.id + "/orden", "PUT", {
      fotos: orden,
    });
    await refrescarFotos();
  }, "Orden actualizado.");
}
async function historia() {
  const id = edit.value?.id;
  historial.value = [];
  if (id) {
    const filas = await api("propiedades/" + id + "/historial");
    if (edit.value?.id === id) historial.value = filas;
  }
}
function duplicar(p) {
  abrir({
    ...p,
    id: undefined,
    activa: 0,
    titulo: ("Copia de " + p.titulo).slice(0, 140),
    fotos: [],
    disponibilidad: "Sin verificar",
  });
}
import Editor from "./Editor.vue";
import { ref, onMounted, computed } from "vue";
const sesion = ref(null),
  tab = ref(""),
  error = ref(""),
  aviso = ref(""),
  ocupado = ref(false);
const lista = ref([]),
  consultas = ref([]),
  asesores = ref([]),
  numero = ref(""),
  edit = ref(null),
  buscar = ref("");
const vacia = () => ({
  disponibilidad: "Sin verificar",
  superficie: null,
  asesor: null,
  titulo: "",
  tipo: "Casa",
  operacion: "Venta",
  precio: null,
  unidad: "total",
  ubicacion: "",
  descripcion: "",
  recamaras: 0,
  banos: 0,
  fotos: [],
});
const admin = computed(() => sesion.value?.usuario?.rol === "admin");
const visibles = computed(() =>
  lista.value.filter(
    (p) =>
      (!filtro.value ||
        (filtro.value === "Sin fotos"
          ? p.activa && !p.fotos.length
          : filtro.value === "Ocultas"
            ? !p.activa
            : filtro.value === "Publicadas sin verificar"
              ? p.activa && p.disponibilidad === "Sin verificar"
              : p.disponibilidad === filtro.value)) &&
      p.titulo.toLowerCase().includes(buscar.value.toLowerCase()),
  ),
);
async function api(path, method = "GET", data) {
  const file = data instanceof File;
  const r = await fetch("/api/admin/" + path, {
    method,
    headers: {
      "X-Panel": "1",
      ...(data
        ? { "Content-Type": file ? data.type : "application/json" }
        : {}),
    },
    body: file ? data : JSON.stringify(data),
  });
  if (!r.ok) {
    if (path === "importar" && r.status === 400)
      throw Error((await r.json()).error);
    if (r.status === 401 && sesion.value?.usuario) location.reload();
    throw Error(
      {
        400: "Revisa los datos o el formato del archivo.",
        401: "Usuario o contraseña incorrectos.",
        403: "Código inválido o permisos insuficientes.",
        409: "Usuario repetido o límite de fotos alcanzado.",
        413: "La foto supera 8 MB.",
        415: "Formato no admitido.",
        429: "Demasiados intentos. Espera unos minutos.",
      }[r.status] || "No se pudo completar la operación.",
    );
  }
  if (r.headers.get("content-type")?.includes("application/json"))
    return r.json();
}
async function ejecutar(fn, msg = "") {
  if (ocupado.value) return;
  ocupado.value = true;
  aviso.value = error.value = "";
  try {
    await fn();
    aviso.value = msg;
  } catch (e) {
    error.value = e.message;
  } finally {
    ocupado.value = false;
  }
}
async function cargar() {
  sesion.value = await api("sesion");
  if (!sesion.value.usuario) return;
  consultas.value = await api("consultas");
  if (admin.value) {
    lista.value = await api("propiedades");
    asesores.value = await api("asesores");
    numero.value = lista.value[0]?.whatsapp || "";
  }
  if (!tab.value) tab.value = admin.value ? "Resumen" : "Consultas";
}
onMounted(() => ejecutar(cargar));
function salir() {
  ejecutar(async () => {
    await api("salir", "POST");
    location.reload();
  });
}
function entrar(e) {
  const data = Object.fromEntries(new FormData(e.target));
  ejecutar(async () => {
    if (sesion.value.activar) await api("activar", "POST", data);
    await api("login", "POST", data);
    await cargar();
  });
}
function cambiar(t, estado = "") {
  filtro.value = estado;
  buscar.value = "";
  if (t === "Resumen") ejecutar(cargar);
  tab.value = t;
  edit.value = null;
  aviso.value = error.value = "";
  window.scrollTo(0, 0);
}
function abrir(p) {
  if (!p) return;
  tab.value = "Propiedades";
  edit.value = { ...p };
  historia().catch((e) => (error.value = e.message));
  aviso.value = error.value = "";
  window.scrollTo(0, 0);
}
function guardar() {
  ejecutar(async () => {
    const p = edit.value;
    if (p.superficie === "") p.superficie = null;
    if (p.id) await api("propiedades/" + p.id, "PUT", p);
    else p.id = (await api("propiedades", "POST", p)).id;
    await cargar();
    abrir(lista.value.find((i) => i.id === p.id));
  }, "Ficha guardada.");
}
function modificar(path, method, data) {
  ejecutar(async () => {
    await api(path, method, data);
    if (path.startsWith("consultas/")) return;
    await cargar();
  }, "Cambios guardados.");
}
function fotos(e) {
  const archivos = [...e.target.files];
  e.target.value = "";
  ejecutar(async () => {
    try {
      for (const file of archivos)
        await api("propiedades/" + edit.value.id + "/fotos", "POST", file);
    } finally {
      await refrescarFotos();
    }
  }, "Fotos guardadas.");
}
async function refrescarFotos() {
  lista.value = await api("propiedades");
  edit.value.fotos = lista.value.find((i) => i.id === edit.value.id).fotos;
  await historia();
}
function borrar(id) {
  if (confirm("¿Eliminar esta foto definitivamente?"))
    ejecutar(async () => {
      await api("fotos/" + id, "DELETE");
      await refrescarFotos();
    });
}
function asesor(e) {
  const form = e.target;
  ejecutar(async () => {
    await api("asesores", "POST", Object.fromEntries(new FormData(form)));
    form.reset();
    await cargar();
  }, "Cuenta creada.");
}
function revocar(nombre) {
  if (confirm("¿Retirar el acceso de " + nombre + "?"))
    modificar("asesores/" + encodeURIComponent(nombre), "DELETE");
}
</script>
<template>
  <main class="wrap panel">
    <div class="bar">
      <a href="/" class="marca" style="margin-right: auto">La Firma</a
      ><SelectorTema /><button v-if="sesion?.usuario" @click="salir">
        Cerrar sesión
      </button>
    </div>
    <p v-if="error" role="alert">{{ error }}</p>
    <p v-if="aviso" role="status">{{ aviso }}</p>
    <template v-if="sesion">
      <form class="login" v-if="!sesion.usuario" @submit.prevent="entrar">
        <small>Administración</small>
        <h2>{{ sesion.activar ? "Crear administrador" : "Iniciar sesión" }}</h2>
        <label v-if="sesion.activar"
          >Código de activar.txt<input
            required
            name="codigo"
            autocomplete="off"
        /></label>
        <label
          >Usuario<input
            required
            name="nombre"
            maxlength="50"
            autocomplete="username"
        /></label>
        <label
          >Contraseña · mínimo 12 caracteres<input
            required
            type="password"
            name="clave"
            minlength="12"
            maxlength="128"
            :autocomplete="
              sesion.activar ? 'new-password' : 'current-password'
            "
        /></label>
        <button :disabled="ocupado">
          {{ sesion.activar ? "Crear y entrar" : "Entrar" }}
        </button>
      </form>
      <template v-else>
        <small>{{ sesion.usuario.nombre }} · {{ sesion.usuario.rol }}</small>
        <nav>
          <button
            :disabled="ocupado"
            v-for="t in admin
              ? ['Resumen', 'Propiedades', 'Consultas', 'Sitio', 'Ajustes']
              : ['Consultas']"
            :key="t"
            :aria-pressed="tab === t"
            @click="cambiar(t)"
          >
            {{ t }}
          </button>
        </nav>
        <fieldset :disabled="ocupado">
          <Resumen
            v-if="tab === 'Resumen'"
            :api="api"
            :lista="lista"
            :consultas="consultas"
            @ir="cambiar"
            @editar="abrir"
          />
          <Editor
            v-if="tab === 'Sitio'"
            :lista="lista"
            :api="api"
            :ejecutar="ejecutar"
          />
          <template v-if="tab === 'Propiedades'">
            <template v-if="!edit">
              <div class="fila">
                <h2>Inventario · {{ lista.length }}</h2>
                <button @click="abrir(vacia())">Nueva propiedad</button>
              </div>
              <Excel
                :lista="lista"
                :api="api"
                :ejecutar="ejecutar"
                :cargar="cargar"
              />
              <input
                type="search"
                placeholder="Buscar por título"
                v-model="buscar"
              />
              <select aria-label="Filtrar inventario" v-model="filtro">
                <option value="">Todo el inventario</option>
                <option
                  v-for="v in [
                    ...estados,
                    'Sin verificar',
                    'Sin fotos',
                    'Ocultas',
                    'Publicadas sin verificar',
                  ]"
                  :key="v"
                >
                  {{ v }}
                </option>
              </select>
              <article v-for="p in visibles" :key="p.id" class="fila">
                <div>
                  <small>{{
                    p.activa ? "Publicada" : "Fuera del catálogo"
                  }}</small><b>{{ p.titulo }}</b>
                  <p>
                    {{ p.operacion }} · $
                    {{ p.precio.toLocaleString("es-MX") }} ·
                    {{ p.fotos.length }} fotos · {{ p.disponibilidad }}
                    {{ p.asesor ? "· " + p.asesor : "" }}
                  </p>
                </div>
                <nav>
                  <button @click="duplicar(p)">Duplicar</button
                  ><button @click="abrir(p)">Editar</button
                  ><button
                    @click="
                      modificar('propiedades/' + p.id + '/estado', 'PUT', {
                        activa: !p.activa,
                      })
                    "
                  >
                    {{ p.activa ? "Archivar" : "Publicar" }}
                  </button>
                </nav>
              </article>
            </template>
            <template v-else>
              <button @click="cambiar('Propiedades')">
                ← Volver al inventario
              </button>
              <form @submit.prevent="guardar">
                <h2>{{ edit.id ? "Editar propiedad" : "Nueva propiedad" }}</h2>
                <label
                  >Título<input
                    v-model.trim="edit.titulo"
                    required
                    maxlength="140"
                /></label>
                <div class="par">
                  <label
                    >Disponibilidad<select v-model="edit.disponibilidad">
                      <option>Sin verificar</option>
                      <option v-for="v in estados" :key="v">{{ v }}</option>
                    </select></label
                  >
                  <label
                    >Superficie (m²)<input
                      type="number"
                      min="0.01"
                      step="0.01"
                      v-model="edit.superficie"
                  /></label>
                  <label
                    >Asesor responsable<select v-model="edit.asesor">
                      <option :value="null">Sin asignar</option>
                      <option v-for="a in asesores" :key="a.nombre">
                        {{ a.nombre }}
                      </option>
                    </select></label
                  >
                  <label
                    >Tipo<input
                      required
                      v-model.trim="edit.tipo"
                      maxlength="50"
                  /></label>
                  <label
                    >Operación<select v-model="edit.operacion">
                      <option>Venta</option>
                      <option>Renta</option>
                    </select></label
                  >
                  <label
                    >Precio en MXN<input
                      type="number"
                      min="1"
                      required
                      v-model="edit.precio"
                  /></label>
                  <label
                    >Unidad<select v-model="edit.unidad">
                      <option value="total">Total</option>
                      <option>m²</option>
                    </select></label
                  >
                  <label
                    >Recámaras<input
                      required
                      type="number"
                      min="0"
                      max="999"
                      v-model="edit.recamaras"
                  /></label>
                  <label
                    >Baños<input
                      required
                      type="number"
                      min="0"
                      max="999"
                      v-model="edit.banos"
                  /></label>
                </div>
                <label
                  >Descripción<textarea
                    required
                    rows="4"
                    maxlength="3000"
                    v-model="edit.descripcion"
                  ></textarea>
                </label>
                <label
                  >Ubicación pública para Google Maps (opcional)<input
                    maxlength="250"
                    v-model="edit.ubicacion"
                    placeholder="Colonia, municipio, estado"
                /></label>
                <button>
                  {{ edit.id ? "Guardar cambios" : "Guardar borrador" }}
                </button>
                <p v-if="!edit.activa">
                  Publica desde el inventario cuando la ficha esté lista.
                </p>
              </form>
              <button @click="vista = true">Vista previa</button>
              <Ficha
                v-if="vista"
                :item="edit"
                :precio="precio(edit)"
                previa
                @cerrar="vista = false"
              />
              <article v-if="edit.id">
                <label
                  >Fotos · {{ edit.fotos.length }} de 12<input
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp"
                    @change="fotos"
                /></label>
                <p>
                  JPG, PNG o WebP de hasta 8 MB por foto. La primera es la
                  portada. Los cambios son inmediatos.
                </p>
                <nav>
                  <div
                    class="mini"
                    v-for="(id, i) in edit.fotos"
                    :key="id"
                    draggable="true"
                    @dragstart="arrastre = i"
                    @dragend="arrastre = null"
                    @dragover.prevent
                    @drop.prevent="mover(arrastre, i)"
                  >
                    <small>{{ i === 0 ? "Portada" : "Foto " + (i + 1) }}</small>
                    <img
                      width="140"
                      :src="'/api/admin/fotos/' + id"
                      alt="Foto del inmueble"
                      draggable="false"
                    />
                    <div class="orden">
                      <button
                        :disabled="!i"
                        @click="mover(i, i - 1)"
                        aria-label="Mover antes"
                      >
                        ←</button
                      ><button
                        @click="mover(i, i + 1)"
                        :disabled="i === edit.fotos.length - 1"
                        aria-label="Mover después"
                      >
                        →
                      </button>
                    </div>
                    <button v-if="i" @click="mover(i, 0)">Hacer portada</button
                    ><button @click="borrar(id)">Eliminar foto</button>
                  </div>
                </nav>
              </article>
              <details v-if="edit.id">
                <summary>Historial de cambios</summary>
                <p v-if="!historial.length">Sin movimientos registrados.</p>
                <p v-for="(h, i) in historial" :key="i">
                  {{ h.fecha }} UTC · {{ h.autor }} · {{ h.accion }}
                </p>
              </details>
            </template>
          </template>
          <template v-if="tab === 'Consultas'">
            <div class="fila">
              <h2>Consultas · {{ consultas.length }}</h2>
              <button @click="ejecutar(cargar)">Actualizar</button>
            </div>
            <p v-if="!consultas.length">Aún no hay consultas.</p>
            <form
              v-for="c in consultas"
              :key="c.id"
              @submit.prevent="
                modificar('consultas/' + c.id, 'PUT', {
                  estado: c.estado,
                  notas: c.notas,
                })
              "
            >
              <small>{{ c.fecha }} UTC</small
              ><b>{{ c.nombre }} · {{ c.titulo }}</b>
              <div>{{ c.correo }} · {{ c.telefono }}</div>
              <p>{{ c.mensaje }}</p>
              <p v-if="c.notificacion">
                Correo de asesoría · {{ c.notificacion }}
              </p>
              <label
                >Estado<select v-model="c.estado">
                  <option>Nueva</option>
                  <option>Contactada</option>
                  <option>Visita</option>
                  <option>Cerrada</option>
                </select></label
              >
              <label
                >Notas internas<textarea
                  v-model="c.notas"
                  maxlength="2500"
                ></textarea>
              </label>
              <button>Guardar seguimiento</button>
            </form></template
          >
          <template v-if="tab === 'Ajustes'">
            <form @submit.prevent="modificar('whatsapp', 'PUT', { numero })">
              <label
                >WhatsApp público con código de país<input
                  v-model.trim="numero"
                  pattern="[1-9][0-9]{7,14}"
                  placeholder="Solo dígitos"
              /></label>
              <p>Déjalo vacío para ocultar el enlace.</p>
              <button>Guardar número</button>
            </form>
            <form @submit.prevent="asesor">
              <b>Nuevo asesor</b>
              <p>Podrá ver todas las consultas y editar su seguimiento.</p>
              <label
                >Usuario<input name="nombre" required maxlength="50" /></label
              ><label
                >Contraseña<input
                  type="password"
                  name="clave"
                  minlength="12"
                  maxlength="128"
                  autocomplete="new-password"
                  required /></label
              ><button>Crear asesor</button>
            </form>
            <article class="fila" v-for="a in asesores" :key="a.nombre">
              {{ a.nombre
              }}<button @click="revocar(a.nombre)">Retirar acceso</button>
            </article>
          </template>
        </fieldset></template
      ></template
    >
  </main>
</template>
<style scoped>
.mini {
  display: grid;
  gap: 6px;
  cursor: grab;
  max-width: 100%;
}
.mini img {
  height: 105px;
  object-fit: cover;
  border-radius: 6px;
}
.orden {
  display: flex;
  justify-content: space-between;
}
select[aria-label] {
  margin-top: 12px;
}
.panel {
  max-width: 920px;
  padding-bottom: 80px;
  overflow-wrap: anywhere;
}
fieldset {
  padding: 0;
  border: 0;
  margin: 0;
  min-width: 0;
}
.panel form,
article {
  background: var(--tarjeta);
  border: 1px solid var(--linea);
  border-radius: var(--radio);
  padding: clamp(14px, 3vw, 28px);
  margin: 16px 0;
  gap: 16px;
}
.panel .login {
  max-width: 440px;
  margin: 8vh auto;
}
h2 {
  margin: 0;
}
.fila,
nav {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  align-items: center;
  margin: 16px 0;
}
.fila {
  justify-content: space-between;
}
.fila nav {
  margin: 0;
}
.par {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}
a {
  color: inherit;
  text-decoration: none;
}
[role] {
  position: sticky;
  top: 8px;
  padding: 12px;
  background: #dceade;
  color: #144a2e;
  z-index: 2;
}
[role="alert"] {
  background: #ffe4db;
  color: #7e2600;
}
</style>
