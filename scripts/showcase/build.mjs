import { build } from "esbuild";
import postcss from "postcss";
import tailwind from "@tailwindcss/postcss";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
const dir = "public/trimly-export";
await mkdir(dir, { recursive: true });
const read = (p) => readFile(p, "utf8");
await build({
  entryPoints: ["scripts/showcase/main.tsx"],
  bundle: true,
  platform: "browser",
  jsx: "automatic",
  minify: true,
  legalComments: "eof",
  define: { "process.env.NODE_ENV": '"production"' },
  alias: {
    "next/image": resolve("scripts/showcase/links.tsx"),
    "next/link": resolve("scripts/showcase/link.tsx"),
    "next/navigation": resolve("scripts/showcase/links.tsx"),
  },
  outfile: dir + "/app.js",
});
const source = await read("src/app/globals.css");
const { css } = await postcss([tailwind({ optimize: true })]).process(
  source.replace(
    '@import "tailwindcss";',
    '@import "tailwindcss" source(none);\n@source "../components/public";\n@source "../../scripts/showcase";',
  ),
  { from: resolve("src/app/globals.css") },
);
await writeFile(
  dir + "/app.css",
  [
    css,
    ...(await Promise.all(
      [
        "src/app/[slug]/atelier.css",
        "src/components/public/collections.css",
        "scripts/showcase/demo.css",
      ].map(read),
    )),
  ].join("\n"),
);
