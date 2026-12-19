<script setup>
import Apariencia from "./Apariencia.vue";
import { aplicar, luminancia } from "./tema.js";
import { ref, onMounted } from "vue";
import {
  campos,
  destinos,
  imagenes,
  iconos,
  redes,
  perfilValido,
} from "./contenido.js";
const props = defineProps({ lista: Array, api: Function, ejecutar: Function });
const s = ref(null);
const grupos = {
  "Identidad y navegación": [
    "marca",
    "lema",
    "inicio",
    "enlaceCatalogo",
    "enlaceNosotros",
    "enlaceBlog",
    "enlaceContacto",
  ],
  Portada: ["titulo", "resumen", "primario", "secundario"],
  "Propiedades destacadas": ["especiales", "verTodas"],
  Nosotros: ["nosotros", "historia"],
  Blog: ["blog"],
  Catálogo: ["zona", "catalogo", "aviso"],
  Contacto: ["contacto", "pie", "direccion", "telefono", "correo"],
};
async function leer() {
  const r = await fetch("/api/sitio");
  if (!r.ok) throw Error("No se pudo leer el sitio.");
  return r.json();
}
onMounted(() =>
  props.ejecutar(async () => {
    s.value = await leer();
  }),
);
function actualizarIconos(sitio) {
  document.head
    .querySelectorAll('link[rel="icon"], link[rel="apple-touch-icon"]')
    .forEach((el) => el.remove());
  for (const atributos of iconos(sitio)) {
    document.head.append(
      Object.assign(document.createElement("link"), atributos, {
        type: "image/png",
      }),
    );
  }
}
function guardar() {
  for (const [nombre, host] of Object.entries(redes)) {
    if (!perfilValido(s.value.redes[nombre], host)) {
      document.getElementById("canales").open = true;
      document.getElementById("perfil-" + nombre).focus();
      return;
    }
  }
  props.ejecutar(async () => {
    await props.api("sitio", "PUT", s.value);
    aplicar(s.value);
    actualizarIconos(s.value);
  }, "Sitio publicado.");
}
function recurso(k, e) {
  const file = e?.target.files[0];
  if (e && !file) return;
  if (!e && !confirm("¿Restaurar la imagen predeterminada?")) return;
  props.ejecutar(async () => {
    await props.api("recursos/" + k, file ? "PUT" : "DELETE", file);
    const publicado = await leer();
    s.value.archivos = publicado.archivos;
    actualizarIconos(publicado);
    if (e) e.target.value = "";
  }, "Imagen actualizada.");
}
</script>
<template>
  <div v-if="s">
    <h2>Contenido del sitio</h2>
    <p>
      Los textos se publican al guardar. Las imágenes cambian inmediatamente.
    </p>
    <details>
      <summary>Imágenes y logotipo</summary>
      <div v-for="(nombre, k) in imagenes" :key="k">
        <template v-if="k === 'favicon'">
          <strong>Favicon</strong>
          <label class="check">
            <input type="checkbox" v-model="s.usarLogo" />
            Usar el logotipo como favicon
          </label>
          <p>
            Publica los cambios para aplicar esta opción. Tu favicon
            personalizado se conserva.
          </p>
          <img
            v-if="iconos(s).length"
            class="icono"
            :src="iconos(s)[0].href"
            alt="Vista previa del favicon"
          />
          <p v-else>
            {{
              s.usarLogo
                ? "Sube un logotipo para mostrarlo en la pestaña."
                : "Sin favicon personalizado."
            }}
          </p>
          <p>Recomendamos un PNG cuadrado de 512 × 512 px.</p>
        </template>
        <img v-else-if="s.archivos[k]" :src="s.archivos[k]" :alt="nombre" />
        <label
          >{{ nombre
          }}<input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            @change="recurso(k, $event)"
        /></label>
        <button v-if="s.archivos[k]" @click="recurso(k)">
          {{
            k === "favicon"
              ? "Quitar favicon personalizado"
              : "Restaurar imagen"
          }}
        </button>
      </div>
      <p>
        Máximo 8 MB. Para portada usa una foto horizontal y para el logo un PNG
        transparente.
      </p>
    </details>
    <form @submit.prevent="guardar">
      <Apariencia v-model="s" />
      <details>
        <summary>Aviso de privacidad</summary>
        <p>
          Confirma la identidad y el domicilio del responsable, el canal para
          solicitudes y las prácticas de tu negocio antes de publicar. Los
          campos vacíos usan los datos de contacto del sitio.
        </p>
        <label
          >Nombre legal del responsable<input
            v-model.trim="s.responsable"
            maxlength="180"
            :placeholder="s.marca"
        /></label>
        <label
          >Domicilio del responsable<input
            v-model.trim="s.domicilioPrivacidad"
            maxlength="350"
            :placeholder="s.direccion"
        /></label>
        <label
          >Correo de privacidad<input
            v-model.trim="s.correoPrivacidad"
            type="email"
            maxlength="150"
            :placeholder="s.correo"
        /></label>
        <p v-if="!s.domicilioPrivacidad && !s.direccion">
          Falta registrar el domicilio del responsable.
        </p>
        <label
          >Texto del aviso<textarea
            v-model="s.privacidad"
            rows="15"
            maxlength="10000"
            required
          ></textarea>
        </label>
        <p>
          Separa los apartados con una línea vacía. Escribe el título y el texto
          en líneas distintas.
        </p>
        <a href="/privacidad" target="_blank" rel="noopener"
          >Ver aviso publicado</a
        >
      </details>
      <details id="canales">
        <summary>Redes sociales</summary>
        <p>
          Pega el enlace completo de cada perfil. Deja el campo vacío para
          ocultar el ícono. El número de WhatsApp se administra en Ajustes.
        </p>
        <label v-for="(host, nombre) in redes" :key="nombre"
          >{{ nombre }}
          <input
            :id="'perfil-' + nombre"
            v-model.trim="s.redes[nombre]"
            type="url"
            maxlength="500"
            :placeholder="'https://' + host + '/perfil'"
            :aria-invalid="!perfilValido(s.redes[nombre], host)"
          />
          <span v-if="!perfilValido(s.redes[nombre], host)" role="alert"
            >Usa un enlace HTTPS a un perfil de {{ host }}.</span
          >
        </label>
      </details>
      <details v-for="(keys, g) in grupos" :key="g" :open="g === 'Portada'">
        <summary>{{ g }}</summary>
        <label v-for="k in keys" :key="k"
          >{{ campos[k][0] }}
          <textarea
            v-if="['historia', 'aviso', 'resumen', 'pie'].includes(k)"
            v-model="s[k]"
            :maxlength="k === 'historia' ? 1800 : k === 'aviso' ? 500 : 220"
            :required="k !== 'aviso'"
            :placeholder="
              k === 'aviso'
                ? 'Opcional. Déjalo vacío para ocultarlo en el catálogo y las fichas.'
                : undefined
            "
          ></textarea>
          <input
            v-else
            v-model="s[k]"
            :type="k === 'correo' ? 'email' : 'text'"
            :maxlength="k === 'telefono' ? 30 : 220"
            :required="!['telefono', 'correo', 'direccion'].includes(k)"
          />
        </label>

        <template v-if="g === 'Portada'">
          <label v-for="n in [1, 2]" :key="n"
            >Destino del botón {{ n
            }}<select v-model="s['destino' + n]">
              <option v-for="(nombre, k) in destinos" :key="k" :value="k">
                {{ nombre }}
              </option>
            </select></label
          >
          <h3>Tarjetas de servicios</h3>
          <div v-for="(b, i) in s.servicios" :key="i">
            <label
              >Nombre<input required maxlength="60" v-model="b.nombre"
            /></label>
            <label
              >Descripción<textarea
                required
                maxlength="160"
                v-model="b.texto"
              ></textarea>
            </label>
            <label
              >Icono<select v-model="b.icono">
                <option
                  v-for="v in [
                    'Casa',
                    'Edificio',
                    'Llave',
                    'Mapa',
                    'Estrella',
                    'Olas',
                  ]"
                  :key="v"
                >
                  {{ v }}
                </option>
              </select></label
            >
            <label
              >Destino<select v-model="b.destino">
                <option v-for="(nombre, k) in destinos" :key="k" :value="k">
                  {{ nombre }}
                </option>
              </select></label
            >
            <button type="button" @click="s.servicios.splice(i, 1)">
              Quitar tarjeta
            </button>
          </div>
          <button
            type="button"
            v-if="s.servicios.length < 6"
            @click="
              s.servicios.push({
                nombre: '',
                texto: '',
                icono: 'Casa',
                destino: 'catalogo',
              })
            "
          >
            Añadir tarjeta
          </button>
        </template>
        <template v-if="g === 'Propiedades destacadas'">
          <p>
            Hasta seis fichas en orden de selección. Las archivadas no se
            muestran.
          </p>
          <label class="check" v-for="p in lista" :key="p.id"
            ><input
              type="checkbox"
              :value="p.id"
              v-model="s.destacados"
              :disabled="
                s.destacados.length >= 6 && !s.destacados.includes(p.id)
              "
            />{{ p.titulo }} {{ p.activa ? "" : "(oculta)" }}</label
          >
        </template>
        <template v-if="g === 'Blog'">
          <div v-for="(a, i) in s.articulos" :key="i">
            <label
              >Título de publicación<input
                required
                maxlength="100"
                v-model="a.titulo"
            /></label>
            <label
              >Contenido<textarea
                required
                maxlength="3000"
                rows="6"
                v-model="a.texto"
              ></textarea>
            </label>
            <button type="button" @click="s.articulos.splice(i, 1)">
              Quitar publicación
            </button>
          </div>
          <button
            type="button"
            v-if="s.articulos.length < 10"
            @click="s.articulos.push({ titulo: '', texto: '' })"
          >
            Añadir publicación
          </button>
        </template>
      </details>
      <button
        class="publicar"
        :disabled="luminancia(s.claro) < 0.65 || luminancia(s.oscuro) > 0.09"
      >
        Publicar cambios
      </button>
    </form>
  </div>
</template>
<style scoped>
details {
  background: var(--tarjeta);
  padding: 18px;
  border: 1px solid var(--linea);
  border-radius: 12px;
  min-width: 0;
}
summary {
  font-weight: 600;
  cursor: pointer;
}
label,
button {
  margin-top: 14px;
}
details div {
  padding: 12px 0;
  border-top: 1px solid var(--linea);
  margin: 14px 0;
}
img {
  background: #23324a;
  width: 180px;
}
.check {
  display: flex;
  align-items: center;
}
.icono {
  width: 32px;
  height: 32px;
  background: var(--linea);
}
.check input {
  width: 20px;
  min-height: 20px;
  flex: none;
}
.publicar {
  position: sticky;
  bottom: 14px;
}
form {
  grid-template-columns: minmax(0, 1fr);
}
</style>
