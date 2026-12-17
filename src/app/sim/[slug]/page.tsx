// /sim/:slug — WhatsApp simulado del cliente. ?rol=dueno muestra el chat del peluquero.
// ?c=101 elige el cliente de ejemplo por los últimos dígitos de su número.

import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { CLIENTES_SIMULADOR } from "@/compartido/demo";
import { cargarLocal, estadoChat, NoEncontrado, telefonoDueno } from "@/server/runtime";
import { Simulador } from "./Simulador";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Simulación de chat · Capitán Turnos" };
export const viewport: Viewport = { themeColor: "#008069" };

export default async function PaginaSimulador({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { slug } = await params;
  const q = await searchParams;
  let fila;
  try {
    fila = cargarLocal(slug).fila;
  } catch (e) {
    if (e instanceof NoEncontrado) notFound();
    throw e;
  }
  const rol = q.rol === "dueno" ? "dueno" : "cliente";
  const c = typeof q.c === "string" ? q.c : null;
  // Por defecto: en el demo, Luis (ya vino antes, reserva en 2 toques); en otros locales, un cliente nuevo.
  const porDefecto = fila.es_demo ? CLIENTES_SIMULADOR[0] : CLIENTES_SIMULADOR[2];
  const elegido = (c && CLIENTES_SIMULADOR.find((x) => x.telefono.replace(/\D/g, "").endsWith(c))) || porDefecto;
  const tel = rol === "dueno" ? telefonoDueno(fila) : elegido.telefono;
  const inicial = estadoChat(fila, tel);
  return (
    <Simulador
      key={`${slug}-${rol}`}
      slug={slug}
      rol={rol}
      inicial={inicial}
      clientes={CLIENTES_SIMULADOR}
      telefonoInicial={tel}
      zona={fila.zona_horaria}
    />
  );
}
