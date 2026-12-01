/**
 * Redução de imagens antes do envio. A foto que sai da câmera do celular
 * passa fácil do limite de 5 MB dos backends, e para a IA uma imagem menor
 * custa menos e responde mais rápido.
 */

/** Limite de tamanho de uma foto enviada (o mesmo dos dois backends) */
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

/** Dimensões que cabem em maxSide × maxSide, mantendo a proporção e sem aumentar. */
export function fitWithin(width: number, height: number, maxSide: number): { width: number; height: number } {
  if (width <= maxSide && height <= maxSide) return { width, height };
  const scale = maxSide / Math.max(width, height);
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

/** Desenha a imagem reduzida num canvas (JPEG). */
function drawReduced(file: File, maxSide: number): Promise<HTMLCanvasElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const { width, height } = fitWithin(img.width, img.height, maxSide);
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) { reject(new Error('Canvas não suportado')); return; }
      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Não foi possível ler a imagem')); };
    img.src = url;
  });
}

/** Imagem reduzida em base64, no formato que a IA recebe. */
export async function reducedAsBase64(file: File, maxSide: number, quality: number): Promise<string> {
  const canvas = await drawReduced(file, maxSide);
  return canvas.toDataURL('image/jpeg', quality).split(',')[1];
}

/** Imagem reduzida como arquivo JPEG, para enviar no lugar da original. */
export async function reducedAsFile(file: File, maxSide: number, quality: number): Promise<File> {
  const canvas = await drawReduced(file, maxSide);
  const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', quality));
  if (!blob) throw new Error('Não foi possível reduzir a imagem');
  return new File([blob], 'foto.jpg', { type: 'image/jpeg' });
}
