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
  aviso: [
    "Aviso público",
    "Catálogo histórico · Precios en MXN y disponibilidad sin verificar. Las ilustraciones y la portada son de referencia.",
  ],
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
  catalogo: "Catálogo",
  Venta: "Venta",
  Renta: "Renta",
  nosotros: "Nosotros",
  contacto: "Contacto",
};
export const imagenes = {
  portada: "Foto de portada",
  logo: "Logotipo",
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
export const inicial = {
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
      destino: "contacto",
    },
  ],
  articulos: [],
};
