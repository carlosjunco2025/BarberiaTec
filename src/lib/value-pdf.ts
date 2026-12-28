// PDF de una página. El texto se codifica en hexadecimal y nunca se interpreta como instrucciones.
type Value = {
  name: string;
  period: string;
  metrics: string[][];
  top: { n: number; h: string }[];
  fee: string;
  ratio: string;
};
export function valuePdf(v: Value) {
  const lines = [
    "0.06 0.10 0.15 rg 0 678 595 164 re f",
    "0.23 0.82 0.68 rg 0 673 595 5 re f",
  ];
  function label(
    s: string,
    y: number,
    size = 13,
    x = 44,
    color = "0.09 0.15 0.23",
  ) {
    const hex = Buffer.from(s.replace(/[^\x20-\xff]/g, "?"), "latin1").toString(
      "hex",
    );
    lines.push(
      color +
        " rg BT /F1 " +
        size +
        " Tf " +
        x +
        " " +
        y +
        " Td <" +
        hex +
        "> Tj ET",
    );
  }
  label("BARBERIATEC   /   INFORME DE VALOR", 792, 12, 44, "0.44 0.93 0.81");
  label(v.name.slice(0, 42), 748, 21, 44, "1 1 1");
  label(v.period, 709, 12, 44, "0.85 0.9 1");
  v.metrics.forEach(([k, n], i) => {
    const y = 625 - i * 43;
    label(k, y);
    label(n, y, 15, 380);
    lines.push(
      "0.85 0.88 0.9 RG 44 " + (y - 13) + " m 545 " + (y - 13) + " l S",
    );
  });
  label("Horarios más solicitados en Lima", 344, 17);
  label(
    v.top.map((x) => x.h + " (" + x.n + ")").join("    ") || "Sin reservas",
    309,
    12,
  );
  label("Plan y actividad", 248, 17);
  label(v.fee.slice(0, 62), 218);
  label(v.ratio, 191);
  label(
    "Ingresos brutos frente a la tarifa de un mes. No equivalen a utilidad.",
    134,
    11,
  );
  label(
    "Recurrencia: dos o más atenciones en el periodo. Se excluyen citas canceladas.",
    111,
    11,
  );
  label("BarberiaTec   /   Uso interno", 48, 10);
  const stream = lines.join("\n");
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Count 1 /Kids [3 0 R] >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
    "<< /Length " + stream.length + " >>\nstream\n" + stream + "\nendstream",
  ];
  let pdf = "%PDF-1.4\n",
    xref = "xref\n0 6\n0000000000 65535 f \n";
  objects.forEach((obj, i) => {
    xref += String(pdf.length).padStart(10, "0") + " 00000 n \n";
    pdf += i + 1 + " 0 obj\n" + obj + "\nendobj\n";
  });
  return (
    pdf +
    xref +
    "trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n" +
    pdf.length +
    "\n%%EOF\n"
  );
}
