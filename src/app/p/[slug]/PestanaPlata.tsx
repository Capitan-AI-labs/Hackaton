"use client";
// Pestaña "Mi plata" (9.2): hoy, la semana y el mes, sin cuaderno.

import { animate } from "motion/react-sync";
import { useEffect, useState } from "react";
import { bs } from "@/engine/formato";
import { cifrasDelDia, type Plata, type Vista } from "@/engine/plata";
import { claveDia, hora } from "@/engine/tiempo";
import type { Reserva, Servicio } from "@/engine/tipos";
import type { LocalVista } from "@/compartido/tipos-app";
import { Etiqueta, Pie, SelectorSegmentado } from "@/ui/basicos";
import { Monto } from "@/ui/Monto";
import { Barras, Cifras, Comparacion } from "@/ui/plata";

type Rango = "hoy" | "semana" | "mes";

function useCrecimiento(clave: string, n: number, reducido: boolean): number {
  const [p, setP] = useState(reducido ? 1 : 0);
  useEffect(() => {
    if (reducido) {
      setP(1);
      return;
    }
    setP(0);
    const total = ((n - 1) * 40 + 400) / 1000;
    const a = animate(0, 1, { duration: total, ease: "linear", onUpdate: setP });
    return () => a.stop();
  }, [clave, n, reducido]);
  return p;
}

export function PestanaPlata({
  plata,
  local,
  reservas,
  ahora,
  reducido,
  servicioDe,
}: {
  plata: Plata;
  local: LocalVista;
  reservas: Reserva[];
  ahora: number;
  reducido: boolean;
  servicioDe: (id: number | null) => Servicio | undefined;
}) {
  const [rango, setRango] = useState<Rango>("semana");
  const [seleccion, setSeleccion] = useState<number | null>(null);
  const v: Vista = plata[rango];
  const progreso = useCrecimiento(rango, v.barras.length || 1, reducido);
  const unidadesMayus = local.unidades.toUpperCase();

  // "Hoy" sale de la pantalla (con lo recién tocado), no espera al servidor.
  const cifrasHoy = cifrasDelDia(reservas, claveDia(ahora, local.zona), local.zona);
  const atendidos = reservas
    .filter((r) => r.estado === "llego" && claveDia(r.inicio, local.zona) === claveDia(ahora, local.zona))
    .sort((a, b) => b.inicio - a.inicio);
  const monto = rango === "hoy" ? cifrasHoy.monto : v.monto;
  const cifras = rango === "hoy" ? cifrasHoy : v.cifras;

  return (
    <div className="px-4 pt-1 pb-6">
      <SelectorSegmentado<Rango>
        opciones={[
          { valor: "hoy", texto: "Hoy" },
          { valor: "semana", texto: "Semana" },
          { valor: "mes", texto: "Mes" },
        ]}
        valor={rango}
        onCambio={(r) => {
          setRango(r);
          setSeleccion(null);
        }}
      />

      <Etiqueta className="mt-6 text-tinta-2">{rango === "hoy" ? "Hoy" : rango === "semana" ? "Esta semana" : v.titulo}</Etiqueta>
      <div className="mt-2 text-tinta">
        <Monto valor={monto} tamano="secundario" />
      </div>
      {v.comparacion && (
        <div className="mt-1">
          <Comparacion texto={v.comparacion.texto} tono={v.comparacion.tono} />
        </div>
      )}

      {rango !== "hoy" && v.barras.length > 0 && (
        <div className="mt-4">
          <Barras
            barras={v.barras.map((b) => ({ etiqueta: b.etiqueta, monto: b.monto, estado: b.estado, detalle: b.detalle }))}
            seleccion={seleccion}
            onSeleccion={setSeleccion}
            progreso={progreso}
          />
        </div>
      )}

      <div className="mt-6">
        <Cifras
          items={[
            { valor: cifras.cortes, etiqueta: unidadesMayus },
            { valor: cifras.noVino, etiqueta: "No vinieron" },
            { valor: cifras.sinReserva, etiqueta: "Sin reserva" },
          ]}
        />
      </div>

      {rango === "hoy" ? (
        <section className="mt-6" aria-label="Atendidos hoy">
          {atendidos.length === 0 ? (
            <p className="text-cuerpo text-tinta-2">Todavía no atendiste a nadie hoy.</p>
          ) : (
            atendidos.map((r) => (
              <div key={r.id} className="flex h-14 items-center gap-3 border-b border-linea px-1">
                <span className="numeros w-14 shrink-0 text-[17px] leading-6 font-semibold text-tinta">{hora(r.inicio, local.zona)}</span>
                <span className="min-w-0 flex-1 truncate text-[17px] leading-6 font-medium text-tinta">
                  {servicioDe(r.servicioId)?.nombre ?? "Servicio"}
                  <span className="text-tinta-2">{r.origen === "sin_reserva" ? " · sin reserva" : r.nombre ? ` · ${r.nombre}` : ""}</span>
                </span>
                <span className="numeros shrink-0 text-[17px] leading-6 font-semibold text-tinta">{bs(r.precioBs)}</span>
              </div>
            ))
          )}
        </section>
      ) : (
        plata.frase && <p className="text-cuerpo mt-6 text-tinta">{plata.frase}</p>
      )}

      <Pie className="mt-8" />
    </div>
  );
}
