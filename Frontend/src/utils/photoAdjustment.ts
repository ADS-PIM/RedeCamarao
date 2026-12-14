export type PhotoAdjustment = { zoom: number; horizontal: number; vertical: number }
export type ImageSize = { width: number; height: number }
export const initialPhotoAdjustment: PhotoAdjustment = { zoom: 100, horizontal: 50, vertical: 50 }
export const minimumZoom = 100
export const maximumZoom = 400
export const offerPhotoAspect = 1.9
export const photoFileAccept = 'image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp'

const maxPhotoFileSize = 10 * 1024 * 1024
// Five base64-encoded photos and the form fields must fit in Vercel's 4.5 MB body limit.
const maxAdjustedPhotoBytes = 600 * 1024
const photoSignatures = [
  { type: 'image/png', bytes: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] },
  { type: 'image/jpeg', bytes: [0xff, 0xd8, 0xff] },
]

export async function readPhotoFile(file: File): Promise<Blob> {
  const invalidPhoto = 'Escolha uma foto JPG, PNG ou WebP de até 10 MB.'
  if (!file.size || file.size > maxPhotoFileSize) throw new Error(invalidPhoto)
  const header = new Uint8Array(await file.slice(0, 12).arrayBuffer())
  const type = photoSignatures.find(({ bytes }) => bytes.every((byte, index) => header[index] === byte))?.type
  const webp = String.fromCharCode(...header.subarray(0, 4)) === 'RIFF'
    && String.fromCharCode(...header.subarray(8, 12)) === 'WEBP'
  if (!type && !webp) throw new Error(invalidPhoto)
  return file.slice(0, file.size, type ?? 'image/webp')
}

const percent = (value: number, minimum = 0, maximum = 100) => Math.min(maximum, Math.max(minimum, Math.round(value)))

export function normalizePhotoAdjustment(value: PhotoAdjustment): PhotoAdjustment {
  return { zoom: percent(value.zoom, minimumZoom, maximumZoom), horizontal: percent(value.horizontal), vertical: percent(value.vertical) }
}

export function zoomWithWheel(zoom: number, deltaY: number) {
  return percent(zoom + (deltaY < 0 ? 5 : deltaY > 0 ? -5 : 0), minimumZoom, maximumZoom)
}

export function photoGeometry(image: ImageSize, frame: ImageSize, adjustment: PhotoAdjustment) {
  const settings = normalizePhotoAdjustment(adjustment)
  const scale = Math.max(frame.width / image.width, frame.height / image.height) * settings.zoom / 100
  const width = image.width * scale
  const height = image.height * scale
  const overflowX = Math.max(0, width - frame.width)
  const overflowY = Math.max(0, height - frame.height)
  const left = -overflowX * settings.horizontal / 100
  const top = -overflowY * settings.vertical / 100
  return { width, height, left, top, overflowX, overflowY,
    sourceX: -left / scale, sourceY: -top / scale, sourceWidth: frame.width / scale, sourceHeight: frame.height / scale }
}

export function dragPhoto(image: ImageSize, frame: ImageSize, start: PhotoAdjustment, deltaX: number, deltaY: number): PhotoAdjustment {
  const geometry = photoGeometry(image, frame, start)
  return normalizePhotoAdjustment({ ...start,
    horizontal: geometry.overflowX > .01 ? start.horizontal - deltaX / geometry.overflowX * 100 : start.horizontal,
    vertical: geometry.overflowY > .01 ? start.vertical - deltaY / geometry.overflowY * 100 : start.vertical,
  })
}

export async function exportAdjustedPhoto(image: HTMLImageElement, adjustment: PhotoAdjustment, aspect: number, preserveTransparency: boolean): Promise<string> {
  const canvas = document.createElement('canvas')
  canvas.width = aspect === 1 ? 768 : 1140
  canvas.height = Math.round(canvas.width / aspect)
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Não foi possível preparar a foto. Tente novamente.')
  const crop = photoGeometry({ width: image.naturalWidth, height: image.naturalHeight }, canvas, adjustment)
  context.imageSmoothingEnabled = true
  context.imageSmoothingQuality = 'high'
  context.drawImage(image, crop.sourceX, crop.sourceY, crop.sourceWidth, crop.sourceHeight, 0, 0, canvas.width, canvas.height)
  const encode = (format: string, quality?: number) => new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(value => value ? resolve(value) : reject(new Error('Não foi possível aplicar o ajuste da foto.')), format, quality)
  })
  let blob = preserveTransparency ? await encode('image/png') : undefined
  if (!blob || blob.size > maxAdjustedPhotoBytes) {
    context.globalCompositeOperation = 'destination-over'
    context.fillStyle = '#fff'
    context.fillRect(0, 0, canvas.width, canvas.height)
    for (const quality of [.92, .8, .65]) {
      blob = await encode('image/jpeg', quality)
      if (blob.size <= maxAdjustedPhotoBytes) break
    }
  }
  if (!blob || !blob.size || blob.size > maxAdjustedPhotoBytes) throw new Error('Não foi possível reduzir o tamanho da foto. Escolha outra imagem.')
  const photo = blob
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('Não foi possível ler a foto ajustada.'))
    reader.readAsDataURL(photo)
  })
}
