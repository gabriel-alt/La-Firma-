import { rateLimit } from "express-rate-limit";
export function visitas(app, db) {
  app.post(
    "/api/vistas/:id",
    rateLimit({ limit: 90, windowMs: 60000 }),
    (req, res) => {
      if (req.get("X-Catalogo") !== "1") return res.sendStatus(400);
      const id = Number(req.params.id);
      if (
        !Number.isSafeInteger(id) ||
        id < 0 ||
        (id &&
          !db
            .prepare("SELECT 1 FROM propiedades WHERE id=? AND activa=1")
            .get(id))
      )
        return res.sendStatus(404);
      db.prepare(
        `INSERT INTO vistas VALUES(date('now'),?,1)
 ON CONFLICT(dia,propiedad) DO UPDATE SET total=total+1`,
      ).run(id);
      res.sendStatus(204);
    },
  );
}
export function gestion(api, db) {
  api.get("/resumen", (req, res) => {
    const dias = Number(req.query.dias) === 7 ? 7 : 30;
    const desde = "-" + (dias - 1) + " days";
    const serie = db
      .prepare(
        `WITH RECURSIVE calendario(dia) AS (SELECT date('now',?) UNION ALL SELECT date(dia,'+1 day') FROM calendario WHERE dia<date('now'))
 SELECT dia,coalesce((SELECT sum(total) FROM vistas WHERE vistas.dia=calendario.dia),0) vistas,
 (SELECT count(*) FROM consultas WHERE date(fecha)=dia) consultas FROM calendario`,
      )
      .all(desde);
    const ranking = db
      .prepare(
        `SELECT p.id,p.titulo,p.activa,
 coalesce((SELECT sum(total) FROM vistas WHERE propiedad=p.id AND dia>=date('now',?)),0) vistas,
 (SELECT count(*) FROM consultas WHERE propiedad=p.id AND fecha>=date('now',?)) consultas
 FROM propiedades p ORDER BY vistas DESC, consultas DESC LIMIT 5`,
      )
      .all(desde, desde)
      .filter((p) => p.vistas || p.consultas);
    const { contactos } = db
      .prepare(
        "SELECT count(distinct lower(correo)) contactos FROM consultas WHERE fecha>=date('now',?)",
      )
      .get(desde);
    res.json({ serie, ranking, contactos });
  });
  api.get("/propiedades/:id/historial", (req, res) =>
    res.json(
      db
        .prepare(
          "SELECT fecha,autor,accion FROM historial WHERE propiedad=? ORDER BY id DESC LIMIT 50",
        )
        .all(req.params.id),
    ),
  );
  api.put("/propiedades/:id/orden", (req, res) => {
    const ids = req.body?.fotos;
    const id = req.params.id;
    const actuales = db
      .prepare("SELECT id FROM fotos WHERE propiedad=?")
      .all(id)
      .map((f) => f.id);
    if (
      !Array.isArray(ids) ||
      !ids.length ||
      ids.length !== actuales.length ||
      new Set(ids).size !== ids.length ||
      ids.some((v) => !actuales.includes(v))
    )
      return res.sendStatus(400);
    const mover = db.prepare(
      "UPDATE fotos SET orden=? WHERE id=? AND propiedad=?",
    );
    db.exec("BEGIN");
    try {
      ids.forEach((foto, i) => mover.run(i, foto, id));
      registrar(db, req, id, "Reordenó las fotos");
      db.exec("COMMIT");
    } catch (err) {
      db.exec("ROLLBACK");
      throw err;
    }
    res.sendStatus(204);
  });
}
export function registrar(db, req, id, accion) {
  db.prepare("INSERT INTO historial(propiedad,autor,accion) VALUES(?,?,?)").run(
    id,
    req.sesion.nombre,
    accion,
  );
}
