"use client";
// Pestaña "Hoy" (9.1): la plata del día, quién sigue y lo que queda.

import { AnimatePresence, motion, type Variants } from "motion/react-sync";
import { cerradoAhora, estaEsperando, filasMasTarde, siguiente } from "@/engine/agenda";
import { bs, cantidad } from "@/engine/formato";
import { cifrasDelDia } from "@/engine/plata";
import { claveDia, hora } from "@/engine/tiempo";
import type { Reserva, Servicio } from "@/engine/tipos";
import type { LocalVista } from "@/compartido/tipos-app";
import type { DatosVista } from "@/cliente/cola";
import { Etiqueta, Pie } from "@/ui/basicos";
import { FilaAgenda, TarjetaPlata, TarjetaSigue, TarjetaVacia } from "@/ui/hoy";
import type { HojaEstado } from "./Hojas";
import { AroQueSeApaga, CURVA, MontoVivo, useRetrasado } from "./vivos";

/** Cómo cambia la tarjeta SIGUE: avanza (Llegó), se desvanece (No vino) o vuelve (Deshacer). */
export type Direccion = "avanza" | "llego" | "novino" | "vuelve";

const variantes: Variants = {
  entra: (d: Direccion) => (d === "vuelve" ? { opacity: 0, x: "100%" } : { opacity: 0, y: 24, scale: 0.98 }),
  quieta: (d: Direccion) => ({
    opacity: 1,
    x: 0,
    y: 0,
    scale: 1,
    transition: { duration: 0.24, ease: CURVA, delay: d === "vuelve" ? 0 : d === "avanza" ? 0 : 0.32 },
  }),
  sale: (d: Direccion) =>
    d === "llego"
      ? { opacity: 0, x: "100%", transition: { duration: 0.24, ease: CURVA, delay: 0.08 } }
      : d === "vuelve"
        ? { opacity: 0, y: 16, transition: { duration: 0.18, ease: CURVA } }
        : { opacity: 0, scale: 0.98, transition: { duration: 0.24, ease: CURVA } },
};

const reducidas: Variants = {
  entra: { opacity: 0 },
  quieta: { opacity: 1, transition: { duration: 0.12 } },
  sale: { opacity: 0, transition: { duration: 0.12 } },
};

export function subtituloPlata(cortes: number, noVino: number, unidad: string, unidades: string): string {
  if (cortes === 0 && noVino === 0) return "Todavía no llegó nadie";
  const faltas = noVino === 0 ? "nadie faltó" : noVino === 1 ? "1 no vino" : `${noVino} no vinieron`;
  return `${cantidad(cortes, unidad, unidades)} · ${faltas}`;
}

export function PestanaHoy({
  local,
  vista,
  ahora,
  direccion,
  recien,
  reducido,
  onLlego,
  onNoVino,
  onVerPlata,
  onFila,
  onQr,
  servicioDe,
}: {
  local: LocalVista;
  vista: DatosVista;
  ahora: number;
  direccion: Direccion;
  recien: Set<number>;
  reducido: boolean;
  onLlego: (r: Reserva) => void;
  onNoVino: (r: Reserva) => void;
  onVerPlata: () => void;
  onFila: (h: HojaEstado) => void;
  onQr: () => void;
  servicioDe: (id: number | null) => Servicio | undefined;
}) {
  const zona = local.zona;
  const cifras = cifrasDelDia(vista.reservas, claveDia(ahora, zona), zona);
  const subtitulo = useRetrasado(subtituloPlata(cifras.cortes, cifras.noVino, local.unidad, local.unidades), reducido ? 0 : 200);
  const sigue = siguiente(vista.reservas, ahora, zona);
  const cerrado = cerradoAhora(local, ahora);
  const filas = cerrado ? [] : filasMasTarde(local, vista.reservas, vista.bloqueos, ahora, sigue?.id ?? null);
  const v = reducido ? reducidas : variantes;

  return (
    <div className="px-4 pt-1 pb-6">
      <TarjetaPlata
        etiqueta={cerrado ? "HOY · CERRADO" : "HOY"}
        monto={<MontoVivo valor={cifras.monto} reducido={reducido} />}
        subtitulo={subtitulo}
        onClick={onVerPlata}
      />

      <div className="relative mt-4">
        <AnimatePresence initial={false} mode="popLayout" custom={direccion}>
          {sigue ? (
            <motion.div key={`r${sigue.id}`} custom={direccion} variants={v} initial="entra" animate="quieta" exit="sale" className="relative">
              <TarjetaSigue
                etiqueta={`${estaEsperando(sigue, ahora) ? "ESPERANDO" : "SIGUE"} · ${hora(sigue.inicio, zona)}`}
                esperando={estaEsperando(sigue, ahora)}
                nombre={sigue.nombre?.trim() || "Cliente"}
                detalle={`${servicioDe(sigue.servicioId)?.nombre ?? "Servicio"} · ${bs(sigue.precioBs)}`}
                onLlego={() => onLlego(sigue)}
                onNoVino={() => onNoVino(sigue)}
                interactivo
              />
              {recien.has(sigue.id) && !reducido && <AroQueSeApaga radio={20} />}
            </motion.div>
          ) : cerrado ? null : (
            <motion.div key="vacia" custom={direccion} variants={v} initial="entra" animate="quieta" exit="sale">
              <TarjetaVacia onQr={onQr} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {filas.length > 0 && (
        <section className="mt-6" aria-label="Más tarde">
          <Etiqueta className="mb-1 text-tinta-2">Más tarde</Etiqueta>
          <AnimatePresence initial={false}>
            {filas.map((f) => {
              const key = f.tipo === "reserva" ? `r${f.reserva.id}` : `${f.tipo}${f.inicio}`;
              const nueva = f.tipo === "reserva" && recien.has(f.reserva.id);
              return (
                <motion.div
                  key={key}
                  layout={reducido ? false : "position"}
                  initial={reducido ? { opacity: 0 } : nueva ? { opacity: 0, scale: 0.96 } : { opacity: 0 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, transition: { duration: 0.12 } }}
                  transition={nueva && !reducido ? { type: "spring", stiffness: 400, damping: 30 } : { duration: 0.18, ease: CURVA }}
                  className="relative"
                >
                  {f.tipo === "reserva" ? (
                    <FilaAgenda
                      hora={hora(f.inicio, zona)}
                      tipo="reserva"
                      nombre={f.reserva.nombre?.trim() || "Cliente"}
                      servicio={servicioDe(f.reserva.servicioId)?.nombre ?? ""}
                      precio={f.reserva.precioBs}
                      onClick={() => onFila({ tipo: "reserva", id: f.reserva.id })}
                    />
                  ) : f.tipo === "libre" ? (
                    <FilaAgenda hora={hora(f.inicio, zona)} tipo="libre" onClick={() => onFila({ tipo: "libre", inicio: f.inicio, paso: "menu" })} />
                  ) : (
                    <FilaAgenda
                      hora={hora(f.inicio, zona)}
                      tipo="ocupado"
                      onClick={() => onFila({ tipo: "ocupado", bloqueoId: f.bloqueo.id, inicio: f.bloqueo.inicio, fin: f.bloqueo.fin })}
                    />
                  )}
                  {nueva && !reducido && <AroQueSeApaga radio={12} />}
                </motion.div>
              );
            })}
          </AnimatePresence>
        </section>
      )}

      <Pie className="mt-8" />
    </div>
  );
}
