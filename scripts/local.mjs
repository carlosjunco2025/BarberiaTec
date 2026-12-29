import {validPassword} from "../src/lib/password-policy.mjs";
import { randomBytes } from "node:crypto";
import {
  unlinkSync,
  existsSync,
  writeFileSync,
  readFileSync,
  mkdirSync,
} from "node:fs";
import { resolve, join } from "node:path";
import { spawnSync, spawn } from "node:child_process";
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";

const env = process.env;
const node = process.execPath;
const dir = resolve(".local-saas");
const data = join(dir, "postgres");
const file = join(dir, "access.json");
const bin = join(
  dir,
  "node_modules",
  "@embedded-postgres",
  "windows-x64",
  "native",
  "bin",
);
const ctl = join(bin, "pg_ctl.exe");
function run(program, args, input) {
  const result = spawnSync(program, args, {
    windowsHide: true,
    stdio: [input ? "pipe" : "inherit", "inherit", "inherit"],
    input,
  });
  if (result.status !== 0)
    throw Error(
      "No se pudo completar " + args[0] + ". Revisa el mensaje anterior.",
    );
}
const npm = (...args) => run(node, [env.npm_execpath, ...args]);
const key = () => randomBytes(32).toString("base64url");
let rl;
let muted = false;
async function ask(label, hidden = false) {
  if (!process.stdin.isTTY) throw Error("Inicia Trimly desde una consola interactiva.");
  rl ??= createInterface({
    input: process.stdin,
    output: new Writable({
      write(chunk, encoding, done) {
        if (!muted) process.stdout.write(chunk);
        done();
      },
    }),
    terminal: true,
    historySize: 0,
  });
  if (hidden) process.stdout.write(label);
  muted = hidden;
  try {
    return await rl.question(hidden ? "" : label);
  } finally {
    muted = false;
    if (hidden) console.log();
  }
}
async function main() {
  if (process.platform !== "win32" || process.arch !== "x64")
    throw Error("Esta modalidad local requiere Windows x64.");
  if (!existsSync("node_modules/prisma/build/index.js")) npm("ci");
  mkdirSync(dir, { recursive: true });
  if (!existsSync(ctl))
    npm(
      "install",
      "--prefix",
      dir,
      "--no-audit",
      "--no-fund",
      "--ignore-scripts",
      "--save-exact",
      "@embedded-postgres/windows-x64@19.0.0-beta.20",
    );
  if (!existsSync(file)) {
    if (existsSync(data))
      throw Error("Faltan las claves de la instalación anterior.");
    const who = spawnSync("whoami.exe", ["/user", "/fo", "csv", "/nh"], {
      encoding: "utf8",
      windowsHide: true,
    }).stdout.match(/S-1-[0-9-]+/)?.[0];
    if (!who) throw Error("No se pudo identificar el usuario de Windows.");
    run("icacls.exe", [
      dir,
      "/inheritance:r",
      "/grant:r",
      "*" + who + ":(OI)(CI)F",
    ]);
    writeFileSync(
      file,
      JSON.stringify({ db: key(), session: key(), backup: key() }),
      { flag: "wx" },
    );
  }
  const keys = JSON.parse(readFileSync(file, "utf8"));
  const passfile = join(dir, "pgpass.local");
  const origin = "http://127.0.0.1:3311";
  const existing = await fetch(origin, {redirect:"manual", signal:AbortSignal.timeout(3000)}).catch(() => null);
  if (existing) {
    console.log("Ya hay una web en " + origin + "/. Comprueba si es Trimly antes de volver a iniciar.");
    return;
  }
  Object.assign(env, {
    TZ: "America/Lima",
    DATABASE_URL:
      "postgresql://btlocal:" +
      keys.db +
      "@127.0.0.1:55449/postgres?schema=barberlocal&connection_limit=5",
    NEXTAUTH_URL: origin,
    AUTH_URL: origin,
    NEXT_PUBLIC_APP_URL: origin,
    NEXTAUTH_SECRET: keys.session,
    AUTH_SECRET: keys.session,
    BACKUP_DIR: join(dir, "backups"),
    BACKUP_KEY: keys.backup,
    SAAS_SIGNUP: "on",
    BT_MAIL_MODE: "off",
    MP_MODE: "off",
    BT_DEPOSIT_DEMO: "1",
    CENTRAL_TOTP_SECRET: "",
    NEXT_TELEMETRY_DISABLED: "1",
  });
  if (!existsSync(join(data, "PG_VERSION"))) {
    writeFileSync(passfile, keys.db + "\n", { flag: "wx" });
    try {
      run(join(bin, "initdb.exe"), [
        "-D",
        data,
        "-U",
        "btlocal",
        "--pwfile=" + passfile,
        "-A",
        "scram-sha-256",
        "--locale=C",
        "-E",
        "UTF8",
      ]);
    } finally {
      unlinkSync(passfile);
    }
  }
  const active = spawnSync(ctl, ["status", "-D", data], {
    windowsHide: true, stdio: "ignore",
  }).status === 0;
  if (active) {
    const pid = readFileSync(join(data, "postmaster.pid"), "utf8").split(/\r?\n/);
    if (pid[3] !== "55449" || pid[7]?.trim() !== "ready")
      throw Error("La base local aún no está lista o utiliza otro puerto. Revisa .local-saas/postgres.log.");
    console.log("Base de datos local ya iniciada.");
  } else run(ctl, [
    "start",
    "-D",
    data,
    "-l",
    join(dir, "postgres.log"),
    "-o",
    "-h 127.0.0.1 -p 55449",
    "-w",
  ]);
  try {
    const marker = join(dir, "initialized");
    if (!existsSync(marker)) {
      console.log("Primera configuración. Crea tu cuenta de administrador central.");
      while (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(env.PLATFORM_EMAIL || "")) {
        env.PLATFORM_EMAIL = (await ask("Correo del administrador central: ")).trim();
      }
      while (!validPassword(env.PLATFORM_PASSWORD || "",16)) {
        env.PLATFORM_PASSWORD = await ask("Contraseña nueva (mínimo 16 caracteres, una mayúscula y un número, máximo 72 bytes, no se muestra): ", true);
      }
      rl?.close();
      console.log("Preparando la base de datos…");
      run(node, ["node_modules/prisma/build/index.js", "db", "push"]);
      npm("run", "saas:init");
      writeFileSync(marker, "1", { flag: "wx" });
    }
    // Las instalaciones previas aún no tienen las tablas de diseño y lecturas.
    const generated = "node_modules/.prisma/client/schema.prisma";
    if (!existsSync(generated) || !readFileSync(generated,"utf8").includes("model PilotRun ")) {
      run(node, ["node_modules/prisma/build/index.js","generate"]);
    }
    run(node, ["scripts/studio-upgrade.mjs"]);
    delete env.PLATFORM_PASSWORD;
    npm("run", "saas:guard");
    npm("run", "saas:renew");
    npm("run", "backup");

    console.log("Cuando aparezca Ready, abre " + origin + "/ o " + origin + "/login. Usa Ctrl+C para salir.");
    run(node, ["scripts/showcase/build.mjs"]);
    const server = spawn(
      node,
      [
        "node_modules/next/dist/bin/next",
        "dev",
        "-H",
        "127.0.0.1",
        "-p",
        "3311",
      ],
      { stdio: "inherit", windowsHide: true },
    );
    if (process.argv.includes("--check")) {
      try {
        for (let i = 0; i < 60; i++) {
          await new Promise((r) => setTimeout(r, 500));
          if (server.exitCode !== null) break;
          const r = await fetch(origin + "/", {
            signal: AbortSignal.timeout(30000),
          }).catch(() => null);
          if (r?.ok && (await r.text()).includes("Probar 14 días")) {
            console.log("Portada y planes locales verificados.");
            return;
          }
        }
        throw Error("La portada no está disponible.");
      } finally {
        server.kill();
      }
    }
    const timer = setInterval(() => {
      try { npm("run","saas:renew"); }
      catch { console.error("No se pudo procesar la renovación. Se reintentará en 15 minutos."); }
    }, 900000);
    server.once("exit", () => clearInterval(timer));
    timer.unref();
    let busy=false
    function refresh(){
      if(busy)return
      busy=true
      const job=spawn(node,["--import","tsx","scripts/retention.ts"],{stdio:"inherit",windowsHide:true})
      job.once("exit",()=>{busy=false})
      job.once("error",()=>{busy=false;console.error("No se pudo iniciar el seguimiento.")})
    }
    refresh()
    const recovery=setInterval(refresh,60000)
    recovery.unref()
    server.once("exit",()=>clearInterval(recovery))
    const close = () => server.kill();
    process.once("SIGINT", close);
    await new Promise((ok, fail) => {
      server.once("error", fail);
      server.once("exit", ok);
    });
  } finally {
    if (!active) run(ctl, ["stop", "-D", data, "-m", "fast", "-w"]);
  }
}
main().catch((e) => {
  rl?.close();
  console.error(e.message);
  process.exitCode = 1;
});
