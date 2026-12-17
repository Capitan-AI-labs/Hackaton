// La pestaña "Hoy" de la app del peluquero, armada con los componentes de la
// app (src/ui). Todo el estado visual entra por props, calculado por cuadro.
import type { ReactNode } from "react";
import { Aviso, BarraPestanas, BotonGrande, Encabezado, Etiqueta, Hoja, Pie, Velo } from "../../../src/ui/basicos";
import { BotonServicio, FilaAgenda, TarjetaPlata, TarjetaSigue } from "../../../src/ui/hoy";
import { Monto } from "../../../src/ui/Monto";

export interface TarjetaVista {
  clave: string;
  etiqueta: string;
  nombre: string;
  detalle: string;
  x?: number;
  y?: number;
  opacidad?: number;
  escala?: number;
  anillo?: number;
  presionado?: "llego" | "novino" | null;
}

export interface FilaVista {
  clave: string;
  hora: string;
  tipo: "reserva" | "libre" | "ocupado";
  nombre?: string;
  servicio?: string;
  precio?: number;
  /** 0..1: alto de la fila (para que entre o salga sin saltos). */
  g?: number;
}

export interface MontoVista {
  valor: number;
  desde?: number;
  progreso?: number;
  escala?: number;
}

function Crece({ g = 1, children }: { g?: number; children: ReactNode }) {
  if (g >= 1) return <>{children}</>;
  if (g <= 0) return null;
  return (
    <div style={{ display: "grid", gridTemplateRows: `${g}fr`, opacity: g }}>
      <div style={{ overflow: "hidden", minHeight: 0 }}>{children}</div>
    </div>
  );
}

export function PantallaHoy({
  nombre,
  color,
  monto,
  subtitulo,
  tarjetas,
  filas,
  aviso,
  hoja,
  servicios,
  presionadoCliente = false,
  children,
}: {
  nombre: string;
  color: string;
  monto: MontoVista;
  subtitulo: string;
  tarjetas: TarjetaVista[];
  filas: FilaVista[];
  aviso?: { texto: string; accion?: string; p: number } | null;
  /** Hoja "¿Qué le hiciste?": p 0 cerrada → 1 abierta. */
  hoja?: { p: number; presionado?: number | null };
  servicios: { nombre: string; precio: number }[];
  presionadoCliente?: boolean;
  children?: ReactNode;
}) {
  const ph = hoja?.p ?? 0;
  return (
    <div className="relative flex h-full flex-col overflow-hidden bg-papel" style={{ "--acento": color } as React.CSSProperties}>
      <Encabezado nombre={nombre} ejemplo sonido={true} />

      <main className="relative min-h-0 flex-1 overflow-hidden">
        <div className="px-4 pt-1 pb-6">
          <div data-dedo="monto">
            <TarjetaPlata
              etiqueta="HOY"
              monto={<Monto valor={monto.valor} desde={monto.desde} progreso={monto.progreso ?? 1} escala={monto.escala ?? 1} />}
              subtitulo={subtitulo}
            />
          </div>

          <div className="relative mt-4 grid">
            {tarjetas.map((t) => (
              <div
                key={t.clave}
                className="relative"
                style={{
                  gridArea: "1 / 1",
                  opacity: t.opacidad ?? 1,
                  transform: `translate(${t.x ?? 0}px, ${t.y ?? 0}px) scale(${t.escala ?? 1})`,
                }}
              >
                <TarjetaSigue
                  etiqueta={t.etiqueta}
                  nombre={t.nombre}
                  detalle={t.detalle}
                  anillo={t.anillo ?? 0}
                  presionado={t.presionado ?? null}
                />
              </div>
            ))}
          </div>

          <section className="mt-6">
            <Etiqueta className="mb-1 text-tinta-2">Más tarde</Etiqueta>
            {filas.map((fl) => (
              <Crece key={fl.clave} g={fl.g}>
                <FilaAgenda hora={fl.hora} tipo={fl.tipo} nombre={fl.nombre} servicio={fl.servicio} precio={fl.precio} />
              </Crece>
            ))}
          </section>
          <Pie className="mt-8" />
        </div>
      </main>

      {aviso && aviso.p > 0 && (
        <div className="absolute inset-x-4 z-30" style={{ bottom: 64 + 88 + 8, opacity: aviso.p, transform: `translateY(${(1 - aviso.p) * 16}px)` }}>
          <Aviso texto={aviso.texto} accion={aviso.accion} />
        </div>
      )}

      <div className="shrink-0 bg-papel px-4 pt-2 pb-4">
        <div data-dedo="+ Cliente">
          <BotonGrande variante="tinta" className="w-full" presionado={presionadoCliente}>
            + Cliente
          </BotonGrande>
        </div>
      </div>
      <BarraPestanas activa="hoy" />

      {/* La hoja siempre está montada (oculta si está cerrada) para que el dedo sepa dónde están sus botones. */}
      <div className="absolute inset-0 z-40 flex flex-col justify-end" style={{ visibility: ph > 0 ? "visible" : "hidden" }}>
        <Velo opacidad={ph} />
        <div className="relative" style={{ transform: `translateY(${(1 - ph) * 100}%)` }}>
          <Hoja titulo="¿Qué le hiciste?">
            <div className="flex flex-col gap-2">
              {servicios.map((s, i) => (
                <div key={s.nombre} data-dedo={`servicio-${i}`}>
                  <BotonServicio nombre={s.nombre} precio={s.precio} presionado={hoja?.presionado === i} />
                </div>
              ))}
            </div>
            <Pie className="mt-4">Mantén apretado un servicio para cambiar su precio.</Pie>
          </Hoja>
        </div>
      </div>

      {children}
    </div>
  );
}
