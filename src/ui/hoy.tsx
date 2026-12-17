// Pestaña "Hoy" del peluquero: la tarjeta de la plata, la tarjeta SIGUE y la
// agenda. Puros: el estado visual entra por props.

import type { CSSProperties, ReactNode } from "react";
import { Aro, BotonGrande, Etiqueta, INTERACTIVO } from "./basicos";

export function TarjetaPlata({
  etiqueta = "HOY",
  monto,
  subtitulo,
  onClick,
  style,
}: {
  etiqueta?: string;
  monto: ReactNode;
  subtitulo: ReactNode;
  onClick?: () => void;
  style?: CSSProperties;
}) {
  const Comp = onClick ? "button" : "div";
  return (
    <Comp
      {...(onClick ? { type: "button" as const, onClick, "aria-label": "Ver mi plata" } : {})}
      className="block w-full rounded-tarjeta bg-tinta p-6 text-left text-sobre-tinta"
      style={style}
    >
      <Etiqueta className="text-sobre-tinta-2">{etiqueta}</Etiqueta>
      <div className="mt-4 text-sobre-tinta">{monto}</div>
      <div className="text-cuerpo numeros mt-2 text-sobre-tinta-2">{subtitulo}</div>
    </Comp>
  );
}

export function TarjetaSigue({
  etiqueta,
  esperando = false,
  nombre,
  detalle,
  onLlego,
  onNoVino,
  presionado = null,
  anillo = 0,
  interactivo = false,
  style,
}: {
  /** "SIGUE · 16:00" o "ESPERANDO · 16:00" */
  etiqueta: string;
  esperando?: boolean;
  nombre: string;
  detalle: string;
  onLlego?: () => void;
  onNoVino?: () => void;
  presionado?: "llego" | "novino" | null;
  /** Aro de reserva nueva: 1 encendido, 0 apagado. */
  anillo?: number;
  interactivo?: boolean;
  style?: CSSProperties;
}) {
  return (
    <section className="relative rounded-tarjeta border border-linea bg-superficie p-6" style={style} aria-label={etiqueta}>
      <Aro opacidad={anillo} />
      <Etiqueta className={esperando ? "text-baja" : "text-tinta-2"}>{etiqueta}</Etiqueta>
      <div className="text-titulo mt-2 truncate text-tinta">{nombre}</div>
      <div className="text-cuerpo numeros mt-1 truncate text-tinta-2">{detalle}</div>
      <div className="mt-5 flex gap-2">
        <BotonGrande variante="acento" onClick={onLlego} presionado={presionado === "llego"} interactivo={interactivo} className="basis-[62%]">
          Llegó
        </BotonGrande>
        <BotonGrande variante="borde" onClick={onNoVino} presionado={presionado === "novino"} interactivo={interactivo} className="min-w-0 flex-1" style={{ paddingInline: 8 }}>
          No vino
        </BotonGrande>
      </div>
    </section>
  );
}

export function TarjetaVacia({ onQr, style }: { onQr?: () => void; style?: CSSProperties }) {
  return (
    <section className="rounded-tarjeta border border-linea bg-superficie p-6" style={style}>
      <div className="text-hora text-tinta">Sin reservas por ahora</div>
      <div className="text-cuerpo mt-1 text-tinta-2">Cuando alguien reserve por WhatsApp, aparece aquí.</div>
      <BotonGrande variante="borde" onClick={onQr} className="mt-5 w-full" interactivo={!!onQr}>
        Ver mi QR
      </BotonGrande>
    </section>
  );
}

export function FilaAgenda({
  hora,
  tipo,
  nombre,
  servicio,
  precio,
  onClick,
  anillo = 0,
  style,
}: {
  hora: string;
  tipo: "reserva" | "libre" | "ocupado";
  nombre?: string;
  servicio?: string;
  precio?: number;
  onClick?: () => void;
  anillo?: number;
  style?: CSSProperties;
}) {
  const contenido = (
    <>
      <Aro opacidad={anillo} radio={12} />
      <span className="numeros w-14 shrink-0 text-[17px] leading-6 font-semibold text-tinta">{hora}</span>
      {tipo === "reserva" ? (
        <>
          <span className="min-w-0 shrink-0 basis-[30%] truncate text-[17px] leading-6 font-medium text-tinta">{nombre}</span>
          <span className="min-w-0 flex-1 truncate text-[17px] leading-6 font-medium text-tinta-2">{servicio}</span>
          <span className="numeros shrink-0 text-right text-[17px] leading-6 font-medium text-tinta-2">{precio}</span>
        </>
      ) : (
        <span className="flex-1 text-[17px] leading-6 font-medium text-tinta-3">{tipo === "libre" ? "libre" : "ocupado"}</span>
      )}
    </>
  );
  const clases = "relative flex h-14 w-full items-center gap-3 border-b border-linea px-1 text-left";
  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={`${clases} active:bg-black/[0.03]`} style={style}>
        {contenido}
      </button>
    );
  }
  return (
    <div className={clases} style={style}>
      {contenido}
    </div>
  );
}

/** Botón de servicio de 64 px para la hoja "¿Qué le hiciste?". */
export function BotonServicio({
  nombre,
  precio,
  onClick,
  presionado = false,
  interactivo = false,
  eventos,
}: {
  nombre: string;
  precio: number;
  onClick?: () => void;
  presionado?: boolean;
  interactivo?: boolean;
  /** Eventos extra (mantener apretado para editar el precio). */
  eventos?: React.HTMLAttributes<HTMLButtonElement>;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      {...eventos}
      className={`text-boton numeros flex h-16 w-full select-none items-center justify-between rounded-boton border border-linea bg-superficie px-5 text-tinta ${interactivo ? INTERACTIVO : ""}`}
      style={{ transform: presionado ? "scale(0.97)" : undefined, WebkitTouchCallout: "none", WebkitTapHighlightColor: "transparent" }}
    >
      <span className="truncate">{nombre}</span>
      <span className="shrink-0 pl-3">Bs {precio}</span>
    </button>
  );
}
