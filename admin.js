import { gestion, registrar } from "./actividad.js";
import { estados } from "./frontend/inmuebles.js";
import { editor } from "./sitio.js";
import express from "express";
import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { readFileSync, writeFileSync, existsSync, unlinkSync } from "node:fs";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import sharp from "sharp";

const token = () => randomBytes(24).toString("hex");
const derivar = promisify(scrypt);
const texto = (n) => z.string().trim().min(1).max(n);
const cuenta = z.object({
  nombre: texto(50),
  clave: z.string().min(12).max(128),
});
const cantidad = z.number().int().min(0).max(999);
const propiedad = z.object({
  titulo: texto(140),
  tipo: texto(50),
  operacion: z.enum(["Venta", "Renta"]),
  precio: z.number().int().positive(),
  unidad: z.enum(["total", "m²"]),
  descripcion: texto(3000),
  ubicacion: z.string().trim().max(250),
  recamaras: cantidad,
  banos: cantidad,
  disponibilidad: z
    .enum([...estados, "Sin verificar"])
    .default("Sin verificar"),
  superficie: z.number().positive().max(1e9).nullable().default(null),
  asesor: texto(50).nullable().default(null),
});
const seguimiento = z.object({
  estado: z.enum(["Nueva", "Contactada", "Visita", "Cerrada"]),
  notas: z.string().max(2500),
});
const validar = (schema) => (req, res, next) => {
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.sendStatus(400);
  req.body = parsed.data;
  next();
};

export function iniciarCodigo(db) {
  if (db.prepare("SELECT 1 FROM usuarios").get()) return;
  if (!existsSync("activar.txt"))
    writeFileSync("activar.txt", token(), { flag: "wx", mode: 0o600 });
  return readFileSync("activar.txt", "utf8").trim();
}

export function panel(db, codigo) {
  const api = express.Router();
  const sesiones = new Map();
  const limite = rateLimit({
    windowMs: 15 * 60000,
    limit: 12,
    skipSuccessfulRequests: true,
  });
  const usuario = (nombre) =>
    db.prepare("SELECT * FROM usuarios WHERE nombre=?").get(nombre);
  async function crear({ nombre, clave }, rol) {
    const sal = token();
    const hash = await derivar(clave, sal, 64);
    return db
      .prepare("INSERT OR IGNORE INTO usuarios VALUES(?,?,?,?)")
      .run(nombre, rol, sal, hash).changes;
  }
  api.use((req, res, next) => {
    res.set("Cache-Control", "no-store");
    if (
      req.method !== "GET" &&
      (req.get("X-Panel") !== "1" || req.get("Sec-Fetch-Site") === "cross-site")
    )
      return res.sendStatus(403);
    const id = req.headers.cookie?.match(
      /(?:^|;\s*)firma=([a-f0-9]{48})/u,
    )?.[1];
    for (const [k, s] of sesiones)
      if (s.expira <= Date.now()) sesiones.delete(k);
    req.sesion = sesiones.get(id);
    req.sid = id;
    next();
  });
  api.get("/sesion", (req, res) =>
    res.json({ activar: !!codigo, usuario: req.sesion }),
  );
  api.post(
    "/activar",
    limite,
    validar(cuenta.extend({ codigo: texto(100) })),
    async (req, res) => {
      if (!codigo || req.body.codigo !== codigo) return res.sendStatus(403);
      const anterior = codigo;
      codigo = null;
      try {
        await crear(req.body, "admin");
      } catch (e) {
        codigo = anterior;
        throw e;
      }
      if (
        existsSync("activar.txt") &&
        readFileSync("activar.txt", "utf8").trim() === anterior
      )
        unlinkSync("activar.txt");
      res.sendStatus(201);
    },
  );
  api.post("/login", limite, validar(cuenta), async (req, res) => {
    const u = usuario(req.body.nombre);
    const hash = await derivar(req.body.clave, u?.sal || token(), 64);
    if (
      !u ||
      usuario(u.nombre)?.sal !== u.sal ||
      !timingSafeEqual(hash, u.hash)
    )
      return res.sendStatus(401);
    const id = token(),
      maxAge = 8 * 3600000;
    sesiones.delete(req.sid);
    sesiones.set(id, {
      nombre: u.nombre,
      rol: u.rol,
      expira: Date.now() + maxAge,
    });
    res
      .cookie("firma", id, {
        httpOnly: true,
        sameSite: "strict",
        secure: req.secure,
        maxAge,
        path: "/api/admin",
      })
      .sendStatus(204);
  });
  api.use((req, res, next) => (req.sesion ? next() : res.sendStatus(401)));
  api.post("/salir", (req, res) => {
    sesiones.delete(req.sid);
    res.clearCookie("firma", { path: "/api/admin" }).sendStatus(204);
  });
  api.get("/consultas", (req, res) =>
    res.json(
      db
        .prepare(
          "SELECT c.*,coalesce(p.titulo,'Asesoría') AS titulo FROM consultas c LEFT JOIN propiedades p ON p.id=c.propiedad ORDER BY c.id DESC",
        )
        .all(),
    ),
  );
  api.put("/consultas/:id", validar(seguimiento), (req, res) => {
    const { estado, notas } = req.body;
    res.sendStatus(
      db
        .prepare("UPDATE consultas SET estado=?,notas=? WHERE id=?")
        .run(estado, notas, req.params.id).changes
        ? 204
        : 404,
    );
  });
  api.use((req, res, next) =>
    req.sesion.rol === "admin" ? next() : res.sendStatus(403),
  );
  editor(api, db);
  gestion(api, db);
  function validarAsesor(req, res, next) {
    if (
      req.body.asesor &&
      !db
        .prepare("SELECT 1 FROM usuarios WHERE rol='asesor' AND nombre=?")
        .get(req.body.asesor)
    )
      return res.sendStatus(400);
    next();
  }
  api.post("/asesores", validar(cuenta), async (req, res) =>
    res.sendStatus((await crear(req.body, "asesor")) ? 201 : 409),
  );
  api.get("/asesores", (req, res) =>
    res.json(
      db.prepare("SELECT nombre FROM usuarios WHERE rol='asesor'").all(),
    ),
  );
  api.delete("/asesores/:nombre", (req, res) => {
    db.prepare("DELETE FROM usuarios WHERE nombre=? AND rol='asesor'").run(
      req.params.nombre,
    );
    for (const [id, s] of sesiones)
      if (s.nombre === req.params.nombre && s.rol === "asesor")
        sesiones.delete(id);
    res.sendStatus(204);
  });
  api.put(
    "/whatsapp",
    validar(z.object({ numero: z.string().regex(/^(?:[1-9]\d{7,14})?$/) })),
    (req, res) => {
      db.prepare("UPDATE ajustes SET whatsapp=? WHERE id=1").run(
        req.body.numero,
      );
      res.sendStatus(204);
    },
  );
  api.get("/propiedades", (req, res) => res.json(listar(db, true)));
  const insertar = db.prepare(
    "INSERT INTO propiedades(titulo,tipo,operacion,precio,unidad,descripcion,ubicacion,recamaras,banos,disponibilidad,superficie,asesor,activa) VALUES($titulo,$tipo,$operacion,$precio,$unidad,$descripcion,$ubicacion,$recamaras,$banos,$disponibilidad,$superficie,$asesor,0)",
  );
  api.post("/importar", express.json({ limit: "1mb" }), (req, res) => {
    const valid = z
      .array(propiedad.omit({ asesor: true }))
      .min(1)
      .max(100)
      .safeParse(req.body);
    if (!valid.success) {
      const [fila, campo] = valid.error.issues[0].path;
      return res.status(400).json({
        error:
          typeof fila === "number"
            ? "Fila " +
              (fila + 2) +
              ": revisa " +
              campo +
              ". No se importaron registros."
            : "Se requieren de 1 a 100 filas.",
      });
    }
    db.exec("BEGIN");
    try {
      for (const p of valid.data) {
        const result = insertar.run({ ...p, asesor: null });
        registrar(
          db,
          req,
          result.lastInsertRowid,
          "Importó un borrador desde Excel",
        );
      }
      db.exec("COMMIT");
    } catch (e) {
      db.exec("ROLLBACK");
      throw e;
    }
    res.sendStatus(201);
  });
  api.post("/propiedades", validar(propiedad), validarAsesor, (req, res) => {
    const result = insertar.run(req.body);
    registrar(db, req, result.lastInsertRowid, "Creó el borrador");
    res.status(201).json({ id: result.lastInsertRowid });
  });
  api.put("/propiedades/:id", validar(propiedad), validarAsesor, (req, res) => {
    const result = db
      .prepare(
        "UPDATE propiedades SET titulo=$titulo,tipo=$tipo,operacion=$operacion,precio=$precio,unidad=$unidad,descripcion=$descripcion,ubicacion=$ubicacion,recamaras=$recamaras,banos=$banos,disponibilidad=$disponibilidad,superficie=$superficie,asesor=$asesor WHERE id=$id",
      )
      .run({ ...req.body, id: req.params.id });
    if (result.changes)
      registrar(
        db,
        req,
        req.params.id,
        "Editó la ficha · " + req.body.disponibilidad,
      );
    res.sendStatus(result.changes ? 204 : 404);
  });
  api.put(
    "/propiedades/:id/estado",
    validar(z.object({ activa: z.boolean() })),
    (req, res) => {
      const id = req.params.id;
      if (
        !db
          .prepare("UPDATE propiedades SET activa=? WHERE id=?")
          .run(Number(req.body.activa), id).changes
      )
        return res.sendStatus(404);
      registrar(
        db,
        req,
        id,
        req.body.activa ? "Publicó la ficha" : "Archivó la ficha",
      );
      res.sendStatus(204);
    },
  );
  api.post(
    "/propiedades/:id/fotos",
    express.raw({
      type: ["image/jpeg", "image/png", "image/webp"],
      limit: "8mb",
    }),
    async (req, res) => {
      if (!Buffer.isBuffer(req.body)) return res.sendStatus(415);
      let foto;
      try {
        const img = sharp(req.body, { limitInputPixels: 40000000 });
        if (!["jpeg", "png", "webp"].includes((await img.metadata()).format))
          return res.sendStatus(415);
        foto = await img
          .rotate()
          .resize(1600, 1200, { fit: "inside", withoutEnlargement: true })
          .webp({ quality: 82 })
          .toBuffer();
      } catch {
        return res.sendStatus(400);
      }
      const id = req.params.id;
      if (!db.prepare("SELECT 1 FROM propiedades WHERE id=?").get(id))
        return res.sendStatus(404);
      if (
        db.prepare("SELECT count(*) n FROM fotos WHERE propiedad=?").get(id)
          .n >= 12
      )
        return res.sendStatus(409);
      db.prepare(
        "INSERT INTO fotos(propiedad,datos,orden) VALUES(?,?,(SELECT coalesce(max(orden),0)+1 FROM fotos))",
      ).run(id, foto);
      registrar(db, req, id, "Añadió una foto");
      res.sendStatus(201);
    },
  );
  api.delete("/fotos/:id", (req, res) => {
    const f = db
      .prepare("DELETE FROM fotos WHERE id=? RETURNING propiedad")
      .get(req.params.id);
    if (!f) return res.sendStatus(404);
    registrar(db, req, f.propiedad, "Eliminó una foto");
    res.sendStatus(204);
  });
  api.get("/fotos/:id", foto(db, true));
  return api;
}
export function foto(db, privada = false) {
  return (req, res) => {
    const row = db
      .prepare(
        "SELECT datos FROM fotos f JOIN propiedades p ON f.propiedad=p.id WHERE f.id=? AND (p.activa=1 OR ?)",
      )
      .get(req.params.id, Number(privada));
    if (!row) return res.sendStatus(404);
    res.type("webp").send(Buffer.from(row.datos));
  };
}
export function listar(db, privada = false) {
  return db
    .prepare(
      `SELECT id,operacion,tipo,titulo,descripcion,precio,unidad,recamaras,banos,ubicacion,activa,superficie,disponibilidad,${privada ? "asesor," : ""}
 (SELECT whatsapp FROM ajustes WHERE id=1) whatsapp,
 (SELECT json_group_array(f.id ORDER BY f.orden,f.id) FROM fotos f WHERE f.propiedad=p.id) fotos
 FROM propiedades p WHERE activa=1 OR ? ORDER BY id DESC`,
    )
    .all(Number(privada))
    .map((p) => ({
      ...p,
      disponibilidad:
        !privada && p.disponibilidad === "Sin verificar"
          ? null
          : p.disponibilidad,
      fotos: JSON.parse(p.fotos),
    }));
}
