import { afterEach, describe, expect, it } from "vitest";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, copyFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { auditSecurity } from "../scripts/audit-security.mjs";

const root = process.cwd();
const temps: string[] = [];
afterEach(() => {
  while (temps.length) rmSync(temps.pop()!, { recursive: true, force: true });
});

function fixture() {
  const dir = mkdtempSync(join(tmpdir(), "trimly-audit-"));
  temps.push(dir);
  for (const file of ["src/proxy.ts", "next.config.ts", ".gitignore", ".env.example"]) {
    const target = join(dir, file);
    mkdirSync(join(target, ".."), { recursive: true });
    copyFileSync(join(root, file), target);
  }
  return dir;
}

describe("Auditoría defensiva estática", () => {
  it("no detecta regresiones bloqueantes en el árbol actual", () => {
    const result = auditSecurity(root);
    expect(result.scannedFiles).toBeGreaterThan(200);
    expect(result.errors).toEqual([]);
  });

  it("detecta rutas mutantes fuera del proxy y mass assignment", () => {
    const dir = fixture();
    mkdirSync(join(dir, "src/app/api/nuevo"), { recursive: true });
    writeFileSync(
      join(dir, "src/app/api/nuevo/route.ts"),
      `export async function POST(req: Request) {
        const schema = z.object({ barbershopId: z.string(), name: z.string() });
        return Response.json(await req.json());
      }\n`,
    );
    const rules = auditSecurity(dir).errors.map((e) => e.rule);
    expect(rules).toContain("proxy-coverage");
    expect(rules).toContain("mass-assignment");
  });

  it("detecta SQL dinámico y secretos expuestos al cliente", () => {
    const dir = fixture();
    mkdirSync(join(dir, "src/server"), { recursive: true });
    writeFileSync(
      join(dir, "src/server/inseguro.ts"),
      `export const q = (x: string) => prisma.$queryRawUnsafe(x);
       export const key = process.env.NEXT_PUBLIC_DATABASE_PASSWORD;\n`,
    );
    const rules = auditSecurity(dir).errors.map((e) => e.rule);
    expect(rules).toContain("sql-dinamico");
    expect(rules).toContain("secreto-publico");
  });
});
