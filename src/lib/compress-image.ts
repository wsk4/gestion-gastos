/**
 * Redimensiona y comprime una imagen en el navegador antes de subirla.
 * Máximo 1280px de ancho y JPEG calidad 0.8 (ideal para redes móviles).
 */
export async function compressImage(
  file: File,
  maxWidth = 1280,
  quality = 0.8,
): Promise<File> {
  if (!file.type.startsWith("image/")) return file;

  const objectUrl = URL.createObjectURL(file);

  try {
    const image = await loadImage(objectUrl);
    const scale = Math.min(1, maxWidth / image.naturalWidth);
    const width = Math.max(1, Math.round(image.naturalWidth * scale));
    const height = Math.max(1, Math.round(image.naturalHeight * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) return file;

    // Fondo blanco para boletas PNG con transparencia.
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, width, height);
    context.drawImage(image, 0, 0, width, height);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", quality),
    );
    if (!blob) return file;

    return new File(
      [blob],
      `${file.name.replace(/\.[^.]+$/, "") || "boleta"}.jpg`,
      { type: "image/jpeg", lastModified: Date.now() },
    );
  } catch {
    // Si el navegador no puede decodificar la imagen, se sube el original.
    return file;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("No se pudo leer la imagen."));
    image.src = src;
  });
}
