import { NextResponse } from "next/server";
import { Resend } from "resend";
import { contactSchema } from "@/app/lib/contactSchema";
import { contactData } from "@/app/lib/data";

// límite simple por IP (en memoria: best-effort, cada instancia lleva su cuenta)
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 3;
const hits = new Map();

const isRateLimited = (ip) => {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= MAX_PER_WINDOW) {
    hits.set(ip, recent);
    return true;
  }
  recent.push(now);
  hits.set(ip, recent);
  return false;
};

const escapeHtml = (str) =>
  str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const fail = (error, status) => NextResponse.json({ ok: false, error }, { status });

// Verifica el token de Cloudflare Turnstile. Devuelve true si es válido.
const TURNSTILE_ACTION = "contact";
const verifyTurnstile = async (token, ip, secret) => {
  if (!token) return false;
  const form = new FormData();
  form.append("secret", secret);
  form.append("response", token);
  if (ip !== "unknown") form.append("remoteip", ip);
  const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    body: form,
    cache: "no-store",
  });
  const result = await res.json();
  if (!result.success) {
    console.warn("[contacto] Turnstile rechazado:", result["error-codes"]);
    return false;
  }
  // el token debe venir del widget de este formulario
  return !result.action || result.action === TURNSTILE_ACTION;
};

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return fail("error", 400);
  }

  const parsed = contactSchema.safeParse(body);
  if (!parsed.success) return fail("error", 400);

  const { name, email, message, website, turnstileToken } = parsed.data;
  // bot: fingimos éxito sin enviar nada
  if (website) return NextResponse.json({ ok: true });

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";

  // captcha: obligatorio si está configurada la clave secreta
  const turnstileSecret = process.env.TURNSTILE_SECRET_KEY;
  if (turnstileSecret) {
    try {
      if (!(await verifyTurnstile(turnstileToken, ip, turnstileSecret))) {
        return fail("captcha-failed", 400);
      }
    } catch (err) {
      console.error("[contacto] Turnstile:", err);
      return fail("error", 502);
    }
  } else if (process.env.TURNSTILE_SITE_KEY) {
    console.warn("[contacto] falta TURNSTILE_SECRET_KEY: el captcha no se verifica en el servidor");
  }

  if (isRateLimited(ip)) return fail("rate-limited", 429);

  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.CONTACT_FROM;
  if (!apiKey || !from) {
    console.error("[contacto] faltan RESEND_API_KEY o CONTACT_FROM");
    return fail("error", 500);
  }

  try {
    const resend = new Resend(apiKey);
    const { data, error } = await resend.emails.send({
      from,
      to: process.env.CONTACT_TO || contactData.email,
      replyTo: email,
      subject: `Nuevo mensaje desde ajedev.com — ${name}`,
      text: `Nombre: ${name}\nCorreo: ${email}\n\n${message}`,
      html: `<p><strong>Nombre:</strong> ${escapeHtml(name)}<br/><strong>Correo:</strong> ${escapeHtml(email)}</p><p style="white-space:pre-wrap">${escapeHtml(message)}</p>`,
    });
    if (error) {
      console.error("[contacto] Resend:", error);
      return fail("error", 502);
    }
    console.log("[contacto] enviado:", data?.id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[contacto] Resend:", err);
    return fail("error", 502);
  }
}
