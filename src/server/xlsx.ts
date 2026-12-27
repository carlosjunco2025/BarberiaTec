import { zipSync, strToU8 } from "fflate";

type Sheet = { title: string; rows: (string | number)[][] };
const xml = (s: string) =>
  s
    .replace(
      /[^\u0009\u000A\u000D\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu,
      "",
    )
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const root = "http://schemas.openxmlformats.org/";
const rel = root + "officeDocument/2006/relationships";
const ns = root + "spreadsheetml/2006/main";
const content = "application/vnd.openxmlformats-officedocument.spreadsheetml.";
export function workbook(sheets: Sheet[]) {
  const files: Record<string, Uint8Array> = {};
  const add = (path: string, body: string) => {
    files[path] = strToU8('<?xml version="1.0" encoding="UTF-8"?>' + body);
  };
  const each = (fn: (n: number, s: Sheet) => string) =>
    sheets.map((s, i) => fn(i + 1, s)).join("");
  add(
    "[Content_Types].xml",
    `<Types xmlns="${root}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${content}sheet.main+xml"/>${each((n) => `<Override PartName="/xl/worksheets/sheet${n}.xml" ContentType="${content}worksheet+xml"/>`)}</Types>`,
  );
  const links = (body: string) =>
    `<Relationships xmlns="${root}package/2006/relationships">${body}</Relationships>`;
  add(
    "_rels/.rels",
    links(
      `<Relationship Id="rId1" Type="${rel}/officeDocument" Target="xl/workbook.xml"/>`,
    ),
  );
  add(
    "xl/workbook.xml",
    `<workbook xmlns="${ns}" xmlns:r="${rel}"><sheets>${each((n, s) => `<sheet name="${xml(s.title)}" sheetId="${n}" r:id="rId${n}"/>`)}</sheets></workbook>`,
  );
  add(
    "xl/_rels/workbook.xml.rels",
    links(
      each(
        (n) =>
          `<Relationship Id="rId${n}" Type="${rel}/worksheet" Target="worksheets/sheet${n}.xml"/>`,
      ),
    ),
  );
  sheets.forEach((s, i) => {
    const rows = s.rows
      .map(
        (row, r) =>
          '<row r="' +
          (r + 1) +
          '">' +
          row
            .map((value, c) => {
              const cell =
                '<c r="' + String.fromCharCode(65 + c) + (r + 1) + '"';
              return typeof value === "number"
                ? cell + "><v>" + value + "</v></c>"
                : cell +
                    ' t="inlineStr"><is><t xml:space="preserve">' +
                    xml(value) +
                    "</t></is></c>";
            })
            .join("") +
          "</row>",
      )
      .join("");
    add(
      "xl/worksheets/sheet" + (i + 1) + ".xml",
      `<worksheet xmlns="${ns}"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" state="frozen"/></sheetView></sheetViews><cols><col min="1" max="1" width="26" customWidth="1"/><col min="2" max="2" width="48" customWidth="1"/><col min="3" max="6" width="20" customWidth="1"/></cols><sheetData>${rows}</sheetData></worksheet>`,
    );
  });
  return zipSync(files);
}
