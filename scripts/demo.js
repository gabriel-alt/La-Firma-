import { DatabaseSync } from "node:sqlite";
import { servidor } from "../server.js";
import { versionActual } from "../db.js";
const db = new DatabaseSync(process.env.DB_PATH || "firma.sqlite", {
  readOnly: true,
});
if (db.prepare("PRAGMA user_version").get().user_version !== versionActual)
  throw Error(
    "Primero inicia la aplicación principal para actualizar la base.",
  );
process.env.PORT = "3100";
process.env.PUBLIC_URL = "http://127.0.0.1:3100";
servidor(db, undefined, true).listen(3100, "127.0.0.1", () =>
  console.log("Vista local de solo lectura en http://127.0.0.1:3100"),
);
