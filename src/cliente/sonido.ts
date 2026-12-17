"use client";
// Sonidos generados con Web Audio (sin archivos). Volumen bajo: es un local
// con clientes. Los navegadores solo dejan sonar después del primer toque.

let ctx: AudioContext | null = null;

export function desbloquearAudio() {
  try {
    if (!ctx) {
      const C = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!C) return;
      ctx = new C();
    }
    if (ctx.state === "suspended") void ctx.resume();
  } catch {}
}

function nota(frecuencia: number, inicio: number, duracion: number, volumen: number, tipo: OscillatorType = "sine") {
  if (!ctx || ctx.state !== "running") return;
  const t = ctx.currentTime + inicio;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = tipo;
  osc.frequency.setValueAtTime(frecuencia, t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(volumen, t + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, t + duracion);
  osc.connect(g).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + duracion + 0.02);
}

/** "Tic" suave de 60 ms (al tocar Llegó). */
export function sonarTic() {
  nota(1560, 0, 0.06, 0.05, "triangle");
}

/** Dos notas ascendentes de 90 ms (entra una reserva sola). */
export function sonarReserva() {
  nota(880, 0, 0.09, 0.07);
  nota(1318.5, 0.1, 0.09, 0.07);
}

export function vibrar(patron: number | number[]) {
  try {
    navigator.vibrate?.(patron);
  } catch {}
}
