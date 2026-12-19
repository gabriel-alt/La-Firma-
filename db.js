import catalogo from "./catalogo.json" with { type: "json" };
import { DatabaseSync } from "node:sqlite";
export const versionActual = 6;
export function abrir(path) {
  const db = new DatabaseSync(path);
  try {
    const version = db.prepare("PRAGMA user_version").get().user_version;
    if (version > versionActual) throw Error("Versión incompatible");
    if (!version) {
      db.exec(`BEGIN;
    CREATE TABLE propiedades (
      id INTEGER PRIMARY KEY, operacion TEXT NOT NULL, tipo TEXT NOT NULL,
      titulo TEXT NOT NULL, precio INTEGER NOT NULL, unidad TEXT NOT NULL,
      descripcion TEXT NOT NULL, recamaras INTEGER, banos INTEGER,
      cocheras INTEGER, medidas TEXT
    ) STRICT;
    CREATE TABLE consultas (
      id INTEGER PRIMARY KEY, propiedad INTEGER NOT NULL REFERENCES propiedades(id),
      nombre TEXT NOT NULL, correo TEXT NOT NULL, telefono TEXT NOT NULL,
      mensaje TEXT NOT NULL, fecha TEXT DEFAULT CURRENT_TIMESTAMP
    ) STRICT;`);
      const insertar = db.prepare(
        "INSERT INTO propiedades(id,operacion,tipo,titulo,precio,unidad,descripcion,recamaras,banos,cocheras,medidas) VALUES($id,$operacion,$tipo,$titulo,$precio,$unidad,$descripcion,$recamaras,$banos,$cocheras,$medidas)",
      );
      for (const item of catalogo) insertar.run(item);
      db.exec("PRAGMA user_version = 1; COMMIT");
    }
    if (version < 2)
      db.exec(`BEGIN;
ALTER TABLE propiedades ADD COLUMN activa INTEGER NOT NULL DEFAULT 1;
ALTER TABLE propiedades ADD COLUMN ubicacion TEXT NOT NULL DEFAULT '';
ALTER TABLE consultas ADD COLUMN estado TEXT NOT NULL DEFAULT 'Nueva';
ALTER TABLE consultas ADD COLUMN notas TEXT NOT NULL DEFAULT '';
CREATE TABLE usuarios (nombre TEXT PRIMARY KEY, rol TEXT NOT NULL CHECK(rol IN ('admin','asesor')), sal TEXT NOT NULL, hash BLOB NOT NULL) STRICT;
CREATE TABLE fotos(id INTEGER PRIMARY KEY AUTOINCREMENT, propiedad INTEGER NOT NULL REFERENCES propiedades(id), datos BLOB NOT NULL) STRICT;
CREATE INDEX por_propiedad ON fotos(propiedad);
CREATE TABLE ajustes(id INTEGER PRIMARY KEY, whatsapp TEXT NOT NULL DEFAULT '') STRICT;
INSERT INTO ajustes VALUES(1,'');
PRAGMA user_version=2; COMMIT;`);
    if (version < 3)
      db.exec(
        `BEGIN; CREATE TABLE sitio(id INTEGER PRIMARY KEY, datos TEXT NOT NULL) STRICT; CREATE TABLE recursos(nombre TEXT PRIMARY KEY,version INTEGER NOT NULL,foto BLOB NOT NULL) STRICT; PRAGMA user_version=3; COMMIT;`,
      );
    if (version < 4)
      db.exec(`BEGIN;
ALTER TABLE propiedades ADD COLUMN disponibilidad TEXT NOT NULL DEFAULT 'Sin verificar';
ALTER TABLE propiedades ADD COLUMN superficie REAL;
ALTER TABLE propiedades ADD COLUMN asesor TEXT REFERENCES usuarios(nombre) ON DELETE SET NULL;
ALTER TABLE fotos ADD COLUMN orden INTEGER NOT NULL DEFAULT 0;
UPDATE fotos SET orden=id;
CREATE TABLE vistas(dia TEXT, propiedad INTEGER,total INTEGER NOT NULL,PRIMARY KEY(dia,propiedad)) STRICT;
CREATE TABLE historial(id INTEGER PRIMARY KEY,propiedad INTEGER REFERENCES propiedades(id),fecha TEXT DEFAULT CURRENT_TIMESTAMP,autor TEXT,accion TEXT) STRICT;
CREATE INDEX historial_inmueble ON historial(propiedad,id);
CREATE INDEX consultas_propiedad ON consultas(propiedad,fecha);
PRAGMA user_version=4; COMMIT;`);
    if (version < 5) {
      // Retirar únicamente el aviso original, sin sobrescribir textos del administrador.
      db.exec("BEGIN");
      db.prepare(
        "UPDATE sitio SET datos=json_set(datos, '$.aviso', '') WHERE id=1 AND json_extract(datos, '$.aviso')=?",
      ).run(
        "Catálogo histórico · Precios en MXN y disponibilidad sin verificar. Las ilustraciones y la portada son de referencia.",
      );
      db.exec("PRAGMA user_version=5; COMMIT");
    }
    if (version < 6) {
      db.exec(`BEGIN;
CREATE TABLE nuevas_consultas (
  id INTEGER PRIMARY KEY, propiedad INTEGER REFERENCES propiedades(id),
  nombre TEXT NOT NULL, correo TEXT NOT NULL, telefono TEXT NOT NULL,
  mensaje TEXT NOT NULL, fecha TEXT DEFAULT CURRENT_TIMESTAMP,
  estado TEXT NOT NULL DEFAULT 'Nueva', notas TEXT NOT NULL DEFAULT '',
  notificacion TEXT
) STRICT;
INSERT INTO nuevas_consultas(id,propiedad,nombre,correo,telefono,mensaje,fecha,estado,notas)
SELECT id,propiedad,nombre,correo,telefono,mensaje,fecha,estado,notas FROM consultas;
DROP TABLE consultas;
ALTER TABLE nuevas_consultas RENAME TO consultas;
CREATE INDEX consultas_propiedad ON consultas(propiedad,fecha);`);
      const fila = db.prepare("SELECT datos FROM sitio WHERE id=1").get();
      if (fila) {
        const datos = JSON.parse(fila.datos);
        for (const servicio of datos.servicios || []) {
          if (servicio.nombre === "Asesoría" && servicio.destino === "contacto")
            servicio.destino = "asesoria";
        }
        db.prepare("UPDATE sitio SET datos=? WHERE id=1").run(
          JSON.stringify(datos),
        );
      }
      db.exec("PRAGMA user_version=6; COMMIT");
    }
    return db;
  } catch (error) {
    db.close();
    throw error;
  }
}
