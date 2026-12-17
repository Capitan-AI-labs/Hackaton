// /demo — los dos celulares lado a lado (9.4). Los marcos cargan las
// pantallas reales en iframe, no maquetas.

import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { SLUG_DEMO, TOKEN_DEMO } from "@/compartido/demo";
import { qrSvg } from "@/server/qr";
import { baseDesde } from "@/server/red";
import { Escenario } from "./Escenario";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Demo · Capitán Turnos" };
export const viewport: Viewport = { themeColor: "#0E0E10" };

export default async function PaginaDemo() {
  const h = await headers();
  const base = baseDesde(h.get("host"));
  const urlCliente = `${base}/sim/${SLUG_DEMO}`;
  const urlPeluquero = `${base}/p/${SLUG_DEMO}?k=${TOKEN_DEMO}`;
  const [qrCliente, qrPeluquero] = await Promise.all([qrSvg(urlCliente), qrSvg(urlPeluquero)]);
  return (
    <Escenario
      slug={SLUG_DEMO}
      rutaCliente={`/sim/${SLUG_DEMO}`}
      rutaPeluquero={`/p/${SLUG_DEMO}?k=${TOKEN_DEMO}`}
      rutaChatPeluquero={`/sim/${SLUG_DEMO}?rol=dueno`}
      urlCliente={urlCliente}
      urlPeluquero={urlPeluquero}
      qrCliente={qrCliente}
      qrPeluquero={qrPeluquero}
    />
  );
}
