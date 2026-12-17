// /alta — crear un local con 5 datos (9.5).

import type { Metadata } from "next";
import { Alta } from "./Alta";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Nuevo local · Capitán Turnos" };

/** La hora del pedido: la vista previa arranca con la misma en el servidor y en el celular. */
function ahoraDelPedido(): number {
  return Date.now();
}

export default function PaginaAlta() {
  return <Alta ahoraInicial={ahoraDelPedido()} />;
}
