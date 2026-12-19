import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { abrir } from "./db.js";
import { servidor } from "./server.js";

test("Catálogo, privacidad y validación de consultas", async (t) => {
  const db = abrir(":memory:");
  const app = servidor(db).listen(0, "127.0.0.1");
  await once(app, "listening");
  t.after(() => {
    app.close();
    db.close();
  });
  const url = "http://127.0.0.1:" + app.address().port;
  const datos = await (await fetch(url + "/api/propiedades")).json();
  assert.equal(datos.length, 13);
  assert.equal(datos.filter((p) => p.operacion === "Venta").length, 10);
  assert.equal(datos.find((p) => p.unidad === "m²").precio, 2200);
  for (const path of [
    "/firma.sqlite",
    "/api/consultas",
    "/datos.php",
    "/db.js",
  ])
    assert.equal((await fetch(url + path)).status, 404);
  const enviar = async (cambios) =>
    (
      await fetch(url + "/api/consultas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: 1,
          nombre: "Ana",
          correo: "ana@example.org",
          mensaje: "Informes",
          ...cambios,
        }),
      })
    ).status;
  assert.equal(await enviar({ correo: "mal" }), 400);
  assert.equal(await enviar({ mensaje: " " }), 400);
  assert.equal(await enviar({ id: 999 }), 404);
  assert.equal(await enviar({}), 201);
  assert.equal(db.prepare("SELECT count(*) AS n FROM consultas").get().n, 1);
});

test("La sesión usa Secure con HTTPS reenviado por el proxy local", async (t) => {
  const db = abrir(":memory:");
  const previo = process.env.TRUST_LOCAL_PROXY;
  process.env.TRUST_LOCAL_PROXY = "1";
  const codigo = crypto.randomUUID();
  const app = servidor(db, codigo).listen(0, "127.0.0.1");
  if (previo === undefined) delete process.env.TRUST_LOCAL_PROXY;
  else process.env.TRUST_LOCAL_PROXY = previo;
  await once(app, "listening");
  t.after(() => {
    app.close();
    db.close();
  });
  const post = (path) =>
    fetch("http://127.0.0.1:" + app.address().port + "/api/admin/" + path, {
      method: "POST",
      headers: {
        "X-Panel": "1",
        "Content-Type": "application/json",
        "X-Forwarded-Proto": "https",
        "X-Forwarded-For": "192.0.2.10",
      },
      body: JSON.stringify({
        nombre: "prueba",
        clave: "solo-para-pruebas",
        codigo,
      }),
    });
  assert.equal((await post("activar")).status, 201);
  assert.equal((await post("activar")).status, 403);
  const login = await post("login");
  assert.equal(login.status, 204);
  assert.match(login.headers.get("set-cookie"), /; Secure/i);
});

test("La recuperación cambia solo la clave del administrador", async (t) => {
  const { mkdtempSync, rmSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  const { spawnSync } = await import("node:child_process");
  const { scryptSync } = await import("node:crypto");
  const dir = mkdtempSync(join(tmpdir(), "firma-test-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const path = join(dir, "prueba.sqlite");
  const db = abrir(path);
  db.exec(
    "INSERT INTO usuarios VALUES('cuenta','admin','abc',x'01'),('ventas','asesor','def',x'02')",
  );
  db.close();
  const reset = (input) =>
    spawnSync(process.execPath, ["scripts/restablecer-admin.js", path], {
      input,
    });
  assert.notEqual(reset("corta").status, 0);
  const clave = crypto.randomUUID();
  assert.equal(reset(clave).status, 0);
  const copia = abrir(path);
  try {
    const { sal, hash } = copia
      .prepare("SELECT sal,hash FROM usuarios WHERE rol='admin'")
      .get();
    assert.deepEqual(Buffer.from(hash), scryptSync(clave, sal, 64));
    assert.equal(
      copia.prepare("SELECT sal FROM usuarios WHERE rol='asesor'").get().sal,
      "def",
    );
  } finally {
    copia.close();
  }
});

test("El modo de demostración solo expone lecturas públicas", async (t) => {
  const db = abrir(":memory:");
  const app = servidor(db, undefined, true).listen(0, "127.0.0.1");
  await once(app, "listening");
  t.after(() => {
    app.close();
    db.close();
  });
  const url = "http://127.0.0.1:" + app.address().port;
  for (const ruta of [
    "/admin",
    "/api/admin/sesion",
    "/api/admin/consultas",
    "/firma.sqlite",
    "/activar.txt",
  ])
    assert.equal((await fetch(url + ruta)).status, 404);
  for (const ruta of ["/api/consultas", "/api/vistas/1", "/api/admin/login"])
    assert.equal((await fetch(url + ruta, { method: "POST" })).status, 405);
  const r = await fetch(url + "/api/sitio");
  assert.equal((await r.json()).demo, true);
  assert.match(r.headers.get("x-robots-tag"), /noindex/);
  assert.equal(
    (await (await fetch(url + "/api/propiedades")).json()).length,
    13,
  );
});

test("Solo se retira el aviso predeterminado y se conserva el estado interno", async (t) => {
  const { mkdtempSync, rmSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  const { listar } = await import("./admin.js");
  const { contenido } = await import("./sitio.js");
  const dir = mkdtempSync(join(tmpdir(), "aviso-firma-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const path = join(dir, "datos.sqlite");
  const anterior =
    "Catálogo histórico · Precios en MXN y disponibilidad sin verificar. Las ilustraciones y la portada son de referencia.";
  const propio = "Atención con cita previa.";
  for (const aviso of [anterior, propio]) {
    const db = abrir(path);
    db.prepare("INSERT OR REPLACE INTO sitio VALUES(1,?)").run(
      JSON.stringify({ marca: "Mi empresa", aviso }),
    );
    db.exec("PRAGMA user_version=4");
    db.close();
    const actualizado = abrir(path);
    try {
      assert.equal(
        contenido(actualizado).aviso,
        aviso === anterior ? "" : propio,
      );
      assert.equal(contenido(actualizado).marca, "Mi empresa");
      assert.equal(
        listar(actualizado, true)[0].disponibilidad,
        "Sin verificar",
      );
      assert.equal(listar(actualizado)[0].disponibilidad, null);
      actualizado.exec(
        "UPDATE propiedades SET disponibilidad='Apartada' WHERE id=1",
      );
      assert.equal(
        listar(actualizado).find((p) => p.id === 1).disponibilidad,
        "Apartada",
      );
    } finally {
      actualizado.close();
    }
  }
});
test("Asesoría exige cuatro campos, guarda la consulta y prepara el correo", async (t) => {
  const { notificador } = await import("./correo.js");
  const db = abrir(":memory:");
  let carta;
  const enviar = notificador(
    {
      SMTP_HOST: "smtp.example.org",
      SMTP_USER: "test",
      SMTP_PASS: "test",
      SMTP_FROM: "web@example.org",
      ASESORIA_DESTINO: "equipo@example.org",
    },
    () => ({
      sendMail: async (m) => {
        carta = m;
      },
    }),
  );
  const app = servidor(db, undefined, false, enviar).listen(0, "127.0.0.1");
  await once(app, "listening");
  t.after(() => {
    app.close();
    db.close();
  });
  const datos = {
    nombre: "Ana",
    telefono: "229 123 4567",
    correo: "ana@example.org",
    mensaje: "Busco una casa",
  };
  const post = (body) =>
    fetch(
      "http://127.0.0.1:" + app.address().port + "/api/consultas/asesoria",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      },
    );
  for (const campo of Object.keys(datos))
    assert.equal((await post({ ...datos, [campo]: " " })).status, 400);
  assert.equal((await post(datos)).status, 201);
  assert.equal(carta.to, "equipo@example.org");
  assert.equal(carta.replyTo, datos.correo);
  for (const valor of Object.values(datos))
    assert.ok(carta.text.includes(valor));
  const filas = db.prepare("SELECT * FROM consultas").all();
  assert.equal(filas.length, 1);
  assert.equal(filas[0].propiedad, null);
  assert.equal(filas[0].notificacion, "Aceptado por SMTP");
});
