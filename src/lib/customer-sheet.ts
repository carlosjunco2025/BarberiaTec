export function csvRows(text: string) {
  const delim = text.split(/\r?\n/, 1)[0].includes(";") ? ";" : ",";
  const rows: string[][] = [];
  let quoted = false,
    value = "",
    row: string[] = [];
  for (let i = 0; i <= text.length; i++) {
    const ch = text[i] ?? "\n";
    if (ch === '"') {
      if (quoted && text[i + 1] === '"') {
        value += '"';
        i++;
      } else quoted = !quoted;
    } else if (!quoted && (ch === delim || ch === "\n")) {
      row.push(value.trim());
      value = "";
      if (ch === "\n") {
        if (row.some(Boolean)) rows.push(row);
        row = [];
      }
    } else value += ch;
    if (rows.length > 501 || row.length > 20 || value.length > 300)
      throw Error("Límite excedido");
  }
  if (quoted) throw Error("Comillas sin cerrar");
  return rows;
}
export function phoneKey(value: string) {
  return value.replace(/\D/g, "").replace(/^51(9\d{8})$/, "$1");
}
export function contacts(rows: string[][]) {
  const header = rows[0]?.map((x) => x.trim().toLowerCase()) || [];
  const a = header.indexOf("nombre"),
    b = header.indexOf("whatsapp");
  if (a < 0 || b < 0 || rows.length < 2 || rows.length > 501)
    throw Error("Usa nombre y whatsapp y entre 1 y 500 clientes.");
  return rows.slice(1).map((r, i) => {
    const name = r[a]?.trim() || "",
      whatsapp = r[b]?.replace(/[\s().-]/g, "") || "";
    if (
      name.length < 2 ||
      name.length > 100 ||
      /^[=+\-@]|[\u0000-\u001f]/.test(name) ||
      !/^\+?[1-9]\d{6,14}$/.test(whatsapp)
    )
      throw Error("Revisa el nombre o WhatsApp de la fila " + (i + 2));
    return { name, whatsapp };
  });
}
export async function excelRows(data: Uint8Array) {
  const { unzipSync, strFromU8 } = await import("fflate");
  let bytes = 0;
  const sheet = "xl/worksheets/sheet1.xml",
    strings = "xl/sharedStrings.xml";
  const files = unzipSync(data, {
    filter: (f) => {
      if (f.name !== sheet && f.name !== strings) return false;
      bytes += f.originalSize;
      if (!f.originalSize || bytes > 2000000) throw Error("Tamaño");
      return true;
    },
  });
  function read(path: string) {
    const raw = strFromU8(files[path]);
    if (/<!DOCTYPE|<!ENTITY/i.test(raw)) throw Error("Formato");
    const xml = new DOMParser().parseFromString(raw, "application/xml");
    if (xml.querySelector("parsererror,f")) throw Error("Usa solo valores");
    return xml;
  }
  const texts = files[strings]
    ? Array.from(
        read(strings).getElementsByTagName("si"),
        (n) => n.textContent || "",
      )
    : [];
  const rows = Array.from(read(sheet).getElementsByTagName("row"));
  if (rows.length > 501) throw Error("Límite");
  return rows
    .map((row) => {
      const result: string[] = [];
      for (const cell of row.getElementsByTagName("c")) {
        const col = cell.getAttribute("r")?.match(/^([A-T])\d+$/)?.[1];
        if (!col) continue;
        const v = cell.querySelector("v")?.textContent || "";
        const type = cell.getAttribute("t");
        result[col.charCodeAt(0) - 65] =
          type === "s"
            ? texts[Number(v)] || ""
            : type === "inlineStr"
              ? cell.textContent || ""
              : v;
      }
      return result;
    })
    .filter((r) => r.some(Boolean));
}
