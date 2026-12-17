// /p/:slug?k=TOKEN — la app del peluquero.

import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { baseDesde } from "@/server/red";
import { cargarLocal, estadoApp, NoEncontrado, registrarUso } from "@/server/runtime";
import { AppPeluquero } from "./AppPeluquero";

export const dynamic = "force-dynamic";

export const viewport: Viewport = { themeColor: "#F5F4F0" };

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { k } = await searchParams;
  try {
    const { fila } = cargarLocal(slug);
    const token = typeof k === "string" && k === fila.token_privado ? `?k=${encodeURIComponent(k)}` : "";
    return {
      title: fila.nombre,
      manifest: `/p/${slug}/manifest.webmanifest${token}`,
      appleWebApp: { capable: true, title: fila.nombre, statusBarStyle: "default" },
      icons: {
        icon: [{ url: `/p/${slug}/icono/192`, sizes: "192x192", type: "image/png" }],
        apple: [{ url: `/p/${slug}/icono/180`, sizes: "180x180", type: "image/png" }],
      },
    };
  } catch {
    return { title: "Capitán Turnos" };
  }
}

export default async function PaginaApp({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { slug } = await params;
  const { k, desde } = await searchParams;
  let fila;
  try {
    fila = cargarLocal(slug).fila;
  } catch (e) {
    if (e instanceof NoEncontrado) notFound();
    throw e;
  }
  if (typeof k !== "string" || k !== fila.token_privado) {
    return (
      <main className="mx-auto flex min-h-[100dvh] max-w-[480px] flex-col justify-center px-6">
        <h1 className="text-titulo text-tinta">Este link no sirve</h1>
        <p className="text-cuerpo mt-3 text-tinta-2">Pídele a quien te instaló Capitán Turnos el link de tu app.</p>
      </main>
    );
  }
  // Abrirla desde /betas (para revisar) no cuenta como uso del peluquero.
  if (desde !== "betas") registrarUso(fila);
  const h = await headers();
  const estado = estadoApp(fila, baseDesde(h.get("host")));
  return <AppPeluquero key={estado.epoca} inicial={estado} slug={slug} token={k} />;
}
