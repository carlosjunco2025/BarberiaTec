/** Comprueba el mismo recurso que verá el navegador, sin descargarlo en el servidor. */
export async function checkImage(value: string) {
  const url = new URL(value.trim());
  if (
    url.protocol !== "https:" ||
    url.username ||
    url.password ||
    url.href.length > 2048
  )
    throw new Error("Enlace no válido");
  const preview = new Image();
  preview.referrerPolicy = "no-referrer";
  preview.src = url.href;
  let timer: number | undefined;
  try {
    await Promise.race([
      preview.decode(),
      new Promise((_, reject) => {
        timer = window.setTimeout(
          () => reject(new Error("Tiempo agotado")),
          10000,
        );
      }),
    ]);
    return url.href;
  } finally {
    window.clearTimeout(timer);
    preview.removeAttribute("src");
  }
}
