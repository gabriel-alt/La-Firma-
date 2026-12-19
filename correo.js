import nodemailer from "nodemailer";
import { z } from "zod";

export function notificador(
  env = process.env,
  crear = nodemailer.createTransport,
) {
  const { SMTP_HOST, SMTP_USER, SMTP_PASS, SMTP_FROM, ASESORIA_DESTINO } = env;
  const port = Number(env.SMTP_PORT || 587);
  if (
    !SMTP_HOST ||
    !SMTP_USER ||
    !SMTP_PASS ||
    !z.email().safeParse(SMTP_FROM).success
  )
    return null;
  const transporte = crear({
    host: SMTP_HOST,
    port,
    secure: port === 465,
    requireTLS: true,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 20000,
    disableFileAccess: true,
    disableUrlAccess: true,
  });
  return async ({ nombre, telefono, correo, mensaje }, sitio) => {
    const to = ASESORIA_DESTINO || sitio.correo;
    if (!z.email().safeParse(to).success) return "Sin destinatario";
    await transporte.sendMail({
      from: SMTP_FROM,
      to,
      replyTo: correo,
      subject: "Nueva solicitud de asesoría",
      text: [
        sitio.marca + " · Solicitud de asesoría",
        "",
        "Nombre: " + nombre,
        "Teléfono: " + telefono,
        "Correo: " + correo,
        "",
        "Comentario:",
        mensaje,
      ].join("\n"),
    });
    return "Aceptado por SMTP";
  };
}
