import type { Image } from "../../../shared/protocol.ts";

const MAX_UPLOAD = 80 * 1024 * 1024;
const SMALL_SIDE = 1920;

const postImage = async (body: Blob): Promise<string> => {
  const response = await fetch("/api/images", { method: "POST", headers: { "Content-Type": "application/octet-stream" }, body });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error ?? `The upload failed (${response.status}).`);
  return data.src;
};

// The phones' copy, longest side 1920px. None for a GIF (a canvas would stop it moving) or a picture already that small.
const smallCopy = async (file: File): Promise<Blob | null> => {
  if (file.type === "image/gif") return null;
  const bitmap = await createImageBitmap(file);
  const scale = SMALL_SIDE / Math.max(bitmap.width, bitmap.height);
  if (scale >= 1) return null;
  const canvas = new OffscreenCanvas(Math.round(bitmap.width * scale), Math.round(bitmap.height * scale));
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.convertToBlob({ type: "image/webp", quality: 0.88 });
};

// Uploads the original and, when it's larger, the 1920px copy. The server checks the type from the file's content.
export const uploadPicture = async (file: File): Promise<Image> => {
  if (file.size > MAX_UPLOAD) throw new Error("Pictures can be at most 80 MB.");
  const copy = await smallCopy(file).catch(() => null);
  const src = await postImage(file);
  return copy ? { src, small: await postImage(copy) } : { src };
};
