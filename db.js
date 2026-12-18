import catalogo from "./catalogo.json" with { type: "json" };
import { DatabaseSync } from "node:sqlite";
export function abrir(path) {
  const db = new DatabaseSync(path);
  try {
    const version = db.prepare("PRAGMA user_version").get().user_version;
    if (version > 2) throw Error("Versión incompatible");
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
    return db;
  } catch (error) {
    db.close();
    throw error;
  }
}
