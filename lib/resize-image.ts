'use client';

/**
 * Shrinks an image in the browser before upload: longest side ≤ `maxSide`,
 * re-encoded as WebP (JPEG fallback) and compressed until it is under
 * `maxBytes`. Any camera photo or design export becomes a small thumbnail;
 * GIFs are passed through untouched so animations survive.
 */
export async function resizeImage(file: File, { maxSide = 1600, maxBytes = 700 * 1024 } = {}): Promise<File> {
  if (!file.type.startsWith('image/')) throw new Error('Choose an image file.');
  if (file.type === 'image/gif' && file.size <= maxBytes) return file;
  const bitmap = await loadBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Your browser could not process the image.');
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  if ('close' in bitmap) bitmap.close();

  const type = supportsWebp(canvas) ? 'image/webp' : 'image/jpeg';
  for (const quality of [0.86, 0.78, 0.7, 0.6, 0.5, 0.4]) {
    const blob = await toBlob(canvas, type, quality);
    if (blob.size <= maxBytes || quality === 0.4) {
      const name = file.name.replace(/\.[^.]+$/, '') + (type === 'image/webp' ? '.webp' : '.jpg');
      return new File([blob], name, { type });
    }
  }
  throw new Error('Could not compress the image.');
}

async function loadBitmap(file: File): Promise<ImageBitmap | HTMLImageElement> {
  if ('createImageBitmap' in window) {
    try { return await createImageBitmap(file); } catch { /* fall back below */ }
  }
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('That file is not a readable image.')); };
    img.src = url;
  });
}

function supportsWebp(canvas: HTMLCanvasElement) {
  try { return canvas.toDataURL('image/webp').startsWith('data:image/webp'); } catch { return false; }
}

function toBlob(canvas: HTMLCanvasElement, type: string, quality: number) {
  return new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not encode the image.'))), type, quality));
}
