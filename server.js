import { seo } from "./seo.js";
import { visitas } from "./actividad.js";
import { inicioTema } from "./inicio-tema.js";
import { createHash } from "node:crypto";
import { publico } from "./sitio.js";
import { panel, listar, foto, iniciarCodigo } from "./admin.js";

import { rateLimit } from "express-rate-limit";
import express from "express";
import helmet from "helmet";
import { z } from "zod";
import { fileURLToPath } from "node:url";
import { abrir } from "./db.js";

const consulta = z.strictObject({
  id: z.number().int().positive(),
  nombre: z.string().trim().min(1).max(120),
  correo: z.email().max(254),
  telefono: z
    .string()
    .trim()
    .max(30)
    .regex(/^[+() 0-9.-]*$/)
    .default(""),
  mensaje: z.string().trim().min(1).max(2000),
});

export function servidor(db, codigo, demo = false) {
  const app = express();
  if (process.env.TRUST_LOCAL_PROXY === "1") app.set("trust proxy", "loopback");
  app.use(
    helmet({
      strictTransportSecurity: false,
      contentSecurityPolicy: {
        directives: {
          "upgrade-insecure-requests": null,
          "script-src": [
            "'self'",
            "'sha256-" +
              createHash("sha256").update(inicioTema).digest("base64") +
              "'",
          ],
        },
      },
    }),
  );
  if (demo)
    app.use((req, res, next) => {
      res.set("X-Robots-Tag", "noindex, nofollow, noarchive");
      if (!["GET", "HEAD"].includes(req.method)) return res.sendStatus(405);
      if (
        !/^\/(?:privacidad|index\.html|veracruz\.webp|assets\/[\w.-]+|(?:venta|renta)\/[\w-]+|propiedades\/\d+|api\/(?:propiedades|sitio|fotos\/\d+|recursos\/(?:portada|empresa|(?:logo|favicon)(?:\/(?:32|180|192)\.png)?)))?$/.test(
          req.path,
        )
      )
        return res.sendStatus(404);
      next();
    });
  publico(app, db, demo);
  const json = express.json({ limit: "16kb" });
  app.use((req, res, next) =>
    ["/api/admin/sitio", "/api/admin/importar"].includes(req.path)
      ? next()
      : json(req, res, next),
  );
  if (!demo) app.use("/api/admin", panel(db, codigo));
  app.get("/api/propiedades", (req, res) => res.json(listar(db)));
  app.get("/api/fotos/:id", foto(db));
  app.use("/api/consultas", rateLimit({ windowMs: 600000, limit: 30 }));
  seo(app, db, demo);
  visitas(app, db);
  app.post("/api/consultas", (req, res) => {
    if (!req.is("application/json")) return res.sendStatus(415);
    const parsed = consulta.safeParse(req.body);
    if (!parsed.success)
      return res.status(400).json({
        error: "Revisa el correo, el teléfono y los campos obligatorios.",
      });
    const { id, nombre, correo, telefono, mensaje } = parsed.data;
    if (
      !db.prepare("SELECT id FROM propiedades WHERE activa=1 AND id=?").get(id)
    )
      return res.sendStatus(404);
    db.prepare(
      "INSERT INTO consultas(propiedad,nombre,correo,telefono,mensaje) VALUES(?,?,?,?,?)",
    ).run(id, nombre, correo, telefono, mensaje);
    res.sendStatus(201);
  });
  app.use(express.static(fileURLToPath(new URL("./dist/", import.meta.url))));
  app.use((err, req, res, next) => {
    const status = [400, 413, 415].includes(err.status) ? err.status : 500;
    if (status === 500) console.error(err.code || "Error interno");
    res.sendStatus(status);
  });
  return app;
}
if (import.meta.main) {
  const port = Number(process.env.PORT || 3000);
  const db = abrir(process.env.DB_PATH || "firma.sqlite");
  servidor(
    db,
    process.env.DB_PATH === ":memory:"
      ? process.env.TEST_CODE
      : iniciarCodigo(db),
  ).listen(port, "127.0.0.1", () => console.log("http://127.0.0.1:" + port));
}
