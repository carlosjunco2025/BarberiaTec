export async function loadTransferImage(path: string): Promise<string> {
  const response = await fetch(path);
  if (!response.ok) throw new Error("No se pudo leer una imagen del diseño.");
  const blob = await response.blob();
  if (blob.type !== "image/webp") throw new Error("Una imagen no está en formato WebP.");
  return await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === "string"
      ? resolve(reader.result)
      : reject(new Error("No se pudo leer la imagen."));
    reader.onerror = () => reject(new Error("No se pudo leer la imagen."));
    reader.readAsDataURL(blob);
  });
}

export function downloadTransfer(value: unknown, filename: string) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(value)], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
