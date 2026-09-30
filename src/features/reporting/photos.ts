const MAX_SIDE = 1024
const JPEG_QUALITY = 0.8

/**
 * Downscales an image so its longest side is at most 1024px and re-encodes it as JPEG.
 * Returns a data URL. Keeps photos small enough to store in localStorage.
 */
export async function downscaleImage(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return canvas.toDataURL('image/jpeg', JPEG_QUALITY)
}
