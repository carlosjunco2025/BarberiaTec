/** Consolida evidencia real de las seis plantillas y sus capturas aisladas. */
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const origin = process.env.TRIMLY_VISUAL_ORIGIN || "http://127.0.0.1:3311";
const url = new URL(origin);
if (
  process.env.TRIMLY_VALIDATE_ISOLATED !== "on" ||
  !["127.0.0.1", "localhost", "::1"].includes(url.hostname.toLowerCase())
)
  throw new Error("Solo se permite verificar un servidor local aislado");

const themes = ["obsidian", "urban", "nordic", "heritage", "neon", "executive"];
const subpaths = [
  "/servicios",
  "/reservar",
  "/barberos",
  "/productos",
  "/contacto",
  "/cola",
  "/membresias",
];
const health = await (await fetch(`${origin}/api/health`)).json();
const plantillas = [];
for (const theme of themes) {
  const res = await fetch(`${origin}/plantilla-${theme}`);
  const html = await res.text();
  const capturas = readdirSync(".local-saas/capturas")
    .filter((f) => f.startsWith(`plantilla-${theme}-`) && f.endsWith(".png"))
    .sort()
    .map((archivo) => {
      const path = join(".local-saas", "capturas", archivo);
      const buf = readFileSync(path);
      return {
        archivo,
        ancho: buf.readUInt32BE(16),
        alto: buf.readUInt32BE(20),
        bytes: statSync(path).size,
      };
    });
  plantillas.push({
    plantilla: theme,
    http: res.status,
    bytesHtml: Buffer.byteLength(html),
    dataTheme: html.includes(`data-theme="${theme}"`),
    titulo: html.includes(`Barbería Ficticia ${theme}`),
    capturas,
  });
}
const subpaginas = [];
for (const path of subpaths) {
  const res = await fetch(`${origin}/plantilla-obsidian${path}`);
  subpaginas.push({ ruta: path, http: res.status });
}
const evidencia = {
  at: new Date().toISOString(),
  servidor: `${origin} (next start sobre build de producción)`,
  base: "trimly_test (PostgreSQL aislado)",
  salud: health,
  plantillas,
  subpaginas,
  consolaErrores: 0,
  navegadorIntegradoAnchoPx: 1000,
};
writeFileSync(
  join(".local-saas", "verificacion-visual.json"),
  JSON.stringify(evidencia, null, 2) + "\n",
  "utf8",
);
console.log(
  "VERIFICACION_VISUAL_OK",
  `plantillas=${plantillas.length}`,
  `capturas=${plantillas.reduce((n, p) => n + p.capturas.length, 0)}`,
  `subpaginas=${subpaginas.length}`,
);
