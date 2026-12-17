// /qr/:slug — QR imprimible del local (9.6). Media hoja carta: blanco y negro
// más el acento. Las medidas van en unidades del contenedor para que en
// pantalla se achique entera y al imprimir el QR mida 7 cm exactos.

import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import type { CSSProperties } from "react";
import { destinoQr, QR_DESTINO } from "@/compartido/qr";
import { vertical } from "@/engine/verticales";
import { qrSvg } from "@/server/qr";
import { baseDesde } from "@/server/red";
import { cargarLocal, NoEncontrado } from "@/server/runtime";
import { Imprimir } from "./Imprimir";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  try {
    return { title: `QR · ${cargarLocal(slug).fila.nombre}` };
  } catch {
    return { title: "QR · Capitán Turnos" };
  }
}

// Hoja de 5,5 × 8,5 pulgadas = 528 × 816 px a 96 ppp. 1cqw = 5,28 px.
const CSS = `
.hoja { container-type: inline-size; width: min(5.5in, calc(100vw - 32px)); aspect-ratio: 5.5 / 8.5; }
.hoja .qr svg { width: 100%; height: 100%; display: block; }
@page { size: 5.5in 8.5in; margin: 0; }
@media print {
  html, body { background: #fff !important; }
  .hoja { width: 5.5in; height: 8.5in; aspect-ratio: auto; box-shadow: none !important; border-radius: 0 !important; margin: 0 !important; }
  .marco-hoja { padding: 0 !important; min-height: 0 !important; display: block !important; }
}
* { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
`;

export default async function PaginaQr({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  let fila;
  try {
    fila = cargarLocal(slug).fila;
  } catch (e) {
    if (e instanceof NoEncontrado) notFound();
    throw e;
  }
  const h = await headers();
  const destino = destinoQr(baseDesde(h.get("host")), fila);
  const qr = await qrSvg(destino, "#0E0E10", "#FFFFFF");
  const v = vertical(fila.rubro);

  return (
    <main className="marco-hoja flex min-h-dvh flex-col items-center bg-papel px-4 py-6" style={{ "--acento": fila.color } as CSSProperties}>
      <style>{CSS}</style>
      <div className="mb-5 flex flex-col items-center gap-2 print:hidden">
        <Imprimir />
        {QR_DESTINO === "simulador" && <p className="text-pie text-center text-tinta-2">Por ahora el QR abre el chat de prueba.</p>}
      </div>
      <article
        className="hoja relative flex flex-col items-center overflow-hidden rounded-[8px] bg-white text-center text-tinta shadow-[0_8px_32px_rgba(14,14,16,0.12)]"
        aria-label={`QR para reservar en ${fila.nombre}`}
      >
        <div className="w-full shrink-0 bg-acento" style={{ height: "2.4cqw" }} />
        <div className="flex flex-1 flex-col items-center justify-center" style={{ paddingBottom: "6cqw" }}>
          <div
            className="flex items-center justify-center rounded-full bg-acento"
            style={{ width: "13cqw", height: "13cqw", fontSize: "7cqw", lineHeight: 1 }}
            aria-hidden
          >
            {v.emoji}
          </div>
          <h1
            className="font-extrabold"
            style={{ marginTop: "4cqw", paddingInline: "8cqw", fontSize: "8.4cqw", lineHeight: 1.05, letterSpacing: "-0.02em", textWrap: "balance" }}
          >
            {fila.nombre}
          </h1>
          <p className="font-semibold" style={{ marginTop: "2.6cqw", fontSize: "4.4cqw", lineHeight: 1.2 }}>
            Reserva tu hora por WhatsApp
          </p>
          <div className="qr" style={{ marginTop: "6cqw", width: "50.1cqw", height: "50.1cqw" }} dangerouslySetInnerHTML={{ __html: qr }} />
          <p className="font-bold" style={{ marginTop: "5cqw", fontSize: "4.6cqw", lineHeight: 1.2 }}>
            Escanea y escribe &quot;hola&quot;
          </p>
        </div>
        <p className="absolute font-medium text-tinta-3" style={{ bottom: "5cqw", fontSize: "2.6cqw" }}>
          Capitán Turnos
        </p>
      </article>
    </main>
  );
}
