import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // Reglas pensadas para el React Compiler, que este proyecto no usa. Los
    // casos que marcan son a propósito: animaciones que arrancan cuando cambia
    // un valor (MontoVivo, barras), refs que llevan la cuenta de qué animar y
    // marcas de tiempo dentro de manejadores de eventos. Quedan como aviso.
    rules: {
      "react-hooks/set-state-in-effect": "warn",
      "react-hooks/refs": "warn",
      "react-hooks/purity": "warn",
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Proyecto aparte (Remotion), con su propio package.json.
    "video/**",
  ]),
]);

export default eslintConfig;
