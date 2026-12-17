"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** La tabla se pone al día sola: cada 15 segundos y al volver a la pestaña. */
export function Refrescar() {
  const router = useRouter();
  useEffect(() => {
    const t = window.setInterval(() => router.refresh(), 15_000);
    const alVolver = () => document.visibilityState === "visible" && router.refresh();
    document.addEventListener("visibilitychange", alVolver);
    return () => {
      window.clearInterval(t);
      document.removeEventListener("visibilitychange", alVolver);
    };
  }, [router]);
  return (
    <span className="inline-flex items-center gap-2">
      <span className="h-2 w-2 rounded-full bg-sube" aria-hidden />
      Se actualiza sola
    </span>
  );
}
