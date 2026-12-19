# La Firma

**[Manual de instalación, producción, administración y recuperación](MANUAL.md)**
· [Primer administrador](MANUAL.md#primer-administrador)
· [Respaldos y restauración](MANUAL.md#respaldos-y-restauración)

Catálogo local con Vue 3, Vite, Express y SQLite. Requiere Node.js 24.13 o superior.
En Node 24.13 el módulo integrado node:sqlite aún muestra una advertencia experimental.

## Inicio

Ejecuta `npm ci` y después `npm start`. Se compila el frontend y se abre el
servidor en http://127.0.0.1:3000. Para desarrollar con recarga automática,
ejecuta `npm run api` y `npm run dev` en terminales separadas en lugar de npm start.
Vite redirige /api al puerto 3000.

## Administración

Abre http://127.0.0.1:3000/admin. Para la primera cuenta, copia el código
local de `activar.txt`, elige un usuario y una contraseña de al menos 12
caracteres. Guarda las credenciales en un gestor de contraseñas. El archivo
se elimina al activar la cuenta. No hay recuperación automática. Las sesiones
duran ocho horas como máximo y terminan al reiniciar Node.

- En Propiedades guarda un borrador, añade hasta 12 fotos y publica desde el
  inventario. Se aceptan JPEG, PNG y WebP de hasta 8 MB y 40 megapíxeles.
  SQLite almacena las imágenes optimizadas. La primera es la portada.
  Archivar oculta la ficha y sus fotos, pero conserva el historial.
- En Ajustes configura el WhatsApp con prefijo internacional y solo dígitos.
  Google Maps usa la ubicación pública de cada ficha. Deja los campos vacíos
  para ocultar los enlaces.
- Los asesores pueden leer todas las consultas y cambiar estados y notas.
  El administrador puede crear y revocar sus accesos desde Ajustes.

## Estructura

- frontend/ contiene la interfaz Vue. Los filtros se aplican en memoria sobre 13 fichas.
  Los favoritos se guardan en localStorage por navegador y origen.
- server.js sirve dist/ y genera HTML con metadatos en /venta/titulo-ID y /renta/titulo-ID. Define PUBLIC_URL con el dominio HTTPS antes de desplegar.
  Expone GET /api/propiedades, GET /api/fotos/:id y POST /api/consultas.
  admin.js gestiona /api/admin, permisos, sesiones y transformación de fotos.
  Zod valida el JSON antes de guardar. Las consultas contienen datos personales.
- db.js crea firma.sqlite en el primer arranque usando catalogo.json, extraído de
  las páginas de venta y renta. Cambiar el JSON no modifica una base existente.
  DB_PATH permite elegir otro archivo. Para respaldar, detén el servidor y copia
  la base en una ubicación privada. Mantén los respaldos fuera del repositorio.
- Los HTML originales, PHP y scripts anteriores se conservan como referencia.

## Pruebas

Ejecuta `npm test` para probar la API y `npm run e2e` para compilar y ejecutar
Playwright en Microsoft Edge instalado. Ambas pruebas usan SQLite en memoria.
Para usar Chrome instalado, configura BROWSER_CHANNEL=chrome.

## Antes de publicar

Verificar precios, disponibilidad, tipos de renta, medidas repetidas de 10x10
y las 10 cocheras de Las Amapolas. Las Bajadas tiene precio por metro cuadrado.
Reemplazar ilustraciones por fotografías autorizadas. Configurar HTTPS, protección
contra spam y una política de privacidad y retención. El formulario guarda consultas
localmente sin enviar correo. Las consultas requieren una sesión del panel.
