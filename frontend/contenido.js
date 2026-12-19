import { apariencia } from "./tema.js";
export const campos = {
  marca: ["Nombre de la inmobiliaria", "La Firma"],
  lema: ["Texto bajo la marca", "Inmobiliaria"],
  inicio: ["Menú · inicio", "Inicio"],
  enlaceCatalogo: ["Menú · catálogo", "Propiedades"],
  enlaceNosotros: ["Menú · empresa", "Nosotros"],
  enlaceBlog: ["Menú · blog", "Blog"],
  enlaceContacto: ["Menú · contacto", "Contacto"],
  titulo: ["Título principal", "Encuentra tu hogar en Veracruz"],
  resumen: [
    "Texto de portada",
    "Casas y departamentos en venta y renta en Veracruz y Boca del Río.",
  ],
  primario: ["Primer botón", "Ver propiedades"],
  secundario: ["Segundo botón", "Conócenos"],
  especiales: ["Título de destacados", "Propiedades destacadas"],
  verTodas: ["Enlace al inventario", "Ver todas"],
  nosotros: ["Título de empresa", "Sobre La Firma"],
  historia: [
    "Presentación",
    "En La Firma te ayudamos a comparar zonas, precios y características para elegir dónde vivir en Veracruz. Cuéntanos qué buscas desde la ficha de la propiedad que te interesa.",
  ],
  blog: ["Título del blog", "Guías para tu búsqueda"],
  zona: ["Ubicación del catálogo", "Veracruz, México"],
  catalogo: ["Título del catálogo", "Explora propiedades"],
  aviso: ["Aviso público", ""],
  contacto: ["Título de contacto", "Hablemos de tu próxima propiedad"],
  pie: [
    "Texto de contacto",
    "Selecciona una propiedad y solicita informes desde su ficha.",
  ],
  direccion: ["Dirección pública", ""],
  telefono: ["Teléfono público", ""],
  correo: ["Correo público", ""],
};
export const destinos = {
  asesoria: "Formulario de asesoría",
  catalogo: "Catálogo",
  Venta: "Venta",
  Renta: "Renta",
  nosotros: "Nosotros",
  contacto: "Contacto",
};
export const imagenes = {
  portada: "Foto de portada",
  logo: "Logotipo",
  favicon: "Favicon personalizado",
  empresa: "Foto de la empresa",
};
export const redes = {
  Facebook: "facebook.com",
  Instagram: "instagram.com",
  TikTok: "tiktok.com",
  YouTube: "youtube.com",
  LinkedIn: "linkedin.com",
  X: "x.com",
};
export function perfilValido(url, host) {
  if (!url) return true;
  try {
    const u = new URL(url);
    return (
      url.length <= 500 &&
      u.protocol === "https:" &&
      !u.username &&
      !u.password &&
      !u.port &&
      (u.hostname === host || u.hostname.endsWith("." + host)) &&
      u.pathname.length > 1
    );
  } catch {
    return false;
  }
}
export function iconos(s) {
  const fuente = s.archivos[s.usarLogo ? "logo" : "favicon"];
  if (!fuente) return [];
  return [32, 180, 192].map((lado) => ({
    rel: lado === 180 ? "apple-touch-icon" : "icon",
    sizes: lado + "x" + lado,
    href: fuente.replace("?", "/" + lado + ".png?"),
  }));
}

export const inicial = {
  usarLogo: false,
  responsable: "",
  domicilioPrivacidad: "",
  correoPrivacidad: "",
  privacidad: `Datos y finalidad
Cuando solicitas informes, recibimos tu nombre, correo electrónico, teléfono si lo proporcionas, mensaje y referencia del inmueble. Registramos la fecha, el estado de tu solicitud y las notas de seguimiento. Usamos estos datos para responderte, coordinar visitas que solicites y dar seguimiento a tu búsqueda. No necesitamos datos sensibles, financieros ni documentos de identidad para atender una consulta inicial. Evita incluirlos en tu mensaje.

Acceso y conservación
El administrador y los asesores autorizados pueden consultar tus solicitudes. La información se guarda en la base de datos del sitio y puede formar parte de sus respaldos. Para conocer los plazos aplicables o solicitar la cancelación de tus datos, utiliza el canal de contacto indicado en este aviso.

Navegación y preferencias
El navegador guarda tus favoritos y tu preferencia de tema en este dispositivo. Puedes eliminarlos borrando los datos del sitio. El panel utiliza una cookie de sesión para las personas que inician sesión. El sitio puede contar visitas por día e inmueble y calcular el número de contactos distintos a partir de los correos recibidos. Los servicios de alojamiento y conexión pueden procesar información técnica como la dirección IP.

Servicios externos
Si abres WhatsApp, Google Maps o una red social, ese servicio puede recibir la dirección de la página, la ubicación del inmueble o el texto preparado para compartir. Su tratamiento de datos se rige por su propio aviso de privacidad. Revisa el mensaje antes de enviarlo.

Tus derechos y opciones
Puedes solicitar acceso a tus datos, su rectificación o cancelación, u oponerte a su tratamiento (derechos ARCO). También puedes solicitar que se limite su uso o divulgación y revocar tu consentimiento para tratamientos futuros cuando corresponda.

Para iniciar una solicitud, indica tu nombre, un medio de respuesta, los datos que deseas identificar y lo que solicitas. Si pides una corrección, especifica el cambio. Te indicaremos cómo acreditar tu identidad o representación y qué información adicional se necesita. No envíes identificaciones por el formulario de inmuebles.

Cambios al aviso
Publicaremos las modificaciones en esta misma página. Puedes consultar la versión vigente desde el pie de página.`,
  redes: Object.fromEntries(Object.keys(redes).map((k) => [k, ""])),
  ...Object.fromEntries(Object.entries(campos).map(([k, v]) => [k, v[1]])),
  ...apariencia,
  destino1: "catalogo",
  destino2: "nosotros",
  destacados: [1, 3],
  servicios: [
    {
      icono: "Casa",
      nombre: "Compra",
      texto: "Explora inmuebles en venta por zona y presupuesto.",
      destino: "Venta",
    },
    {
      icono: "Edificio",
      nombre: "Renta",
      texto: "Encuentra opciones para tu próxima mudanza.",
      destino: "Renta",
    },
    {
      icono: "Llave",
      nombre: "Asesoría",
      texto: "Resuelve tus dudas antes de elegir una propiedad.",
      destino: "asesoria",
    },
  ],
  articulos: [],
};
