"use client";

import { useState } from "react";
import { BotonGrande } from "@/ui/basicos";

/** Copia el link. En http (celular por la IP local) no hay portapapeles moderno: usa el método viejo. */
export function Copiar({ texto }: { texto: string }) {
  const [estado, setEstado] = useState<"nada" | "listo" | "fallo">("nada");
  const copiar = async () => {
    let ok = false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(texto);
        ok = true;
      }
    } catch {
      ok = false;
    }
    if (!ok) {
      const area = document.createElement("textarea");
      area.value = texto;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      try {
        ok = document.execCommand("copy");
      } catch {
        ok = false;
      }
      area.remove();
    }
    setEstado(ok ? "listo" : "fallo");
    window.setTimeout(() => setEstado("nada"), 2500);
  };
  return (
    <BotonGrande variante="tinta" alto={52} className="flex-1" onClick={copiar} interactivo>
      {estado === "listo" ? "Copiado ✓" : estado === "fallo" ? "Mantén apretado el link" : "Copiar link"}
    </BotonGrande>
  );
}
