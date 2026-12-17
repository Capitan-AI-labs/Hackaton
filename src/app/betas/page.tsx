// /betas?k=CLAVE — uso por local (9.7). Escritorio; en celular, tarjetas.

import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { CLAVE_BETAS } from "@/compartido/demo";
import { miles } from "@/engine/formato";
import { resumenBetas, type FilaBeta, type Semaforo } from "@/server/betas";
import { PildoraEjemplo, Pie } from "@/ui/basicos";
import { Refrescar } from "./Refrescar";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Betas · Capitán Turnos" };

const SEMAFORO: Record<Semaforo, { color: string; texto: string }> = {
  verde: { color: "#16A34A", texto: "Al día" },
  amarillo: { color: "#EAB308", texto: "Flojo" },
  rojo: { color: "#DC2626", texto: "En riesgo" },
};

const COLUMNAS = "grid-cols-[minmax(240px,2.4fr)_minmax(120px,1fr)_minmax(120px,1fr)_minmax(96px,0.9fr)_minmax(96px,0.9fr)_minmax(110px,1fr)_minmax(96px,0.8fr)]";

export default async function PaginaBetas({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { k } = await searchParams;
  if (k !== CLAVE_BETAS) {
    return (
      <main className="mx-auto flex min-h-[100dvh] max-w-[480px] flex-col justify-center px-6">
        <h1 className="text-titulo text-tinta">Este link no sirve</h1>
        <p className="text-cuerpo mt-3 text-tinta-2">La vista de betas necesita su clave.</p>
      </main>
    );
  }
  const r = resumenBetas();
  const total = r.filas.length;

  return (
    <main className="min-h-dvh bg-papel">
      <div className="mx-auto w-full max-w-[1180px] px-4 pt-8 pb-16 sm:px-8">
        <header className="flex flex-wrap items-center gap-3">
          <h1 className="text-titulo text-tinta">Betas</h1>
          {r.hayEjemplos && <PildoraEjemplo />}
          <span className="text-pie ml-auto text-tinta-2">
            <Refrescar />
          </span>
        </header>
        <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-[20px] leading-7 font-semibold text-tinta">
          <span>
            {total} {total === 1 ? "local" : "locales"}
          </span>
          <Resumen color={SEMAFORO.verde.color} n={r.alDia} texto="al día" />
          <Resumen color={SEMAFORO.amarillo.color} n={r.flojos} texto={r.flojos === 1 ? "flojo" : "flojos"} />
          <Resumen color={SEMAFORO.rojo.color} n={r.enRiesgo} texto="en riesgo" />
        </p>
        <p className="text-cuerpo mt-1 text-tinta-2">Verde: usó la app hoy. Amarillo: hace 1 a 3 días. Rojo: hace más de 3. Toca un local para abrir su app.</p>

        {/* Escritorio: tabla */}
        <div className="mt-6 hidden overflow-hidden rounded-tarjeta bg-superficie shadow-[0_1px_2px_rgba(14,14,16,0.06)] md:block" role="table" aria-label="Uso por local">
          <div className={`grid ${COLUMNAS} items-end gap-4 border-b border-linea px-5 py-3 text-[13px] leading-4 font-semibold text-tinta-2`} role="row">
            <span role="columnheader">Local</span>
            <span role="columnheader">Estado</span>
            <span role="columnheader">Última vez</span>
            <Encabezado texto="Reservas por bot" />
            <Encabezado texto={'Tocó "Llegó"'} />
            <Encabezado texto="Plata registrada" />
            <Encabezado texto="No entendidos" />
          </div>
          {r.filas.map((f) => (
            <a
              key={f.slug}
              href={`/p/${f.slug}?k=${f.token}&desde=betas`}
              target="_blank"
              rel="noopener"
              role="row"
              className={`grid ${COLUMNAS} items-center gap-4 border-b border-linea px-5 py-3 last:border-b-0 hover:bg-papel focus-visible:bg-papel focus-visible:outline-none`}
            >
              <span role="cell">
                <Local f={f} />
              </span>
              <span role="cell">
                <Estado s={f.semaforo} />
              </span>
              <span role="cell" className="numeros text-[16px] font-medium text-tinta">
                {f.ultimaVez}
              </span>
              <Numero valor={f.reservasBot} />
              <Numero valor={f.llego} />
              <span role="cell" className="numeros text-right text-[16px] font-semibold text-tinta">
                Bs {miles(f.plata)}
              </span>
              <Numero valor={f.noEntendidos} alerta={f.noEntendidos >= 3} />
            </a>
          ))}
        </div>

        {/* Celular: tarjetas */}
        <div className="mt-5 flex flex-col gap-3 md:hidden">
          {r.filas.map((f) => (
            <a key={f.slug} href={`/p/${f.slug}?k=${f.token}&desde=betas`} target="_blank" rel="noopener" className="rounded-tarjeta bg-superficie p-4 shadow-[0_1px_2px_rgba(14,14,16,0.06)]">
              <div className="flex items-start justify-between gap-3">
                <Local f={f} />
                <Estado s={f.semaforo} />
              </div>
              <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-linea pt-3">
                <Dato etiqueta="Última vez" valor={f.ultimaVez} />
                <Dato etiqueta="Reservas por bot" valor={String(f.reservasBot)} />
                <Dato etiqueta={'Tocó "Llegó"'} valor={String(f.llego)} />
                <Dato etiqueta="Plata (7 días)" valor={`Bs ${miles(f.plata)}`} />
                <Dato etiqueta="No entendidos" valor={String(f.noEntendidos)} />
              </div>
            </a>
          ))}
        </div>
        <Pie className="mt-10">Capitán Turnos · Últimos 7 días</Pie>
      </div>
    </main>
  );
}

function Encabezado({ texto }: { texto: string }) {
  return (
    <span role="columnheader" className="text-right">
      {texto}
      <span className="block font-medium text-tinta-3">7 días</span>
    </span>
  );
}

function Resumen({ color, n, texto }: { color: string; n: number; texto: string }) {
  return (
    <span className="inline-flex items-center gap-2">
      <span className="h-3 w-3 rounded-full" style={{ background: color }} aria-hidden />
      {n} {texto}
    </span>
  );
}

function Local({ f }: { f: FilaBeta }) {
  return (
    <span className="flex min-w-0 items-center gap-3">
      <span
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[20px]"
        style={{ background: `color-mix(in srgb, ${f.color} 14%, white)` } as CSSProperties}
        aria-hidden
      >
        {f.emoji}
      </span>
      <span className="min-w-0">
        <span className="flex items-center gap-2">
          <span className="truncate text-[16px] leading-5 font-semibold text-tinta">{f.nombre}</span>
          {f.nuevo && <span className="text-pie shrink-0 rounded-full bg-tinta px-2 py-[2px] text-sobre-tinta">Nuevo</span>}
        </span>
        <span className="block truncate text-[13px] leading-4 text-tinta-2">{f.dueno}</span>
      </span>
    </span>
  );
}

function Estado({ s }: { s: Semaforo }) {
  return (
    <span className="inline-flex shrink-0 items-center gap-2 text-[15px] font-medium text-tinta">
      <span className="h-[10px] w-[10px] rounded-full" style={{ background: SEMAFORO[s].color }} aria-hidden />
      {SEMAFORO[s].texto}
    </span>
  );
}

function Numero({ valor, alerta = false }: { valor: number; alerta?: boolean }) {
  return (
    <span role="cell" className={`numeros text-right text-[16px] font-semibold ${alerta ? "text-baja" : "text-tinta"}`}>
      {valor}
    </span>
  );
}

function Dato({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  return (
    <span className="min-w-0">
      <span className="block text-[12px] leading-4 font-medium text-tinta-2">{etiqueta}</span>
      <span className="numeros block truncate text-[16px] leading-5 font-semibold text-tinta">{valor}</span>
    </span>
  );
}
