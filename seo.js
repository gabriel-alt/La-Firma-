import { variables } from "./frontend/tema.js";
import { readFileSync } from "node:fs";
import { listar } from "./admin.js";
import { contenido } from "./sitio.js";
import { iconos } from "./frontend/contenido.js";
import { ruta, metadatos } from "./frontend/inmuebles.js";
const esc = (s) =>
  s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
export function seo(app, db, demo = false) {
  const origen = new URL(
    process.env.PUBLIC_URL || "http://127.0.0.1:" + (process.env.PORT || 3000),
  );
  if (
    !["http:", "https:"].includes(origen.protocol) ||
    origen.pathname !== "/" ||
    origen.username ||
    origen.password ||
    origen.search ||
    origen.hash
  )
    throw Error("PUBLIC_URL debe ser el origen del sitio");
  const base = origen.origin;
  app.get("/robots.txt", (req, res) =>
    res
      .type("text/plain")
      .send(
        "User-agent: *\nDisallow: /api/admin/\nSitemap: " +
          base +
          "/sitemap.xml\n",
      ),
  );
  app.get("/sitemap.xml", (req, res) => {
    const paths = ["/", "/asesoria", ...listar(db).map(ruta)];
    res
      .type("application/xml")
      .send(
        '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
          paths
            .map((path) => "<url><loc>" + esc(base + path) + "</loc></url>")
            .join("") +
          "</urlset>",
      );
  });
  app.get(
    [
      "/",
      "/index.html",
      "/admin",
      "/privacidad",
      "/asesoria",
      "/propiedades/:id",
      "/venta/:slug",
      "/renta/:slug",
    ],
    async (req, res) => {
      if (req.path === "/index.html") return res.redirect(301, "/");
      let html = readFileSync(
        new URL("./dist/index.html", import.meta.url),
        "utf8",
      );
      const s = contenido(db);
      const enlaces = iconos(s)
        .map(
          ({ rel, sizes, href }) =>
            `<link rel="${rel}" type="image/png" sizes="${sizes}" href="${esc(href)}">`,
        )
        .join("\n");
      html = html.replace("</head>", () => enlaces + "</head>");
      const estilo = Object.entries(variables(s))
        .map(([k, v]) => k + ":" + v)
        .join(";");
      html = html.replace(
        '<html lang="es-MX">',
        () =>
          '<html lang="es-MX" data-modo="' +
          esc(s.modo) +
          '" style="' +
          esc(estilo) +
          '">',
      );
      if (req.path.startsWith("/admin"))
        return res.set("X-Robots-Tag", "noindex").send(html);
      if (req.path === "/privacidad" || req.path === "/asesoria") {
        const { render } = await import("./dist-ssr/entrada-servidor.js");
        const asesoria = req.path === "/asesoria";
        const inicio = {
          privacidad: !asesoria,
          asesoria,
          sitio: { ...s, demo },
        };
        const aviso = await render(inicio);
        const estado = JSON.stringify(inicio).replaceAll("<", "\\u003c");
        return res.send(
          html
            .replace(
              /<title>.*?<\/title>/,
              () =>
                "<title>" +
                (asesoria ? "Asesoría" : "Aviso de privacidad") +
                " · " +
                esc(s.marca) +
                "</title>",
            )
            .replace(
              '<div id="app"></div>',
              () =>
                '<div id="app">' +
                aviso +
                '</div><script type="application/json" id="estado-inicial">' +
                estado +
                "</script>",
            ),
        );
      }
      const lista = listar(db);
      const id = req.params.id || req.params.slug?.match(/-(\d+)$/)?.[1];
      const p = lista.find((i) => String(i.id) === id);
      if (req.path !== "/") {
        if (!p) return res.sendStatus(404);
        if (req.path !== ruta(p)) return res.redirect(301, ruta(p));
      }
      const host = req.hostname;
      const publico =
        demo &&
        /^[a-z0-9-]+\.(trycloudflare\.com|ngrok-free\.app|ngrok-free\.dev)$/i.test(
          host,
        )
          ? "https://" + host
          : base;
      const { url, titulo, descripcion, imagen, datos } = metadatos(
        s,
        p,
        publico,
      );
      const tags = `<title>${esc(titulo)}</title>
 <link rel="canonical" href="${esc(url)}">
 <meta name="description" content="${esc(descripcion)}">
 <meta property="og:locale" content="es_MX">
 <meta property="og:type" content="website">
 <meta property="og:site_name" content="${esc(s.marca)}">
 <meta property="og:title" content="${esc(titulo)}">
 <meta property="og:description" content="${esc(descripcion)}">
 <meta property="og:url" content="${esc(url)}">
 <meta property="og:image" content="${esc(imagen)}">
 <meta name="twitter:card" content="summary_large_image">
 <meta name="twitter:title" content="${esc(titulo)}">
 <meta name="twitter:description" content="${esc(descripcion)}">
 <meta name="twitter:image" content="${esc(imagen)}">
 <script type="application/ld+json">${JSON.stringify(datos).replaceAll("<", "\\u003c")}</script>`;
      const { render } = await import("./dist-ssr/entrada-servidor.js");
      const inicio = {
        sitio: { ...s, demo },
        lista,
        id: p?.id,
        origen: publico,
      };
      const body = await render(inicio);
      const estado = JSON.stringify(inicio).replaceAll("<", "\\u003c");
      const portada = p?.fotos.length
        ? "/api/fotos/" + p.fotos[0]
        : s.archivos.portada || "/veracruz.webp";
      html = html
        .replace(
          /<title>.*?<\/title>/,
          () =>
            tags +
            '<link rel="preload" as="image" href="' +
            esc(portada) +
            '">',
        )
        .replace(
          '<div id="app"></div>',
          () =>
            '<div id="app">' +
            body +
            '</div><script type="application/json" id="estado-inicial">' +
            estado +
            "</script>",
        );
      res.send(html);
    },
  );
}
