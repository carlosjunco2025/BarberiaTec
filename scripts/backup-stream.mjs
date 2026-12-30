import { Prisma } from "@prisma/client";
import { createReadStream, createWriteStream } from "node:fs";
import { link, open, unlink } from "node:fs/promises";
import { createDecipheriv } from "node:crypto";
import { createGzip, createGunzip } from "node:zlib";
import { Readable, Writable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { setTimeout as sleep } from "node:timers/promises";

const models = new Map(Prisma.dmmf.datamodel.models.map((m) => [m.name[0].toLowerCase() + m.name.slice(1), m]));
const quote = (name) => '"' + name.replaceAll('"', '""') + '"';
const batchSize = 250;

async function* snapshot(tx, tables, stamp, legacySubscription, counts, transformRow) {
  yield '{"tables":' + JSON.stringify(tables) + ',"rows":[';
  for (const [index, table] of tables.entries()) {
    const model = models.get(table);
    if (!model) throw Error("modelo de respaldo desconocido");
    const keys = model.primaryKey?.fields ?? model.fields.filter((f) => f.isId).map((f) => f.name);
    if (!keys.length) throw Error("modelo sin clave primaria");
    const raw = ["appointment", "walkInDesk", "walkIn", "barber"].includes(table) ||
      (table === "subscription" && legacySubscription);
    if (index) yield ",";
    yield "[";
    let offset = 0;
    for (;;) {
      let rows;
      if (raw) {
        const columns = keys.map((key) => {
          const field = model.fields.find((f) => f.name === key);
          return quote(field?.dbName ?? key);
        }).join(", ");
        const name = quote(model.dbName ?? model.name);
        rows = await tx.$queryRaw(Prisma.sql`SELECT * FROM ${Prisma.raw(name)} ORDER BY ${Prisma.raw(columns)} LIMIT ${batchSize} OFFSET ${offset}`);
      } else {
        rows = await tx[table].findMany({ skip: offset, take: batchSize,
          orderBy: keys.map((key) => ({ [key]: "asc" })) });
      }
      for (let i = 0; i < rows.length; i++) {
        if (offset || i) yield ",";
        yield JSON.stringify(await transformRow(table, rows[i]));
      }
      offset += rows.length;
      if (rows.length < batchSize) break;
    }
    counts.push(offset);
    yield "]";
  }
  yield '],"stamp":' + JSON.stringify(stamp) + "}";
}

async function verify(file, key, header, stamp) {
  const handle = await open(file, "r");
  const prefix = Buffer.alloc(32);
  try {
    const { bytesRead } = await handle.read(prefix, 0, 32, 0);
    if (bytesRead !== 32 || !prefix.subarray(0, 4).equals(header)) throw Error("formato");
  } finally { await handle.close(); }
  const decipher = createDecipheriv("aes-256-gcm", key, prefix.subarray(4, 16));
  decipher.setAAD(header);
  decipher.setAuthTag(prefix.subarray(16, 32));
  let tail = "";
  const sink = new Writable({ write(chunk, _encoding, done) {
    tail = (tail + chunk.toString("utf8")).slice(-256);
    done();
  } });
  await pipeline(createReadStream(file, { start: 32 }), decipher, createGunzip(), sink);
  if (!tail.endsWith('],"stamp":' + JSON.stringify(stamp) + "}")) throw Error("verificación");
}

export async function writeSnapshot({ db, tables, stamp, legacySubscription, file, cipher, key, header, iv,
  transformRow = (_table, row) => row }) {
  let created = false;
  const partial = file + ".partial";
  const counts = [];
  try {
    const handle = await open(partial, "wx", 0o600);
    created = true;
    try { await handle.writeFile(Buffer.concat([header, iv, Buffer.alloc(16)])); }
    finally { await handle.close(); }
    await db.$transaction(async (tx) => {
      await pipeline(Readable.from(snapshot(tx, tables, stamp, legacySubscription, counts, transformRow)),
        createGzip(), cipher, createWriteStream(partial, { flags: "r+", start: 32 }));
    }, { isolationLevel: "RepeatableRead", timeout: 600000 });
    const out = await open(partial, "r+");
    try { await out.write(cipher.getAuthTag(), 0, 16, 16); }
    finally { await out.close(); }
    await verify(partial, key, header, stamp);
    await link(partial, file);
    await unlink(partial);
    created = false;
    return counts;
  } catch (error) {
    if (created) await unlink(partial).catch(() => {});
    throw error;
  }
}

export async function retryBackup(run, { wait = sleep, log = console.error } = {}) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try { return await run(); }
    catch (error) {
      if (attempt === 3) throw error;
      const delay = 2000 * 2 ** (attempt - 1);
      log(`Falló el respaldo (intento ${attempt}/3). Reintento en ${delay / 1000}s.`);
      await wait(delay);
    }
  }
}
