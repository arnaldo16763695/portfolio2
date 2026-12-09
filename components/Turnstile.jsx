"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import Script from "next/script";
import { useLocale } from "next-intl";
import { useTheme } from "next-themes";

// Widget de Cloudflare Turnstile (render explícito). Expone reset() vía ref.
const Turnstile = forwardRef(({ siteKey, action, onVerify, onExpire, onError }, ref) => {
  const containerRef = useRef(null);
  const widgetIdRef = useRef(null);
  // callbacks en ref para no volver a renderizar el widget cuando cambian
  const callbacksRef = useRef({ onVerify, onExpire, onError });
  callbacksRef.current = { onVerify, onExpire, onError };

  const [ready, setReady] = useState(false);
  const locale = useLocale();
  const { resolvedTheme } = useTheme();
  const theme = resolvedTheme === "dark" ? "dark" : "light";

  useImperativeHandle(ref, () => ({
    reset: () => {
      if (widgetIdRef.current != null) window.turnstile?.reset(widgetIdRef.current);
    },
  }));

  useEffect(() => {
    if (!ready || !containerRef.current || !window.turnstile) return;
    // al cambiar tema o idioma se vuelve a crear el widget (el token anterior deja de valer)
    callbacksRef.current.onExpire?.();
    widgetIdRef.current = window.turnstile.render(containerRef.current, {
      sitekey: siteKey,
      action,
      theme,
      language: locale,
      callback: (token) => callbacksRef.current.onVerify?.(token),
      "expired-callback": () => callbacksRef.current.onExpire?.(),
      "error-callback": () => callbacksRef.current.onError?.(),
    });
    return () => {
      if (widgetIdRef.current != null) window.turnstile?.remove(widgetIdRef.current);
      widgetIdRef.current = null;
    };
  }, [ready, siteKey, action, theme, locale]);

  return (
    <>
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        strategy="afterInteractive"
        onReady={() => setReady(true)}
      />
      <div ref={containerRef} className="min-h-[65px]" />
    </>
  );
});

Turnstile.displayName = "Turnstile";

export default Turnstile;
