"use client";

import { BotonGrande } from "@/ui/basicos";

export function Imprimir() {
  return (
    <BotonGrande variante="tinta" alto={52} className="px-8" onClick={() => window.print()} interactivo>
      Imprimir
    </BotonGrande>
  );
}
