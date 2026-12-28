"use client";
import { useState } from "react";
import { templates } from "@/lib/site";
import { type Sample } from "@/lib/pilot";
import { resize } from "@/lib/resize-photo";
export default function Studio({
  busy,
  save,
}: {
  busy: boolean;
  save: (d: Sample) => Promise<void>;
}) {
  const [lines, change] = useState([
      { name: "Corte clásico", price: 30, durationMin: 30 },
      { name: "Corte y barba", price: 45, durationMin: 45 },
    ]),
    [logo, set] = useState(""),
    [working, wait] = useState(false),
    [msg, say] = useState("");
  const [theme, pick] = useState<Sample["theme"]>("obsidian");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        void save({
          theme,
          color: String(f.get("color")),
          staff: Number(f.get("staff")),
          logo,
          services: lines,
        });
      }}
    >
      <label>
        Logotipo opcional · JPG, PNG o WebP
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            set("");
            say("");
            if (!file) return;
            wait(true);
            try {
              set(await resize(file, true));
            } catch {
              say("Elige una imagen válida de hasta 12 MB.");
            } finally {
              wait(false);
            }
          }}
        />
      </label>
      <p role="status">{msg}</p>
      <label>
        Plantilla
        <select
          value={theme}
          onChange={(e) => pick(e.target.value as Sample["theme"])}
        >
          {Object.entries(templates).map(([k, t]) => (
            <option key={k} value={k}>
              {t.label} · {t.note}
            </option>
          ))}
        </select>
      </label>
      <div className="duo">
        <label>
          Color principal
          <input
            key={theme}
            type="color"
            defaultValue={templates[theme].tone}
            name="color"
          />
        </label>
        <label>
          Barberos
          <input
            required
            name="staff"
            type="number"
            min={1}
            max={100}
            defaultValue={1}
          />
        </label>
      </div>
      {lines.map((l, i) => (
        <fieldset key={i} className="pane">
          <legend>Servicio {i + 1}</legend>
          <label>
            Nombre
            <input
              required
              minLength={2}
              maxLength={80}
              value={l.name}
              onChange={(e) =>
                change(
                  lines.map((x, j) =>
                    i === j ? { ...x, name: e.target.value } : x,
                  ),
                )
              }
            />
          </label>
          <div className="duo">
            {(["price", "durationMin"] as const).map((k) => (
              <label key={k}>
                {k === "price" ? "Precio S/" : "Minutos"}
                <input
                  type="number"
                  required
                  min={k === "price" ? 0.01 : 5}
                  max={k === "price" ? 99999 : 480}
                  step={k === "price" ? 0.01 : 1}
                  value={l[k] || ""}
                  onChange={(e) =>
                    change(
                      lines.map((x, j) =>
                        i === j ? { ...x, [k]: Number(e.target.value) } : x,
                      ),
                    )
                  }
                />
              </label>
            ))}
          </div>
          {lines.length > 1 && (
            <button
              type="button"
              className="quiet"
              onClick={() => change(lines.filter((_, j) => i !== j))}
            >
              Quitar
            </button>
          )}
        </fieldset>
      ))}
      {lines.length < 15 && (
        <button
          type="button"
          className="quiet"
          onClick={() =>
            change([...lines, { name: "", price: 20, durationMin: 30 }])
          }
        >
          Añadir servicio
        </button>
      )}
      <p>
        El enlace sustituye al anterior y dura 7 días. Quien lo reciba podrá
        usar la propuesta una vez para dar de alta una cuenta. Comparte solo con
        la persona autorizada.
      </p>
      <button disabled={busy || working || !!msg}>Generar enlace y QR</button>
    </form>
  );
}
