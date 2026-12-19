# La Firma | Manual de operación

Guía para quien publica propiedades, atiende interesados o mantiene el servidor.

[Inicio local](#inicio-local) · [Producción](#producción) · [Primer administrador](#primer-administrador) · [Operación diaria](#operación-diaria) · [Respaldos](#respaldos-y-restauración) · [Recuperación de acceso](#recuperación-de-acceso) · [Actualizaciones](#actualizaciones) · [Diagnóstico](#diagnóstico) · [Referencia técnica](#referencia-técnica)

## Inicio local

Necesitas Git, Node.js 24.13 o posterior y npm. En Windows abre PowerShell en la carpeta del proyecto. Si ya tienes el repositorio, omite los dos primeros comandos y usa la carpeta existente.

```powershell
git clone --branch migracion/node-sqlite https://github.com/gabriel-alt/La-Firma-.git Firma
Set-Location Firma
node --version
npm.cmd ci
npm.cmd start
```

Visita [el catálogo](http://127.0.0.1:3000) o [el panel](http://127.0.0.1:3000/admin). Detén el proceso con Ctrl+C desde su terminal. Al reiniciar tendrás que iniciar sesión de nuevo. Si ya hay un servidor en el puerto 3000, evita levantar otro sobre la misma base.

Para probar sin tocar los datos reales, usa una copia independiente del proyecto en otra carpeta, con su propio archivo de activación. Las pruebas automatizadas usan bases en memoria.

## Compartir una demostración temporal

En Windows, inicia primero la aplicación con `npm.cmd start` para crear o actualizar la base. En otra terminal de la misma carpeta usa `npm.cmd run demo`. Revisa http://127.0.0.1:3100. La demostración lee en vivo la misma base en modo de solo lectura. Muestra el catálogo publicado, las fotos y los datos de contacto públicos. El panel está bloqueado, el formulario se oculta y la demostración no registra visitas. Los botones externos de WhatsApp y redes siguen siendo reales.

Para mostrar la demo en internet, instala [cloudflared](https://developers.cloudflare.com/tunnel/downloads/) una sola vez con `winget install --id Cloudflare.cloudflared --exact --source winget`. Abre una nueva terminal y ejecuta lo siguiente cuando quieras compartir.

```powershell
cloudflared tunnel --url http://127.0.0.1:3100
```

Copia el enlace HTTPS temporal de trycloudflare.com. Comprueba el catálogo desde ese enlace antes de enviarlo. Abre las fichas desde el dominio temporal para que los enlaces que copies funcionen en otros dispositivos. Cualquier persona con la URL puede acceder mientras esté activo el túnel. Usa solamente el puerto 3100. Para dejar de compartir, presiona Ctrl+C en la terminal del túnel. El equipo debe seguir encendido y conectado durante la demostración. Consulta [Quick Tunnels de Cloudflare](https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/) para restringir acceso por correo con versiones compatibles.

## Producción

### Elegir los datos iniciales

| Caso | Qué hacer antes del primer arranque |
|---|---|
| Instalación nueva | Deja libre la ruta de la base. Se importan 13 anuncios históricos **visibles**. Activa al administrador y archiva o verifica esos anuncios antes de abrir el sitio. |
| Traslado de una instalación | Restaura una copia coherente de la base con el servicio detenido. Se conservan usuarios, contraseñas, fotos, ajustes y consultas. Revisa si tienes autorización para trasladar los datos personales. |
| Actualización | Haz un respaldo y conserva la misma ruta de datos. El arranque aplica las migraciones pendientes. |

El push a GitHub solo lleva código y el catálogo inicial. Las cuentas y los cambios hechos en el panel viven en SQLite. Nunca copies el código de activación de desarrollo a producción.

### Despliegue de referencia con Linux, systemd y Caddy

Ejemplo para una máquina Debian o Ubuntu con un solo proceso Node, disco local persistente, Caddy instalado y un dominio bajo tu control. Sustituye el dominio de ejemplo. Comprueba la ruta de Node con `command -v node`. El ejemplo presupone `/usr/bin/node` disponible para el usuario del servicio. Usa otra ruta si procede. Los comandos de Linux se ejecutan en el servidor, no en PowerShell.

1. Prepara el código con tu usuario de despliegue. Usa una cuenta de servicio independiente para ejecutar la aplicación. Los comandos de creación se ejecutan una sola vez.

```bash
sudo useradd --system --home /var/lib/lafirma --shell /usr/sbin/nologin lafirma
sudo install -d -m 700 -o lafirma -g lafirma /var/lib/lafirma
sudo install -d -m 755 -o "$(id -un)" /opt/lafirma
git clone --branch migracion/node-sqlite https://github.com/gabriel-alt/La-Firma-.git /opt/lafirma
cd /opt/lafirma
git rev-parse HEAD
node --version
npm ci --include=dev
npm test
npm run build
sudo -u lafirma test -r /opt/lafirma/dist/index.html
```

2. Guarda este archivo en `/etc/systemd/system/lafirma.service`. El directorio de trabajo es privado y persistente. Allí se genera `activar.txt` aunque el ejecutable esté en otra carpeta.

```ini
[Unit]
Description=La Firma
After=network.target

[Service]
User=lafirma
Group=lafirma
WorkingDirectory=/var/lib/lafirma
Environment=NODE_ENV=production
Environment=DB_PATH=/var/lib/lafirma/firma.sqlite
Environment=PORT=3000
Environment=PUBLIC_URL=https://inmobiliaria.example.com
Environment=TRUST_LOCAL_PROXY=1
ExecStart=/usr/bin/node /opt/lafirma/server.js
Restart=on-failure
RestartSec=5
UMask=0077
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=strict
ReadWritePaths=/var/lib/lafirma

[Install]
WantedBy=multi-user.target
```

3. Si migras una base, colócala ahora en la ruta de `DB_PATH` con propietario `lafirma` y permisos 600. Inicia el servicio y verifica la respuesta local.

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now lafirma
sudo systemctl status lafirma --no-pager
curl -fsS http://127.0.0.1:3000/api/admin/sesion
```

4. **Antes de habilitar el dominio**, abre un túnel desde tu computadora. Sustituye `usuario@servidor` por tu acceso SSH.

```bash
ssh -N -L 127.0.0.1:3300:127.0.0.1:3000 usuario@servidor
```

Mantén la terminal abierta. Accede a http://127.0.0.1:3300/admin y sigue [Primer administrador](#primer-administrador). Revisa los anuncios. Al terminar cierra sesión y corta el túnel con Ctrl+C.

5. Apunta los registros DNS al servidor. Permite tráfico web en 80 y 443 y conserva tu acceso SSH. Node escucha en 127.0.0.1. Agrega este bloque al Caddyfile sin borrar otros sitios.

```caddyfile
inmobiliaria.example.com {
    reverse_proxy 127.0.0.1:3000
}
```

```bash
sudo caddy validate --config /etc/caddy/Caddyfile
sudo systemctl reload caddy
curl -fsS https://inmobiliaria.example.com/api/admin/sesion
```

Caddy debe estar activo antes de recargar. Usa `TRUST_LOCAL_PROXY=1` solo con un proxy local confiable que controle los encabezados reenviados. El servicio interpreta el protocolo y la IP a partir de ese proxy. Para otras topologías revisa [Express detrás de proxies](https://expressjs.com/en/guide/behind-proxies/) y [reverse_proxy de Caddy](https://caddyserver.com/docs/caddyfile/directives/reverse_proxy). No publiques la carpeta del repositorio mediante un servidor de archivos. Enruta también las fichas y la API a Node.

### Comprobación de salida

- Comprueba HTTPS, el catálogo y una ficha abierta directamente en otra pestaña.
- Verifica que `/activar.txt` y `/firma.sqlite` respondan 404 y `/api/admin/consultas` responda 401 sin sesión.
- Inicia sesión por HTTPS. Comprueba en el navegador los atributos Secure, HttpOnly y SameSite=Strict de la cookie firma. Cierra sesión y verifica que el panel pida credenciales.
- Revisa derechos de las imágenes, precios, disponibilidad, datos de contacto, aviso de privacidad y plazo de conservación. Archiva lo que aún no se deba mostrar.
- Prueba una consulta con datos autorizados. Verifica que aparezca en el panel. No hay envío automático de correo ni eliminación de consultas desde la interfaz.
- Programa respaldos externos, prueba restaurarlos y vigila espacio, errores HTTP y estado del servicio. Evita registrar cuerpos de solicitudes o cookies.

## Primer administrador

1. Abre `/admin`. Si aparece **Iniciar sesión**, la base ya tiene usuarios. Usa la cuenta existente o ve a [Recuperación de acceso](#recuperación-de-acceso).
2. Si aparece **Crear administrador**, recupera el código en una terminal privada del servidor. En el despliegue anterior usa `sudo -u lafirma cat /var/lib/lafirma/activar.txt`. En Windows con el inicio predeterminado usa `Get-Content .\activar.txt` desde la carpeta de arranque.
3. Pega el código, elige un usuario de hasta 50 caracteres y una contraseña única de 12 a 128 caracteres. Guárdala en un gestor de contraseñas. Pulsa **Crear y entrar**.
4. Confirma que ves Propiedades, Consultas y Ajustes. El código queda consumido y el archivo se elimina. Si se interrumpe el inicio de sesión, vuelve a abrir el panel y prueba las credenciales recién creadas.

El código se genera únicamente cuando la tabla de usuarios está vacía. No tiene caducidad automática. Si se filtra antes de activar, detén el servicio, comprueba que nadie creó una cuenta, retira el archivo comprometido y reinicia para generar otro. Nunca compartas el código en chats ni lo incluyas en capturas.

## Operación diaria

| Función | Visitante | Asesor | Administrador |
|---|---|---|---|
| Buscar, guardar favoritos y solicitar informes | Sí | Sí | Sí |
| Leer todas las consultas y registrar seguimiento | — | Sí | Sí |
| Editar anuncios, publicar y administrar fotos | — | — | Sí |
| Configurar WhatsApp y gestionar asesores | — | — | Sí |

### Editar la página principal

Entra como administrador y abre **Sitio**. Los asesores no pueden editar esta sección.

- En **Imágenes y logotipo** reemplaza la portada, la foto de empresa o la marca. Usa JPG, PNG o WebP de hasta 8 MB. Para el fondo conviene una imagen horizontal con el sujeto a la derecha. El cambio se aplica inmediatamente. **Restaurar imagen** retira el archivo personalizado.
- **Apariencia y colores** ofrece las paletas Veracruz, Manglar, Terracota y Lavanda. Puedes personalizar el color principal, el acento y los dos fondos. Si no hay suficiente contraste para el fondo, ajusta su luminosidad antes de publicar. La vista previa muestra ambos modos. Selecciona también la fuente de títulos y el estilo de las esquinas.
- **Tema predeterminado** se aplica a quienes eligen Tema del sitio. Automático sigue la preferencia del dispositivo. Para cambiar solo tu vista, pulsa el icono de sol, luna o monitor del encabezado. El navegador guarda tu selección para el sitio y el panel en ese dominio. Vuelve a Tema del sitio para seguir lo que el administrador publique.
- En **Imágenes y logotipo → Favicon** sube un PNG cuadrado de 512 × 512 px preferentemente. También se admite JPG o WebP hasta 8 MB. La vista previa muestra el icono de pestaña. Para vincularlo al logo, marca **Usar el logotipo como favicon** y pulsa **Publicar cambios**. Al desmarcar y publicar se recupera el icono personalizado si lo conservaste. Si falta la imagen seleccionada, el sitio queda sin favicon. El sistema genera PNG de 32, 180 y 192 px y cambia las URL al reemplazar la imagen. Recarga las pestañas abiertas para ver la nueva versión.
- **Identidad y navegación** controla el nombre, el subtítulo y los textos del menú. Un logo cargado sustituye el nombre y subtítulo visuales.
- **Portada** permite cambiar el encabezado, los dos botones y sus destinos. Añade hasta seis tarjetas con icono, descripción y enlace. Venta y Renta aplican filtros.
- Elige hasta seis **Propiedades destacadas** en el orden deseado. Al quitar todas se oculta la sección. Los precios y fotos se toman del inventario. Las fichas archivadas vuelven a mostrarse si las republicas y siguen seleccionadas.
- **Nosotros**, **Catálogo** y **Contacto** contienen los textos públicos, aviso, ubicación y canales de contacto. El WhatsApp se configura en Ajustes.
- En **Sitio → Redes sociales** pega las URL HTTPS de Facebook, Instagram, TikTok, YouTube, LinkedIn o X. Pulsa **Publicar cambios**. Vacía un campo para ocultar su ícono. WhatsApp toma el número de **Ajustes**. El panel se abre directamente en `/admin` y no aparece en el pie de página.
- **Blog** admite hasta diez publicaciones de texto. Sin publicaciones se ocultan la sección y su enlace.
- Pulsa **Publicar cambios** antes de cambiar de pestaña. Abre la portada en otra ventana y recarga. El guardado reemplaza la configuración anterior. Evita editar desde dos ventanas a la vez. No hay historial de versiones.
- SQLite conserva los recursos personalizados y los textos. El diseño y los controles funcionales se mantienen en Vue. La portada inicial es ilustrativa, no corresponde a una propiedad del inventario.

### Aviso de privacidad

En **Sitio → Aviso de privacidad**, completa el nombre legal y el domicilio del responsable, el correo de privacidad y el contenido del aviso. Revisa el texto genérico con quien atiende las solicitudes de datos personales antes de recabar datos reales. Verifica que coincida con las finalidades, proveedores, transferencias y plazos de conservación de la empresa. Sin valores específicos se usan la marca y los datos de contacto públicos. En el formulario aparece un resumen con enlace al aviso completo en /privacidad. Guarda una copia de cada versión publicada.

### Resumen administrativo

Al iniciar sesión como administrador verás las publicaciones actuales, las vistas de portada y fichas, las consultas y el número de correos distintos. Elige 7 o 30 días incluyendo hoy en UTC. El gráfico cuenta aperturas, incluidas recargas y visitas repetidas. El contador comienza al instalar esta versión. Solo se almacena un total por día y propiedad. Puede omitir visitas sin JavaScript o con bloqueos de red.

**Por atender** refleja el estado actual, independientemente del periodo. Abre una de las cinco fichas con mayor actividad para editarla. El administrador puede regresar a Resumen para actualizar las cifras.

### Inventario y fotos

1. En **Propiedades → Nueva propiedad**, captura título, tipo, venta o renta, precio en pesos enteros, unidad, recámaras, baños y descripción. Mantén el mismo nombre de tipo para evitar filtros duplicados.
2. Elige total o m². El filtro de precio total excluye precios por m². Indica en la descripción la periodicidad de las rentas. Para activar Google Maps escribe una ubicación pública, por ejemplo colonia, municipio y estado. Evita domicilios que deban mantenerse privados.
3. Pulsa **Guardar borrador**. En la misma ficha carga hasta 12 fotos JPEG, PNG o WebP, máximo 8 MB y 40 megapíxeles por imagen. Se orientan y convierten a WebP dentro de 1600 × 1200 sin ampliación. Conserva los originales aparte.
4. La primera foto es portada. Usa **Hacer portada**, arrastra las miniaturas o utiliza las flechas para cambiar su orden. La eliminación es definitiva y los cambios en fotos son inmediatos. Si falla un lote, verifica cuáles ya se guardaron. Sin fotos se muestra una ilustración.
5. Vuelve al inventario y pulsa **Publicar**. Revisa la ficha pública en `/propiedades/ID`. Para modificarla usa **Editar → Guardar cambios**. Los cambios a fichas publicadas se ven de inmediato.
6. **Archivar** oculta la ficha y las fotos públicas, conserva las consultas y permite volver a publicar. No hay borrado permanente de inmuebles en el panel.

#### Gestión avanzada

- El campo **Disponibilidad** distingue Sin verificar, Disponible, Apartada, Vendida y Rentada. Cambiar el estado no retira el anuncio. Usa **Archivar** para ocultarlo. Las fichas existentes empiezan sin verificar.
- Registra la superficie en m² cuando la conozcas. Asigna un asesor para identificar al responsable dentro del inventario. Esta asignación no restringe el acceso a consultas. Al eliminar un asesor sus propiedades quedan sin asignar.
- **Duplicar** abre una copia editable sin fotos y con disponibilidad pendiente de verificación. Guarda el borrador para crear un registro independiente. **Vista previa** muestra la ficha sin publicarla.
- **Historial de cambios** conserva autor, fecha y acción desde la actualización. La vista muestra los últimos 50 movimientos. No permite deshacerlos.
- **Importar y exportar Excel** genera un XLSX del inventario. Usa la primera fila como plantilla, conserva el orden de las columnas y deja solo las filas nuevas. Operación acepta Venta o Renta y unidad acepta total o m². Usa valores numéricos para precio entero positivo, recámaras y baños. La superficie es opcional. Elige un archivo de hasta 2 MB y 100 filas de datos, revisa el recuento y pulsa **Crear borradores**. Las filas inválidas impiden importar el lote. Un registro existente se duplica si lo vuelves a incluir. Las fotos, el historial, los asesores y las consultas no se transfieren por Excel.

#### Búsqueda y galería

- En **Más filtros** selecciona zona, mínimo de recámaras y baños, y un intervalo de superficie en m². Se aplican junto con ubicación, operación, tipo, favoritos y precio. Limpiar restablece todos los filtros.
- El campo **Sitio → Catálogo → Aviso público** es opcional. Si queda vacío, se oculta en el catálogo y las fichas. El estado «Sin verificar» solo se muestra en el panel. Los demás estados se publican en el catálogo y las fichas.
- La zona se toma de la ubicación pública. Cuando falta, se intenta extraer del título histórico. Al indicar un límite de superficie, los registros sin ese dato quedan excluidos. Usa la superficie verificada del editor de propiedades.
- Para recorrer las fotos usa las flechas del teclado, desliza sobre la imagen o selecciona una miniatura. Pulsa la foto para ampliarla. Escape vuelve a la ficha.

#### Fichas y posicionamiento

- En una ficha pública puedes ampliar fotos, recorrer miniaturas, abrir propiedades similares y usar **Copiar enlace**, **Compartir** o WhatsApp. El botón de compartir usa el menú del dispositivo si está disponible. **Imprimir / PDF** abre el cuadro de impresión. Selecciona Guardar como PDF para conservar la ficha con la imagen seleccionada.
- Sustituye el dominio de ejemplo en **PUBLIC_URL** y en Caddy. Usa el origen HTTPS de producción sin rutas. Reinicia el servicio y verifica que el mapa del sitio liste tu dominio real. Los enlaces copiados desde localhost solo sirven en la máquina local.
- Las páginas públicas usan /venta/titulo-ID o /renta/titulo-ID. Las URLs antiguas redirigen a la ficha por su ID. El servidor entrega título, descripción, dirección canónica, Open Graph, tarjeta de X y datos estructurados JSON-LD. Las propiedades sin fotos usan la portada general como imagen social.
- Comprueba /robots.txt y /sitemap.xml tras publicar. El sitemap incluye inicio y fichas públicas. Archivar retira la dirección y devuelve 404. Para solicitar rastreo, registra el dominio y envía el sitemap en Google Search Console. La aplicación no controla los plazos de indexación ni la caché de redes sociales.

### Contacto y equipo

- En **Ajustes**, escribe el WhatsApp con prefijo de país y de 8 a 15 dígitos, sin espacios ni signo +. Guarda el número. Vacía el campo y guarda para ocultarlo. El visitante decide si envía el mensaje en WhatsApp.
- En **Ajustes → Nuevo asesor**, asigna una cuenta por persona. **Retirar acceso** elimina esa cuenta e invalida sus sesiones. Para cambiar su contraseña, retira el acceso y vuelve a crear la cuenta. Los asesores ven todas las consultas.
- En **Consultas** pulsa **Actualizar** para traer mensajes nuevos. Guarda primero tus notas. Las fechas están en UTC. Registra la etapa Nueva, Contactada, Visita o Cerrada y el próximo paso en Notas internas. Pulsa **Guardar seguimiento**. Las notas son editables y se conserva su última versión.
- Los favoritos permanecen en el navegador de cada visitante. Una consulta web se almacena en SQLite. Las conversaciones iniciadas en WhatsApp no se importan al panel.
## Respaldos y restauración

El archivo SQLite contiene contactos, notas, credenciales derivadas, anuncios, fotos y ajustes. Protege también sus copias. Las sesiones se pierden al reiniciar. Como punto de partida haz un respaldo diario y otro antes de una actualización. Ajusta la frecuencia a la pérdida de datos aceptable.

### Copia en Linux

Ejemplo con la utilidad `sqlite3` instalada. Ejecuta en una sesión de mantenimiento con permisos de administrador. La orden `.backup` usa el [mecanismo de respaldo de SQLite](https://www.sqlite.org/backup.html). No copies únicamente el archivo principal mientras haya escrituras en curso.

```bash
sudo -i
set -e
umask 077
install -d -m 700 /var/backups/lafirma
base=/var/lib/lafirma/firma.sqlite
test -s "$base"
copia=/var/backups/lafirma/firma-$(date -u +%Y%m%dT%H%M%SZ).sqlite
sqlite3 -readonly "$base" ".backup '$copia'"
test "$(sqlite3 -readonly "$copia" 'PRAGMA integrity_check;')" = ok
sqlite3 -readonly "$copia" 'SELECT count(*) FROM propiedades; SELECT count(*) FROM consultas;'
echo "$copia"
exit
```

Transfiere la copia cifrada a un almacenamiento privado independiente. Programa y supervisa esta operación por separado. Comprueba periódicamente la restauración en un entorno aislado. La aplicación no programa respaldos.

En Windows, detén limpiamente el servidor, comprueba que no queden conexiones ni archivos auxiliares de SQLite pendientes y copia `firma.sqlite` a una ubicación privada fuera del repositorio. Si aparecen archivos `-wal` o `-journal`, usa el método de respaldo de SQLite.

### Restaurar sin perder el estado anterior

1. Elige la copia y comprueba su integridad. Identifica la versión de código que la generó. Restaurar revierte también las contraseñas y los permisos. Conserva el estado actual por separado.
2. En el servidor del ejemplo sustituye la ruta de origen y ejecuta lo siguiente. Si falla una comprobación, corrige la causa antes de iniciar el servicio.

```bash
sudo -i
set -e
origen=/var/backups/lafirma/REEMPLAZAR.sqlite
test -s "$origen"
test "$(sqlite3 -readonly "$origen" 'PRAGMA integrity_check;')" = ok
sudo systemctl stop lafirma
cd /var/lib/lafirma
previo="previo-$(date -u +%Y%m%dT%H%M%SZ)"
mkdir -m 700 "$previo"
for f in firma.sqlite firma.sqlite-wal firma.sqlite-shm firma.sqlite-journal activar.txt; do
  if test -e "$f"; then mv -- "$f" "$previo/"; fi
done
install -m 600 -o lafirma -g lafirma "$origen" firma.sqlite
systemctl start lafirma
systemctl is-active lafirma
exit
```

3. Verifica una foto, el recuento de consultas, los usuarios autorizados y el acceso al panel. Si aparece una activación inesperada, detén el servicio y comprueba la ruta y la copia antes de crear cuentas.

## Recuperación de acceso

Para el propietario autorizado del servidor. El panel admite un administrador inicial. Si olvidaste su contraseña, respalda la base y detén el servicio para cerrar todas las sesiones. El script exige exactamente una cuenta con rol admin y cambia únicamente su contraseña. No crea usuarios, no recibe la clave por argumento y muestra el nombre de la cuenta al terminar.

En Bash, desde una terminal privada, usa una contraseña nueva guardada en tu gestor. El texto no se muestra al escribir. Si hay error revisa la ruta y repite antes de reiniciar.

```bash
sudo systemctl stop lafirma
sudo -v
read -r -s -p "Nueva contraseña: " clave
echo
printf '%s' "$clave" | sudo -u lafirma /usr/bin/node /opt/lafirma/scripts/restablecer-admin.js /var/lib/lafirma/firma.sqlite
unset clave
sudo systemctl start lafirma
```

En PowerShell, desde la raíz de la instalación local con el servidor detenido, ejecuta lo siguiente. Sustituye la ruta si usas otra base.

```powershell
$anterior = $OutputEncoding
try {
  $OutputEncoding = [Text.UTF8Encoding]::new($false)
  $secreto = Read-Host 'Nueva contraseña' -AsSecureString
  [Net.NetworkCredential]::new('', $secreto).Password | node scripts/restablecer-admin.js .\firma.sqlite
} finally {
  $OutputEncoding = $anterior
  Remove-Variable secreto -ErrorAction SilentlyContinue
}
```

Reinicia el servidor, prueba el acceso y revisa las cuentas de asesor. Si sospechas una intrusión, aísla la instancia y revisa accesos y respaldos antes de reabrirla.

## Actualizaciones

1. Identifica la ruta real de la base, crea una copia verificada y registra el commit actual con `git rev-parse HEAD`. Revisa los cambios y migraciones. No despliegues sobre un directorio con modificaciones locales pendientes.
2. Para el despliegue de ejemplo, usa una ventana de mantenimiento. Ejecuta desde una cuenta de despliegue que pueda usar sudo. Elige un commit revisado.

```bash
cd /opt/lafirma
git status --short
git fetch origin
git log -1 origin/migracion/node-sqlite
sudo systemctl stop lafirma
git switch --detach COMMIT_REVISADO
npm ci --include=dev && npm test && npm run build && sudo systemctl start lafirma
sudo systemctl status lafirma --no-pager
```

3. Repite la comprobación de salida. Si falla, detén el servicio y vuelve al commit anterior. Reinstala dependencias y recompila. Cuando el esquema haya cambiado, restaura también el respaldo compatible antes de arrancar. Preserva cualquier cambio realizado desde ese respaldo para su conciliación.

## Diagnóstico

| Síntoma | Comprobación recomendada |
|---|---|
| No aparece activar.txt | Comprueba el directorio de trabajo del proceso y si ya existe una cuenta. `GET /api/admin/sesion` indica si la activación está abierta. |
| Reaparecen los 13 anuncios o pide crear admin tras reiniciar | Detén el proceso. Revisa DB_PATH, permisos y volumen persistente. Una ruta nueva inicializa otra base. |
| 401 o vuelve al login | La sesión vence a las ocho horas o al reiniciar. Comprueba cookies, dominio y HTTPS. |
| 403 | Revisa código, rol y origen de la solicitud. El panel y la API deben compartir origen. |
| 409, 413 o 415 al cargar | Revisa límite de 12 fotos, tamaño del archivo, límite del proxy y tipo admitido. |
| 429 | Espera a que termine la ventana. Se limitan los intentos fallidos de acceso a 12 por 15 minutos y las peticiones a consultas públicas a 30 por 10 minutos por IP. |
| 502 o página vacía | Usa `sudo journalctl -u lafirma -n 80 --no-pager`, revisa Node, puerto, permisos y `dist/index.html`. Reconstruye con `npm run build`. |
| EADDRINUSE | Identifica el proceso que ocupa el puerto. Mantén una sola instancia por base. |
| No llegan correos | Solo Asesoría envía notificaciones. Revisa el estado en Consultas, el destinatario y las variables SMTP. |
| Aviso experimental de SQLite | Node 24.13 puede emitirlo. Verifica si el proceso sigue activo y responde la API. |

## Referencia técnica

| Parámetro | Valor predeterminado | Uso |
|---|---|---|
| PORT | 3000 | Puerto HTTP sobre 127.0.0.1 |
| DB_PATH | firma.sqlite | Ruta relativa al directorio de trabajo o absoluta. Usa disco persistente. |
| PUBLIC_URL | http://127.0.0.1 más el puerto configurado | Origen público para enlaces canónicos, sitemap y vistas previas. |
| TRUST_LOCAL_PROXY | Desactivado | Con 1 confía en el proxy de loopback. |
| NODE_ENV | Sin definir | Usa production en el servicio. |
| BROWSER_CHANNEL | msedge | Canal instalado de Playwright. Admite chrome. |

Las variables las proporciona el proceso que inicia Node. No se carga automáticamente un archivo .env. La opción `:memory:` y TEST_CODE se reservan para pruebas efímeras.

| Comando | Resultado |
|---|---|
| `npm ci` | Instala las versiones del archivo de bloqueo. |
| `npm start` | Compila con Vite y después ejecuta Node. Requiere dependencias de desarrollo. |
| `npm run api` y `npm run dev` | En terminales separadas, API con recarga y frontend Vite con proxy a 3000. |
| `npm run build` | Genera dist/ para el navegador y dist-ssr/ para renderizar Vue en Node. Despliega ambos directorios de la misma compilación y reinicia Node. Solo dist/ debe servirse como archivos públicos. |
| `npm test` | Prueba API, activación, cookie HTTPS y recuperación en bases aisladas. |
| `npm run e2e` | Compila y prueba catálogo y panel en Edge en el puerto 3179. |
| `npm audit` | Consulta vulnerabilidades conocidas de dependencias. |

### Código y rutas

- [server.js](server.js) sirve el catálogo y usa [seo.js](seo.js) para servir HTML y metadatos públicos. [frontend](frontend) contiene las vistas Vue.
- [db.js](db.js) gestiona el esquema mediante `PRAGMA user_version`. [catalogo.json](catalogo.json) se usa solo al crear una base. Conserva los archivos históricos como referencia.
- [admin.js](admin.js) gestiona sesiones, permisos, fotos y operaciones privadas. Las sesiones y los límites están en memoria. No se comparte estado entre réplicas.
- Rutas públicas: `GET /api/propiedades`, `GET /api/fotos/:id` y `POST /api/consultas`. El formulario envía JSON con id numérico, nombre, correo, mensaje y teléfono opcional en el campo `telefono`.
- `POST /api/consultas/asesoria` recibe nombre, telefono, correo y mensaje obligatorios, sin inmueble asociado.
- Bajo `/api/admin` están sesión, activación, login, salida, consultas, asesores, propiedades, fotos y WhatsApp. Las escrituras del panel usan `X-Panel: 1` y las operaciones protegidas requieren la cookie de sesión. No incluyas claves o cookies en URLs.
- El repositorio excluye la base predeterminada, respaldos con sufijo .sqlite, activar.txt, dependencias y compilados. Si personalizas las rutas, mantén los datos privados fuera de Git.

## Asesoría y correo

Elige **Formulario de asesoría** como destino de una tarjeta de servicios o un botón de portada. La página `/asesoria` solicita nombre, teléfono, correo y comentario. El túnel de demostración solo permite ver el formulario. En móviles la barra del catálogo permanece fija hasta 1080 px de ancho.

Cada solicitud queda en **Consultas** antes de intentar el envío. La plantilla llega a la inmobiliaria y al responder se usa el correo del interesado. Configura las variables en el entorno del servicio Node y reinícialo. En local puedes usar un archivo privado `.env` y ejecutar `node --env-file=.env server.js`. Nunca publiques las credenciales.

```dotenv
SMTP_HOST=smtp.example.org
SMTP_PORT=587
SMTP_USER=usuario
SMTP_PASS=reemplazar
SMTP_FROM=web@example.org
ASESORIA_DESTINO=asesores@example.org
```

Usa el remitente autorizado por el proveedor. El puerto 587 requiere STARTTLS y 465 usa TLS directo. Si omites ASESORIA_DESTINO, se usa el correo público de **Sitio → Contacto**. Revisa que el destinatario esté autorizado para recibir datos personales.

Prueba con datos ficticios y actualiza **Consultas** para ver el resultado. «Aceptado por SMTP» indica aceptación por el servidor de correo. Confirma la recepción en el buzón. Si falta configuración o falla el envío, atiende la solicitud desde el panel. No hay reintentos automáticos.
