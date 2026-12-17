"use client";
// El escenario del demo: dos celulares de verdad (iframes) sobre fondo negro.
// En pantallas chicas, dos botones grandes para elegir qué celular ser.

import { useEffect, useState } from "react";
import { hora } from "@/engine/tiempo";
import { MarcoCelular } from "@/ui/marco";

type VistaPeluquero = "app" | "chat";

function Qr({ svg, titulo }: { svg: string; titulo: string }) {
  return (
    <div className="flex flex-col items-center gap-1">
      <div className="h-[84px] w-[84px] overflow-hidden rounded-[10px] bg-white p-1 [&>svg]:h-full [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: svg }} />
      <span className="text-[12px] leading-4 font-semibold text-sobre-tinta-2">{titulo}</span>
    </div>
  );
}

export function Escenario({
  slug,
  rutaCliente,
  rutaPeluquero,
  rutaChatPeluquero,
  urlCliente,
  urlPeluquero,
  qrCliente,
  qrPeluquero,
}: {
  slug: string;
  rutaCliente: string;
  rutaPeluquero: string;
  rutaChatPeluquero: string;
  urlCliente: string;
  urlPeluquero: string;
  qrCliente: string;
  qrPeluquero: string;
}) {
  const [escala, setEscala] = useState(1);
  const [recarga, setRecarga] = useState(0);
  const [srcCliente, setSrcCliente] = useState(rutaCliente);
  const [vista, setVista] = useState<VistaPeluquero>("app");
  const [nota, setNota] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [offset, setOffset] = useState<number | null>(null);
  const [ahora, setAhora] = useState<number | null>(null);

  // Que los dos celulares entren enteros en la pantalla de la laptop.
  useEffect(() => {
    const medir = () => setEscala(Math.min(1, Math.max(0.55, (window.innerHeight - 176) / 812)));
    medir();
    window.addEventListener("resize", medir);
    return () => window.removeEventListener("resize", medir);
  }, []);

  // La hora de la barra de estado sigue el reloj del demo.
  useEffect(() => {
    let vivo = true;
    fetch(`/api/sim/${slug}?rol=dueno&desde=999999999`, { cache: "no-store" })
      .then((r) => r.json())
      .then((d: { ahora: number }) => vivo && setOffset(d.ahora - Date.now()))
      .catch(() => null);
    return () => {
      vivo = false;
    };
  }, [slug, recarga]);
  useEffect(() => {
    if (offset == null) return;
    const tic = () => setAhora(Date.now() + offset);
    tic();
    const t = setInterval(tic, 5000);
    return () => clearInterval(t);
  }, [offset]);

  useEffect(() => {
    if (!nota) return;
    const t = setTimeout(() => setNota(null), 3500);
    return () => clearTimeout(t);
  }, [nota]);

  async function reiniciar() {
    setOcupado(true);
    try {
      await fetch("/api/demo/reiniciar", { method: "POST" });
      setSrcCliente(rutaCliente);
      setVista("app");
      setRecarga((n) => n + 1);
      setNota("Listo: demo reiniciado.");
    } catch {
      setNota("No se pudo reiniciar. ¿Está corriendo el servidor?");
    } finally {
      setOcupado(false);
    }
  }

  async function simular(accion: "recordatorio" | "cierre") {
    setOcupado(true);
    try {
      const r = await fetch("/api/demo/simular", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accion, slug }),
      });
      const d = (await r.json()) as { ok: boolean; mensaje: string; telefono?: string };
      setNota(d.mensaje);
      if (d.ok && accion === "cierre") setVista("chat");
      if (d.ok && accion === "recordatorio" && d.telefono) {
        const c = d.telefono.replace(/\D/g, "").slice(-3);
        setSrcCliente(`${rutaCliente}?c=${c}`);
      }
    } catch {
      setNota("No se pudo. ¿Está corriendo el servidor?");
    } finally {
      setOcupado(false);
    }
  }

  const horaBarra = ahora != null ? hora(ahora) : "15:20";
  const ancho = 380 * 2 + 64;
  const alto = 32 + 780;

  return (
    <div className="min-h-[100dvh] bg-tinta text-sobre-tinta">
      {/* Celular: elegir qué pantalla abrir */}
      <main className="mx-auto flex min-h-[100dvh] max-w-[480px] flex-col justify-center gap-3 px-6 min-[900px]:hidden">
        <p className="text-etiqueta mb-2 uppercase text-sobre-tinta-2">Capitán Turnos · Demo</p>
        <a href={rutaCliente} className="text-boton flex h-20 items-center justify-center rounded-boton bg-white text-tinta">
          Soy el cliente
        </a>
        <a href={rutaPeluquero} className="text-boton flex h-20 items-center justify-center rounded-boton bg-acento text-white">
          Soy el peluquero
        </a>
        <button type="button" onClick={() => void reiniciar()} disabled={ocupado} className="mt-6 h-12 text-[15px] font-semibold text-sobre-tinta-2 underline underline-offset-4">
          Reiniciar demo
        </button>
        {nota && <p className="text-center text-[15px] text-sobre-tinta-2" role="status">{nota}</p>}
      </main>

      {/* Laptop: los dos celulares */}
      <main className="hidden h-[100dvh] flex-col items-center justify-center px-8 py-6 min-[900px]:flex">
        <div style={{ width: ancho * escala, height: alto * escala }}>
          <div className="flex items-start gap-16" style={{ width: ancho, transform: `scale(${escala})`, transformOrigin: "top left" }}>
            <figure className="flex w-[380px] flex-col items-center">
              <figcaption className="text-etiqueta flex h-8 items-start uppercase text-sobre-tinta-2">El cliente</figcaption>
              <MarcoCelular hora={horaBarra} fondoBarra="#DADDE0">
                <iframe key={`c${recarga}${srcCliente}`} src={srcCliente} title="Celular del cliente" className="h-full w-full border-0 bg-wa-fondo" />
              </MarcoCelular>
            </figure>
            <figure className="flex w-[380px] flex-col items-center">
              <figcaption className="flex h-8 items-start gap-3">
                <span className="text-etiqueta uppercase text-sobre-tinta-2">El peluquero</span>
                <span className="-mt-1 flex rounded-full border border-white/15 p-[2px] text-[12px] leading-4 font-semibold" role="tablist" aria-label="Qué ve el peluquero">
                  {(
                    [
                      ["app", "App"],
                      ["chat", "Su WhatsApp"],
                    ] as const
                  ).map(([v, t]) => (
                    <button
                      key={v}
                      type="button"
                      role="tab"
                      aria-selected={vista === v}
                      onClick={() => setVista(v)}
                      className={`h-6 rounded-full px-3 ${vista === v ? "bg-white text-tinta" : "text-sobre-tinta-2"}`}
                    >
                      {t}
                    </button>
                  ))}
                </span>
              </figcaption>
              <MarcoCelular hora={horaBarra} fondoBarra={vista === "app" ? "#F5F4F0" : "#DADDE0"}>
                <iframe
                  key={`p${recarga}`}
                  src={rutaPeluquero}
                  title="Celular del peluquero: su app"
                  className="absolute inset-0 h-full w-full border-0 bg-papel"
                  style={{ visibility: vista === "app" ? "visible" : "hidden" }}
                />
                <iframe
                  key={`w${recarga}`}
                  src={rutaChatPeluquero}
                  title="Celular del peluquero: su WhatsApp"
                  className="absolute inset-0 h-full w-full border-0 bg-wa-fondo"
                  style={{ visibility: vista === "chat" ? "visible" : "hidden" }}
                />
              </MarcoCelular>
            </figure>
          </div>
        </div>

        <footer className="mt-6 grid w-full max-w-[1100px] grid-cols-3 items-end">
          <div className="flex flex-col items-start gap-1 text-[13px] leading-4 font-semibold text-sobre-tinta-2">
            <span className="text-etiqueta uppercase">Para mostrar</span>
            <button type="button" disabled={ocupado} onClick={() => void simular("recordatorio")} className="h-8 underline underline-offset-4 hover:text-white">
              Mandar recordatorio (una hora antes)
            </button>
            <button type="button" disabled={ocupado} onClick={() => void simular("cierre")} className="h-8 underline underline-offset-4 hover:text-white">
              Mandar resumen del cierre
            </button>
          </div>
          <div className="flex flex-col items-center gap-2">
            <button
              type="button"
              onClick={() => void reiniciar()}
              disabled={ocupado}
              className="h-11 rounded-full border border-white/20 px-5 text-[15px] font-semibold text-sobre-tinta hover:bg-white/10 disabled:opacity-50"
            >
              Reiniciar demo
            </button>
            <p className="h-5 text-[13px] text-sobre-tinta-2" role="status">
              {nota ?? ""}
            </p>
          </div>
          <div className="flex items-end justify-end gap-4">
            <span className="mb-6 max-w-[96px] text-right text-[13px] leading-4 font-semibold text-sobre-tinta-2">Ábrelo en tu celular</span>
            <a href={urlCliente} target="_blank" rel="noreferrer" aria-label={`Abrir ${urlCliente}`}>
              <Qr svg={qrCliente} titulo="Cliente" />
            </a>
            <a href={urlPeluquero} target="_blank" rel="noreferrer" aria-label={`Abrir ${urlPeluquero}`}>
              <Qr svg={qrPeluquero} titulo="Peluquero" />
            </a>
          </div>
        </footer>
      </main>
    </div>
  );
}
