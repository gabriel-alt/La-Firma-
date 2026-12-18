import { DatabaseSync } from "node:sqlite";
import { randomBytes, scryptSync } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";

const ruta = process.argv[2];
if (!ruta || !existsSync(ruta) || process.stdin.isTTY) {
  throw Error(
    "Indica una base existente y pasa la contraseña por entrada estándar.",
  );
}
const clave = readFileSync(0, "utf8").replace(/\r?\n$/, "");
if (clave.length < 12 || clave.length > 128 || /[\r\n]/.test(clave)) {
  throw Error(
    "La contraseña debe tener de 12 a 128 caracteres en una sola línea.",
  );
}
const db = new DatabaseSync(ruta);
try {
  const admins = db
    .prepare("SELECT nombre FROM usuarios WHERE rol='admin'")
    .all();
  if (admins.length !== 1)
    throw Error("Se requiere exactamente un administrador.");
  const sal = randomBytes(24).toString("hex");
  const hash = scryptSync(clave, sal, 64);
  const result = db
    .prepare("UPDATE usuarios SET sal=?, hash=? WHERE rol='admin' AND nombre=?")
    .run(sal, hash, admins[0].nombre);
  if (result.changes !== 1) throw Error("No se actualizó el administrador.");
  console.log("Contraseña actualizada para", admins[0].nombre);
} finally {
  db.close();
}
