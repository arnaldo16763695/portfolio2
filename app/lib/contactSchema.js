import { z } from "zod";

// Esquema del formulario de contacto, compartido por el cliente y la Server Action.
// Los mensajes de error son claves del namespace Form-contact.
export const contactSchema = z.object({
  name: z.string().trim().min(2, "name-required").max(80, "name-long"),
  email: z.string().trim().email("email-invalid").max(120, "email-invalid"),
  message: z.string().trim().min(10, "message-short").max(2000, "message-long"),
  // honeypot: los humanos no lo ven; la Server Action descarta el envío si trae contenido
  website: z.string().optional(),
  // token de Cloudflare Turnstile; lo añade el formulario al enviar y lo verifica el servidor
  turnstileToken: z.string().max(2048).optional(),
});
