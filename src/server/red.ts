// Direcciones para los QR y los links: la IP de la red local, no "localhost",
// para que los celulares del mismo wifi puedan abrirlos.
import os from "node:os";

export function ipLocal(): string | null {
  const candidatas: string[] = [];
  for (const [nombre, lista] of Object.entries(os.networkInterfaces())) {
    for (const i of lista ?? []) {
      if (i.family !== "IPv4" || i.internal) continue;
      if (/^(docker|br-|veth|vmnet|vbox|utun|tun|tailscale)/i.test(nombre)) continue;
      candidatas.push(i.address);
    }
  }
  const privada = candidatas.find((ip) => /^192\.168\./.test(ip)) ?? candidatas.find((ip) => /^10\./.test(ip)) ?? candidatas.find((ip) => /^172\.(1[6-9]|2\d|3[01])\./.test(ip));
  return privada ?? candidatas[0] ?? null;
}

/** Base pública para links: si se entró por localhost, usa la IP local. */
export function baseDesde(host: string | null | undefined, protocolo = "http"): string {
  const h = host ?? "localhost:3000";
  const [nombre, puerto = "3000"] = h.split(":");
  if (nombre === "localhost" || nombre === "127.0.0.1" || nombre === "0.0.0.0") {
    const ip = ipLocal();
    if (ip) return `${protocolo}://${ip}:${puerto}`;
  }
  return `${protocolo}://${h}`;
}

export function basePorDefecto(): string {
  const ip = ipLocal();
  return `http://${ip ?? "localhost"}:${process.env.PORT ?? "3000"}`;
}
