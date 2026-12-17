import type { NextConfig } from "next";
import os from "node:os";

// IPs de la red local, para que los celulares del mismo wifi puedan abrir el
// servidor de desarrollo (next dev bloquea orígenes que no conoce).
function ipsLocales(): string[] {
  const ips: string[] = [];
  for (const lista of Object.values(os.networkInterfaces())) {
    for (const i of lista ?? []) {
      if (i.family === "IPv4" && !i.internal) ips.push(i.address);
    }
  }
  return ips;
}

const nextConfig: NextConfig = {
  allowedDevOrigins: [...ipsLocales(), "192.168.*.*", "10.*.*.*", "172.*.*.*"],
  serverExternalPackages: ["better-sqlite3"],
  devIndicators: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
