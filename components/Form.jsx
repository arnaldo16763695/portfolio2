"use client";

import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { User, MailIcon, ArrowRightIcon, MessageSquare } from "lucide-react";
import { useTranslations } from "next-intl";
import { contactSchema } from "@/app/lib/contactSchema";
import Turnstile from "@/components/Turnstile";


const FieldError = ({ message }) =>
  message ? <p className="text-sm text-destructive">{message}</p> : null;

// turnstileSiteKey: clave pública de Cloudflare Turnstile (la pasa la página); sin ella no hay captcha
const Form = ({ turnstileSiteKey }) => {
  const t = useTranslations('Form-contact')
  // estado del envío: null | "success" | clave de error
  const [status, setStatus] = useState(null);
  // token del captcha (de un solo uso: se renueva tras cada envío)
  const [captchaToken, setCaptchaToken] = useState("");
  const turnstileRef = useRef(null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(contactSchema),
    defaultValues: { name: "", email: "", message: "", website: "" },
  });

  const onSubmit = async (data) => {
    setStatus(null);
    if (turnstileSiteKey && !captchaToken) {
      setStatus("captcha-required");
      return;
    }
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, turnstileToken: captchaToken }),
      });
      const res = await response.json().catch(() => ({ ok: false }));
      if (response.ok && res.ok) {
        reset();
        setStatus("success");
      } else {
        setStatus(res.error || "error");
      }
    } catch {
      setStatus("error");
    } finally {
      // el token ya se consumió en el servidor: pedir uno nuevo
      if (turnstileSiteKey) {
        setCaptchaToken("");
        turnstileRef.current?.reset();
      }
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-y-4">
      {/* honeypot anti-spam: oculto para personas */}
      <div aria-hidden="true" className="absolute -left-[9999px] w-px h-px overflow-hidden">
        <input type="text" tabIndex={-1} autoComplete="off" {...register("website")} />
      </div>
      {/* input  */}
      <div className="flex flex-col gap-y-1">
        <div className="relative flex items-center">
          <Input type='text' id='name' autoComplete="name" placeholder={t('name')} aria-label={t('name')} aria-invalid={!!errors.name} {...register("name")} />
          <User className="absolute right-6" size={20} />
        </div>
        <FieldError message={errors.name && t(errors.name.message)} />
      </div>
      {/* input  */}
      <div className="flex flex-col gap-y-1">
        <div className="relative flex items-center">
          <Input type='email' id='email' autoComplete="email" placeholder={t('email')} aria-label={t('email')} aria-invalid={!!errors.email} {...register("email")} />
          <MailIcon className="absolute right-6" size={20} />
        </div>
        <FieldError message={errors.email && t(errors.email.message)} />
      </div>
      {/* textarea  */}
      <div className="flex flex-col gap-y-1">
        <div className="relative flex items-center">
          <Textarea id='message' placeholder={t('send-your-email')} aria-label={t('send-your-email')} aria-invalid={!!errors.message} {...register("message")} />
          <MessageSquare className="absolute top-4 right-6" size={20} />
        </div>
        <FieldError message={errors.message && t(errors.message.message)} />
      </div>
      {/* captcha de Cloudflare */}
      {turnstileSiteKey && (
        <Turnstile
          ref={turnstileRef}
          siteKey={turnstileSiteKey}
          action="contact"
          onVerify={(token) => {
            setCaptchaToken(token);
            setStatus((s) => (s?.startsWith("captcha") ? null : s));
          }}
          onExpire={() => setCaptchaToken("")}
          onError={() => {
            setCaptchaToken("");
            setStatus("captcha-error");
          }}
        />
      )}
      <Button type="submit" disabled={isSubmitting} className='flex items-center max-w-[166px] gap-x-1'>
        {isSubmitting ? t('sending') : t('send')}
        <ArrowRightIcon size={20}/>
      </Button>
      {/* resultado del envío */}
      <p role="status" className={status === "success" ? "text-primary" : "text-destructive"}>
        {status && t(status)}
      </p>
    </form>
  );
};

export default Form;
