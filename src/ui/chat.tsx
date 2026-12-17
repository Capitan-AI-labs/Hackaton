// WhatsApp simulado (sección 8.4). No usa el logo ni el nombre de WhatsApp.
// Componentes puros: el simulador y el video los arman con sus propios datos.

import type { CSSProperties, ReactNode } from "react";
import type { Saliente, SeccionLista } from "../engine/tipos";

export function ChatEncabezado({ emoji, nombre, subtitulo = "Simulación" }: { emoji: string; nombre: string; subtitulo?: string }) {
  return (
    <header className="flex h-[60px] shrink-0 items-center gap-3 bg-wa-verde px-4 text-white">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-[22px]" aria-hidden>
        {emoji}
      </span>
      <div className="min-w-0">
        <div className="truncate text-[17px] leading-[22px] font-semibold">{nombre}</div>
        <div className="truncate text-[13px] leading-4 text-white">{subtitulo}</div>
      </div>
    </header>
  );
}

export function ChipChat({ children, aviso = false }: { children: ReactNode; aviso?: boolean }) {
  return (
    <div className="flex justify-center px-6 py-1">
      <span
        className={`rounded-[8px] px-3 py-[5px] text-center text-[12.5px] leading-4 shadow-[0_1px_0.5px_rgba(11,20,26,0.13)] ${
          aviso ? "bg-[#FFEECD] text-[#54656F]" : "bg-white text-[#54656F]"
        }`}
      >
        {children}
      </span>
    </div>
  );
}

function Hora({ hora, visto, direccion }: { hora: string; visto?: boolean; direccion: "in" | "out" }) {
  return (
    <span className="numeros float-right ml-2 mt-[6px] -mb-[3px] inline-flex items-center gap-[3px] text-[11px] leading-[15px] text-wa-hora">
      {hora}
      {direccion === "out" && (
        <svg width="16" height="11" viewBox="0 0 16 11" aria-label={visto ? "Leído" : "Enviado"}>
          <path
            d="M11.07.65 4.93 6.8 2.4 4.27 1.34 5.33l3.59 3.59 7.2-7.2L11.07.65Zm3.55 0L8.48 6.8l-.71-.71-1.06 1.06 1.77 1.77 7.2-7.2-1.06-1.06Z"
            fill={visto ? "var(--color-wa-visto)" : "#8696A0"}
          />
        </svg>
      )}
    </span>
  );
}

export function Burbuja({
  direccion,
  hora,
  visto = true,
  primera = true,
  children,
  pie,
  style,
}: {
  direccion: "in" | "out";
  hora: string;
  visto?: boolean;
  /** Primera de un grupo: lleva la esquina del emisor en 0. */
  primera?: boolean;
  children: ReactNode;
  /** Botones o pie de lista pegados bajo la burbuja. */
  pie?: ReactNode;
  style?: CSSProperties;
}) {
  const entrante = direccion === "in";
  const radio = entrante
    ? { borderRadius: 8, borderTopLeftRadius: primera ? 0 : 8 }
    : { borderRadius: 8, borderTopRightRadius: primera ? 0 : 8 };
  return (
    <div className={`flex px-3 ${entrante ? "justify-start" : "justify-end"} ${primera ? "mt-2" : "mt-[2px]"}`} style={style}>
      <div
        className={`max-w-[85%] overflow-hidden shadow-[0_1px_0.5px_rgba(11,20,26,0.13)] ${entrante ? "bg-wa-entrante" : "bg-wa-saliente"}`}
        style={{ ...radio, minWidth: pie ? 240 : undefined }}
      >
        <div className="px-[9px] pt-[6px] pb-[8px] text-[16px] leading-[21px] whitespace-pre-wrap text-wa-texto" style={{ overflowWrap: "anywhere" }}>
          {children}
          <Hora hora={hora} visto={visto} direccion={direccion} />
        </div>
        {pie}
      </div>
    </div>
  );
}

export function BotonesRespuesta({
  botones,
  deshabilitado = false,
  elegido = null,
  presionado = null,
  onToca,
}: {
  botones: { id: string; titulo: string }[];
  deshabilitado?: boolean;
  /** id del botón que se tocó (queda marcado). */
  elegido?: string | null;
  /** id del botón que se está tocando ahora (video). */
  presionado?: string | null;
  onToca?: (b: { id: string; titulo: string }) => void;
}) {
  return (
    <div>
      {botones.map((b) => {
        const off = deshabilitado && b.id !== elegido;
        return (
          <button
            key={b.id}
            type="button"
            disabled={deshabilitado}
            onClick={() => onToca?.(b)}
            className="flex h-11 w-full items-center justify-center gap-2 border-t border-wa-separador bg-white px-3 text-[15px] leading-5 font-medium text-wa-verde"
            style={{ opacity: off ? 0.45 : 1, background: presionado === b.id ? "#E7F3F0" : undefined }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 14 4 9l5-5" />
              <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
            </svg>
            <span className="truncate">{b.titulo}</span>
          </button>
        );
      })}
    </div>
  );
}

export function PieLista({
  texto,
  deshabilitado = false,
  presionado = false,
  onAbrir,
}: {
  texto: string;
  deshabilitado?: boolean;
  presionado?: boolean;
  onAbrir?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onAbrir}
      disabled={deshabilitado}
      className="flex h-11 w-full items-center justify-center gap-2 border-t border-wa-separador bg-white text-[15px] leading-5 font-medium text-wa-verde"
      style={{ opacity: deshabilitado ? 0.45 : 1, background: presionado ? "#E7F3F0" : undefined }}
    >
      <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
        <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />
      </svg>
      {texto}
    </button>
  );
}

export function HojaListaWA({
  titulo,
  secciones,
  elegida = null,
  onElegir,
  onCerrar,
  style,
}: {
  titulo: string;
  secciones: SeccionLista[];
  elegida?: string | null;
  onElegir?: (f: { id: string; titulo: string }) => void;
  onCerrar?: () => void;
  style?: CSSProperties;
}) {
  return (
    <div role="dialog" aria-modal="true" aria-label={titulo} className="flex max-h-[80%] flex-col rounded-t-[16px] bg-white shadow-hoja" style={style}>
      <div className="relative flex h-14 shrink-0 items-center justify-center border-b border-wa-separador">
        <button type="button" onClick={onCerrar} className="absolute left-1 flex h-12 w-12 items-center justify-center text-[#54656F]" aria-label="Cerrar">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
        <span className="text-[17px] leading-6 font-semibold text-wa-texto">{titulo}</span>
      </div>
      <div className="overflow-y-auto pb-4">
        {secciones.map((s) => (
          <div key={s.titulo}>
            <div className="px-5 pt-4 pb-1 text-[14px] leading-5 font-semibold text-wa-verde">{s.titulo}</div>
            {s.filas.map((f) => {
              const on = elegida === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => onElegir?.(f)}
                  className="flex min-h-14 w-full items-center gap-3 px-5 text-left active:bg-black/5"
                >
                  <span className="min-w-0 flex-1">
                    <span className="numeros block text-[16px] leading-[21px] text-wa-texto">{f.titulo}</span>
                    {f.descripcion && <span className="numeros block text-[14px] leading-5 text-wa-hora">{f.descripcion}</span>}
                  </span>
                  <span
                    className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2"
                    style={{ borderColor: on ? "var(--color-wa-verde)" : "#8696A0" }}
                    aria-hidden
                  >
                    {on && <span className="h-[10px] w-[10px] rounded-full bg-wa-verde" />}
                  </span>
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

export function TarjetaContacto({ nombre, telefono }: { nombre: string; telefono: string }) {
  return (
    <div className="flex items-center gap-3 py-1 pr-6">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#DFE5E7] text-[18px] font-semibold text-[#54656F]" aria-hidden>
        {nombre.trim().charAt(0).toUpperCase()}
      </span>
      <span className="min-w-0">
        <span className="block truncate text-[16px] leading-[21px] font-semibold text-wa-texto">{nombre}</span>
        <span className="numeros block text-[14px] leading-5 text-wa-hora">{telefono}</span>
      </span>
    </div>
  );
}

export function Escribiendo({ fase = 0, style }: { fase?: number; style?: CSSProperties }) {
  return (
    <div className="mt-2 flex justify-start px-3" style={style} aria-label="Escribiendo…">
      <div className="flex h-9 items-center gap-1 bg-white px-3 shadow-[0_1px_0.5px_rgba(11,20,26,0.13)]" style={{ borderRadius: 8, borderTopLeftRadius: 0 }}>
        {[0, 1, 2].map((i) => {
          const y = Math.sin((fase - i * 0.18) * Math.PI * 2);
          return <span key={i} className="block h-2 w-2 rounded-full bg-[#8696A0]" style={{ transform: `translateY(${Math.min(0, y) * 3}px)`, opacity: 0.55 + Math.max(0, -y) * 0.45 }} />;
        })}
      </div>
    </div>
  );
}

export function BarraEscritura({
  valor,
  onCambio,
  onEnviar,
  sugerencia,
  onSugerencia,
  placeholder = "Mensaje",
  deshabilitada = false,
  presionado = false,
}: {
  valor: string;
  onCambio?: (v: string) => void;
  onEnviar?: () => void;
  sugerencia?: string | null;
  onSugerencia?: () => void;
  placeholder?: string;
  deshabilitada?: boolean;
  /** Para el video: la sugerencia se está tocando. */
  presionado?: boolean;
}) {
  return (
    <div className="shrink-0 bg-wa-barra">
      {sugerencia && (
        <div className="flex justify-center pt-2">
          <button
            type="button"
            onClick={onSugerencia}
            className="h-10 rounded-full border border-wa-verde bg-white px-4 text-[15px] leading-5 font-semibold text-wa-verde shadow-[0_1px_0.5px_rgba(11,20,26,0.13)]"
            style={{ background: presionado ? "#E7F3F0" : undefined }}
          >
            {sugerencia}
          </button>
        </div>
      )}
      <form
        className="flex items-center gap-2 px-2 py-2"
        onSubmit={(e) => {
          e.preventDefault();
          onEnviar?.();
        }}
      >
        <input
          value={valor}
          onChange={(e) => onCambio?.(e.target.value)}
          placeholder={placeholder}
          disabled={deshabilitada}
          aria-label="Escribir un mensaje"
          className="h-11 min-w-0 flex-1 rounded-full bg-white px-4 text-[16px] text-wa-texto outline-none placeholder:text-[#667781]"
          enterKeyHint="send"
          autoComplete="off"
        />
        <button
          type="submit"
          disabled={deshabilitada || !valor.trim()}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-wa-verde text-white disabled:opacity-60"
          aria-label="Enviar"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
            <path d="M3.4 20.4 21 12 3.4 3.6l.01 6.53L15 12 3.41 13.87z" />
          </svg>
        </button>
      </form>
    </div>
  );
}

/** Un mensaje del bot (cualquier tipo de saliente) como burbuja(s) entrantes. */
export function MensajeBot({
  saliente,
  hora,
  primera = true,
  deshabilitado = false,
  elegido = null,
  presionado = null,
  onBoton,
  onAbrirLista,
  style,
}: {
  saliente: Saliente;
  hora: string;
  primera?: boolean;
  deshabilitado?: boolean;
  elegido?: string | null;
  presionado?: string | null;
  onBoton?: (b: { id: string; titulo: string }) => void;
  onAbrirLista?: () => void;
  style?: CSSProperties;
}) {
  if (saliente.tipo === "texto") {
    return (
      <Burbuja direccion="in" hora={hora} primera={primera} style={style}>
        {saliente.texto}
      </Burbuja>
    );
  }
  if (saliente.tipo === "contacto") {
    return (
      <div style={style}>
        <Burbuja direccion="in" hora={hora} primera={primera}>
          {saliente.texto}
        </Burbuja>
        <Burbuja direccion="in" hora={hora} primera={false} pie={<div className="border-t border-wa-separador py-3 text-center text-[15px] font-medium text-wa-verde">Enviar mensaje</div>}>
          <TarjetaContacto nombre={saliente.nombre} telefono={saliente.telefono} />
        </Burbuja>
      </div>
    );
  }
  if (saliente.tipo === "botones") {
    return (
      <Burbuja
        direccion="in"
        hora={hora}
        primera={primera}
        style={style}
        pie={<BotonesRespuesta botones={saliente.botones} deshabilitado={deshabilitado} elegido={elegido} presionado={presionado} onToca={onBoton} />}
      >
        {saliente.texto}
      </Burbuja>
    );
  }
  return (
    <Burbuja
      direccion="in"
      hora={hora}
      primera={primera}
      style={style}
      pie={<PieLista texto={saliente.boton} deshabilitado={deshabilitado} presionado={presionado === "lista"} onAbrir={onAbrirLista} />}
    >
      {saliente.texto}
    </Burbuja>
  );
}
