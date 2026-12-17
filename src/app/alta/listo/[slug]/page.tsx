// /alta/listo/:slug?k=TOKEN — pantalla de éxito del alta (9.5): las tres cosas
// para dejar el local funcionando hoy.

import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { CSSProperties, ReactNode } from "react";
import { vertical } from "@/engine/verticales";
import { qrSvg } from "@/server/qr";
import { baseDesde } from "@/server/red";
import { cargarLocal, NoEncontrado } from "@/server/runtime";
import { Etiqueta, INTERACTIVO, Pie } from "@/ui/basicos";
import { Copiar } from "./Copiar";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Local creado · Capitán Turnos" };

export default async function PaginaListo({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { slug } = await params;
  const { k } = await searchParams;
  let fila;
  try {
    fila = cargarLocal(slug).fila;
  } catch (e) {
    if (e instanceof NoEncontrado) notFound();
    throw e;
  }
  if (k !== fila.token_privado) notFound();
  const h = await headers();
  const base = baseDesde(h.get("host"));
  const rutaApp = `/p/${slug}?k=${fila.token_privado}`;
  const urlApp = `${base}${rutaApp}`;
  const qr = await qrSvg(urlApp);
  const v = vertical(fila.rubro);
  const dueno = fila.nombre_dueno.split(/\s+/)[0] || "el dueño";

  return (
    <main className="min-h-dvh bg-papel" style={{ "--acento": fila.color } as CSSProperties}>
      <div className="mx-auto w-full max-w-[560px] px-4 pt-8 pb-16 sm:px-6">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-acento text-[28px]" aria-hidden>
          {v.emoji}
        </div>
        <h1 className="text-titulo mt-4 text-tinta">
          Listo. {fila.nombre} ya recibe reservas.
        </h1>
        <p className="text-cuerpo mt-2 text-tinta-2">Tres cosas para dejarlo funcionando hoy:</p>

        <Tarjeta numero={1} titulo="App del peluquero">
          <p className="text-cuerpo text-tinta-2">
            Ábrela en el celular de {dueno} y déjala en su pantalla de inicio. Es su link privado.
          </p>
          <div className="mt-4 flex items-center gap-4">
            <div
              className="h-[132px] w-[132px] shrink-0 overflow-hidden rounded-[12px] border border-linea bg-white p-1 [&>svg]:h-full [&>svg]:w-full"
              role="img"
              aria-label="Código QR de la app del peluquero"
              dangerouslySetInnerHTML={{ __html: qr }}
            />
            <p className="min-w-0 text-[15px] leading-5 text-tinta-2">
              Escanéalo con su celular, o copia el link y mándaselo.
              <span className="mt-2 block break-all font-medium text-tinta">{urlApp}</span>
            </p>
          </div>
          <div className="mt-4 flex gap-2">
            <Copiar texto={urlApp} />
            <Enlace href={rutaApp} nuevo>
              Abrir
            </Enlace>
          </div>
        </Tarjeta>

        <Tarjeta numero={2} titulo="Probar como cliente">
          <p className="text-cuerpo text-tinta-2">Escribe &quot;hola&quot; como si fueras un cliente y mira cómo contesta.</p>
          <Enlace href={`/sim/${slug}`} nuevo ancho>
            Abrir el chat de prueba
          </Enlace>
        </Tarjeta>

        <Tarjeta numero={3} titulo="QR para imprimir">
          <p className="text-cuerpo text-tinta-2">Para la puerta o el espejo: el cliente lo escanea y reserva.</p>
          <Enlace href={`/qr/${slug}`} nuevo ancho>
            Ver el QR para imprimir
          </Enlace>
        </Tarjeta>

        <div className="mt-8 text-center">
          <Link href="/alta" className="inline-flex h-12 items-center px-4 text-[16px] font-semibold text-tinta underline underline-offset-4">
            Crear otro local
          </Link>
        </div>
        <Pie className="mt-8" />
      </div>
    </main>
  );
}

function Tarjeta({ numero, titulo, children }: { numero: number; titulo: string; children: ReactNode }) {
  return (
    <section className="mt-5 rounded-tarjeta bg-superficie p-5 shadow-[0_1px_2px_rgba(14,14,16,0.06)]">
      <Etiqueta className="mb-2 flex items-center gap-2 text-tinta">
        <span className="numeros flex h-6 w-6 items-center justify-center rounded-full bg-acento text-[12px] tracking-normal text-white">{numero}</span>
        {titulo}
      </Etiqueta>
      {children}
    </section>
  );
}

function Enlace({ href, nuevo, ancho, children }: { href: string; nuevo?: boolean; ancho?: boolean; children: ReactNode }) {
  return (
    <a
      href={href}
      target={nuevo ? "_blank" : undefined}
      rel={nuevo ? "noopener" : undefined}
      className={`text-boton inline-flex h-[52px] items-center justify-center gap-2 rounded-boton bg-acento px-5 text-white ${INTERACTIVO} ${ancho ? "mt-4 w-full" : ""}`}
    >
      {children}
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M7 17 17 7M9 7h8v8" />
      </svg>
    </a>
  );
}
