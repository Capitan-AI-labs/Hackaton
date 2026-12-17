"use client";
// Envolturas animadas de los componentes puros (solo para la app; el video
// anima los mismos componentes desde el número de cuadro).

import { animate, AnimatePresence, motion, useDragControls } from "motion/react-sync";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Monto } from "@/ui/Monto";

export const CURVA = [0.16, 1, 0.3, 1] as const;

/** Monto que rueda como odómetro cuando cambia (10.1): 200 ms de espera, 600 ms rodando y un pulso. */
export function MontoVivo({ valor, tamano = "principal", reducido }: { valor: number; tamano?: "principal" | "secundario"; reducido: boolean }) {
  const [vista, setVista] = useState({ desde: valor, hasta: valor, progreso: 1, escala: 1 });
  const anterior = useRef(valor);
  useEffect(() => {
    const de = anterior.current;
    anterior.current = valor;
    if (de === valor) return;
    if (reducido) {
      setVista({ desde: valor, hasta: valor, progreso: 1, escala: 1 });
      return;
    }
    setVista({ desde: de, hasta: valor, progreso: 0, escala: 1 });
    const rueda = animate(0, 1, {
      duration: 0.6,
      delay: 0.2,
      ease: CURVA,
      onUpdate: (p) => setVista((v) => ({ ...v, progreso: p })),
    });
    const pulso = animate(1, [1, 1.04, 1], {
      duration: 0.4,
      delay: 0.2,
      ease: "easeOut",
      onUpdate: (e) => setVista((v) => ({ ...v, escala: e })),
    });
    return () => {
      rueda.stop();
      pulso.stop();
    };
  }, [valor, reducido]);
  return <Monto valor={vista.hasta} desde={vista.desde} progreso={vista.progreso} escala={vista.escala} tamano={tamano} />;
}

/** Devuelve el valor con un retraso (el subtítulo cambia junto con el monto). */
export function useRetrasado<T>(valor: T, ms: number): T {
  const [v, setV] = useState(valor);
  useEffect(() => {
    const t = setTimeout(() => setV(valor), ms);
    return () => clearTimeout(t);
  }, [valor, ms]);
  return v;
}

/** Aro de 2 px en el acento que se apaga en 1,2 s (10.2). */
export function AroQueSeApaga({ radio }: { radio: number }) {
  return (
    <motion.span
      aria-hidden
      className="pointer-events-none absolute -inset-px z-10"
      style={{ border: "2px solid var(--color-acento)", borderRadius: radio }}
      initial={{ opacity: 1 }}
      animate={{ opacity: 0 }}
      transition={{ duration: 1.2, ease: "easeIn" }}
    />
  );
}

/** Hoja inferior: sube 240 ms, fondo oscurecido, se cierra tocando fuera o arrastrando hacia abajo. */
export function HojaInferior({
  abierta,
  onCerrar,
  titulo,
  children,
  reducido,
  etiqueta,
}: {
  abierta: boolean;
  onCerrar: () => void;
  titulo?: ReactNode;
  children: ReactNode;
  reducido: boolean;
  etiqueta: string;
}) {
  const arrastre = useDragControls();
  useEffect(() => {
    if (!abierta) return;
    const h = (e: KeyboardEvent) => e.key === "Escape" && onCerrar();
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [abierta, onCerrar]);
  return (
    <AnimatePresence>
      {abierta && (
        <motion.div key="hoja" className="fixed inset-0 z-40 flex flex-col justify-end" initial={{ opacity: 1 }} exit={{ opacity: 1 }}>
          <motion.div
            className="absolute inset-0"
            style={{ background: "rgba(14,14,16,0.4)" }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reducido ? 0.12 : 0.24 }}
            onClick={onCerrar}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={etiqueta}
            className="relative mx-auto w-full max-w-[480px] rounded-t-hoja bg-superficie px-4 pt-2 shadow-hoja"
            style={{ paddingBottom: "max(24px, env(safe-area-inset-bottom))", maxHeight: "88dvh", overflowY: "auto" }}
            initial={reducido ? { opacity: 0 } : { y: "100%" }}
            animate={reducido ? { opacity: 1 } : { y: 0 }}
            exit={reducido ? { opacity: 0 } : { y: "100%" }}
            transition={{ duration: reducido ? 0.12 : 0.24, ease: CURVA }}
            drag={reducido ? false : "y"}
            dragControls={arrastre}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 80 || info.velocity.y > 500) onCerrar();
            }}
          >
            <div className="flex h-6 cursor-grab touch-none items-center justify-center" onPointerDown={(e) => arrastre.start(e)} aria-hidden>
              <div className="h-1 w-10 rounded-full bg-linea" />
            </div>
            {titulo && <h2 className="text-hora mt-2 mb-4 text-tinta">{titulo}</h2>}
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
