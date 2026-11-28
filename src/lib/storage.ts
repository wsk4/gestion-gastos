import { randomUUID } from "crypto";
import { mkdir, writeFile } from "fs/promises";
import path from "path";

/**
 * Capa de almacenamiento de imágenes.
 * Hoy guarda en disco local (`public/uploads`). Para migrar a S3 / R2 basta
 * con reemplazar `localStorage` por otra implementación de `Storage`.
 */
export interface StoredFile {
  url: string;
  path: string;
}

export interface Storage {
  save(file: File): Promise<StoredFile>;
}

const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads");
const MAX_BYTES = 10 * 1024 * 1024;

const EXT_BY_MIME: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/heic": "heic",
  "image/heif": "heif",
  "image/gif": "gif",
};

export const localStorage: Storage = {
  async save(file) {
    const ext = EXT_BY_MIME[file.type];
    if (!ext) {
      throw new Error("Formato de imagen no soportado. Usa JPG, PNG o WEBP.");
    }
    if (file.size === 0) throw new Error("La imagen está vacía.");
    if (file.size > MAX_BYTES) throw new Error("La imagen supera los 10 MB.");

    await mkdir(UPLOAD_DIR, { recursive: true });
    const filename = `${Date.now()}-${randomUUID()}.${ext}`;
    const buffer = Buffer.from(await file.arrayBuffer());
    await writeFile(path.join(UPLOAD_DIR, filename), buffer);

    return { url: `/uploads/${filename}`, path: path.join(UPLOAD_DIR, filename) };
  },
};

export const storage: Storage = localStorage;
