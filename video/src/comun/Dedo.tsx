// El "dedo" (12.2): círculo de 56 px que viaja hasta el botón, se achica a 0,85
// al tocar y deja una onda. La posición del botón se mide en la página (sin
// transformaciones: offsetLeft/offsetTop), así el dedo cae justo encima aunque
// el celular esté escalado o con acercamiento.
import { useLayoutEffect, useRef, useState } from "react";
import { Dedo } from "../../../src/ui/marco";
import { mezcla, prog, VIAJE_SUAVE } from "./anim";

export interface Punto {
  x: number;
  y: number;
}

export interface Toque {
  /** Texto exacto del botón, o el valor de un data-dedo, o un punto fijo. */
  objetivo: string | Punto;
  /** Cuadro en que el dedo aprieta. */
  toca: number;
}

const VIAJE = 16;
const ESPERA = 4;
const SUELTA = 9;

/** El botón se ve apretado durante 6 cuadros desde el toque. */
export function apretado(f: number, toca: number): boolean {
  return f >= toca && f < toca + 6;
}

function normal(t: string | null | undefined): string {
  return (t ?? "").replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim();
}

function buscar(raiz: HTMLElement, objetivo: string): HTMLElement | null {
  const buscado = normal(objetivo);
  let hallado: HTMLElement | null = null;
  raiz.querySelectorAll<HTMLElement>("[data-dedo], button").forEach((el) => {
    if (el.dataset.dedo === objetivo || normal(el.textContent) === buscado) hallado = el;
  });
  return hallado;
}

function enPagina(el: HTMLElement): Punto {
  let x = 0;
  let y = 0;
  let n: HTMLElement | null = el;
  while (n) {
    x += n.offsetLeft;
    y += n.offsetTop;
    n = n.offsetParent as HTMLElement | null;
  }
  return { x, y };
}

const clave = (o: string | Punto) => (typeof o === "string" ? o : `${o.x},${o.y}`);

interface Medidas {
  ancho: number;
  alto: number;
  pos: Record<string, Punto>;
}

function iguales(a: Medidas, b: Medidas): boolean {
  if (a.ancho !== b.ancho || a.alto !== b.alto) return false;
  const ka = Object.keys(a.pos);
  if (ka.length !== Object.keys(b.pos).length) return false;
  return ka.every((k) => b.pos[k] && Math.abs(a.pos[k].x - b.pos[k].x) < 0.01 && Math.abs(a.pos[k].y - b.pos[k].y) < 0.01);
}

type Ref = "reposo" | number;

/**
 * Debe ir como hijo directo del contenedor donde están los botones (la
 * pantalla del celular o la escena), que tiene que estar posicionado.
 */
export function DedoGuiado({ f, toques, reposo }: { f: number; toques: Toque[]; reposo?: Punto }) {
  const capa = useRef<HTMLDivElement>(null);
  const [m, setM] = useState<Medidas>({ ancho: 0, alto: 0, pos: {} });

  useLayoutEffect(() => {
    const c = capa.current;
    const raiz = c?.parentElement;
    if (!c || !raiz) return;
    const base = enPagina(c);
    const pos: Record<string, Punto> = {};
    for (const t of toques) {
      if (typeof t.objetivo !== "string") continue;
      const el = buscar(raiz, t.objetivo);
      if (!el) continue;
      const o = enPagina(el);
      pos[t.objetivo] = { x: o.x - base.x + el.offsetWidth / 2, y: o.y - base.y + el.offsetHeight / 2 };
    }
    const nuevas = { ancho: c.offsetWidth, alto: c.offsetHeight, pos };
    setM((prev) => (iguales(prev, nuevas) ? prev : nuevas));
  });

  const R: Punto = reposo ?? { x: m.ancho * 0.78, y: m.alto + 90 };
  const puntoDe = (r: Ref): Punto => {
    if (r === "reposo") return R;
    const o = toques[r].objetivo;
    if (typeof o !== "string") return o;
    return m.pos[clave(o)] ?? R;
  };

  // Cuadros clave: [cuadro, dónde está el dedo].
  const claves: [number, Ref][] = [[-Infinity, "reposo"]];
  toques.forEach((t, i) => {
    const llega = t.toca - ESPERA;
    const anterior = toques[i - 1];
    const encadenado = anterior && llega - (anterior.toca + SUELTA) < 2 * VIAJE + 6;
    if (encadenado) {
      // Suelta, va derecho al siguiente botón y espera encima (no se queda
      // flotando sobre lo que aparezca donde estaba el botón anterior).
      const sale = Math.min(anterior.toca + SUELTA + 2, llega - VIAJE);
      claves.push([sale, i - 1], [sale + VIAJE, i]);
    } else {
      claves.push([llega - VIAJE, "reposo"], [llega, i]);
    }
    const siguiente = toques[i + 1];
    const sigueEncadenado = siguiente && siguiente.toca - ESPERA - (t.toca + SUELTA) < 2 * VIAJE + 6;
    if (!sigueEncadenado) claves.push([t.toca + SUELTA, i], [t.toca + SUELTA + VIAJE, "reposo"]);
  });

  let k = 0;
  while (k + 1 < claves.length && claves[k + 1][0] <= f) k++;
  const [t0, r0] = claves[k];
  const siguienteClave = claves[k + 1];
  let p = puntoDe(r0);
  if (siguienteClave && siguienteClave[1] !== r0) {
    const [t1, r1] = siguienteClave;
    const a = puntoDe(r0);
    const b = puntoDe(r1);
    const t = prog(f, t0, t1 - t0, VIAJE_SUAVE);
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const largo = Math.hypot(dx, dy) || 1;
    const arco = Math.sin(Math.PI * t) * Math.min(28, largo * 0.12);
    p = { x: mezcla(a.x, b.x, t) + (dy / largo) * arco, y: mezcla(a.y, b.y, t) - (dx / largo) * arco };
  }

  // Apretar: 0,85 en 3 cuadros, quieto 3, vuelve en 4. La onda dura 14.
  let escala = 1;
  let onda = 0;
  for (const t of toques) {
    const d = f - t.toca;
    if (d >= 0 && d < 10) escala = 1 - 0.15 * (d < 3 ? prog(f, t.toca, 3) : d < 6 ? 1 : 1 - prog(f, t.toca + 6, 4));
    if (d > 1 && d < 15) onda = (d - 1) / 14;
  }

  // Quieto en reposo (fuera de cuadro) no se dibuja; viajando, lo recorta el borde.
  const enReposo = r0 === "reposo" && (!siguienteClave || siguienteClave[1] === "reposo");
  const fuera = enReposo || m.alto === 0;
  return (
    <div ref={capa} className="pointer-events-none absolute inset-0" style={{ zIndex: 60 }} aria-hidden>
      {!fuera && <Dedo x={p.x} y={p.y} escala={escala} onda={onda} />}
    </div>
  );
}
