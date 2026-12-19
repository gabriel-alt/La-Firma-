import {
  apariencia,
  fuentes,
  radios,
  modos,
  luminancia,
} from "./frontend/tema.js";
import { z } from "zod";
import sharp from "sharp";
import express from "express";
import {
  campos,
  destinos,
  imagenes,
  inicial,
  redes,
  perfilValido,
} from "./frontend/contenido.js";
const texto = (n) => z.string().trim().min(1).max(n);
const destino = z.enum(Object.keys(destinos));
const hex = z.string().regex(/^#[a-f0-9]{6}$/i);
const schema = z.object({
  usarLogo: z.boolean().default(false),
  responsable: z.string().trim().max(180).default(""),
  domicilioPrivacidad: z.string().trim().max(350).default(""),
  correoPrivacidad: z.union([z.email().max(150), z.literal("")]).default(""),
  privacidad: texto(10000).default(inicial.privacidad),
  principal: hex.default(apariencia.principal),
  claro: hex.refine((v) => luminancia(v) >= 0.65).default(apariencia.claro),
  oscuro: hex.refine((v) => luminancia(v) <= 0.09).default(apariencia.oscuro),
  modo: z.enum(Object.keys(modos)).default(apariencia.modo),
  fuente: z.enum(Object.keys(fuentes)).default(apariencia.fuente),
  bordes: z.enum(Object.keys(radios)).default(apariencia.bordes),
  redes: z
    .object(
      Object.fromEntries(
        Object.entries(redes).map(([nombre, host]) => [
          nombre,
          z
            .string()
            .trim()
            .refine((url) => perfilValido(url, host))
            .default(""),
        ]),
      ),
    )
    .default(inicial.redes),
  ...Object.fromEntries(
    Object.keys(campos).map((k) => [k, texto(k === "historia" ? 1800 : 220)]),
  ),
  aviso: z.string().trim().max(500),
  telefono: z
    .string()
    .trim()
    .regex(/^[+() 0-9.-]{0,30}$/),
  correo: z.union([z.email().max(150), z.literal("")]),
  direccion: z.string().trim().max(250),
  color: z.string().regex(/^#[a-f0-9]{6}$/i),
  destino1: destino,
  destino2: destino,
  destacados: z.array(z.number().int().positive()).max(6),
  servicios: z
    .array(
      z.object({
        icono: z.enum([
          "Casa",
          "Edificio",
          "Llave",
          "Mapa",
          "Estrella",
          "Olas",
        ]),
        nombre: texto(60),
        texto: texto(160),
        destino,
      }),
    )
    .max(6),
  articulos: z
    .array(z.object({ titulo: texto(100), texto: texto(3000) }))
    .max(10),
});
export function contenido(db) {
  const row = db.prepare("SELECT datos FROM sitio WHERE id=1").get();
  const archivos = Object.fromEntries(
    db
      .prepare("SELECT nombre,version FROM recursos")
      .all()
      .map((r) => [r.nombre, "/api/recursos/" + r.nombre + "?v=" + r.version]),
  );
  return {
    ...inicial,
    ...(row ? JSON.parse(row.datos) : {}),
    archivos,
    whatsapp: db.prepare("SELECT whatsapp FROM ajustes WHERE id=1").get()
      .whatsapp,
  };
}
export function publico(app, db, demo = false) {
  const iconos = new Map();
  app.get("/api/recursos/:nombre/:lado.png", async (req, res) => {
    const { nombre, lado } = req.params;
    if (
      !["logo", "favicon"].includes(nombre) ||
      !["32", "180", "192"].includes(lado)
    )
      return res.sendStatus(404);
    const r = db
      .prepare("SELECT version, foto FROM recursos WHERE nombre=?")
      .get(nombre);
    if (!r) return res.sendStatus(404);
    const clave = nombre + lado;
    let icono = iconos.get(clave);
    if (icono?.version !== r.version) {
      const png = await sharp(Buffer.from(r.foto))
        .resize(Number(lado), Number(lado), {
          fit: "contain",
          background: "#00000000",
        })
        .png()
        .toBuffer();
      icono = { version: r.version, png };
      iconos.set(clave, icono);
    }
    res.type("png").send(icono.png);
  });
  app.get("/api/sitio", (req, res) => res.json({ ...contenido(db), demo }));
  app.get("/api/recursos/:nombre", (req, res) => {
    const r = db
      .prepare("SELECT foto FROM recursos WHERE nombre=?")
      .get(req.params.nombre);
    if (!r) return res.sendStatus(404);
    res.type("webp").send(Buffer.from(r.foto));
  });
}
export function editor(api, db) {
  api.put("/sitio", express.json({ limit: "180kb" }), (req, res) => {
    const valid = schema.safeParse(req.body);
    if (!valid.success)
      return res
        .status(400)
        .json({ campo: valid.error.issues[0].path.join(".") });
    db.prepare("INSERT OR REPLACE INTO sitio VALUES(1,?)").run(
      JSON.stringify(valid.data),
    );
    res.sendStatus(204);
  });
  api.put(
    "/recursos/:nombre",
    express.raw({
      type: ["image/png", "image/jpeg", "image/webp"],
      limit: "8mb",
    }),
    async (req, res) => {
      const nombre = req.params.nombre;
      if (!Object.hasOwn(imagenes, nombre) || !Buffer.isBuffer(req.body))
        return res.sendStatus(400);
      let foto;
      try {
        const img = sharp(req.body, { limitInputPixels: 40000000 });
        if (!["png", "jpeg", "webp"].includes((await img.metadata()).format))
          return res.sendStatus(415);
        foto = await img
          .rotate()
          .resize({
            width: nombre === "favicon" ? 512 : nombre === "logo" ? 640 : 2200,
            height: nombre === "favicon" ? 512 : 1500,
            fit: "inside",
            withoutEnlargement: true,
          })
          .webp({ quality: 87, lossless: nombre === "favicon" })
          .toBuffer();
      } catch {
        return res.sendStatus(400);
      }
      db.prepare("INSERT OR REPLACE INTO recursos VALUES(?,?,?)").run(
        nombre,
        Date.now(),
        foto,
      );
      res.sendStatus(204);
    },
  );
  api.delete("/recursos/:nombre", (req, res) => {
    db.prepare("DELETE FROM recursos WHERE nombre=?").run(req.params.nombre);
    res.sendStatus(204);
  });
}
