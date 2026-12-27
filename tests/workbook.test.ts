import { it, expect } from "vitest";
import { unzipSync, strFromU8 } from "fflate";
import { workbook } from "../src/server/xlsx";
it("exports numeric amounts and treats names as plain text", () => {
  const x = unzipSync(
    workbook([{ title: "Caja", rows: [["=1+1 & <b>", 12.5]] }]),
  );
  const body = strFromU8(x["xl/worksheets/sheet1.xml"]);
  expect(body).toContain("=1+1 &amp; &lt;b&gt;");
  expect(body).not.toContain("<f>");
  expect(body).toContain("<v>12.5</v>");
});
