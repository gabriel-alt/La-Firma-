<script setup>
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
  lista.value.filter((p) =>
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
  if (!tab.value) tab.value = admin.value ? "Propiedades" : "Consultas";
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
function cambiar(t) {
  tab.value = t;
  edit.value = null;
  aviso.value = error.value = "";
  window.scrollTo(0, 0);
}
function abrir(p) {
  edit.value = { ...p };
  aviso.value = error.value = "";
  window.scrollTo(0, 0);
}
function guardar() {
  ejecutar(async () => {
    const p = edit.value;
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
      <a href="/" class="marca">La Firma</a
      ><button v-if="sesion?.usuario" @click="salir">Cerrar sesión</button>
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
              ? ['Propiedades', 'Consultas', 'Ajustes']
              : ['Consultas']"
            :key="t"
            :aria-pressed="tab === t"
            @click="cambiar(t)"
          >
            {{ t }}
          </button>
        </nav>
        <fieldset :disabled="ocupado">
          <template v-if="tab === 'Propiedades'">
            <template v-if="!edit">
              <div class="fila">
                <h2>Inventario · {{ lista.length }}</h2>
                <button @click="abrir(vacia())">Nueva propiedad</button>
              </div>
              <input
                type="search"
                placeholder="Buscar por título"
                v-model="buscar"
              />
              <article v-for="p in visibles" :key="p.id" class="fila">
                <div>
                  <small>{{
                    p.activa ? "Publicada" : "Fuera del catálogo"
                  }}</small><b>{{ p.titulo }}</b>
                  <p>
                    {{ p.operacion }} · $
                    {{ p.precio.toLocaleString("es-MX") }} ·
                    {{ p.fotos.length }} fotos
                  </p>
                </div>
                <nav>
                  <button @click="abrir(p)">Editar</button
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
                  <div v-for="id in edit.fotos" :key="id">
                    <img
                      width="140"
                      :src="'/api/admin/fotos/' + id"
                      alt="Foto del inmueble"
                    /><button @click="borrar(id)">Eliminar foto</button>
                  </div>
                </nav>
              </article>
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
  background: white;
  border: 1px solid #ddd;
  border-radius: 14px;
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
  z-index: 2;
}
[role="alert"] {
  background: #ffe4db;
  color: #7e2600;
}
</style>
