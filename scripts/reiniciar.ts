// npm run reiniciar — borra la base y vuelve a sembrar los datos de ejemplo.
// (Borra también los locales creados en /alta. Para conservarlos, usar el
// botón "Reiniciar demo" de /demo.)
import { abrirDb, RUTA_DB } from "../src/server/db";
import { sembrarTodo } from "../src/server/semilla";

const d = abrirDb();
sembrarTodo(d, Date.now());
const juan = d.prepare("SELECT id, nombre FROM tenants WHERE es_demo = 1").get() as { id: number; nombre: string };
const locales = (d.prepare("SELECT COUNT(*) AS n FROM tenants").get() as { n: number }).n;
console.log(`Base lista en ${RUTA_DB}`);
console.log(`${juan.nombre} (demo) y ${locales - 1} locales de ejemplo para /betas.`);
d.close();
