import { readdirSync, readFileSync, existsSync } from "node:fs";
import { join, relative, basename } from "node:path";
import { fileURLToPath } from "node:url";

const SKIP = new Set(["node_modules", ".next", ".git", ".local-saas", "backups"]);

function walk(root, dir, out = []) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.has(e.name)) continue;
    const full = join(dir, e.name);
    if (e.isDirectory()) walk(root, full, out);
    else if (e.isFile()) out.push(relative(root, full).replaceAll("\\", "/"));
  }
  return out;
}

const read = (root, file) =>
  existsSync(join(root, file)) ? readFileSync(join(root, file), "utf8") : "";

const lineOf = (text, index) => text.slice(0, index).split("\n").length;

/**
 * Auditoría defensiva estática del código fuente.
 * No sustituye pruebas de integración con base aislada; detecta regresiones
 * habituales de multiempresa, CSRF, inyección y exposición de secretos.
 */
export function auditSecurity(root) {
  const findings = [];
  const add = (severity, rule, file, line, detail) =>
    findings.push({ severity, rule, file, line, detail });
  const files = walk(root, root);
  const srcFiles = files.filter((f) => f.startsWith("src/"));
  const proxy = read(root, "src/proxy.ts");
  const matcher = proxy.slice(proxy.indexOf("matcher:"));

  // 1. Cobertura de origen/tamaño/tipo (requestError) para rutas mutantes.
  const exempt = new Set([
    "/api/auth", // NextAuth gestiona su propio CSRF
    "/api/mp/webhook", // Webhook externo firmado por el proveedor
  ]);
  const mutating = /\bexport\s+async\s+function\s+(POST|PUT|PATCH|DELETE)\b/g;
  for (const file of srcFiles.filter((f) => f.startsWith("src/app/api/") && f.endsWith("/route.ts"))) {
    const text = read(root, file);
    const route =
      "/api/" + file.slice("src/app/api/".length, -"/route.ts".length);
    let m;
    while ((m = mutating.exec(text))) {
      if (exempt.has(route) || [...exempt].some((e) => route.startsWith(e + "/")))
        continue;
      const patterns = [...matcher.matchAll(/"([^"]+)"/g)].map((m) => m[1]);
      const covered = patterns.some((p) => {
        if (p.endsWith("/:path*")) {
          const base = p.slice(0, -"/:path*".length);
          return route === base || route.startsWith(base + "/");
        }
        return p === route;
      });
      if (!covered)
        add("error", "proxy-coverage", file, lineOf(text, m.index), route + " no cubierto por requestError en src/proxy.ts");
    }
    mutating.lastIndex = 0;
  }

  // 2. Peligrosos: SQL dinámico, eval, HTML sin sanitarizar.
  const dangerous = [
    [/\$queryRawUnsafe\s*\(/, "sql-dinamico"],
    [/\$executeRawUnsafe\s*\(/, "sql-dinamico"],
    [/\beval\s*\(/, "eval"],
    [/dangerouslySetInnerHTML/, "html-sin-sanitizar"],
  ];
  for (const file of srcFiles) {
    const text = read(root, file);
    for (const [re, rule] of dangerous) {
      const m = re.exec(text);
      if (m) add("error", rule, file, lineOf(text, m.index), "Uso peligroso no autorizado");
    }
  }

  // 3. Mass assignment: barbershopId / role dentro de esquemas Zod de petición.
  for (const file of srcFiles) {
    const text = read(root, file);
    const schemas = /z\.object\(\{([\s\S]*?)\}\)/g;
    let m;
    while ((m = schemas.exec(text))) {
      const body = m[1];
      for (const field of ["barbershopId", "role", "commissionAmt", "priceFinal"]) {
        if (new RegExp("\\b" + field + "\\s*:").test(body))
          add("error", "mass-assignment", file, lineOf(text, m.index), "Esquema Zod acepta " + field);
      }
    }
    const direct = /\b(?:body|data|json|payload|parsed\.data)\.(?:barbershopId|role|commissionAmt)\b/.exec(text);
    if (direct)
      add("error", "tenant-desde-body", file, lineOf(text, direct.index), direct[0]);
  }

  // 4. Secretos en variables públicas del cliente.
  const publicSecret = /\bNEXT_PUBLIC_[A-Z0-9_]*(?:SECRET|PASSWORD|TOKEN|KEY_DATABASE|DATABASE_URL)\b/g;
  for (const file of srcFiles) {
    const text = read(root, file);
    let m;
    while ((m = publicSecret.exec(text)))
      add("error", "secreto-publico", file, lineOf(text, m.index), m[0]);
  }

  // 5. Cabeceras base y exclusión de archivos privados en Git.
  const config = read(root, "next.config.ts");
  if (!config.includes("poweredByHeader: false"))
    add("error", "cabeceras", "next.config.ts", 1, "Falta poweredByHeader: false");
  for (const header of ["X-Content-Type-Options", "Referrer-Policy", "Content-Security-Policy"])
    if (!config.includes(header))
      add("error", "cabeceras", "next.config.ts", 1, "Falta " + header);
  const ignore = read(root, ".gitignore");
  for (const entry of [".env", ".local-saas", "btbackup"])
    if (!ignore.includes(entry))
      add("error", "gitignore", ".gitignore", 1, "Falta excluir " + entry);

  // 6. Plantilla de entorno sin credenciales reales.
  const example = read(root, ".env.example");
  example.split("\n").forEach((line, i) => {
    if (!line.includes("=") || line.trim().startsWith("#")) return;
    const value = line.slice(line.indexOf("=") + 1).trim().replace(/^"|"$/g, "");
    const looksReal =
      /postgresql:\/\/(?!USER:PASSWORD)/.test(value) ||
      /^[A-Za-z0-9+/]{40,}={0,2}$/.test(value) ||
      /^[a-f0-9]{32,}$/i.test(value);
    if (looksReal)
      add("error", "env-ejemplo", ".env.example", i + 1, "Posible credencial real en la plantilla");
  });

  return {
    scannedFiles: srcFiles.length,
    errors: findings.filter((f) => f.severity === "error"),
    warnings: findings.filter((f) => f.severity === "warning"),
    findings,
  };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const root = process.cwd();
  const result = auditSecurity(root);
  console.log(
    `Auditoría estática: ${result.scannedFiles} archivos en src · ` +
      `${result.errors.length} errores · ${result.warnings.length} avisos`,
  );
  for (const f of result.findings)
    console.log(`[${f.severity}] ${f.rule} ${f.file}:${f.line} — ${f.detail}`);
  if (result.errors.length) process.exitCode = 1;
}
