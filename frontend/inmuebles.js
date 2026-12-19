export const estados = ["Disponible", "Apartada", "Vendida", "Rentada"];
export function ruta(p) {
  const slug = p.titulo
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return (
    "/" + p.operacion.toLowerCase() + "/" + (slug || "propiedad") + "-" + p.id
  );
}
export const precio = (p) =>
  new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
    maximumFractionDigits: 0,
  }).format(p.precio) + (p.unidad === "total" ? "" : " / m²");
export const nombre = (p) =>
  p.titulo + " · " + p.operacion + " · " + precio(p) + " MXN";
export function metadatos(s, p, base) {
  const url = base + (p ? ruta(p) : "/");
  const titulo = (p ? nombre(p) : s.titulo) + " · " + s.marca;
  const descripcion = p
    ? [p.disponibilidad, p.ubicacion, p.descripcion]
        .filter(Boolean)
        .join(" · ")
        .slice(0, 180)
    : s.resumen;
  const imagen =
    base +
    (p?.fotos.length
      ? "/api/fotos/" + p.fotos[0]
      : s.archivos.portada || "/veracruz.webp");
  const datos = {
    "@context": "https://schema.org",
    "@type": p ? "RealEstateListing" : "RealEstateAgent",
    name: p ? p.titulo : s.marca,
    description: descripcion,
    url,
    image: imagen,
  };
  if (p) {
    datos.mainEntity = {
      "@type":
        p.tipo === "Casa"
          ? "House"
          : p.tipo === "Departamento"
            ? "Apartment"
            : "Place",
      name: p.titulo,
    };
    if (p.superficie)
      datos.mainEntity.floorSize = {
        "@type": "QuantitativeValue",
        value: p.superficie,
        unitCode: "MTK",
      };
    if (p.disponibilidad === "Disponible" && p.unidad === "total")
      datos.offers = {
        "@type": "Offer",
        price: p.precio,
        priceCurrency: "MXN",
        url,
      };
  }

  return { url, titulo, descripcion, imagen, datos };
}
