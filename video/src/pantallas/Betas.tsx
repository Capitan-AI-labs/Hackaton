// La vista de betas (9.7): un semáforo por local, los rojos primero.
// Datos de ejemplo, los mismos locales inventados de la semilla de la app.
import { PildoraEjemplo } from "../../../src/ui/basicos";
import { prog } from "../comun/anim";

type Semaforo = "verde" | "amarillo" | "rojo";

export interface FilaBeta {
  local: string;
  emoji: string;
  estado: Semaforo;
  ultima: string;
  bot: number;
  llego: number;
  plata: string;
  noEntendidos: number;
}

export const BETAS: FilaBeta[] = [
  // Los mismos números que muestra /betas con la base recién sembrada (npm run reiniciar).
  { local: "Peluquería Cristal", emoji: "💈", estado: "rojo", ultima: "Hace 9 días", bot: 0, llego: 0, plata: "Bs 0", noEntendidos: 0 },
  { local: "Consultorio Dental Norte", emoji: "🦷", estado: "rojo", ultima: "Hace 5 días", bot: 4, llego: 0, plata: "Bs 0", noEntendidos: 4 },
  { local: "Barbería Los Pinos", emoji: "💈", estado: "rojo", ultima: "Hace 4 días", bot: 11, llego: 6, plata: "Bs 210", noEntendidos: 1 },
  { local: "Barbería Central", emoji: "💈", estado: "amarillo", ultima: "Hace 3 días", bot: 4, llego: 2, plata: "Bs 210", noEntendidos: 1 },
  { local: "Estilo Mía", emoji: "💈", estado: "amarillo", ultima: "Hace 2 días", bot: 11, llego: 8, plata: "Bs 430", noEntendidos: 3 },
  { local: "Nails Sofi", emoji: "💅", estado: "amarillo", ultima: "Hace 2 días", bot: 4, llego: 3, plata: "Bs 860", noEntendidos: 0 },
  { local: "Barbería El Prado", emoji: "💈", estado: "verde", ultima: "Hoy 12:22", bot: 19, llego: 16, plata: "Bs 510", noEntendidos: 1 },
  { local: "Barbería Juan", emoji: "💈", estado: "verde", ultima: "Hoy 15:20", bot: 30, llego: 50, plata: "Bs 1.230", noEntendidos: 1 },
  { local: "Salón Rosita", emoji: "💈", estado: "verde", ultima: "Hoy 12:43", bot: 13, llego: 14, plata: "Bs 500", noEntendidos: 0 },
  { local: "Uñas Bella", emoji: "💅", estado: "verde", ultima: "Hoy 14:38", bot: 14, llego: 14, plata: "Bs 2.170", noEntendidos: 2 },
];

const COLOR: Record<Semaforo, string> = { verde: "#16A34A", amarillo: "#EAB308", rojo: "#DC2626" };
const PALABRA: Record<Semaforo, string> = { verde: "al día", amarillo: "flojo", rojo: "en riesgo" };

const COLUMNAS = [
  { titulo: ["Local"], ancho: 400, alinear: "left" as const },
  { titulo: ["Estado"], ancho: 160, alinear: "left" as const },
  { titulo: ["Última vez"], ancho: 180, alinear: "left" as const },
  { titulo: ["Reservas por bot", "7 días"], ancho: 250, alinear: "right" as const },
  { titulo: ["Tocó “Llegó”", "7 días"], ancho: 210, alinear: "right" as const },
  { titulo: ["Plata", "7 días"], ancho: 180, alinear: "right" as const },
  { titulo: ["No", "entendidos"], ancho: 156, alinear: "right" as const },
];

export function TablaBetas({ f, desde = 16 }: { f: number; desde?: number }) {
  const cuenta = (s: Semaforo) => BETAS.filter((b) => b.estado === s).length;
  return (
    <div className="rounded-tarjeta border border-linea bg-superficie px-8 pt-6 pb-4" style={{ width: 1600 }}>
      <div className="flex items-center gap-4">
        <span className="text-[32px] leading-10 font-bold text-tinta">Betas</span>
        <PildoraEjemplo className="origin-left scale-[1.4]" />
        <span className="numeros ml-auto text-[22px] leading-8 font-semibold text-tinta-2">
          {BETAS.length} locales · {cuenta("verde")} al día · {cuenta("amarillo")} flojos · {cuenta("rojo")} en riesgo
        </span>
      </div>
      <div className="mt-5 flex items-end border-b border-linea pb-3">
        {COLUMNAS.map((c) => (
          <div key={c.titulo[0]} className="pr-4 text-[15px] leading-5 font-semibold tracking-[0.06em] text-tinta-2 uppercase last:pr-0" style={{ width: c.ancho, textAlign: c.alinear }}>
            {c.titulo.map((t) => (
              <div key={t} className="whitespace-nowrap">
                {t}
              </div>
            ))}
          </div>
        ))}
      </div>
      {BETAS.map((b, i) => {
        const p = prog(f, desde + i * 3, 9);
        const punto = prog(f, desde + i * 3 + 4, 8);
        return (
          <div
            key={b.local}
            className="numeros flex h-[58px] items-center border-b border-linea text-[22px] leading-7 font-medium text-tinta last:border-b-0"
            style={{ opacity: p, transform: `translateY(${(1 - p) * 10}px)` }}
          >
            <div className="flex items-center gap-3 truncate pr-4 font-semibold" style={{ width: COLUMNAS[0].ancho }}>
              <span className="text-[24px]">{b.emoji}</span>
              <span className="truncate">{b.local}</span>
            </div>
            <div className="flex items-center gap-3 pr-4" style={{ width: COLUMNAS[1].ancho }}>
              <span className="inline-block h-4 w-4 rounded-full" style={{ background: COLOR[b.estado], transform: `scale(${punto})` }} />
              <span className="text-[18px] text-tinta-2">{PALABRA[b.estado]}</span>
            </div>
            <div className="pr-4 text-tinta-2" style={{ width: COLUMNAS[2].ancho }}>
              {b.ultima}
            </div>
            <div className="pr-4 text-right" style={{ width: COLUMNAS[3].ancho }}>
              {b.bot}
            </div>
            <div className="pr-4 text-right" style={{ width: COLUMNAS[4].ancho }}>
              {b.llego}
            </div>
            <div className="pr-4 text-right font-semibold" style={{ width: COLUMNAS[5].ancho }}>
              {b.plata}
            </div>
            <div className="text-right" style={{ width: COLUMNAS[6].ancho, color: b.noEntendidos >= 3 ? "var(--color-baja)" : undefined }}>
              {b.noEntendidos}
            </div>
          </div>
        );
      })}
    </div>
  );
}
