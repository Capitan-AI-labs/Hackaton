// Piezas básicas del sistema visual. Componentes puros: reciben props, no leen
// datos ni usan APIs de Next. El estado visual (presionado, opacidades) entra por props.

import type { CSSProperties, ReactNode } from "react";

type Variante = "acento" | "tinta" | "borde" | "blanco";

/** Solo en la app: el video no puede usar transiciones CSS (todo sale del cuadro). */
export const INTERACTIVO = "transition-transform duration-[80ms] ease-capitan active:scale-[0.97]";

const VARIANTES: Record<Variante, string> = {
  acento: "bg-acento text-white",
  tinta: "bg-tinta text-sobre-tinta",
  borde: "bg-superficie text-tinta border border-linea",
  blanco: "bg-superficie text-tinta",
};

export function BotonGrande({
  children,
  variante = "acento",
  onClick,
  presionado = false,
  className = "",
  style,
  alto = 64,
  disabled,
  ariaLabel,
  tipo = "button",
  interactivo = false,
}: {
  children: ReactNode;
  interactivo?: boolean;
  variante?: Variante;
  onClick?: () => void;
  presionado?: boolean;
  className?: string;
  style?: CSSProperties;
  alto?: number;
  disabled?: boolean;
  ariaLabel?: string;
  tipo?: "button" | "submit";
}) {
  return (
    <button
      type={tipo}
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      className={`text-boton inline-flex select-none items-center justify-center whitespace-nowrap rounded-boton disabled:opacity-40 ${interactivo ? INTERACTIVO : ""} ${VARIANTES[variante]} ${className}`}
      style={{ height: alto, paddingInline: 16, transform: presionado ? "scale(0.97)" : undefined, WebkitTapHighlightColor: "transparent", ...style }}
    >
      {children}
    </button>
  );
}

export function Etiqueta({ children, className = "", style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
  return (
    <div className={`text-etiqueta uppercase ${className}`} style={style}>
      {children}
    </div>
  );
}

export function PildoraEjemplo({ className = "" }: { className?: string }) {
  return (
    <span className={`text-pie inline-flex h-6 items-center whitespace-nowrap rounded-full border border-linea bg-superficie px-2 text-tinta-2 ${className}`}>
      Datos de ejemplo
    </span>
  );
}

export function Pie({ children = "Capitán Turnos", className = "" }: { children?: ReactNode; className?: string }) {
  return <div className={`text-pie text-center text-tinta-3 ${className}`}>{children}</div>;
}

export function IconoCampana({ activa, size = 24 }: { activa: boolean; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
      <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
      {!activa && <path d="M3 3l18 18" />}
    </svg>
  );
}

export function Encabezado({
  nombre,
  ejemplo = false,
  sonido,
  onSonido,
  derecha,
}: {
  nombre: string;
  ejemplo?: boolean;
  /** null: sin campana. */
  sonido?: boolean | null;
  onSonido?: () => void;
  derecha?: ReactNode;
}) {
  return (
    <header className="flex h-14 items-center gap-2 pl-4">
      {/* Un nombre largo ("Consultorio Dental Norte") pasa a dos líneas en vez de cortarse. */}
      <h1 className="line-clamp-2 min-w-0 text-[17px] leading-5 font-semibold text-balance text-tinta">{nombre}</h1>
      {ejemplo && <PildoraEjemplo className="shrink-0" />}
      <div className="ml-auto flex items-center">
        {derecha}
        {sonido != null && (
          <button
            type="button"
            onClick={onSonido}
            className="flex h-14 w-14 items-center justify-center text-tinta"
            aria-label={sonido ? "Silenciar sonido" : "Activar sonido"}
            aria-pressed={!!sonido}
          >
            <IconoCampana activa={!!sonido} />
          </button>
        )}
      </div>
    </header>
  );
}

export type Pestana = "hoy" | "plata";

export function BarraPestanas({ activa, onCambio }: { activa: Pestana; onCambio?: (p: Pestana) => void }) {
  const item = (p: Pestana, texto: string) => {
    const on = activa === p;
    return (
      <button
        type="button"
        onClick={() => onCambio?.(p)}
        className={`relative flex h-16 flex-1 flex-col items-center justify-center text-[17px] leading-6 ${on ? "font-bold text-tinta" : "font-medium text-tinta-2"}`}
        aria-current={on ? "page" : undefined}
      >
        <span className="absolute top-0 h-[3px] w-10 rounded-b-full" style={{ background: on ? "var(--color-tinta)" : "transparent" }} />
        {texto}
      </button>
    );
  };
  return (
    <nav className="flex border-t border-linea bg-superficie" aria-label="Pestañas">
      {item("hoy", "Hoy")}
      {item("plata", "Mi plata")}
    </nav>
  );
}

/** "Bs 20" nunca se parte en dos líneas. */
export function juntarMontos(t: string): string {
  return t.replace(/Bs (?=\d)/g, "Bs\u00A0");
}

export function Aviso({
  texto,
  accion,
  onAccion,
  style,
  className = "",
}: {
  texto: ReactNode;
  accion?: string;
  onAccion?: () => void;
  style?: CSSProperties;
  className?: string;
}) {
  return (
    <div
      role="status"
      className={`flex min-h-14 items-center gap-2 rounded-boton bg-tinta pl-4 text-sobre-tinta shadow-hoja ${accion ? "pr-1" : "pr-4"} ${className}`}
      style={style}
    >
      {/* 16 px y no 17: así "Cliente sin reserva · Bs 120" + Deshacer entran en una línea a 360 px. */}
      <span className="min-w-0 flex-1 text-[16px] leading-6 font-medium">{typeof texto === "string" ? juntarMontos(texto) : texto}</span>
      {accion && (
        <button type="button" onClick={onAccion} className="h-14 shrink-0 rounded-[12px] px-2 text-[17px] leading-6 font-bold text-white underline decoration-2 underline-offset-4">
          {accion}
        </button>
      )}
    </div>
  );
}

export function Velo({ opacidad = 1, onClick }: { opacidad?: number; onClick?: () => void }) {
  return <div className="absolute inset-0" style={{ background: "rgba(14,14,16,0.4)", opacity: opacidad }} onClick={onClick} aria-hidden />;
}

export function Hoja({
  titulo,
  children,
  className = "",
  style,
}: {
  titulo?: ReactNode;
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <div role="dialog" aria-modal="true" className={`rounded-t-hoja bg-superficie px-4 pt-3 pb-6 shadow-hoja ${className}`} style={style}>
      <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-linea" aria-hidden />
      {titulo && <h2 className="text-hora mb-4 text-tinta">{titulo}</h2>}
      {children}
    </div>
  );
}

export function FranjaSinSenal() {
  return (
    <div className="flex h-8 items-center justify-center bg-tinta px-4 text-[13px] leading-4 font-semibold text-sobre-tinta" role="status">
      Sin señal. Mostrando lo último guardado.
    </div>
  );
}

export function SelectorSegmentado<T extends string>({
  opciones,
  valor,
  onCambio,
}: {
  opciones: { valor: T; texto: string }[];
  valor: T;
  onCambio?: (v: T) => void;
}) {
  return (
    <div className="flex h-12 rounded-full border border-linea bg-superficie p-1" role="tablist">
      {opciones.map((o) => {
        const on = o.valor === valor;
        return (
          <button
            key={o.valor}
            type="button"
            role="tab"
            aria-selected={on}
            onClick={() => onCambio?.(o.valor)}
            className={`flex-1 rounded-full text-[17px] leading-6 ${on ? "bg-tinta font-bold text-sobre-tinta" : "font-medium text-tinta-2"}`}
          >
            {o.texto}
          </button>
        );
      })}
    </div>
  );
}

/** Aro de color para lo que acaba de entrar (se apaga con la opacidad). */
export function Aro({ opacidad, radio = 20 }: { opacidad: number; radio?: number }) {
  if (opacidad <= 0) return null;
  return (
    <span
      aria-hidden
      className="pointer-events-none absolute -inset-px"
      style={{ border: "2px solid var(--color-acento)", borderRadius: radio, opacity: opacidad }}
    />
  );
}
